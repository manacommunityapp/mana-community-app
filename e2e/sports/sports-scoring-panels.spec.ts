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

// The three scoring screens as they open: what they show, and leaving them.
// Sending points is covered by sports-scoring-by-sport.spec.ts and the cricket specs.

test.beforeEach(async ({ page }) => {
  await signInScorer(page);
});

test.describe("cricket scoring screen", () => {
  test("shows the score and the last balls of the over", async ({ page }) => {
    await fakeCricketMatch(page);
    await page.goto(`/sports/match/${CRICKET_MATCH}/score`);

    await expect(page.locator("body")).toContainText("Lions vs Sharks", { timeout: 30_000 });
    await expect(page.locator("body")).toContainText("87/2");
    await expect(page.locator("body")).toContainText("9.3 / 20 ov");
    for (const n of [0, 1, 2, 3, 4, 6]) {
      await expect(page.getByRole("button", { name: `Record ${n} run${n === 1 ? "" : "s"}`, exact: true })).toBeVisible();
    }
  });

  test("closes back to the schedule", async ({ page }) => {
    await fakeCricketMatch(page);
    await page.goto(`/sports/match/${CRICKET_MATCH}/score`);

    await page.getByRole("button", { name: "Close live scorer" }).click({ timeout: 30_000 });
    await page.getByRole("button", { name: "Close Scorer" }).click();

    await expect(page).toHaveURL(/\/sports\/schedule/);
  });
});

test.describe("point scoring screen", () => {
  test("shows both sides, the period and what has happened", async ({ page }) => {
    await fakeGenericMatch(page, "BASKETBALL", {
      scoreTeamA: 21, scoreTeamB: 18, periods: [period(1, 21, 18)],
      recentEvents: [{ id: 1, periodNumber: 1, teamId: 1, teamName: "Falcons", eventType: "THREE_POINTER", pointsAwarded: 3 }],
    });
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);

    await expect(page.getByRole("button", { name: "End Q1", exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("body")).toContainText("Falcons");
    await expect(page.locator("body")).toContainText("Otters");
    await expect(page.locator("body")).toContainText("21-18");
    await expect(page.getByText("Recent Events")).toBeVisible();
    await expect(page.getByText("No events yet")).toHaveCount(0);
  });

  test("offers no scoring once the match is completed", async ({ page }) => {
    await fakeGenericMatch(page, "FOOTBALL", { status: "COMPLETED" });
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);

    await expect(page.getByText("Match Completed").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: /^Goal/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Undo", exact: true })).toHaveCount(0);
  });

  test("says so when the match cannot be loaded", async ({ page }) => {
    await page.route(`**/api/tournament/match/generic/${GENERIC_MATCH}/state`, (route) =>
      route.fulfill({ status: 500, json: { message: "boom" } }),
    );
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);

    await expect(page.getByText("Failed to load match state")).toBeVisible({ timeout: 30_000 });
  });
});

test.describe("race scoring screen", () => {
  test("lists the recorded results", async ({ page }) => {
    await fakeRace(page);
    await page.goto(`/sports/race/${RACE_MATCH}/score`);

    await expect(page.getByText("Results (2)")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Divya", { exact: true })).toBeVisible();
    await expect(page.getByText("12.480")).toBeVisible();
    await expect(page.getByText("DNF").first()).toBeVisible();
  });

  test("asks the server to work out the ranks again", async ({ page }) => {
    const { sent } = await fakeRace(page);
    await page.goto(`/sports/race/${RACE_MATCH}/score`);

    await page.getByRole("button", { name: /Recalculate/ }).click({ timeout: 30_000 });

    await expect.poll(() => sent.recalculations).toBe(1);
  });

  test("records a finisher's time", async ({ page }) => {
    const { sent } = await fakeRace(page);
    await page.goto(`/sports/race/${RACE_MATCH}/score`);

    await page.getByLabel("Select athlete").selectOption({ label: "Divya · Falcons" }, { timeout: 30_000 });
    await page.getByPlaceholder("Sec").fill("12");
    await page.getByPlaceholder("Ms").fill("480");
    await page.getByRole("button", { name: "Record Result" }).click();

    await expect.poll(() => sent.results.length).toBe(1);
    expect(sent.results[0]).toMatchObject({
      matchId: RACE_MATCH, playerId: 31, teamId: 1, finishTimeMillis: 12480, formattedTime: "12.480", raceStatus: "FINISHED",
    });
  });

  test("records an entrant who has no player record by their team", async ({ page }) => {
    const { sent } = await fakeRace(page);
    await page.goto(`/sports/race/${RACE_MATCH}/score`);

    await page.getByLabel("Select athlete").selectOption({ label: "Otters" }, { timeout: 30_000 });
    await page.getByRole("button", { name: "DNF", exact: true }).click();
    await page.getByRole("button", { name: "Record Result" }).click();

    await expect.poll(() => sent.results.length).toBe(1);
    expect(sent.results[0]).toMatchObject({ teamId: 2, raceStatus: "DNF" });
    expect(sent.results[0]).not.toHaveProperty("playerId");
  });

  test("says when no one is entered", async ({ page }) => {
    await fakeRace(page);
    await page.route(`**/api/tournament/match/race/${RACE_MATCH}/athletes`, (route) => route.fulfill({ json: [] }));
    await page.goto(`/sports/race/${RACE_MATCH}/score`);

    await expect(page.getByText("No one is entered in this race yet.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("button", { name: "Record Result" })).toBeDisabled();
  });
});
