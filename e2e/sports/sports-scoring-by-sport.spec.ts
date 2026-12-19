import { test, expect, type Page } from "@playwright/test";
import { fakeGenericMatch, period, signInScorer, GENERIC_MATCH } from "../fixtures/scoring-server";

// Every sport scored point by point: its buttons, its period names, and what each tap sends.
// The expected values are written out here on purpose, so a change to the app's table shows up.

type Sport = {
  code: string;
  period: string;
  /** Every button offered for one side, as [label, points]. */
  buttons: [string, number][];
  /** The button tapped, and what it must send. */
  tap: [label: string, eventType: string, points: number];
  /** Sports with a running clock let the scorer add the match minute. */
  clock?: boolean;
};

const SPORTS: Sport[] = [
  { code: "BADMINTON", period: "Set 1", tap: ["Ace", "ACE", 1], buttons: [["Point", 1], ["Ace", 1], ["Service Error", 1]] },
  { code: "TABLE_TENNIS", period: "Set 1", tap: ["Point", "POINT", 1], buttons: [["Point", 1], ["Ace", 1], ["Service Error", 1]] },
  { code: "TENNIS", period: "Set 1", tap: ["Double Fault", "DOUBLE_FAULT", 1], buttons: [["Point", 1], ["Ace", 1], ["Double Fault", 1]] },
  { code: "PICKLEBALL", period: "Set 1", tap: ["Fault", "SERVICE_ERROR", 1], buttons: [["Point", 1], ["Ace", 1], ["Fault", 1]] },
  { code: "SQUASH", period: "Set 1", tap: ["Let", "LET", 0], buttons: [["Point", 1], ["Stroke", 1], ["Let", 0], ["Fault", 1]] },
  { code: "VOLLEYBALL", period: "Set 1", tap: ["Block", "BLOCK", 1], buttons: [["Point", 1], ["Ace", 1], ["Kill", 1], ["Block", 1], ["Service Error", 1]] },
  { code: "FOOTBALL", period: "1st Half", clock: true, tap: ["Goal", "GOAL", 1], buttons: [["Goal", 1], ["Yellow Card", 0], ["Red Card", 0], ["Substitution", 0], ["Penalty Goal", 1], ["Own Goal", 1]] },
  { code: "SOCCER", period: "1st Half", clock: true, tap: ["Yellow Card", "YELLOW_CARD", 0], buttons: [["Goal", 1], ["Penalty Goal", 1], ["Own Goal", 1]] },
  { code: "BASKETBALL", period: "Q1", clock: true, tap: ["3-Pointer", "THREE_POINTER", 3], buttons: [["3-Pointer", 3], ["2-Pointer", 2], ["Free Throw", 1], ["Foul", 0], ["Timeout", 0]] },
  { code: "KABADDI", period: "1st Half", clock: true, tap: ["Super Tackle", "SUPER_TACKLE", 2], buttons: [["Raid Point", 1], ["Tackle Point", 1], ["Bonus Point", 1], ["Super Tackle", 2], ["All Out", 2]] },
  { code: "FOOSBALL", period: "Game 1", tap: ["Own Goal", "OWN_GOAL", 1], buttons: [["Goal", 1], ["Own Goal", 1]] },
  { code: "CHESS", period: "Game 1", tap: ["Win (+1)", "WIN", 1], buttons: [["Win (+1)", 1], ["Draw (+0.5)", 1], ["Illegal Move", 0]] },
  { code: "POOL", period: "Frame 1", tap: ["Ball Potted", "POT", 1], buttons: [["Ball Potted", 1], ["Foul", 0]] },
  { code: "DART", period: "Leg 1", tap: ["Bullseye (+50)", "BULLSEYE", 50], buttons: [["Single (+1)", 1], ["Double (+2)", 2], ["Triple (+3)", 3], ["Bullseye (+50)", 50]] },
  { code: "BOWLING", period: "Game 1", tap: ["Strike (+10)", "STRIKE", 10], buttons: [["Strike (+10)", 10], ["Spare (+10)", 10], ["Pin (+1)", 1]] },
  { code: "TUG_OF_WAR", period: "Round 1", tap: ["Round Won", "ROUND_WON", 1], buttons: [["Round Won", 1]] },
  // A sport with no buttons of its own gets the general set.
  { code: "THROW_AND_CATCH", period: "Period 1", tap: ["+2 Points", "POINT_2", 2], buttons: [["Point (+1)", 1], ["+2 Points", 2], ["+3 Points", 3], ["Foul / Error", 0]] },
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A scoring button. Both sides have one, team A's first. */
const scoring = (page: Page, label: string, points: number) =>
  page.getByRole("button", { name: new RegExp(`^${escape(label)}${points > 0 ? `\\s*\\+${points}` : ""}$`) });

async function openPanel(page: Page) {
  await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);
  await expect(page.getByRole("button", { name: "Undo", exact: true })).toBeVisible({ timeout: 30_000 });
}

