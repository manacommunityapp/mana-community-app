import { defineConfig, devices } from "@playwright/test";

const usePreview = process.env.E2E_USE_PREVIEW === "1" || !!process.env.CI;
const baseURL = usePreview ? "http://localhost:4173" : "http://localhost:5173";

export default defineConfig({
  testDir: "./e2e",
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
  ],
  webServer: {
    command: usePreview
      ? "npx vite preview --port 4173 --strictPort --host localhost"
      : "npm run dev",
    url: baseURL,
    reuseExistingServer: !usePreview && !process.env.CI,
    timeout: 120_000,
  },
});
