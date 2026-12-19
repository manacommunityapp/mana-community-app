import { test, expect } from "@playwright/test";
import { openAs, listing } from "../fixtures/marketplace";

/** Admin Hub and Moderation Queue: what they show must come from the server. */

const items = [listing({ id: 101, title: "Wooden Chair", price: 1000 }), listing({ id: 102, title: "Fake Rolex", price: 90000 })];
const report = { id: 1, listingId: 102, listingTitle: "Fake Rolex", reporterName: "Neighbour Nina", reason: "Counterfeit", details: "Looks fake", status: "PENDING", createdAt: "2026-01-02T10:00:00" };

test.describe("admin hub", () => {
  test("shows the server's metrics, not the old invented ones", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items, reports: [report] });
    await page.goto("/marketplace?tab=admin-hub");

    await expect(page.getByText("₹48,250")).toBeVisible();
    await expect(page.getByText("Open Disputes").locator("xpath=following-sibling::div[1]")).toHaveText("3");
    await expect(page.getByText("1 listing reports waiting")).toBeVisible();
    for (const invented of ["₹1,84,500", "99.2% fulfillment rate", "Police verified"]) {
      await expect(page.getByText(invented)).toHaveCount(0);
    }
    expect(api.to("/marketplace/admin/metrics", "GET")).toHaveLength(1);
  });

  test("the audit trail is read from the server", async ({ page }) => {
    await openAs(page, "admin", { listings: items });
    await page.goto("/marketplace?tab=admin-hub");
    await page.getByRole("button", { name: "audit" }).click();
    await expect(page.getByText("Admin Priya")).toBeVisible();
    await expect(page.getByText("LISTING_REMOVED")).toBeVisible();
  });

  test("safety policies are statements, not switches that pretend to save", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items });
    await page.goto("/marketplace?tab=admin-hub");
    await page.getByRole("button", { name: "safety" }).click();
    await expect(page.getByText("Handover of an order needs the buyer's 4-digit PIN")).toBeVisible();
    await expect(page.getByRole("button", { name: /Active|Disabled/ })).toHaveCount(0);
    expect(api.calls.filter((c) => c.method !== "GET" && c.path.startsWith("/marketplace"))).toHaveLength(0);
  });

  test("an admin who lacks the backend authority sees why, instead of invented numbers", async ({ page }) => {
    await openAs(page, "admin", { listings: items, adminStatus: 403 });
    await page.goto("/marketplace?tab=admin-hub");
    await expect(page.getByText(/Access Denied/i).first()).toBeVisible();
    await expect(page.getByText("₹1,84,500")).toHaveCount(0);
  });
});

test.describe("moderation queue", () => {
  test("loads reports from the server", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items, reports: [report] });
    await page.goto("/marketplace?tab=moderation");
    await expect(page.getByRole("heading", { name: "Fake Rolex" })).toBeVisible();
    await expect(page.getByText("Reported by Neighbour Nina")).toBeVisible();
    await expect(page.getByText("1 Pending Review")).toBeVisible();
    expect(api.to("/marketplace/admin/moderation/reports", "GET")).toHaveLength(1);
  });

  test("Take Down Listing is recorded on the server and the listing really goes", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items, reports: [report] });
    await page.goto("/marketplace?tab=moderation");
    await page.getByRole("button", { name: "Take Down Listing" }).click();

    await expect(page.getByText("Moderation Queue Clear")).toBeVisible();
    const put = api.to("/moderation/reports/1", "PUT");
    expect(put).toHaveLength(1);
    expect(put[0].body.status).toBe("ACTION_TAKEN");
    expect(api.state.listings.map((l) => l.title)).toEqual(["Wooden Chair"]);
  });

  test("Dismiss closes the report without touching the listing", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items, reports: [report] });
    await page.goto("/marketplace?tab=moderation");
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByText("Moderation Queue Clear")).toBeVisible();
    expect(api.to("/moderation/reports/1", "PUT")[0].body.status).toBe("DISMISSED");
    expect(api.state.listings).toHaveLength(2);
  });

  test("when the server refuses, the report stays in the queue", async ({ page }) => {
    const api = await openAs(page, "admin", { listings: items, reports: [report] });
    await page.goto("/marketplace?tab=moderation");
    await page.route("**/api/marketplace/admin/moderation/reports/1", (r) => r.fulfill({ status: 500, json: { message: "Server error" } }));
    await page.getByRole("button", { name: "Take Down Listing" }).click();
    await expect(page.getByText("Server error")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fake Rolex" })).toBeVisible();
    expect(api.state.listings).toHaveLength(2);
  });
});
