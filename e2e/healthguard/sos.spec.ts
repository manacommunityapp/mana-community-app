import { test, expect } from "@playwright/test";
import { signIn } from "./sign-in";

test("the SOS screen says who was alerted, using the server's numbers", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/sos", (route) => route.fulfill({ json: { id: 9, status: "ACTIVE", alertsSent: 0, staffAlerted: 3 } }));

  await page.goto("/healthguard/sos");
  await page.getByRole("button", { name: "SOS", exact: true }).click();
  await page.getByRole("button", { name: "Send Now" }).click();
  await expect(page.getByText("Alert sent to 3 guards and admins.", { exact: false })).toBeVisible();
});

test("the SOS screen says to phone when there is nobody to alert", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/sos", (route) => route.fulfill({ json: { id: 9, status: "ACTIVE", alertsSent: 0, staffAlerted: 0 } }));

  await page.goto("/healthguard/sos");
  await page.getByRole("button", { name: "SOS", exact: true }).click();
  await page.getByRole("button", { name: "Send Now" }).click();
  await expect(page.getByText("There is nobody to alert", { exact: false })).toBeVisible();
});

test("admins see who raised an SOS and are told when closing it fails", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/admin/incidents", (route) => route.fulfill({
    json: [{ id: 9, userId: 7, severity: "LEVEL_3_POSSIBLE_EMERGENCY", status: "ACTIVE", alertsSent: 1, triggeredAt: "2026-12-24T10:00:00", residentName: "Asha", residentPhone: "9100000001", residentFlat: "A 402" }],
  }));
  await page.route("**/api/healthguard/incidents/9/resolve", (route) => route.fulfill({ status: 500, json: {} }));

  await page.goto("/healthguard/admin/incidents");
  await expect(page.getByText("Asha · A 402")).toBeVisible();
  await expect(page.getByRole("link", { name: "Call 9100000001" })).toHaveAttribute("href", "tel:9100000001");
  await page.getByRole("button", { name: "Resolve" }).click();
  await expect(page.getByText("That did not go through.", { exact: false })).toBeVisible();
});

test("admins are not shown 'all clear' when incidents could not load", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/healthguard/admin/incidents", (route) => route.fulfill({ status: 500, json: {} }));

  await page.goto("/healthguard/admin/incidents");
  await expect(page.getByText("Could not load incidents.", { exact: false })).toBeVisible();
  await expect(page.getByText("All clear", { exact: false })).toHaveCount(0);
});
