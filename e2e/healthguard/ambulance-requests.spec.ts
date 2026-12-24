import { test, expect, type Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

const user = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: [...MOCK_USER_WITH_PROFILE.enabledModules, "HEALTH"],
  permissions: [...MOCK_USER_WITH_PROFILE.permissions, "View Admin"],
};

async function signIn(page: Page) {
  await injectAuth(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), user);
  await mockAuthRoutes(page);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: MOCK_TOKEN, user } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: user }));
}

test("staff see the society's ambulance requests and are told when an update fails", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/ambulance/all", (route) =>
    route.fulfill({ json: [{ id: 5, userId: 7, status: "REQUESTED", patientName: "Ravi", patientPhone: "9000000001", pickupAddress: "A-402", requestedAt: "2026-12-24T10:00:00" }] }));
  await page.route("**/api/healthguard/admin/ambulance/5/status", (route) => route.fulfill({ status: 500, json: {} }));

  await page.goto("/healthguard/ambulance-dispatch");
  await expect(page.getByText("Ravi")).toBeVisible();
  await expect(page.getByText("phone 108", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: /confirm/i }).click();
  await expect(page.getByText("The status was not updated.", { exact: false })).toBeVisible();
});

test("staff are told when the request list could not load", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/ambulance/all", (route) => route.fulfill({ status: 500, json: {} }));

  await page.goto("/healthguard/ambulance-dispatch");
  await expect(page.getByText("Could not load ambulance requests", { exact: false })).toBeVisible();
  await expect(page.getByText("No active ambulance bookings")).toHaveCount(0);
});

test("a resident is told that no ambulance has been called yet", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/ambulance/active", (route) =>
    route.fulfill({ json: { id: 5, status: "REQUESTED", pickupAddress: "A-402", requestedAt: "2026-12-24T10:00:00" } }));

  await page.goto("/healthguard/ambulance");
  await expect(page.getByText("No ambulance has been called yet", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Call 108 now" })).toHaveAttribute("href", "tel:108");
});

test("a resident is told when the request alerted nobody", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/ambulance/active", (route) => route.fulfill({ json: null }));
  await page.route("**/api/healthguard/ambulance", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 409, json: { message: "Nobody was alerted because your account is not linked to a society. Call 108 for an ambulance now." } })
      : route.fulfill({ json: [] }));

  await page.goto("/healthguard/ambulance");
  await page.getByRole("button", { name: "Book Ambulance" }).click();
  await page.getByPlaceholder(/House\/Flat No/).fill("A-402");
  await page.getByRole("button", { name: "Book Ambulance" }).click();
  await expect(page.getByText("Nobody was alerted", { exact: false })).toBeVisible();
});
