import { test, expect } from "@playwright/test";
import { injectAuth, mockAuthRoutes, mockSportsDashboardRoutes } from "../fixtures/auth";

const FORBIDDEN_INITIAL_CHUNKS = [
  "vendor-grapes",
  "AppFlowChatbot",
  "AdminHub",
  "LedgerFinance",
  "SportsAdmin",
  "HealthPortal",
  "CategoricalChart",
];

test.describe("Browser Performance & Code-Splitting Budgets", () => {
  test("initial load meets paint timing, layout shift, and lazy-isolation budgets", async ({ page }) => {
    const pageErrors: string[] = [];
    const requestedJsUrls: string[] = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      const url = res.url();
      if (res.status() < 400 && /\.js(\?|$)/.test(url)) {
        requestedJsUrls.push(url);
      }
    });

    await injectAuth(page);
    await mockAuthRoutes(page);
    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/api/auth/") || url.includes("/api/users/") || url.includes("/api/profile")) {
        return route.fallback();
      }
      await route.fulfill({ status: 200, json: [] });
    });

    await page.addInitScript(() => {
      (window as unknown as { __cls?: number }).__cls = 0;
      try {
        const obs = new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
            if (!entry.hadRecentInput && typeof entry.value === "number") {
              (window as unknown as { __cls: number }).__cls += entry.value;
            }
          }
        });
        obs.observe({ type: "layout-shift", buffered: true });
      } catch {
        // Layout shift observer unsupported
      }
    });

    await page.goto("/login", { waitUntil: "load" });
    await page.waitForTimeout(400);

    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const fcpEntry = performance.getEntriesByName("first-contentful-paint")[0];
      const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];

      const jsResources = resources.filter((r) => /\.js(\?|$)/.test(r.name));
      const cssResources = resources.filter((r) => /\.css(\?|$)/.test(r.name));

      return {
        domContentLoadedMs: nav ? nav.domContentLoadedEventEnd - nav.startTime : 0,
        loadEventMs: nav ? nav.loadEventEnd - nav.startTime : 0,
        fcpMs: fcpEntry ? fcpEntry.startTime : 0,
        cls: (window as unknown as { __cls?: number }).__cls ?? 0,
        jsCount: jsResources.length,
        jsDecodedKb: jsResources.reduce((acc, r) => acc + (r.decodedBodySize || r.transferSize || 0), 0) / 1000,
        cssDecodedKb: cssResources.reduce((acc, r) => acc + (r.decodedBodySize || r.transferSize || 0), 0) / 1000,
      };
    });

    expect(pageErrors).toEqual([]);
    expect(metrics.domContentLoadedMs).toBeLessThan(3500);
    expect(metrics.loadEventMs).toBeLessThan(6000);
    if (metrics.fcpMs > 0) {
      expect(metrics.fcpMs).toBeLessThan(3500);
    }
    expect(metrics.cls).toBeLessThanOrEqual(0.1);

    for (const forbidden of FORBIDDEN_INITIAL_CHUNKS) {
      expect(requestedJsUrls.some((u) => u.includes(forbidden))).toBe(false);
    }

    if (process.env.E2E_USE_PREVIEW === "1" || process.env.CI) {
      expect(metrics.jsDecodedKb).toBeLessThan(1500);
      expect(metrics.cssDecodedKb).toBeLessThan(900);
    }
  });

  test("navigating to lazy routes loads chunks cleanly without runtime errors", async ({ page }) => {
    const pageErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 400 && /\/assets\/.*\.(js|css)/.test(res.url())) {
        failedAssets.push(`${res.status()} ${res.url()}`);
      }
    });

    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockSportsDashboardRoutes(page);
    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/api/auth/") || url.includes("/api/users/") || url.includes("/api/sports") || url.includes("/api/tournaments")) {
        return route.fallback();
      }
      await route.fulfill({ status: 200, json: [] });
    });

    await page.goto("/sports", { waitUntil: "domcontentloaded" });
    await expect(page.locator("#root")).not.toBeEmpty();
    await page.waitForTimeout(500);

    expect(failedAssets).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
