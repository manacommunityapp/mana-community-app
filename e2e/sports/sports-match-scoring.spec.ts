import { test, expect, type Page } from "@playwright/test";
import {
  fakeCricketMatch,
  fakeGenericMatch,
  period,
  signInScorer,
  CRICKET_MATCH,
  GENERIC_MATCH,
} from "../fixtures/scoring-server";

// The scorer's controls for cricket and badminton, and what spectators then see.
// Refused balls, pausing and the second innings are in sports-cricket-scoring.spec.ts.

async function openCricketScorer(page: Page) {
  await signInScorer(page);
  const match = await fakeCricketMatch(page);
  await page.goto(`/sports/match/${CRICKET_MATCH}/score`);
  await expect(page.getByLabel("Select Striker")).toHaveValue("10", { timeout: 30_000 });
  return match;
}

const runs = (page: Page, n: number) =>
  page.getByRole("button", { name: `Record ${n} run${n === 1 ? "" : "s"}`, exact: true });

test.describe("cricket scorer", () => {
  test("opens with the batters and bowler the match has", async ({ page }) => {
    await openCricketScorer(page);

    await expect(page.getByLabel("Select Non-Striker")).toHaveValue("11");
    await expect(page.getByLabel("Select Bowler")).toHaveValue("20");
    await expect(page.locator("body")).toContainText("87/2");
  });

  test("sends a four and a six as boundaries", async ({ page }) => {
    const { sent } = await openCricketScorer(page);

    await runs(page, 4).click();
    await expect.poll(() => sent.balls.length).toBe(1);
    expect(sent.balls[0]).toMatchObject({ runsScored: 4, isBoundary: true, batsmanId: 10, bowlerId: 20 });

    await expect(runs(page, 6)).toBeEnabled();
    await runs(page, 6).click();
    await expect.poll(() => sent.balls.length).toBe(2);
    expect(sent.balls[1]).toMatchObject({ runsScored: 6, isSix: true });
  });

  test("sends a wide with its penalty run", async ({ page }) => {
    const { sent } = await openCricketScorer(page);

    await page.getByRole("button", { name: /Wide \+1/i }).click();
    await page.getByRole("button", { name: /^Save \(\+1 Team\)/ }).click();

    await expect.poll(() => sent.balls.length).toBe(1);
    expect(sent.balls[0]).toMatchObject({ extrasType: "WIDE", extrasRuns: 1 });
  });

  test("sends a bowled wicket for the striker", async ({ page }) => {
    const { sent } = await openCricketScorer(page);

    await page.getByRole("button", { name: /Wicket/i }).first().click();
    await page.getByRole("button", { name: "Bowled", exact: true }).click();
    await page.getByRole("button", { name: "Confirm Wicket" }).click();

    await expect.poll(() => sent.balls.length).toBe(1);
    expect(sent.balls[0]).toMatchObject({ isWicket: true, dismissalType: "BOWLED" });
  });

  test("undoes the last ball", async ({ page }) => {
    const { sent } = await openCricketScorer(page);

    await page.getByRole("button", { name: "Undo", exact: true }).first().click();

    await expect.poll(() => sent.undos.length).toBe(1);
    expect(sent.undos[0]).toContain("inningsNumber=1");
    expect(sent.undos[0]).toContain("fencingToken=3");
  });

  test("swaps the batters' ends", async ({ page }) => {
    await openCricketScorer(page);

    await page.getByTitle("Swap striker & non-striker").click();

    await expect(page.getByLabel("Select Striker")).toHaveValue("11");
    await expect(page.getByLabel("Select Non-Striker")).toHaveValue("10");
  });
});

test.describe("badminton scorer", () => {
  test("shows both players and the set, then records a point and undoes it", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "BADMINTON", {
      scoreTeamA: 15, scoreTeamB: 12, periods: [period(1, 15, 12)],
    });
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);
    await expect(page.getByRole("button", { name: "End Set 1", exact: true })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("body")).toContainText("Falcons");
    await expect(page.locator("body")).toContainText("Otters");

    await page.getByRole("button", { name: /^Point\s*\+1$/ }).first().click();
    await expect.poll(() => sent.scores.length).toBe(1);
    expect(sent.scores[0]).toMatchObject({ teamId: 1, eventType: "POINT", pointsAwarded: 1 });

    const undo = page.getByRole("button", { name: "Undo", exact: true });
    await expect(undo).toBeEnabled();
    await undo.click();
    await expect.poll(() => sent.undos.length).toBe(1);
  });
});
