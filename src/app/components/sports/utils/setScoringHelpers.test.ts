import { describe, expect, it } from "vitest";
import {
  buildSetEntries,
  formatSetRulesSummary,
  isSetBasedSportName,
  normalizeSportCode,
  resolveEffectiveSetConfig,
  validateAndSummarizeSetScores,
} from "./setScoringHelpers";
import { isSetWon, setPointTarget } from "./setScoringHelpers";

describe("setScoringHelpers", () => {
  it("recognizes all set-based sports including Table Tennis variants", () => {
    expect(isSetBasedSportName("Badminton")).toBe(true);
    expect(isSetBasedSportName("Table Tennis")).toBe(true);
    expect(isSetBasedSportName("TABLE_TENNIS")).toBe(true);
    expect(isSetBasedSportName("Ping Pong")).toBe(true);
    expect(isSetBasedSportName("Volleyball")).toBe(true);
    expect(isSetBasedSportName("Beach Volleyball")).toBe(true);
    expect(isSetBasedSportName("Tennis")).toBe(true);
    expect(isSetBasedSportName("Pickleball")).toBe(true);
    expect(isSetBasedSportName("Squash")).toBe(true);
    expect(isSetBasedSportName("Throwball")).toBe(true);

    expect(isSetBasedSportName("Cricket")).toBe(false);
    expect(isSetBasedSportName("Football")).toBe(false);
    expect(isSetBasedSportName("Carrom")).toBe(false);
  });

  it("normalizes sport codes cleanly", () => {
    expect(normalizeSportCode("Table Tennis")).toBe("TABLE_TENNIS");
    expect(normalizeSportCode("table_tennis")).toBe("TABLE_TENNIS");
    expect(normalizeSportCode("Badminton")).toBe("BADMINTON");
  });

  it("resolves Table Tennis defaults to best of 5 sets x 11 pts and applies custom config overrides", () => {
    const ttDefaults = resolveEffectiveSetConfig("Table Tennis");
    expect(ttDefaults.periodsCount).toBe(5);
    expect(ttDefaults.periodsToWin).toBe(3);
    expect(ttDefaults.pointsToWinPeriod).toBe(11);
    expect(ttDefaults.mustWinByTwo).toBe(true);

    const customTt = resolveEffectiveSetConfig("Table Tennis", {
      periodsCount: 3,
      periodsToWin: 2,
      pointsToWinPeriod: 15,
      mustWinByTwo: false,
    });
    expect(customTt.periodsCount).toBe(3);
    expect(customTt.periodsToWin).toBe(2);
    expect(customTt.pointsToWinPeriod).toBe(15);
    expect(customTt.mustWinByTwo).toBe(false);
    expect(formatSetRulesSummary(customTt)).toContain("Best of 3 sets (first to 2)");
    expect(formatSetRulesSummary(customTt)).toContain("15 pts");
  });

  it("builds dynamic set entry rows pre-filled from existing period scores", () => {
    const entries = buildSetEntries(5, [
      { periodNumber: 1, scoreTeamA: 11, scoreTeamB: 7 },
      { periodNumber: 2, scoreTeamA: 8, scoreTeamB: 11 },
      { periodNumber: 3, scoreTeamA: 11, scoreTeamB: 9 },
    ]);
    expect(entries).toHaveLength(5);
    expect(entries[0]).toEqual({ teamA: "11", teamB: "7" });
    expect(entries[1]).toEqual({ teamA: "8", teamB: "11" });
    expect(entries[2]).toEqual({ teamA: "11", teamB: "9" });
    expect(entries[3]).toEqual({ teamA: "", teamB: "" });
    expect(entries[4]).toEqual({ teamA: "", teamB: "" });
  });

  it("validates set scores dynamically against configured periodsToWin", () => {
    const ttBestOf5 = resolveEffectiveSetConfig("Table Tennis");
    const incomplete = validateAndSummarizeSetScores(
      [
        { teamA: "11", teamB: "5" },
        { teamA: "11", teamB: "6" },
        { teamA: "", teamB: "" },
        { teamA: "", teamB: "" },
        { teamA: "", teamB: "" },
      ],
      ttBestOf5
    );
    expect(incomplete.valid).toBe(false);
    expect(incomplete.error).toContain("at least 3 sets");

    const validTt = validateAndSummarizeSetScores(
      [
        { teamA: "11", teamB: "8" },
        { teamA: "9", teamB: "11" },
        { teamA: "11", teamB: "7" },
        { teamA: "11", teamB: "4" },
        { teamA: "", teamB: "" },
      ],
      ttBestOf5
    );
    expect(validTt.valid).toBe(true);
    expect(validTt.winsA).toBe(3);
    expect(validTt.winsB).toBe(1);
    expect(validTt.winnerSide).toBe("A");
    expect(validTt.summary).toBe("Set scores: Set 1: 11-8; Set 2: 9-11; Set 3: 11-7; Set 4: 11-4");

    const singleSetCfg = resolveEffectiveSetConfig("Badminton", {
      periodsCount: 1,
      periodsToWin: 1,
      pointsToWinPeriod: 21,
    });
    const singleSetValid = validateAndSummarizeSetScores([{ teamA: "21", teamB: "18" }], singleSetCfg);
    expect(singleSetValid.valid).toBe(true);
    expect(singleSetValid.winnerSide).toBe("A");
  });

  it("rejects skipped or tied sets and mismatched manual winner selection", () => {
    const badmintonCfg = resolveEffectiveSetConfig("Badminton");
    const skipped = validateAndSummarizeSetScores(
      [
        { teamA: "21", teamB: "15" },
        { teamA: "", teamB: "" },
        { teamA: "21", teamB: "17" },
      ],
      badmintonCfg
    );
    expect(skipped.valid).toBe(false);
    expect(skipped.error).toContain("without skipping");

    const tied = validateAndSummarizeSetScores(
      [
        { teamA: "21", teamB: "21" },
        { teamA: "21", teamB: "17" },
        { teamA: "", teamB: "" },
      ],
      badmintonCfg
    );
    expect(tied.valid).toBe(false);
    expect(tied.error).toContain("no tied set scores");

    const mismatch = validateAndSummarizeSetScores(
      [
        { teamA: "21", teamB: "15" },
        { teamA: "21", teamB: "17" },
        { teamA: "", teamB: "" },
      ],
      badmintonCfg,
      "B"
    );
    expect(mismatch.valid).toBe(false);
    expect(mismatch.error).toContain("match the selected winner");
  });
});

