import type { LiveMatchStateData, TossDecision } from "../../../../services/sports/tournamentService";
import { oversStringToBalls } from "../scoring/CricketScoringTypes";
import type { HouseRulesConfig } from "./cricketUtils";

export type SetupStep = "teams" | "rules" | "toss" | "score";

export interface CricketSetupDraft {
  step: SetupStep;
  oversLimit?: number;
  ballsPerOver?: number;
  maxOversPerBowler?: number;
  houseRules?: HouseRulesConfig;
  tossWinnerSide?: "A" | "B" | "";
  tossDecision?: TossDecision | "";
}

export interface CricketLiveUiCheckpoint {
  deliveryKey: string;
  batsmanId: number;
  nonStrikerId: number;
  bowlerId: number;
  showInningsBreak: boolean;
}

const VALID_STEPS: ReadonlySet<SetupStep> = new Set(["teams", "rules", "toss", "score"]);

export function setupDraftKey(matchId: number): string {
  return `mc-match-${matchId}-setup-draft`;
}

export function liveUiCheckpointKey(matchId: number): string {
  return `mc-match-${matchId}-live-ui`;
}

function safeStorageGet(key: string): string | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, value);
  } catch {}
}

function safeStorageRemove(key: string): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(key);
  } catch {}
}

export function loadSetupDraft(matchId: number): CricketSetupDraft | null {
  const raw = safeStorageGet(setupDraftKey(matchId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CricketSetupDraft>;
    if (!parsed || !parsed.step || !VALID_STEPS.has(parsed.step)) return null;
    return {
      step: parsed.step,
      oversLimit: parsed.oversLimit,
      ballsPerOver: parsed.ballsPerOver,
      maxOversPerBowler: parsed.maxOversPerBowler,
      houseRules: parsed.houseRules,
      tossWinnerSide: parsed.tossWinnerSide,
      tossDecision: parsed.tossDecision,
    };
  } catch {
    return null;
  }
}

export function saveSetupDraft(matchId: number, draft: CricketSetupDraft): void {
  safeStorageSet(setupDraftKey(matchId), JSON.stringify(draft));
}

export function clearSetupDraft(matchId: number): void {
  safeStorageRemove(setupDraftKey(matchId));
}

export function loadLiveUiCheckpoint(matchId: number): CricketLiveUiCheckpoint | null {
  const raw = safeStorageGet(liveUiCheckpointKey(matchId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CricketLiveUiCheckpoint>;
    if (!parsed || typeof parsed.deliveryKey !== "string") return null;
    return {
      deliveryKey: parsed.deliveryKey,
      batsmanId: Number(parsed.batsmanId) || 0,
      nonStrikerId: Number(parsed.nonStrikerId) || 0,
      bowlerId: Number(parsed.bowlerId) || 0,
      showInningsBreak: Boolean(parsed.showInningsBreak),
    };
  } catch {
    return null;
  }
}

export function saveLiveUiCheckpoint(matchId: number, checkpoint: CricketLiveUiCheckpoint): void {
  safeStorageSet(liveUiCheckpointKey(matchId), JSON.stringify(checkpoint));
}

export function clearLiveUiCheckpoint(matchId: number): void {
  safeStorageRemove(liveUiCheckpointKey(matchId));
}

/**
 * Returns true once toss is recorded or any cricket scoring/innings progress exists,
 * so reopening scoring jumps directly into the live scoring console rather than
 * restarting the pre-match setup wizard.
 */
export function hasCricketLiveOrTossProgress(
  liveState: Partial<LiveMatchStateData> | null | undefined,
  fallbackScoreA?: string | null,
  fallbackScoreB?: string | null
): boolean {
  if (String(fallbackScoreA || "").trim() || String(fallbackScoreB || "").trim()) {
    return true;
  }
  if (!liveState) return false;
  if (liveState.tossWinnerTeamId != null) return true;
  if ((liveState.recentBalls?.length ?? 0) > 0) return true;
  if (liveState.currentInnings === 2) return true;
  if (liveState.status === "COMPLETED") return true;

  const hasInningsActivity = (inn?: LiveMatchStateData["innings1"] | null) =>
    Boolean(inn && (inn.totalRuns > 0 || inn.totalWickets > 0 || (inn.totalOvers && inn.totalOvers !== "0.0")));

  return hasInningsActivity(liveState.innings1) || hasInningsActivity(liveState.innings2);
}

/**
 * True when 1st innings has concluded naturally (all overs bowled or 10 wickets lost)
 * and the 2nd innings has not started yet.
 */
export function computeInnings1BreakPending(state: LiveMatchStateData | null | undefined): boolean {
  if (!state || state.status === "COMPLETED") return false;
  if (state.currentInnings !== 1) return false;
  const inn1 = state.innings1;
  if (!inn1) return false;
  const bpo = state.ballsPerOver || 6;
  const maxOvers = state.oversLimit || 20;
  const legalBalls = oversStringToBalls(inn1.totalOvers || "0.0", bpo);
  const oversDone = maxOvers > 0 && legalBalls >= maxOvers * bpo;
  const allOut = (inn1.totalWickets ?? 0) >= 10;
  return oversDone || allOut;
}

/**
 * Computes which setup wizard step and prefilled values MatchScoringSetupModal should resume on.
 */
export function resolveSetupResumeStep(params: {
  draft: CricketSetupDraft | null;
  initialTossWinnerTeamId?: number | null;
  initialTossDecision?: TossDecision | string | null;
  teamAId?: number | null;
  teamBId?: number | null;
}): {
  step: SetupStep;
  tossWinnerSide: "A" | "B" | "";
  tossDecision: TossDecision | "";
} {
  const { draft, initialTossWinnerTeamId, initialTossDecision, teamAId, teamBId } = params;
  if (initialTossWinnerTeamId != null && initialTossDecision) {
    const side =
      initialTossWinnerTeamId === teamAId
        ? "A"
        : initialTossWinnerTeamId === teamBId
          ? "B"
          : "";
    if (side) {
      return {
        step: "score",
        tossWinnerSide: side,
        tossDecision: initialTossDecision.toUpperCase() as TossDecision,
      };
    }
  }
  if (draft) {
    return {
      step: draft.step,
      tossWinnerSide: draft.tossWinnerSide ?? "",
      tossDecision: draft.tossDecision ?? "",
    };
  }
  return { step: "teams", tossWinnerSide: "", tossDecision: "" };
}
