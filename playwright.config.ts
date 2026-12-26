import { defineConfig, devices } from "@playwright/test";

const usePreview = process.env.E2E_USE_PREVIEW === "1" || !!process.env.CI;
// E2E_PORT runs the tests on a port of their own, for when something else already has the usual one.
const port = Number(process.env.E2E_PORT) || (usePreview ? 4173 : 5173);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  testIgnore: [
    "**/live/**",
    ...(process.env.E2E_SKIP_CONTRACTS === "1" ? ["**/contracts/**"] : []),
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: [["html", { outputFolder: "playwright-report" }], ["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    ...(process.env.E2E_CROSS_BROWSER === "1"
      ? [
          {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] },
          },
          {
            name: "webkit",
            use: { ...devices["Desktop Safari"] },
          },
        ]
      : []),
  ],
  webServer: {
    command: usePreview
      ? `npx vite preview --port ${port} --strictPort --host localhost`
      : `npm run dev -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !usePreview && !process.env.CI && !process.env.E2E_PORT,
    timeout: 120_000,
  },
});