describe("volleyball sets", () => {
  const rules = { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 25, mustWinByTwo: true, tiebreakPointsToWin: 15 };

  it("plays every set to 25 except the fifth, which is to 15", () => {
    expect([1, 4, 5].map((set) => setPointTarget("VOLLEYBALL", rules, set))).toEqual([25, 25, 15]);
    expect(isSetWon(15, 10, "VOLLEYBALL", rules, 1)).toBe(false);
    expect(isSetWon(25, 24, "VOLLEYBALL", rules, 1)).toBe(false);
    expect(isSetWon(26, 24, "VOLLEYBALL", rules, 1)).toBe(true);
    expect(isSetWon(15, 10, "VOLLEYBALL", rules, 5)).toBe(true);
  });

  it("ignores a value left from when the field was a cap", () => {
    expect(setPointTarget("VOLLEYBALL", { ...rules, tiebreakPointsToWin: 30 }, 5)).toBe(25);
    expect(setPointTarget("VOLLEYBALL", { ...rules, tiebreakPointsToWin: 99 }, 5)).toBe(25);
  });

  it("still caps a badminton set", () => {
    const badminton = { periodsCount: 3, pointsToWinPeriod: 21, mustWinByTwo: true, tiebreakPointsToWin: 30 };
    expect(isSetWon(30, 29, "BADMINTON", badminton, 1)).toBe(true);
    expect(isSetWon(29, 28, "BADMINTON", badminton, 3)).toBe(false);
  });
});