test.describe("scoring each sport", () => {
  for (const sport of SPORTS) {
    test(`${sport.code}: sends the point for the right side, undoes it and ends the ${sport.period}`, async ({ page }) => {
      await signInScorer(page);
      const { sent } = await fakeGenericMatch(page, sport.code);
      await openPanel(page);

      for (const [label, points] of sport.buttons) {
        await expect(scoring(page, label, points)).toHaveCount(2);
      }

      const minute = page.getByPlaceholder("e.g. 45");
      await expect(minute).toHaveCount(sport.clock ? 1 : 0);
      if (sport.clock) await minute.fill("12");

      const [label, eventType, points] = sport.tap;
      await scoring(page, label, points).nth(1).click();
      await expect.poll(() => sent.scores.length).toBe(1);
      expect(sent.scores[0]).toMatchObject({
        matchId: GENERIC_MATCH, teamId: 2, eventType, pointsAwarded: points, periodNumber: 1,
        expectedVersion: 1, fencingToken: 3,
      });
      expect(sent.scores[0].matchMinute).toBe(sport.clock ? 12 : undefined);

      const undo = page.getByRole("button", { name: "Undo", exact: true });
      await expect(undo).toBeEnabled();
      await undo.click();
      await expect.poll(() => sent.undos).toEqual(["?expectedVersion=2&fencingToken=3"]);

      const end = page.getByRole("button", { name: `End ${sport.period}`, exact: true });
      await expect(end).toBeEnabled();
      await end.click();
      await expect.poll(() => sent.completedPeriods).toEqual(["period/1?expectedVersion=3&fencingToken=3"]);
    });
  }
});

test.describe("carrom", () => {
  test("stroke by stroke: a queen is worth three", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "CARROM");
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);
    await page.getByRole("button", { name: "Coin / Stroke" }).click({ timeout: 30_000 });

    await scoring(page, "Queen (+3)", 3).first().click();

    await expect.poll(() => sent.scores.length).toBe(1);
    expect(sent.scores[0]).toMatchObject({ teamId: 1, eventType: "QUEEN", pointsAwarded: 3 });
  });

  test("by the board: saves the winner's points and closes the board", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "CARROM");
    await page.goto(`/sports/match/generic/${GENERIC_MATCH}/score`);

    // Three of the opponent's men are left on the board unless the scorer changes it.
    await page.getByRole("button", { name: /Complete Board 1/ }).click({ timeout: 30_000 });

    await expect.poll(() => sent.completedPeriods.length).toBe(1);
    expect(sent.boards).toHaveLength(1);
    expect(sent.boards[0]).toMatchObject({ scoreA: 3, scoreB: 0 });
  });
});

