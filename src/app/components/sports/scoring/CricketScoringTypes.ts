import type {
  BallEventData,
  BatterStateData,
  BowlerStateData,
  InningsStateData,
  LiveMatchStateData,
} from "../../../../services/sports/tournamentService";

export interface PlayerOption {
  id: number;
  name: string;
  teamId?: number;
  role?: string;
  isCaptain?: boolean;
}

export type ConsoleTab = "commentary" | "scorecard" | "partnerships" | "audit" | "bowler";

export type SyncHealth = "live" | "offline" | "pending" | "failed";

export interface OfflineBallQueueEntry {
  id: string;
  createdAt: string;
  inningsNumber: number;
  summary: string;
  request: {
    matchId: number;
    inningsNumber: number;
    batsmanId: number;
    nonStrikerId?: number;
    bowlerId: number;
    runsScored: number;
    isBoundary?: boolean;
    isSix?: boolean;
    extrasType?: string;
    extrasRuns?: number;
    isWicket?: boolean;
    dismissalType?: string;
    dismissedPlayerId?: number;
    fielderId?: number;
    commentary?: string;
    commandId?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: "EDIT_DELIVERY" | "UNDO_DELIVERY" | "PAUSE_MATCH" | "RESUME_MATCH" | "DECLARE_INNINGS" | "RETIRE_BATTER";
  description: string;
  reason?: string;
  scorerName?: string;
}

export interface WicketFormSubmission {
  dismissalType: string;
  dismissedPlayerId: number;
  fielderId?: number;
  runsCompleted: number;
  battersCrossed: boolean;
  incomingBatterId?: number;
}

export interface ExtraFormSubmission {
  extrasType: "WIDE" | "NO_BALL" | "BYE" | "LEG_BYE" | "PENALTY";
  additionalRuns: number;
  isBoundary: boolean;
  isSix: boolean;
}

export interface EditDeliverySubmission {
  targetBallId?: number;
  targetLabel: string;
  batsmanId?: number;
  nonStrikerId?: number;
  bowlerId?: number;
  runsScored: number;
  extrasType?: string;
  extrasRuns?: number;
  isBoundary?: boolean;
  isSix?: boolean;
  isWicket?: boolean;
  dismissalType?: string;
  dismissedPlayerId?: number;
  reason: string;
}

export interface ExtraImpactSummary {
  teamRuns: number;
  batterRuns: number;
  bowlerRuns: number;
  isLegalDelivery: boolean;
  grantsFreeHit: boolean;
}

export function oversStringToBalls(oversStr?: string, ballsPerOver = 6): number {
  if (!oversStr) return 0;
  const parts = String(oversStr).split(".");
  const completedOvers = parseInt(parts[0] || "0", 10) || 0;
  const balls = parseInt(parts[1] || "0", 10) || 0;
  return completedOvers * ballsPerOver + balls;
}

export function calculateProjectedScore(
  totalRuns: number,
  totalOvers: string,
  oversLimit = 20,
  ballsPerOver = 6
): number | null {
  const ballsBowled = oversStringToBalls(totalOvers, ballsPerOver);
  if (ballsBowled <= 0 || oversLimit <= 0) return null;
  const totalMatchBalls = oversLimit * ballsPerOver;
  return Math.round((totalRuns / ballsBowled) * totalMatchBalls);
}

export function calculateOverRuns(thisOver: string[]): number {
  let total = 0;
  for (const token of thisOver) {
    const clean = token.trim().toUpperCase();
    if (!clean || clean === "•" || clean === "0") continue;
    const nums = clean.match(/\d+/g);
    const digitSum = nums ? nums.reduce((acc, n) => acc + parseInt(n, 10), 0) : 0;
    if (clean.startsWith("WD") || clean.startsWith("NB")) {
      if (clean.endsWith("+0")) continue;
      total += 1 + digitSum;
    } else {
      total += digitSum;
    }
  }
  return total;
}

/** The runs the edit dialog offers for a ball: those on top of a wide's or no-ball's own run. */
export function correctableRuns(ball: {
  runsScored?: number;
  extrasType?: string;
  extrasRuns?: number;
}): number {
  if (ball.extrasType === "WIDE") return Math.max(0, (ball.extrasRuns ?? 0) - 1);
  if (ball.extrasType === "BYE" || ball.extrasType === "LEG_BYE") return ball.extrasRuns ?? 0;
  return ball.runsScored ?? 0;
}

export function computeExtraImpact(
  extrasType: ExtraFormSubmission["extrasType"],
  additionalRuns: number,
  noExtraRunsRule: boolean,
  noFreeHitsRule: boolean
): ExtraImpactSummary {
  const basePenalty =
    extrasType === "WIDE" || extrasType === "NO_BALL"
      ? noExtraRunsRule
        ? 0
        : 1
      : extrasType === "PENALTY"
        ? 5
        : 0;

  if (extrasType === "WIDE") {
    const total = basePenalty + additionalRuns;
    return {
      teamRuns: total,
      batterRuns: 0,
      bowlerRuns: total,
      isLegalDelivery: false,
      grantsFreeHit: false,
    };
  }
  if (extrasType === "NO_BALL") {
    const total = basePenalty + additionalRuns;
    return {
      teamRuns: total,
      batterRuns: additionalRuns,
      bowlerRuns: total,
      isLegalDelivery: false,
      grantsFreeHit: !noFreeHitsRule,
    };
  }
  if (extrasType === "BYE" || extrasType === "LEG_BYE") {
    return {
      teamRuns: additionalRuns,
      batterRuns: 0,
      bowlerRuns: 0,
      isLegalDelivery: true,
      grantsFreeHit: false,
    };
  }
  // PENALTY
  const penaltyTotal = additionalRuns > 0 ? additionalRuns : 5;
  return {
    teamRuns: penaltyTotal,
    batterRuns: 0,
    bowlerRuns: 0,
    isLegalDelivery: false,
    grantsFreeHit: false,
  };
}

export function calculateCurrentPartnership(
  recentBalls: BallEventData[] | undefined,
  inningsNumber: number,
  striker?: BatterStateData,
  nonStriker?: BatterStateData
): { runs: number; balls: number } {
  const innBalls = (recentBalls || []).filter((b) => b.inningsNumber === inningsNumber);
  if (innBalls.length > 0) {
    // Walk newest-to-oldest until last wicket
    const ordered = [...innBalls].sort((a, b) => (b.id || 0) - (a.id || 0));
    let runs = 0;
    let balls = 0;
    for (const ball of ordered) {
      if (ball.isWicket) break;
      runs += (ball.runsScored || 0) + (ball.extrasRuns || 0);
      if (!ball.extrasType || (ball.extrasType !== "WIDE" && ball.extrasType !== "NO_BALL")) {
        balls += 1;
      }
    }
    return { runs, balls };
  }
  return {
    runs: (striker?.runs || 0) + (nonStriker?.runs || 0),
    balls: (striker?.balls || 0) + (nonStriker?.balls || 0),
  };
}

export function groupPreviousOvers(
  recentBalls: BallEventData[] | undefined,
  inningsNumber: number,
  currentOverZeroBased: number
): Array<{ overNumber: number; balls: string[]; runs: number; wickets: number }> {
  const innBalls = (recentBalls || []).filter(
    (b) => b.inningsNumber === inningsNumber && b.overNumber < currentOverZeroBased
  );
  const byOver = new Map<number, BallEventData[]>();
  for (const b of innBalls) {
    const arr = byOver.get(b.overNumber) || [];
    arr.push(b);
    byOver.set(b.overNumber, arr);
  }
  return [...byOver.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 3)
    .map(([overNumber, list]) => {
      const sorted = [...list].sort((a, b) => (a.deliveryNumber || a.ballNumber || 0) - (b.deliveryNumber || b.ballNumber || 0));
      let runs = 0;
      let wickets = 0;
      const balls = sorted.map((b) => {
        runs += (b.runsScored || 0) + (b.extrasRuns || 0);
        if (b.isWicket) wickets += 1;
        if (b.isWicket) return b.runsScored > 0 ? `W+${b.runsScored}` : "W";
        if (b.extrasType === "WIDE") return b.extrasRuns > 1 ? `Wd+${b.extrasRuns - 1}` : "Wd";
        if (b.extrasType === "NO_BALL") return b.runsScored > 0 ? `Nb+${b.runsScored}` : "Nb";
        if (b.extrasType === "BYE") return `B${b.extrasRuns || b.runsScored}`;
        if (b.extrasType === "LEG_BYE") return `Lb${b.extrasRuns || b.runsScored}`;
        if (b.extrasType === "PENALTY") return `P${b.extrasRuns || b.runsScored}`;
        return String(b.runsScored ?? 0);
      });
      return { overNumber: overNumber + 1, balls, runs, wickets };
    });
}

export function extractFallOfWickets(
  recentBalls: BallEventData[] | undefined,
  inningsNumber: number,
  innings?: InningsStateData | null
): Array<{ wicketNum: number; score: number; over: string; batterName: string; dismissal?: string }> {
  const wicketBalls = (recentBalls || [])
    .filter((b) => b.inningsNumber === inningsNumber && b.isWicket)
    .sort((a, b) => (a.id || 0) - (b.id || 0));

  if (wicketBalls.length > 0) {
    return wicketBalls.map((b, idx) => ({
      wicketNum: b.totalWickets || idx + 1,
      score: b.totalRuns,
      over: b.totalOvers,
      batterName: b.dismissedPlayerName || b.batsmanName || "Batter",
      dismissal: b.dismissalType?.replace(/_/g, " "),
    }));
  }

  const outBatters = (innings?.batters || []).filter((b) => b.isOut);
  return outBatters.map((b, idx) => ({
    wicketNum: idx + 1,
    score: innings?.totalRuns || 0,
    over: "-",
    batterName: b.playerName,
    dismissal: b.dismissalText,
  }));
}

export function resolveBowlerStats(
  inn: InningsStateData | null | undefined,
  player: PlayerOption
): { overs: string; maidens: number; runs: number; wickets: number; economy: string } {
  const bStat: any =
    inn?.bowlers?.find((b) => b.playerId === player.id || b.playerName === player.name) ||
    (inn as any)?.bowlerStats?.find((b: any) => b.playerId === player.id || b.name === player.name);

  return {
    overs: bStat?.overs || bStat?.oversBowled || "0.0",
    maidens: bStat?.maidens ?? 0,
    runs: bStat?.runs ?? bStat?.runsConceded ?? 0,
    wickets: bStat?.wickets ?? bStat?.wicketsTaken ?? 0,
    economy: bStat?.economy || "0.00",
  };
}

export function mapTeamsToPlayerOptions(teams: any[]): PlayerOption[] {
  const playerList: PlayerOption[] = [];
  for (const team of teams || []) {
    const captainNormalized = String(team?.captainName || team?.ownerName || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
    for (const p of team?.players || []) {
      const name = String(p.playerName || p.name || "").trim();
      const role = p.playerRole || p.role;
      const isCaptain =
        String(role || "").trim().toLowerCase() === "captain" ||
        (Boolean(captainNormalized) &&
          name.replace(/\s+/g, " ").toLowerCase() === captainNormalized);
      playerList.push({
        id: p.id,
        name: name || `Player #${p.id}`,
        teamId: team.id,
        role,
        isCaptain,
      });
    }
  }
  return playerList;
}

export type { BallEventData, BatterStateData, BowlerStateData, InningsStateData, LiveMatchStateData };
