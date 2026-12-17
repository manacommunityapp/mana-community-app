import { test, expect } from "@playwright/test";
import {
  fakeCricketMatch,
  fakeGenericMatch,
  fakeRace,
  period,
  signInScorer,
  CRICKET_MATCH,
  GENERIC_MATCH,
  RACE_MATCH,
} from "../fixtures/scoring-server";

// The match addresses: each opens the screen for its sport.

test.beforeEach(async ({ page }) => {
  await signInScorer(page);
});

test.describe("match detail page", () => {
  test("a cricket match shows its teams and result", async ({ page }) => {
    await page.route(`**/api/tournament/match/${CRICKET_MATCH}/detail`, (route) =>
      route.fulfill({ json: {
        matchId: CRICKET_MATCH, roundName: "FINAL", matchNumber: 1, scheduledAt: "2026-12-01T10:00:00",
        status: "COMPLETED", teamA: { id: 1, name: "Lions", color: "#2563EB" },
        teamB: { id: 2, name: "Sharks", color: "#EA580C" }, scoreTeamA: "142/6", scoreTeamB: "139/8",
        winnerName: "Lions", winMargin: "3 runs", innings: [], topRunScorers: [], topWicketTakers: [],
      } }),
    );
    await page.goto(`/sports/match/${CRICKET_MATCH}`);

    await expect(page.getByText("Lions").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Sharks").first()).toBeVisible();
    await expect(page.getByText(/by 3 runs/).first()).toBeVisible();
  });

  test("a badminton match opens the point-scored scorecard", async ({ page }) => {
    await fakeGenericMatch(page, "BADMINTON", { status: "COMPLETED", periodsWonA: 2, periods: [period(1, 21, 17), period(2, 21, 19)] });
    await page.goto(`/sports/match/${GENERIC_MATCH}`);

    await expect(page.getByText("Falcons").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Otters").first()).toBeVisible();
    await expect(page.getByText("21", { exact: true }).first()).toBeVisible();
  });

  test("a race opens its results", async ({ page }) => {
    await fakeRace(page);
    await page.route(`**/api/tournament/match/generic/${RACE_MATCH}/state`, (route) =>
      route.fulfill({ json: { matchId: RACE_MATCH, sportType: "ATHLETICS", status: "COMPLETED", periods: [], recentEvents: [] } }),
    );
    await page.goto(`/sports/match/${RACE_MATCH}`);

    await expect(page.getByText("Divya").first()).toBeVisible({ timeout: 30_000 });
  });

  test("explains when the match cannot be found, and leads back to the schedule", async ({ page }) => {
    await page.route("**/api/tournament/match/404/detail", (route) =>
      route.fulfill({ status: 404, json: { message: "Match not found" } }),
    );
    await page.goto("/sports/match/404");

    await expect(page.getByText("Match details unavailable")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Back to Schedule" }).click();
    await expect(page).toHaveURL(/\/sports\/schedule/);
  });
});

test.describe("live and scoring addresses", () => {
  const PAGES = [
    { name: "cricket live", path: `/sports/match/${CRICKET_MATCH}/live`, shows: "Lions" },
    { name: "cricket scoring", path: `/sports/match/${CRICKET_MATCH}/score`, shows: "Lions vs Sharks" },
    { name: "badminton live", path: `/sports/match/generic/${GENERIC_MATCH}/live`, shows: "Falcons" },
    { name: "badminton scoring", path: `/sports/match/generic/${GENERIC_MATCH}/score`, shows: "End Set 1" },
    { name: "race results", path: `/sports/race/${RACE_MATCH}`, shows: "Divya" },
    { name: "race scoring", path: `/sports/race/${RACE_MATCH}/score`, shows: "Record Result" },
  ];

  for (const target of PAGES) {
    test(`${target.name} opens its screen`, async ({ page }) => {
      await fakeCricketMatch(page);
      await fakeGenericMatch(page, "BADMINTON");
      await fakeRace(page);
      await page.goto(target.path);

      await expect(page.locator("body")).toContainText(target.shows, { timeout: 30_000 });
      await expect(page.locator("body")).not.toContainText("Page Not Found");
    });
  }

  for (const path of ["/sports/match/abc", "/sports/match/abc/live", "/sports/match/abc/score"]) {
    test(`${path} says the match id is invalid`, async ({ page }) => {
      await page.goto(path);

      await expect(page.getByText("Invalid Match ID")).toBeVisible({ timeout: 30_000 });
    });
  }
});
