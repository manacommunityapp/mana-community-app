import { beforeEach, describe, expect, it } from "vitest";
import type { LiveMatchStateData } from "../../../../services/sports/tournamentService";
import {
  clearLiveUiCheckpoint,
  clearSetupDraft,
  computeInnings1BreakPending,
  hasCricketLiveOrTossProgress,
  loadLiveUiCheckpoint,
  loadSetupDraft,
  resolveSetupResumeStep,
  saveLiveUiCheckpoint,
  saveSetupDraft,
} from "./cricketResume";

function makeBaseState(overrides: Partial<LiveMatchStateData> = {}): LiveMatchStateData {
  return {
    matchId: 99,
    status: "LIVE",
    currentInnings: 1,
    innings1: {
      battingTeamId: 10,
      battingTeamName: "Alpha",
      totalRuns: 0,
      totalWickets: 0,
      totalOvers: "0.0",
      runRate: "0.00",
      batters: [],
      bowlers: [],
      thisOver: [],
    },
    innings2: {
      battingTeamId: 20,
      battingTeamName: "Beta",
      totalRuns: 0,
      totalWickets: 0,
      totalOvers: "0.0",
      runRate: "0.00",
      batters: [],
      bowlers: [],
      thisOver: [],
    },
    recentBalls: [],
    teamAName: "Alpha",
    teamBName: "Beta",
    teamAColor: "#4f46e5",
    teamBColor: "#f97316",
    teamAId: 10,
    teamBId: 20,
    oversLimit: 6,
    ballsPerOver: 6,
    ...overrides,
  };
}

describe("cricketResume utilities", () => {
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
      },
      configurable: true,
      writable: true,
    });
  });

  it("treats toss recorded (even at 0/0) as live progress so reopen skips setup wizard", () => {
    const afterTossState = makeBaseState({
      tossWinnerTeamId: 10,
      tossDecision: "BAT",
    });
    expect(hasCricketLiveOrTossProgress(afterTossState, "", "")).toBe(true);
    expect(hasCricketLiveOrTossProgress(makeBaseState(), "", "")).toBe(false);
    expect(hasCricketLiveOrTossProgress(null, "12/1 (2.0 ov)", "")).toBe(true);
    expect(hasCricketLiveOrTossProgress(makeBaseState({ currentInnings: 2 }))).toBe(true);
    expect(hasCricketLiveOrTossProgress(makeBaseState({ status: "COMPLETED" }))).toBe(true);
  });

  it("persists and restores setup wizard step and selections when closed before starting", () => {
    saveSetupDraft(99, {
      step: "toss",
      oversLimit: 8,
      ballsPerOver: 6,
      maxOversPerBowler: 2,
      tossWinnerSide: "B",
      tossDecision: "BOWL",
    });

    const draft = loadSetupDraft(99);
    expect(draft?.step).toBe("toss");
    expect(draft?.oversLimit).toBe(8);

    const resumed = resolveSetupResumeStep({
      draft,
      teamAId: 10,
      teamBId: 20,
    });
    expect(resumed).toEqual({
      step: "toss",
      tossWinnerSide: "B",
      tossDecision: "BOWL",
    });

    const serverTossResumed = resolveSetupResumeStep({
      draft,
      initialTossWinnerTeamId: 10,
      initialTossDecision: "BAT",
      teamAId: 10,
      teamBId: 20,
    });
    expect(serverTossResumed).toEqual({
      step: "score",
      tossWinnerSide: "A",
      tossDecision: "BAT",
    });

    clearSetupDraft(99);
    expect(loadSetupDraft(99)).toBeNull();
  });

  it("persists live UI checkpoint (openers, bowler, innings break) per delivery key", () => {
    saveLiveUiCheckpoint(99, {
      deliveryKey: "99:1:0:10",
      batsmanId: 501,
      nonStrikerId: 502,
      bowlerId: 601,
      showInningsBreak: false,
    });
    expect(loadLiveUiCheckpoint(99)).toEqual({
      deliveryKey: "99:1:0:10",
      batsmanId: 501,
      nonStrikerId: 502,
      bowlerId: 601,
      showInningsBreak: false,
    });
    clearLiveUiCheckpoint(99);
    expect(loadLiveUiCheckpoint(99)).toBeNull();
  });

  it("detects completed 1st innings break on overs exhausted or 10 wickets", () => {
    const oversDone = makeBaseState({
      oversLimit: 6,
      innings1: {
        battingTeamId: 10,
        battingTeamName: "Alpha",
        totalRuns: 58,
        totalWickets: 3,
        totalOvers: "6.0",
        runRate: "9.67",
        batters: [],
        bowlers: [],
        thisOver: [],
      },
    });
    expect(computeInnings1BreakPending(oversDone)).toBe(true);

    const allOut = makeBaseState({
      oversLimit: 6,
      innings1: {
        battingTeamId: 10,
        battingTeamName: "Alpha",
        totalRuns: 41,
        totalWickets: 10,
        totalOvers: "4.2",
        runRate: "9.46",
        batters: [],
        bowlers: [],
        thisOver: [],
      },
    });
    expect(computeInnings1BreakPending(allOut)).toBe(true);

    const secondInn = makeBaseState({
      currentInnings: 2,
      innings1: oversDone.innings1,
    });
    expect(computeInnings1BreakPending(secondInn)).toBe(false);
  });
});
