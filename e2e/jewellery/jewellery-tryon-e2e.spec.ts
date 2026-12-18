import { test, expect } from "@playwright/test";
import { injectAuth, mockAuthRoutes } from "../fixtures/auth";
import { injectJewelleryAuth, mockAllJewelleryRoutes } from "../fixtures/jewellery-fixtures";

// Minimal 1x1 PNG buffer for real file-input upload testing
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64"
);

test.describe("Virtual Try-On Studio — End-to-End User Journey", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await injectJewelleryAuth(page);
    await mockAuthRoutes(page);
    await mockAllJewelleryRoutes(page);
  });

  test("1. DPDP Consent Gate: displays privacy notice before camera or gallery launch", async ({ page }) => {
    await page.goto("/jewellery/try-on?productId=201");

    const takePhotoButton = page.getByRole("button", { name: /Take Photo/i });
    await expect(takePhotoButton).toBeVisible();
    await takePhotoButton.click();

    const consentTitle = page.getByText(/Your Photo, Your Privacy/i);
    await expect(consentTitle).toBeVisible();
    await expect(page.getByText(/Deleted automatically within 24 hours/i)).toBeVisible();
    await expect(page.getByText(/Encrypted in transit and at rest/i)).toBeVisible();
    await expect(page.getByText(/Not used for identity \/ face recognition/i)).toBeVisible();
    await expect(page.getByText(/Never shared with third parties/i)).toBeVisible();

    await page.getByRole("button", { name: /Cancel/i }).click();
    await expect(consentTitle).not.toBeVisible();
  });

  test("2 & 3 & 4. Full Upload, Composition Pipeline, Side-by-Side Compare, Wishlist & DPDP Erasure", async ({ page }) => {
    await page.goto("/jewellery/try-on?productId=201");

    await page.getByRole("button", { name: /Upload Photo/i }).click();
    await page.getByRole("button", { name: /I Understand – Continue/i }).click();

    await page.getByTestId("tryon-file-input").setInputFiles({
      name: "portrait.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });

    // Wait for completion controls
    const compareBtn = page.getByTestId("compare-btn");
    await expect(compareBtn).toBeVisible({ timeout: 10000 });
    await compareBtn.click();

    await expect(page.getByText(/^Before$/)).toBeVisible();
    await expect(page.getByText(/^With Jewellery$/)).toBeVisible();

    // Save Look & Add to Cart
    await page.getByRole("button", { name: /Save Look/i }).click();
    await page.getByRole("button", { name: /Add to Cart/i }).click();
    await expect(page.getByRole("button", { name: /Bag \(1\)/i })).toBeVisible();

    // DPDP Delete Photo
    await page.getByRole("button", { name: /Delete Photo/i }).click();
    await expect(page.getByText(/Ready to preview on your portrait/i)).toBeVisible();
  });

  test("5. Product Carousel Pre-selection: Switch jewellery SKU dynamically", async ({ page }) => {
    await page.goto("/jewellery/try-on");

    await expect(page.getByText(/Try-On Ready Items/i)).toBeVisible({ timeout: 15000 });
    const itemCard = page.getByRole("button", { name: /Royal Peacock Jhumkas/i }).first();
    await expect(itemCard).toBeVisible();
    await itemCard.click();
    await expect(page.getByText(/Try on Royal Peacock Jhumkas/i)).toBeVisible();
  });

  test("6. Live AR Information Dialog: notifies user about native tracking SDK", async ({ page }) => {
    await page.goto("/jewellery/try-on?productId=201");

    await page.getByRole("button", { name: /Live AR/i }).click();
    await expect(page.getByText(/Live AR Camera Tracking/i)).toBeVisible();
    await page.getByRole("button", { name: /Got It/i }).click();
  });
});
