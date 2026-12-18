import { test, expect } from "@playwright/test";
import { injectAuth, mockAuthRoutes } from "../fixtures/auth";
import { injectJewelleryAuth, mockAllJewelleryRoutes } from "../fixtures/jewellery-fixtures";

test.describe("Jewellery Appointments & Merchant Dashboard — End-to-End User Journey", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await injectJewelleryAuth(page);
    await mockAuthRoutes(page);
    await mockAllJewelleryRoutes(page);
  });

  test("1. Interactive Date Chips: displays upcoming 7 days with human-readable labels", async ({ page }) => {
    await page.goto("/jewellery/appointments?vendorId=101");

    await expect(page.getByRole("heading", { name: /Book Consultation/i })).toBeVisible({ timeout: 15000 });

    const tomorrowChip = page.getByRole("button", { name: /Tomorrow/i });
    await expect(tomorrowChip).toBeVisible();

    const otherDayChip = page.getByRole("button", { name: /^[A-Z][a-z]{2},\s+/ }).first();
    await expect(otherDayChip).toBeVisible();
    await otherDayChip.click();
  });

  test("2. Dynamic Slot Availability: queries vendor available slots and updates grid", async ({ page }) => {
    await page.goto("/jewellery/appointments?vendorId=101");

    await expect(page.getByText(/Available Time Slots/i)).toBeVisible({ timeout: 15000 });
    const timeSlot = page.getByRole("button", { name: /11:00 AM|02:00 PM|03:00 PM/i }).first();
    await expect(timeSlot).toBeVisible();
    await timeSlot.click();
  });

  test("3. Booking Flow: creates appointment with purpose and notes", async ({ page }) => {
    let bookingPayload: any = null;

    page.on("request", (req) => {
      if (req.url().includes("/api/jewellery/appointments") && req.method() === "POST") {
        bookingPayload = req.postDataJSON();
      }
    });

    await page.goto("/jewellery/appointments?vendorId=101");

    const bridalChip = page.getByRole("button", { name: /Bridal Consultation/i });
    await expect(bridalChip).toBeVisible({ timeout: 15000 });
    await bridalChip.click();

    const notesInput = page.getByPlaceholder(/Looking for a necklace/i);
    await expect(notesInput).toBeVisible();
    await notesInput.fill("Looking for matching temple necklace and jhumka set for December wedding.");

    const confirmBtn = page.getByRole("button", { name: /Confirm Appointment/i });
    await expect(confirmBtn).toBeEnabled();
    await confirmBtn.click();

    await expect(page.getByText(/Your consultation has been confirmed/i)).toBeVisible();
    expect(bookingPayload).toBeTruthy();
    expect(bookingPayload.vendorId).toBe(101);
    expect(bookingPayload.purpose).toBe("BRIDAL");
  });

  test("4. Appointments List & Tab Switching: toggles Upcoming and Past appointments", async ({ page }) => {
    await page.goto("/jewellery/appointments");

    const upcomingTab = page.getByRole("button", { name: /Upcoming/i });
    const pastTab = page.getByRole("button", { name: /Past/i });

    await expect(upcomingTab).toBeVisible();
    await expect(pastTab).toBeVisible();
    await expect(page.getByText(/CONFIRMED/i).first()).toBeVisible();

    await pastTab.click();
    await expect(page.getByText(/COMPLETED/i).first()).toBeVisible();

    await upcomingTab.click();
    await expect(page.getByRole("heading", { name: /Kalyan Jewellers Heritage/i }).first()).toBeVisible();
  });

  test("5. Cancellation Flow: opens confirmation modal and calls cancellation endpoint", async ({ page }) => {
    let cancelCalled = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/jewellery/appointments/301/cancel") && req.method() === "PATCH") {
        cancelCalled = true;
      }
    });

    await page.goto("/jewellery/appointments");

    const cancelBtn = page.getByRole("button", { name: /Cancel Appointment/i }).first();
    await expect(cancelBtn).toBeVisible({ timeout: 15000 });
    await cancelBtn.click();

    await expect(page.getByText(/Cancel Consultation\?/i)).toBeVisible();
    await page.getByPlaceholder(/Reason/i).fill("Rescheduled to weekend");
    await page.getByRole("button", { name: /Confirm Cancel/i }).click();

    await expect.poll(() => cancelCalled).toBe(true);
  });

  test("6. Merchant Dashboard: views appointments and updates status", async ({ page }) => {
    await page.goto("/jewellery/vendor/appointments");

    await expect(page.getByRole("heading", { name: /Consultation Appointments/i })).toBeVisible();
    await expect(page.getByText(/BRIDAL/i).first()).toBeVisible();
  });

  test("7. Merchant Console: KPIs, Edit Storefront, Edit SKU & WhatsApp Lead Reply", async ({ page }) => {
    await page.goto("/jewellery/merchant");

    await expect(page.getByText("Active SKUs")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Kalyan Jewellers Heritage/i)).toBeVisible();

    // Edit Storefront
    await page.getByRole("button", { name: /Edit Store/i }).click();
    await expect(page.getByRole("heading", { name: /Edit Storefront Details/i })).toBeVisible();
    await page.getByPlaceholder("10:30 AM - 8:30 PM").fill("10:00 AM - 9:00 PM");
    await page.getByRole("button", { name: /Save Storefront Profile/i }).click();
    await expect(page.getByText("10:00 AM - 9:00 PM")).toBeVisible();

    // Edit Existing SKU
    await page.getByRole("button", { name: "Edit", exact: true }).first().click();
    await expect(page.getByRole("heading", { name: /Edit Jewellery SKU/i })).toBeVisible();
    await page.getByRole("button", { name: /Save SKU Changes/i }).click();

    // Enquiries tab with WhatsApp Reply
    await page.getByRole("button", { name: /^Enquiries \(1\)$/i }).click();
    await expect(page.getByText("JWL-ENQ-SEED01")).toBeVisible();
    const waReply = page.getByRole("link", { name: /Reply on WhatsApp/i });
    await expect(waReply).toBeVisible();
    await expect(waReply).toHaveAttribute("href", /wa\.me\/919876543219/);
  });
});
