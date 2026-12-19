import { describe, expect, it } from "vitest";
import { shareCardScores, shareCardStatus } from "./shareCardScores";
import type { GenericMatchState } from "../../../../services/sports/tournamentService";

// The state as the server sends it.
const badminton = {
  status: "LIVE",
  currentPeriod: 2,
  scoreTeamA: 36,
  scoreTeamB: 30,
  periodsWonA: 1,
  periodsWonB: 0,
  periods: [
    { periodNumber: 1, scoreTeamA: 21, scoreTeamB: 17 },
    { periodNumber: 2, scoreTeamA: 15, scoreTeamB: 13 },
  ],
} as unknown as GenericMatchState;

describe("share card scores", () => {
  it("shows the current set's points and the sets won", () => {
    expect(shareCardScores(badminton, true)).toEqual(["15 (1 set)", "13 (0 sets)"]);
  });

  it("shows only sets won once the match is over", () => {
    expect(shareCardScores({ ...badminton, status: "COMPLETED", periodsWonA: 2 }, true)).toEqual(["2 sets", "0 sets"]);
  });

  it("shows the match total for other sports", () => {
    expect(shareCardScores({ ...badminton, scoreTeamA: 4, scoreTeamB: 2 }, false)).toEqual(["4", "2"]);
  });
});

describe("share card status", () => {
  it("calls a live match live", () => {
    expect(shareCardStatus(badminton)).toBe("LIVE SCORE");
    expect(shareCardStatus({ ...badminton, status: "IN_PROGRESS" })).toBe("LIVE SCORE");
  });

  it("covers finished and not yet started matches", () => {
    expect(shareCardStatus({ ...badminton, status: "COMPLETED" })).toBe("MATCH CONCLUDED");
    expect(shareCardStatus({ ...badminton, status: "SCHEDULED" })).toBe("UPCOMING");
  });
});
