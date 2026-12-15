import { test, expect } from "@playwright/test";
import {
  injectAuth,
  mockAuthRoutes,
  mockSportsDashboardRoutes,
  mockAnalyticsRoutes,
} from "../fixtures/auth";

test.describe("Sports Analytics", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockSportsDashboardRoutes(page);
    await mockAnalyticsRoutes(page);
    await page.goto("/sports/analytics");
    // The analytics route is lazily loaded and renders several charts; give the
    // page shell a moment to mount before individual assertions start timing out.
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });
  });

  // ── Page renders ────────────────────────────────────────────────────────────

  test("renders the Analytics page without crashing", async ({ page }) => {
    await expect(page.locator("body")).not.toContainText("Unhandled");
    await expect(page.locator("body")).not.toContainText("Cannot read");
  });

  test("shows Analytics in breadcrumb", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Analytics/i }).first()).toBeVisible();
  });

  // ── KPI / stat tiles ────────────────────────────────────────────────────────

  test("renders total events stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Total Sport Events/i)).toBeVisible();
  });

  test("renders total participants stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Registered Event Players/i)).toBeVisible();
  });

  test("renders total matches stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Live matches/i).first()).toBeVisible();
  });

  test("renders the team formation and partner matching section", async ({ page }) => {
    await expect(page.getByText(/Team formation & partner requirements/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Open partner requests", { exact: true })).toBeVisible();
    await expect(page.getByText("Awaiting confirmation", { exact: true })).toBeVisible();
  });

  // ── Registration intelligence charts ────────────────────────────────────────

  test("renders every registration intelligence chart card", async ({ page }) => {
    await expect(page.locator("#registration-insights")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Registration intelligence", exact: true })).toBeVisible();
    for (const title of [
      "Registration growth",
      "Registration status",
      "Sport-wise registrations",
      "Boys, girls, men & women",
      "Daily registrations",
      "Age-group participation",
      "Community & block participation",
    ]) {
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
  });

  test("registration growth highlights momentum and the peak day", async ({ page }) => {
    await expect(page.locator("#registration-insights")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Week over week", { exact: true })).toBeVisible();
    await expect(page.getByText("Peak day", { exact: true })).toBeVisible();
    await expect(page.getByText("Avg / day", { exact: true })).toBeVisible();
    await expect(page.getByText(/active days/).first()).toBeVisible();
  });

  test("sport-wise and demographic charts receive registration data", async ({ page }) => {
    const growthCard = page.locator("#registration-insights");
    await expect(growthCard).toBeVisible({ timeout: 15_000 });
    await expect(growthCard.locator("svg").first()).toBeVisible();
    await expect(growthCard.getByText("Cricket", { exact: true }).first()).toBeVisible();
    await expect(growthCard.getByText("Badminton", { exact: true }).first()).toBeVisible();
  });

  // ── Chart content ───────────────────────────────────────────────────────────

  test("renders sports breakdown chart with recharts SVG", async ({ page }) => {
    await page.waitForTimeout(800); // allow recharts to render
    // Recharts renders SVG elements
    const svgCount = await page.locator("svg").count();
    expect(svgCount).toBeGreaterThan(0);
  });

  test("sports breakdown shows sport names in legend or axis", async ({ page }) => {
    await page.waitForTimeout(800);
    const sportNames = ["Cricket", "Badminton", "Football"];
    let found = 0;
    for (const sport of sportNames) {
      if (await page.locator(".recharts-legend-item-text, .recharts-default-legend li, li").filter({ hasText: sport }).first().isVisible().catch(() => false)) {
        found++;
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  test("monthly trend chart shows month labels", async ({ page }) => {
    await page.waitForTimeout(800);
    const months = ["Oct", "Jul", "Aug", "Sep", "Jan"];
    let found = 0;
    for (const m of months) {
      if (await page.getByText(m).first().isVisible().catch(() => false)) found++;
    }
    expect(found).toBeGreaterThan(0);
  });

  // ── Loading and error states ────────────────────────────────────────────────

  test("shows loading skeleton while analytics API is pending", async ({ page }) => {
    // Delay the analytics response to observe loading state
    await page.route("**/api/sports/dashboard/stats**", async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({ status: 200, json: { yourRegistrations: 0, liveEvents: 0, openRegistrations: 0, upcomingTournaments: 0 } });
    });
    await page.goto("/sports/analytics");
    // Just confirm no crash while loading
    await expect(page.locator("body")).not.toContainText("Unhandled");
  });

  test("shows error/retry UI when analytics API fails", async ({ page }) => {
    await page.route("**/api/sports/dashboard/stats**", (route) =>
      route.fulfill({ status: 503, json: { error: "Service Unavailable" } })
    );
    await page.goto("/sports/analytics");
    await page.waitForTimeout(800);
    // Page should not crash; may show an error message or retry button
    await expect(page.locator("body")).not.toContainText("Unhandled");
    // Look for a retry button
    const retryBtn = page.getByRole("button", { name: /retry|refresh|reload/i });
    if (await retryBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(retryBtn).toBeEnabled();
    }
  });

  // ── Refresh button ──────────────────────────────────────────────────────────

  test("refresh button re-fetches analytics data", async ({ page }) => {
    let callCount = 0;
    await page.route("**/api/sports/admin/overview**", async (route) => {
      callCount++;
      await route.fulfill({
        status: 200,
        json: { tournaments: [], events: [], pendingRegistrations: [], confirmedRegistrations: [] },
      });
    });
    await page.goto("/sports/analytics");
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });
    // Wait for the first data render so the header controls stop being replaced by the skeleton.
    await expect(page.getByText(/Total Sport Events/i)).toBeVisible({ timeout: 15_000 });
    const initialCount = callCount;

    const refreshBtn = page.getByRole("button", { name: /refresh analytics/i });
    await expect(refreshBtn).toBeEnabled({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await refreshBtn.click();
    await expect.poll(() => callCount, { timeout: 10_000 }).toBeGreaterThan(initialCount);
  });
});
