import { test, expect, type Page } from "@playwright/test";
import { injectAuth, mockAuthRoutes, MOCK_USER_WITH_PROFILE } from "../fixtures/auth";

// Every screen in the sports section opens without crashing, even when the server has no data.
// This is the safety net for screens that have no test of their own.

const ROUTES = [
  "", "my-sports", "tournaments", "my-teams", "badges", "feed", "find-players", "messages", "insurance",
  "my-auctions", "team-register/1", "register", "register/evt-uuid-cricket-open", "register-tournament/1",
  "schedule", "schedule/1", "trainers", "venues", "venues/1", "auction", "auction/1", "admin", "analytics",
  "match/1", "match/1/live", "match/1/score", "match/generic/1/live", "match/generic/1/score",
  "leaderboard", "leaderboard/1", "race/1", "race/1/score", "match/1/stream", "match/1/stream/manage",
  "challenge", "challenges", "rankings", "fan-picks", "fan-zone",
];

/** Some screens are for super admins only, so the whole walk is done as one. */
const SUPER_ADMIN = {
  ...MOCK_USER_WITH_PROFILE,
  role: "SUPER_ADMIN",
  roles: ["SUPER_ADMIN"],
  enabledModules: ["SPORTS"],
};

async function signIn(page: Page, user: typeof SUPER_ADMIN) {
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), user);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: "mock", user } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: user }));
  // The fan screens read a profile with lists in it, so an empty array is not a stand-in.
  await page.route("**/api/sports/fan-picks/me", (route) =>
    route.fulfill({ json: { rank: 0, totalFans: 0, totalPoints: 0, totalPicks: 0, correctPicks: 0, accuracyPct: 0, currentStreak: 0, bestStreak: 0, powerPicksUsedThisWeek: 0, powerPicksRemainingThisWeek: 3, powerPicksWon: 0, badges: [], recentPicks: [] } }),
  );
  // Like the server: asking for one record that does not exist is "not found", not an empty list.
  await page.route(/\/api\/.*\/\d+(\/[a-z-]+)*(\?.*)?$/, (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 404, json: { message: "Not found" } }) : route.fallback(),
  );
}

test.describe("every sports screen opens", () => {
  // A screen is built the first time the dev server is asked for it, which can take a while.
  test.setTimeout(120_000);
  for (const route of ROUTES) {
    test(`/sports/${route}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      // What a crashed screen logs, so the failure says why.
      const logged: string[] = [];
      page.on("console", (entry) => {
        if (entry.type() === "error" && /TypeError|ReferenceError|Cannot read|is not a function|RangeError/.test(entry.text())) logged.push(entry.text().slice(0, 300));
      });
      await signIn(page, SUPER_ADMIN);
      await page.goto(`/sports/${route}`);
      await page.waitForLoadState("networkidle");

      // Still signed in, on a sports address, with something on screen and no error screen.
      expect(new URL(page.url()).pathname).toMatch(/^\/sports/);
      await expect(page.locator("body")).toContainText(/\S/);
      const crashed = await page.getByText(/something went wrong|unexpected error|failed to load this page/i).count();
      expect(crashed, `the screen crashed: ${logged[0] ?? "no error was logged"}`).toBe(0);
      expect(errors).toEqual([]);
    });
  }
});

test.describe("screens for super admins stay closed to residents", () => {
  const RESIDENT = {
    ...MOCK_USER_WITH_PROFILE,
    role: "RESIDENT",
    roles: ["RESIDENT"],
    enabledModules: ["SPORTS"],
    permissions: ["View Sports Menu", "View Sports Main"],
  };

  for (const route of ["badges", "find-players", "messages", "insurance", "trainers", "admin"]) {
    test(`/sports/${route}`, async ({ page }) => {
      await signIn(page, RESIDENT);
      await page.goto(`/sports/${route}`);
      await page.waitForLoadState("networkidle");
      await expect.poll(async () => new URL(page.url()).pathname !== `/sports/${route}` || (await page.getByText(/access denied|not authorized|permission|not have access/i).count()) > 0).toBe(true);
    });
  }
});
