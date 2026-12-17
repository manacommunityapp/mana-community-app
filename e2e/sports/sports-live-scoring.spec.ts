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

// What spectators see: the live match centre for cricket and for point-scored sports, and race results.

test.beforeEach(async ({ page }) => {
  await signInScorer(page);
});

test.describe("live cricket", () => {
  const open = async (page: import("@playwright/test").Page) => {
    await page.goto(`/sports/match/${CRICKET_MATCH}/live`);
    return page.getByRole("dialog").first();
  };

  test("shows the teams, score, overs and run rate", async ({ page }) => {
    await fakeCricketMatch(page);
    const view = await open(page);

    await expect(view).toContainText("Lions", { timeout: 30_000 });
    await expect(view).toContainText("Sharks");
    await expect(view).toContainText("87/2");
    await expect(view).toContainText("9.3 ov");
    await expect(view).toContainText("9.16");
    await expect(view).toContainText("Yet to bat");
  });

  test("shows the batters and the bowler", async ({ page }) => {
    await fakeCricketMatch(page);
    const view = await open(page);

    await expect(view).toContainText("Asha", { timeout: 30_000 });
    await expect(view).toContainText("Arun");
    await expect(view).toContainText("Bela");
  });

  test("shows the new score after a refresh", async ({ page }) => {
    const { state } = await fakeCricketMatch(page);
    const view = await open(page);
    await expect(view).toContainText("87/2", { timeout: 30_000 });

    state.innings1.totalRuns = 93;
    // The app reuses an identical request for one second, so a quicker refresh would repeat the old answer.
    await page.waitForTimeout(1_200);
    await view.getByRole("button", { name: "Refresh live scorecard" }).click();

    await expect(view).toContainText("93/2");
  });

  test("shows that scoring is paused", async ({ page }) => {
    await fakeCricketMatch(page, { paused: true });
    const view = await open(page);

    await expect(view).toContainText("Paused", { timeout: 30_000 });
  });

  test("offers a retry when the score cannot be loaded", async ({ page }) => {
    await page.route(`**/api/tournament/match/${CRICKET_MATCH}/live`, (route) =>
      route.fulfill({ status: 404, json: { message: "Match not found" } }),
    );
    await page.goto(`/sports/match/${CRICKET_MATCH}/live`);

    await expect(page.getByText("Could not load live match data")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: /Retry/ })).toBeVisible();
  });
});

test.describe("live point-scored match", () => {
  test("badminton shows the current set's points", async ({ page }) => {
    await fakeGenericMatch(page, "BADMINTON", { scoreTeamA: 36, scoreTeamB: 30, currentPeriod: 2, periodsWonA: 1, periods: [period(1, 21, 17), period(2, 15, 13)] });
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/live`);

    await expect(page.getByText("Falcons").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Set 2").first()).toBeVisible();
    await expect(page.getByText("15", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("13", { exact: true }).first()).toBeVisible();
  });

  test("football shows the match total and what happened", async ({ page }) => {
    await fakeGenericMatch(page, "FOOTBALL", {
      scoreTeamA: 4, scoreTeamB: 2, periods: [period(1, 4, 2)],
      recentEvents: [{ id: 1, periodNumber: 1, teamId: 1, teamName: "Falcons", eventType: "GOAL", pointsAwarded: 1 }],
    });
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/live`);

    await expect(page.getByText("Otters").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("1st Half").first()).toBeVisible();
    await expect(page.getByText("4", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/goal/i).first()).toBeVisible();
  });

  test("says so when the match cannot be loaded", async ({ page }) => {
    await page.route(`**/api/tournament/match/generic/${GENERIC_MATCH}/state`, (route) =>
      route.fulfill({ status: 500, json: { message: "boom" } }),
    );
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/live`);

    await expect(page.getByRole("button", { name: /Retry/ })).toBeVisible({ timeout: 30_000 });
  });
});

test.describe("race results", () => {
  test("lists finishers with their times, and who did not finish", async ({ page }) => {
    await fakeRace(page);
    await page.goto(`/sports/race/${RACE_MATCH}`);

    await expect(page.getByText("Divya").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("12.480").first()).toBeVisible();
    await expect(page.getByText("Farid").first()).toBeVisible();
    await expect(page.getByText("DNF").first()).toBeVisible();
  });
});
