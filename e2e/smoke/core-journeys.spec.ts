import { test, expect, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, mockProfileRoutes, mockSportsDashboardRoutes } from "../fixtures/auth";

async function mockFallbackApis(page: Page) {
  await page.route("**/api/**", async (route) => {
    const url = route.request().url();
    if (
      url.includes("/api/auth/") ||
      url.includes("/api/users/") ||
      url.includes("/api/profile") ||
      url.includes("/api/sports") ||
      url.includes("/api/tournaments")
    ) {
      return route.fallback();
    }
    if (url.includes("/api/communities") && route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        json: [{ id: 1, name: "Le Community", code: "LE01", city: "Hyderabad", active: true }],
      });
      return;
    }
    if (url.includes("/api/education/institutions") && route.request().method() === "GET") {
      await route.fulfill({
        status: 200,
        json: [{ id: 1, communityId: 1, name: "Mana High School", code: "MHS", institutionType: "SCHOOL", status: "VERIFIED" }],
      });
      return;
    }
    await route.fulfill({ status: 200, json: [] });
  });
}

test.describe("Core Frontend Business Journeys (Code-Split Lazy Routes)", () => {
  test("login route renders interactive sign-in experience without runtime errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.getByRole("button").first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("authenticated user can load Community Feed route", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockFallbackApis(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.locator("body")).not.toContainText("Cannot read");
    expect(errors).toEqual([]);
  });

  test("authenticated user can load Profile Dashboard lazy route", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockProfileRoutes(page);
    await mockFallbackApis(page);

    await page.goto("/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Arjun Sharma").first()).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("authenticated user can load Sports Portal lazy route", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockSportsDashboardRoutes(page);
    await mockFallbackApis(page);

    await page.goto("/sports", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Leagues, teams, schedules").first()).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test("authenticated admin can load Education Hub lazy route", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockFallbackApis(page);

    await page.goto("/education", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.locator("body")).not.toContainText("Something went wrong");
    expect(errors).toEqual([]);
  });

  test("authenticated admin can load Admin Hub lazy route", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockFallbackApis(page);

    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.locator("body")).not.toContainText("Something went wrong");
    expect(errors).toEqual([]);
  });
});
