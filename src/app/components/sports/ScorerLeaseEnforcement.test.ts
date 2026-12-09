import { describe, expect, it, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { apiClient } from "../../../services/common/apiClient";
import { tournamentService } from "../../../services/sports/tournamentService";

describe("Scorer lease concurrency forwarding and fail-closed guards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("forwards expectedVersion and fencingToken on REST undo and period endpoints", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({} as any);

    await tournamentService.undoLastBall(15, 2, { expectedVersion: 4, fencingToken: 2 });
    expect(postSpy).toHaveBeenCalledWith(
      "/tournament/match/15/undo?inningsNumber=2&expectedVersion=4&fencingToken=2",
      {}
    );

    await tournamentService.undoGenericEvent(15, { expectedVersion: 5, fencingToken: 3 });
    expect(postSpy).toHaveBeenCalledWith(
      "/tournament/match/generic/15/undo?expectedVersion=5&fencingToken=3",
      {}
    );

    await tournamentService.completePeriod(15, 1, { expectedVersion: 6, fencingToken: 4 });
    expect(postSpy).toHaveBeenCalledWith(
      "/tournament/match/generic/15/period/1/complete?expectedVersion=6&fencingToken=4",
      {}
    );

    await tournamentService.recordPeriodScore(15, 1, 21, 18, { expectedVersion: 7, fencingToken: 5 });
    expect(postSpy).toHaveBeenCalledWith(
      "/tournament/match/generic/15/period/1/score",
      { scoreA: 21, scoreB: 18, expectedVersion: 7, fencingToken: 5 }
    );
  });

  it("never falls back to public state.scorerFencingToken when lease is unacquired", () => {
    const sportsDir = path.resolve(__dirname);
    const cricketPanel = fs.readFileSync(path.join(sportsDir, "LiveScoringPanel.tsx"), "utf8");
    const genericPanel = fs.readFileSync(path.join(sportsDir, "GenericLiveScoringPanel.tsx"), "utf8");

    expect(cricketPanel).not.toContain("state?.scorerFencingToken");
    expect(genericPanel).not.toContain("state?.scorerFencingToken");
    expect(cricketPanel).toContain('leaseStatus !== "active"');
    expect(genericPanel).toContain('leaseStatus !== "active"');
  });
});
