import { defineConfig, devices } from "@playwright/test";

// Sports journeys against a real, deployed test server. Run them with `npm run test:e2e:live`,
// which asks for the sign-in. The faked-server tests use playwright.config.ts.

const baseURL = process.env.E2E_LIVE_URL ?? "";

// These tests change auction data, so only places that are clearly for testing are accepted.
const host = baseURL ? new URL(baseURL).hostname : "";
if (!/^(localhost|127\.0\.0\.1|(dev|staging)\..+)$/i.test(host)) {
  throw new Error(`E2E_LIVE_URL must be localhost, dev.* or staging.* (got "${baseURL}")`);
}

export default defineConfig({
  testDir: "./e2e/live",
  workers: 1,
  timeout: 300_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report-live", open: "never" }]],
  outputDir: "test-results-live",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
    screenshot: "only-on-failure",
    // No trace or video: they would keep the typed password on disk.
  },
});
