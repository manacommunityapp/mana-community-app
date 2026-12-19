import { test, expect, type Page } from "@playwright/test";
import { openAs, listing } from "../fixtures/marketplace";

/** Who can see and do what in the marketplace. */

const seed = { listings: [listing({ title: "Wooden Chair", price: 1200 })] };

async function visibleNavLabels(page: Page): Promise<string[]> {
  // Primary tabs sit in the bar; the rest live behind "More".
  const more = page.getByRole("button", { name: "More", exact: true });
  const bar = more.locator("xpath=ancestor::div[contains(@class,'border-b')][1]");
  await expect(more).toBeVisible();
  const primary = await bar.locator("button").allInnerTexts();
  await more.click();
  const menu = await page.getByRole("menuitem").allInnerTexts();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  return [...primary, ...menu].map((t) => t.replace(/\d+$/, "").trim()).filter(Boolean);
}

test.describe("marketplace access by role", () => {
  test("a signed-out visitor is sent to login", async ({ page }) => {
    await page.route("**/api/**", (r) => r.fulfill({ status: 401, json: { message: "Unauthorized" } }));
    await page.goto("/marketplace");
    await expect(page).toHaveURL(/\/login/);
  });

  test("a member without View Marketplace is denied", async ({ page }) => {
    await openAs(page, "noAccess", seed);
    await page.goto("/marketplace");
    await expect(page.getByText(/access denied|not authorized|permission/i).first()).toBeVisible();
    await expect(page.getByText("Wooden Chair")).toHaveCount(0);
  });

  test("a community with the Marketplace module switched off shows 'Module Not Available'", async ({ page }) => {
    await openAs(page, "buyer", { ...seed, enabledModules: ["COMMUNITY_FEED"] });
    await page.goto("/marketplace");
    await expect(page.getByRole("heading", { name: "Module Not Available" })).toBeVisible();
    await expect(page.getByText("Wooden Chair")).toHaveCount(0);
  });

  test.describe("buyer (View Marketplace only)", () => {
    test("sees the shopping tabs but nothing for selling or administration", async ({ page }) => {
      await openAs(page, "buyer", seed);
      await page.goto("/marketplace");
      await expect(page.getByRole("heading", { name: "Wooden Chair" })).toBeVisible();

      const nav = await visibleNavLabels(page);
      for (const wanted of ["Discover", "Stores", "Deals", "Wishlist", "Cart", "Orders"]) expect(nav).toContain(wanted);
      for (const hidden of ["Sell", "My Listings", "Admin Hub", "Moderation Queue"]) expect(nav).not.toContain(hidden);
      await expect(page.getByRole("button", { name: /Post Advertisement/ })).toHaveCount(0);
    });

    for (const path of ["/marketplace/sell", "/marketplace/create", "/marketplace/my-listings"]) {
      test(`cannot open ${path}`, async ({ page }) => {
        await openAs(page, "buyer", seed);
        await page.goto(path);
        await expect(page.getByText(/access denied|not authorized|permission/i).first()).toBeVisible();
        await expect(page.getByPlaceholder(/Solid Wood Coffee Table/)).toHaveCount(0);
      });
    }

    for (const tab of ["admin-hub", "moderation"]) {
      test(`the ${tab} tab shows nothing to a buyer`, async ({ page }) => {
        const api = await openAs(page, "buyer", seed);
        await page.goto(`/marketplace?tab=${tab}`);
        await page.waitForLoadState("networkidle");
        await expect(page.getByText(/Total GMV|Audit Log|Moderation/i)).toHaveCount(0);
        expect(api.to("/marketplace/admin")).toHaveLength(0);
      });
    }

    test("Orders shows purchases only, without the Sales tab", async ({ page }) => {
      await openAs(page, "buyer", seed);
      await page.goto("/marketplace/orders");
      await expect(page.getByRole("heading", { name: /Orders History/ })).toBeVisible();
      await expect(page.getByRole("button", { name: "Sales Orders" })).toHaveCount(0);
    });
  });

  test.describe("seller (Create Listing)", () => {
    test("gets Sell, My Listings and the post button, but no admin tools", async ({ page }) => {
      await openAs(page, "seller", seed);
      await page.goto("/marketplace");
      await expect(page.getByRole("button", { name: /Post Advertisement/ })).toBeVisible();
      const nav = await visibleNavLabels(page);
      expect(nav).toContain("Sell");
      expect(nav).toContain("My Listings");
      expect(nav).not.toContain("Admin Hub");
      expect(nav).not.toContain("Moderation Queue");
    });

    test("can open the sell form and My Listings", async ({ page }) => {
      await openAs(page, "seller", seed);
      await page.goto("/marketplace/sell");
      await expect(page.getByPlaceholder(/Solid Wood Coffee Table/)).toBeVisible();
      await page.goto("/marketplace/my-listings");
      await expect(page.getByText(/access denied/i)).toHaveCount(0);
    });

    test("Orders offers the Sales tab", async ({ page }) => {
      await openAs(page, "seller", seed);
      await page.goto("/marketplace/orders");
      await expect(page.getByRole("button", { name: "Sales Orders" })).toBeVisible();
    });
  });

  test.describe("admin", () => {
    test("gets Admin Hub and Moderation Queue and the hub loads its metrics", async ({ page }) => {
      const api = await openAs(page, "admin", seed);
      await page.goto("/marketplace");
      const nav = await visibleNavLabels(page);
      expect(nav).toContain("Admin Hub");
      expect(nav).toContain("Moderation Queue");

      await page.goto("/marketplace?tab=admin-hub");
      await expect.poll(() => api.to("/marketplace/admin").length).toBeGreaterThan(0);
    });
  });
});
