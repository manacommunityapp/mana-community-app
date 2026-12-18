import { test, expect } from "@playwright/test";
import { injectAuth, mockAuthRoutes } from "../fixtures/auth";
import { injectJewelleryAuth, mockAllJewelleryRoutes } from "../fixtures/jewellery-fixtures";

test.describe("Jewellery Marketplace, Vendor Storefront & Fit Profile — End-to-End User Journey", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await injectJewelleryAuth(page);
    await mockAuthRoutes(page);
    await mockAllJewelleryRoutes(page);
  });

  test("1. Marketplace Hub: renders banner, verified jewellers, and product grid", async ({ page }) => {
    await page.goto("/jewellery");

    await expect(page.getByText(/Mana Jewellery Hub/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Discover Jewellery/i)).toBeVisible();
    await expect(page.getByText(/Verified Jewellers Nearby/i)).toBeVisible();
    await expect(page.getByText(/Kalyan Jewellers Heritage/i).first()).toBeVisible();
    await expect(page.getByText(/Royal Peacock Jhumkas/i).first()).toBeVisible();
  });

  test("2. Search Debounce: 300ms debounce prevents rapid API calls during typing", async ({ page }) => {
    let searchCallCount = 0;

    page.on("request", (req) => {
      if (req.url().includes("/api/jewellery/products") && req.url().includes("search=")) {
        searchCallCount++;
      }
    });

    await page.goto("/jewellery");

    const searchInput = page.getByPlaceholder(/Search jewellery by design/i);
    await expect(searchInput).toBeVisible();
    await searchInput.pressSequentially("jhumka", { delay: 40 });
    await expect.poll(() => searchCallCount, { timeout: 3000 }).toBeGreaterThanOrEqual(1);
    await page.waitForTimeout(200);

    expect(searchCallCount).toBeGreaterThanOrEqual(1);
    expect(searchCallCount).toBeLessThanOrEqual(2);
  });

  test("3. Festive Collection Filters: clicking cards sets active filters and updates catalogue", async ({ page }) => {
    await page.goto("/jewellery");

    const bridalCard = page.getByRole("button", { name: /Bridal Sets/i });
    await expect(bridalCard).toBeVisible();
    await bridalCard.click();
    await expect(page.getByText(/Maharani Polki & Emerald Bridal Choker/i).first()).toBeVisible();

    const diwaliCard = page.getByRole("button", { name: /Diwali Special/i });
    await expect(diwaliCard).toBeVisible();
    await diwaliCard.click();
    await expect(page.getByText(/Royal Peacock Jhumkas/i).first()).toBeVisible();
  });

  test("4. Vendor Storefront: renders BIS Hallmark license, contact CTAs, and Try-On Ready filter", async ({ page }) => {
    await page.goto("/jewellery/vendor/101");

    await expect(page.getByRole("heading", { name: /Kalyan Jewellers Heritage/i })).toBeVisible();
    await expect(page.getByText(/BIS Hallmark Verified.*HM-KA-88912/i)).toBeVisible();

    await expect(page.getByRole("link", { name: /Call/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /WhatsApp/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Book Visit/i })).toBeVisible();

    const tryOnFilterToggle = page.getByRole("button", { name: /Try-On Ready/i });
    await expect(tryOnFilterToggle).toBeVisible();
    await tryOnFilterToggle.click();
    await expect(page.getByText(/Royal Peacock Jhumkas/i)).toBeVisible();
  });

  test("5. Product Detail: pricing breakdown, HUID verification, wishlist & Add to Cart action", async ({ page }) => {
    await page.goto("/jewellery/201");

    const dialog = page.getByRole("dialog", { name: /Royal Peacock Jhumkas/i });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: /Royal Peacock Jhumkas/i })).toBeVisible();
    await expect(dialog.getByText(/K22M9981A/i)).toBeVisible();
    await expect(dialog.getByText(/Gold Rate/i)).toBeVisible();

    const wishlistBtn = page.getByTestId("wishlist-toggle");
    await expect(wishlistBtn).toBeVisible();
    await wishlistBtn.click();

    const addCartBtn = page.getByRole("button", { name: /Add to Cart/i });
    await expect(addCartBtn).toBeVisible();
    await addCartBtn.click();
    await expect(page.getByRole("button", { name: /Bag \(1\)/i })).toBeVisible();
  });

  test("6. Fit Profile: Proportion-based 'For You' recommendations display custom reasoning", async ({ page }) => {
    await page.goto("/jewellery");

    const forYouHeader = page.getByText(/For You \(Proportions Match\)/i);
    await expect(forYouHeader).toBeVisible();
    await expect(page.getByText(/Proportion Match/i).first()).toBeVisible();
    await expect(page.getByText(/Suits your proportions/i).first()).toBeVisible();

    await page.getByText(/Royal Peacock Jhumkas/i).first().click();
    await expect(page).toHaveURL(/\/jewellery\/201/);
  });

  test("7. DPDP Right to Erasure: deleting fit profile via Fit Profile modal hides 'For You' recommendations", async ({ page }) => {
    await page.goto("/jewellery");
    await expect(page.getByText(/For You \(Proportions Match\)/i)).toBeVisible();

    await page.getByRole("button", { name: /Fit Profile:/i }).click();
    const deleteBtn = page.getByRole("button", { name: /Delete Fit Profile/i });
    await expect(deleteBtn).toBeVisible();
    await deleteBtn.click();

    await expect(page.getByText(/For You \(Proportions Match\)/i)).not.toBeVisible();
  });

  test("8. Product Enquiry & WhatsApp Flow: persists enquiry with ref and exposes prefilled WhatsApp link", async ({ page }) => {
    await page.goto("/jewellery/201");

    const dialog = page.getByRole("dialog", { name: /Royal Peacock Jhumkas/i });
    await expect(dialog).toBeVisible({ timeout: 15000 });

    await dialog.getByRole("button", { name: /Enquire \/ WhatsApp/i }).click();
    await dialog.getByRole("button", { name: /Save Enquiry/i }).click();

    await expect(dialog.getByText(/Ref: JWL-ENQ-TEST01/i)).toBeVisible();
    const waLink = dialog.getByRole("link", { name: /Continue on WhatsApp/i });
    await expect(waLink).toBeVisible();
    await expect(waLink).toHaveAttribute("href", /wa\.me\/919876543210/);
  });

  test("9. URL-Synced Filters & Side-by-Side Design Comparison", async ({ page }) => {
    await page.goto("/jewellery");

    await expect(page.getByText(/Mana Jewellery Hub/i)).toBeVisible({ timeout: 15000 });
    await page.getByLabel(/Sort jewellery/i).selectOption("price_asc");
    await expect(page).toHaveURL(/sort=price_asc/);

    const compareButtons = page.getByRole("button", { name: /Compare/i });
    await compareButtons.nth(0).click();
    await compareButtons.nth(1).click();

    await page.getByRole("button", { name: /Compare Now/i }).click();
    await expect(page.getByText(/Compare Jewellery Designs/i)).toBeVisible();
  });

  test("10. Dynamic Filters: hides absent materials like Platinum until vendor publishes one", async ({ page }) => {
    await page.goto("/jewellery");

    const materialGroup = page.getByRole("group", { name: /Filter by material/i });
    const categoryGroup = page.getByRole("group", { name: /Filter by category/i });
    const styleGroup = page.getByRole("group", { name: /Filter by style/i });

    await expect(materialGroup.getByRole("button", { name: /^All Materials$/i })).toBeVisible();
    await expect(materialGroup.getByRole("button", { name: /Gold \(2\)/i })).toBeVisible();
    await expect(materialGroup.getByRole("button", { name: /Diamond \(1\)/i })).toBeVisible();
    await expect(materialGroup.getByRole("button", { name: /Platinum/i })).toHaveCount(0);
    await expect(materialGroup.getByRole("button", { name: /Panchaloha/i })).toHaveCount(0);

    await expect(categoryGroup.getByRole("button", { name: /Earrings \(1\)/i })).toBeVisible();
    await expect(styleGroup.getByRole("button", { name: /Temple \(1\)/i })).toBeVisible();

    // Vendor publishes a Panchaloha Temple Hip Belt (made-to-order) via Merchant Console
    await page.goto("/jewellery/merchant");
    await page.getByRole("button", { name: /\+ Add SKU|Add SKU/i }).click();
    const modalForm = page.locator("form").filter({ hasText: /Publish Jewellery Item/i });
    await modalForm.locator("input[required]").first().fill("Panchaloha Temple Oddiyanam");
    await modalForm.getByLabel("Product Category").selectOption("HIP_BELT");
    await modalForm.getByLabel("Material Composition").selectOption("PANCHALOHA");
    await modalForm.getByLabel("Style or Finish").selectOption("NAKSHI");
    await modalForm.getByLabel("Product Availability").selectOption("ACTIVE");
    await modalForm.locator('input[type="number"]').first().fill("6800");
    await modalForm.getByRole("button", { name: /Publish Jewellery Item/i }).click();

    await page.getByRole("button", { name: /^Discover$/i }).click();
    await expect(materialGroup.getByRole("button", { name: /Panchaloha \(1\)/i })).toBeVisible({ timeout: 10000 });
    await expect(categoryGroup.getByRole("button", { name: /Hip Belts \(1\)/i })).toBeVisible();
    await expect(styleGroup.getByRole("button", { name: /Nakshi \(1\)/i })).toBeVisible();
  });
});