test.describe("winning a set", () => {
  const setButton = (page: Page) => page.getByRole("button", { name: /Complete Set 1 & Proceed to Set 2/ });

  test("badminton: 21 with two clear ends the set", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "BADMINTON", { scoreTeamA: 18, scoreTeamB: 20, periods: [period(1, 18, 20)] });
    await openPanel(page);

    await scoring(page, "Point", 1).nth(1).click();

    // The scoring buttons go away until the set is closed.
    await expect(setButton(page)).toBeVisible();
    await expect(scoring(page, "Point", 1)).toHaveCount(0);
    await setButton(page).click();
    await expect.poll(() => sent.completedPeriods.length).toBe(1);
  });

  test("badminton: 21-20 is not enough", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "BADMINTON", { scoreTeamA: 20, scoreTeamB: 20, periods: [period(1, 20, 20)] });
    await openPanel(page);

    await scoring(page, "Point", 1).nth(1).click();
    await expect.poll(() => sent.scores.length).toBe(1);

    await expect(scoring(page, "Point", 1).first()).toBeEnabled();
    await expect(setButton(page)).toHaveCount(0);
  });

  test("table tennis: a set ends at 11", async ({ page }) => {
    await signInScorer(page);
    await fakeGenericMatch(page, "TABLE_TENNIS", { scoreTeamA: 5, scoreTeamB: 10, periods: [period(1, 5, 10)] });
    await openPanel(page);

    await scoring(page, "Point", 1).nth(1).click();

    await expect(setButton(page)).toBeVisible();
  });

  // The rules as the server sends them: 15 is the fifth set, not a limit on the others.
  const VOLLEYBALL_RULES = {
    periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 25, mustWinByTwo: true, tiebreakPointsToWin: 15,
  };

  test("volleyball: a set goes past 15 and ends at 25", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "VOLLEYBALL", {
      scoreTeamA: 14, scoreTeamB: 23, periods: [period(1, 14, 23)], scoringConfig: VOLLEYBALL_RULES,
    });
    await openPanel(page);

    await scoring(page, "Point", 1).first().click();
    await expect.poll(() => sent.scores.length).toBe(1);
    await expect(scoring(page, "Point", 1).first()).toBeEnabled();
    await expect(setButton(page)).toHaveCount(0);
    await expect(page.getByText("Target: 25")).toBeVisible();

    await scoring(page, "Point", 1).nth(1).click();
    await scoring(page, "Point", 1).nth(1).click();
    await expect(setButton(page)).toBeVisible();
  });

  test("volleyball: the fifth set ends at 15 and the match result shows", async ({ page }) => {
    await signInScorer(page);
    const { state, sent } = await fakeGenericMatch(page, "VOLLEYBALL", {
      currentPeriod: 5, scoreTeamA: 104, scoreTeamB: 100, periodsWonA: 2, periodsWonB: 2,
      periods: [period(1, 25, 20), period(2, 20, 25), period(3, 25, 20), period(4, 20, 25), period(5, 14, 10)],
      scoringConfig: VOLLEYBALL_RULES,
    });
    await openPanel(page);
    await expect(page.getByText("Target: 15")).toBeVisible();
    await expect(page.getByText(/MATCH POINT/)).toBeVisible();

    state.status = "COMPLETED"; // the server finishes the match on this point
    await scoring(page, "Point", 1).first().click();

    await expect(page.getByText(/won 3 - 2 Sets/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Declare Winner/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Undo last point" }).click();
    await expect.poll(() => sent.undos.length).toBe(1);
  });

  test("the deciding set offers to finish the match and records the winner", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "BADMINTON", {
      currentPeriod: 2, periodsWonB: 1, scoreTeamA: 13, scoreTeamB: 41,
      periods: [period(1, 10, 21), period(2, 3, 20)],
    });
    await openPanel(page);

    await scoring(page, "Point", 1).nth(1).click();
    await page.getByRole("button", { name: /Declare Winner & Complete Match/ }).click();

    await expect.poll(() => sent.results.length).toBe(1);
    expect(sent.results[0]).toMatchObject({ matchId: GENERIC_MATCH, winnerTeamId: 2, scoreTeamA: "0", scoreTeamB: "2" });
  });
});

test.describe("chess", () => {
  // A drawn game should give each player half a point. The button says +0.5, but it sends a whole
  // point for the side it was tapped on, which records a win. Remove the fixme when draws are fixed.
  test.fixme("a draw does not give one player a full point", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "CHESS");
    await openPanel(page);

    await page.getByRole("button", { name: /^Draw/ }).first().click();

    await expect.poll(() => sent.scores.length).toBeGreaterThan(0);
    expect(sent.scores[0].pointsAwarded).not.toBe(1);
  });
});

test.describe("who may score", () => {
  test("nothing is sent while another scorer holds the match", async ({ page }) => {
    await signInScorer(page);
    const { sent } = await fakeGenericMatch(page, "FOOTBALL", {}, { refuseLease: "Another scorer is scoring this match." });
    await openPanel(page);

    await scoring(page, "Goal", 1).first().click();

    await expect(page.getByText(/scorer/i).first()).toBeVisible();
    expect(sent.scores).toHaveLength(0);
  });
});
