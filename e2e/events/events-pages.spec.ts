import { test, expect, type Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, mockAuthRoutes } from "../fixtures/auth";

const EVENT_PERMISSIONS = [
  "View Events",
  "Create Event",
  "Register Event",
  "View Event Dashboard",
  "Manage Event Dashboard",
  "View Event Admin Dashboard",
  "Manage Event Admin Dashboard",
  "View Event User Dashboard",
  "Manage Event User Dashboard",
  "View Event Schedule",
  "Create/Edit Event Schedule",
  "Delete Event Schedule",
  "View Event Registration",
  "Manage Event Registration",
  "Export Event Registration",
  "View Event People",
  "Manage Event People",
  "View Event Fundraising",
  "Manage Event Fundraising",
  "View Event Operations",
  "Manage Event Operations",
  "View Event Media",
  "Manage Event Media",
  "View Event Gallery",
  "View Event Reports",
  "Send Event Notifications",
  "Manage Event Notifications",
  "View Event Forms",
  "Manage Event Forms",
  "Delete Event Forms",
];

const EVENT_ADMIN = {
  ...MOCK_USER_WITH_PROFILE,
  roles: ["ADMIN"],
  enabledModules: ["EVENTS", "COMMUNITY_FEED", "ADMIN_HUB"],
  permissions: Array.from(new Set([...MOCK_USER_WITH_PROFILE.permissions, ...EVENT_PERMISSIONS])),
};

async function setupEventsAdmin(page: Page) {
  await page.addInitScript(
    ({ token, user }) => {
      localStorage.setItem("mana_token", token);
      localStorage.setItem("mana_refresh_token", token + "_refresh");
      localStorage.setItem("mana_user", JSON.stringify(user));
      localStorage.setItem("mana_privacy_preferences_fallback", JSON.stringify({ analytics: false, essential: true }));
      localStorage.setItem("mana_cookie_consent", JSON.stringify({ analytics: false, essential: true }));
      localStorage.setItem(
        "mana_consent_banner_v1",
        JSON.stringify({ analytics: true, marketing: true, version: "2026-10-27-v1", timestamp: new Date().toISOString() }),
      );
    },
    { token: MOCK_TOKEN, user: EVENT_ADMIN },
  );
  await mockAuthRoutes(page);
  // mockAuthRoutes installs a catch-all returning the default mock user; override the
  // profile endpoints so the enriched event permissions survive page load.
  await page.route("**/api/users/me", async (route) => {
    await route.fulfill({ status: 200, json: EVENT_ADMIN });
  });
  await page.route("**/api/users/profile", async (route) => {
    await route.fulfill({ status: 200, json: EVENT_ADMIN });
  });
  await page.route("**/api/menu-permissions**", async (route) => {
    await route.fulfill({ status: 200, json: EVENT_ADMIN.permissions });
  });
}

test.describe("Events module routes", () => {
  test("events dashboard renders without runtime errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await setupEventsAdmin(page);
    await page.goto("/events", { waitUntil: "domcontentloaded" });

    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.getByRole("navigation", { name: "Events sections" })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("body")).not.toContainText("Something went wrong");
    await expect(page.locator("body")).not.toContainText("Cannot read");
    expect(errors).toEqual([]);
  });

  test("events sub-routes render under the shared layout", async ({ page }) => {
    const routes: Array<{ path: string; heading: RegExp }> = [
      { path: "/events/schedule", heading: /event|schedule/i },
      { path: "/events/registration", heading: /registration/i },
      { path: "/events/forms", heading: /registration forms|forms/i },
      { path: "/events/access", heading: /access|permission|role/i },
    ];

    await setupEventsAdmin(page);
    for (const { path, heading } of routes) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("#root")).not.toBeEmpty();
      // Generous timeout: first cold Vite dev transform of the heavy lazy schedule chunk can be slow.
      await expect(page.getByRole("navigation", { name: "Events sections" })).toBeVisible({ timeout: 30_000 });
      await expect(page.locator("body")).toContainText(heading, { timeout: 30_000 });
      await expect(page.locator("body")).not.toContainText("Something went wrong");
    }
  });

  test("unauthenticated visitors are redirected to login from events", async ({ page }) => {
    await page.goto("/events", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });
});
