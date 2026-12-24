import { test, expect, type Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

const USER = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: [...MOCK_USER_WITH_PROFILE.enabledModules, "VISITORS", "GUARDS"],
  permissions: [...MOCK_USER_WITH_PROFILE.permissions, "View Guards", "Manage Guards"],
};

interface Rule { id: number; staffId: number; dayOfWeek: string; allowedFrom: string; allowedUntil: string }

async function openRules(page: Page, rules: Rule[], refuse: Set<string> = new Set()) {
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((user) => localStorage.setItem("mana_user", JSON.stringify(user)), USER);
  await page.route("**/api/auth/**", (route) => route.fulfill({ status: 200, json: { token: MOCK_TOKEN, user: USER } }));
  await page.route(/\/api\/users\/(me|profile)/, (route) => route.fulfill({ status: 200, json: USER }));
  await page.route("**/api/community/modules**", (route) => route.fulfill({ status: 200, json: USER.enabledModules }));
  await page.route("**/api/menu-permissions**", (route) => route.fulfill({ status: 200, json: USER.permissions }));
  const sent: Record<string, unknown>[] = [];
  await page.route("**/staff/access-rules**", (route) => {
    const body = route.request().postDataJSON();
    sent.push(body);
    if (refuse.has(body.dayOfWeek)) return route.fulfill({ status: 409, json: { status: 409, message: "Changed by someone else" } });
    const old = rules.findIndex((rule) => rule.dayOfWeek === body.dayOfWeek);
    const saved = { id: old < 0 ? 100 + rules.length : rules[old].id, ...body };
    if (old < 0) rules.push(saved); else rules[old] = saved;
    return route.fulfill({ status: 201, json: saved });
  });
  await page.route("**/staff/access-rules/901", (route) => route.fulfill({ status: 200, json: rules }));
  await page.route("**/staff/access-rules/999", (route) =>
    route.fulfill({ status: 404, json: { status: 404, message: "Staff member not found" } }));
  await page.goto("/staff");
  return sent;
}

test("sets gate hours for the picked days, Monday first", async ({ page }) => {
  const rules = [{ id: 1, staffId: 901, dayOfWeek: "SUNDAY", allowedFrom: "10:00:00", allowedUntil: "12:00:00" }];
  const sent = await openRules(page, rules);
  await page.getByPlaceholder("Enter staff ID to load rules").fill("901");
  await expect(page.getByRole("row", { name: /Sunday 10:00 – 12:00/ })).toBeVisible();

  await page.getByRole("button", { name: "Add Rule" }).click();
  for (const day of ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]) await page.getByRole("checkbox", { name: day }).uncheck();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await page.getByLabel("Allowed Until *").fill("07:00");
  await expect(page.getByRole("alert").filter({ hasText: "start time must be earlier" })).toBeVisible();
  await expect(save).toBeDisabled();
  await page.getByLabel("Allowed Until *").fill("18:30");
  await page.screenshot({ path: test.info().outputPath("day-picker.png"), fullPage: true });
  await save.click();

  await expect(page.getByRole("row").nth(1)).toHaveText(/Monday08:00 – 18:30/);
  await expect(page.getByRole("row").nth(2)).toHaveText(/Sunday08:00 – 18:30/);
  expect(sent).toEqual([
    { staffId: 901, dayOfWeek: "MONDAY", allowedFrom: "08:00", allowedUntil: "18:30" },
    { staffId: 901, dayOfWeek: "SUNDAY", allowedFrom: "08:00", allowedUntil: "18:30" },
  ]);
});

test("keeps the days that failed, and saves only those on retry", async ({ page }) => {
  const refuse = new Set(["FRIDAY"]);
  const sent = await openRules(page, [], refuse);
  await page.getByPlaceholder("Enter staff ID to load rules").fill("901");
  await expect(page.getByText("can enter at any time")).toBeVisible();
  await page.getByRole("button", { name: "Add Rule" }).click();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "Not saved for Friday" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Friday" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Monday" })).not.toBeChecked();
  refuse.clear();
  await save.click();
  await expect(save).toHaveCount(0);
  await expect(page.getByRole("row", { name: /Friday/ })).toBeVisible();
  expect(sent.length).toBe(8);
});

test("does not show a failed load as no limits", async ({ page }) => {
  await openRules(page, []);
  await page.getByPlaceholder("Enter staff ID to load rules").fill("999");
  await expect(page.getByRole("alert").filter({ hasText: "Could not load access rules" })).toBeVisible();
  await expect(page.getByText("can enter at any time")).toHaveCount(0);
});
