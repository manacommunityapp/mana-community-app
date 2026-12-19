import { describe, expect, it } from "vitest";
import { applyScoreDelta } from "./LiveMatchesStrip";
import { describeMatchResult } from "../../sports/utils/cricketUtils";
import type { FeedLiveMatch } from "../../../../services/sports/tournamentService";

const match = {
  matchId: 7,
  sportName: "Cricket",
  teamAName: "Tigers",
  teamBName: "Lions",
  status: "LIVE",
  scoreTeamA: "",
  scoreTeamB: "12/0 (1.0 ov)",
} as FeedLiveMatch;

describe("live strip per-ball updates", () => {
  it("puts each score beside its team", () => {
    const next = applyScoreDelta(match, {
      matchStatus: "LIVE",
      score: { teamAScore: "", teamBScore: "16/0 (1.1 ov)" },
    });
    expect(next.scoreTeamA).toBe("");
    expect(next.scoreTeamB).toBe("16/0 (1.1 ov)");
  });

  it("marks the match completed from the deciding ball", () => {
    expect(applyScoreDelta(match, { matchStatus: "COMPLETED" }).status).toBe("COMPLETED");
  });

  it("keeps the shown scores when the server sends no team scores", () => {
    const next = applyScoreDelta(match, { score: {} });
    expect(next.scoreTeamB).toBe("12/0 (1.0 ov)");
    expect(next.status).toBe("LIVE");
  });
});

describe("finished match result line", () => {
  it("shows a stored sentence as it is", () => {
    expect(describeMatchResult({ winnerName: "Tigers", winMargin: "Tigers won by 5 wickets" }))
      .toBe("Tigers won by 5 wickets");
    expect(describeMatchResult({ winMargin: "Match Tied" })).toBe("Match Tied");
  });

  it("completes a bare margin with the winner", () => {
    expect(describeMatchResult({ winnerName: "Lions", winMargin: "12 runs" })).toBe("Lions won by 12 runs");
    expect(describeMatchResult({ winnerName: "Lions", winMargin: "by 1 run" })).toBe("Lions won by 1 run");
    expect(describeMatchResult({ winnerName: "Lions" })).toBe("Lions won");
  });

  it("is empty when the match records nothing", () => {
    expect(describeMatchResult({})).toBe("");
  });
});
