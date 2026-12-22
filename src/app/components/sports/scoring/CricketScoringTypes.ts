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

export function parseCricketScoreSummary(
  scoreText?: string | null
): { runs: number; wickets: number; overs: string } | null {
  if (!scoreText) return null;
  const match = String(scoreText)
    .trim()
    .match(/^(\d+)\s*\/\s*(\d+)(?:\s*\(\s*(\d+(?:\.\d+)?)\s*(?:ov(?:ers?)?)?\s*\))?/i);
  if (!match) return null;
  return {
    runs: parseInt(match[1], 10),
    wickets: parseInt(match[2], 10),
    overs: match[3] || "0.0",
  };
}

export function describeMatchWinnerBanner(
  winnerName?: string | null,
  winMargin?: string | null
): string | null {
  const cleanWinner = winnerName?.trim();
  const cleanMargin = winMargin?.trim();
  if (!cleanWinner && !cleanMargin) return null;
  if (cleanMargin && /\b(won|tied|tie|draw|no result|abandoned|walkover|forfeit)\b/i.test(cleanMargin)) {
    return cleanMargin;
  }
  if (cleanWinner && cleanMargin) {
    return `${cleanWinner} won by ${cleanMargin.replace(/^by\s+/i, "")}`;
  }
  return cleanWinner ? `${cleanWinner} won` : cleanMargin || null;
}

export interface ShareCardResolvedSide {
  innings?: InningsStateData;
  runs: number;
  wickets: number;
  overs: string;
  runRate: string;
  started: boolean;
  scoreLine: string;
}

export interface ShareCardResolvedSummary {
  sideA: ShareCardResolvedSide;
  sideB: ShareCardResolvedSide;
  isTeamABattingNow: boolean;
  winnerText: string;
}

export function resolveShareCardState(
  state: LiveMatchStateData,
  opts?: {
    teamAName?: string;
    teamBName?: string;
    scoreTeamA?: string | null;
    scoreTeamB?: string | null;
    winnerName?: string | null;
    winMargin?: string | null;
  }
): ShareCardResolvedSummary {
  const nameA = (state.teamAName || opts?.teamAName || "Team A").trim();
  const nameB = (state.teamBName || opts?.teamBName || "Team B").trim();
  const norm = (s?: string | null) => (s || "").trim().replace(/\s+/g, " ").toLowerCase();

  const matchSide = (targetId: number | undefined, targetName: string): InningsStateData | undefined => {
    const list = [state.innings1, state.innings2].filter(Boolean);
    if (targetId != null) {
      const byId = list.find((inn) => inn.battingTeamId != null && Number(inn.battingTeamId) === Number(targetId));
      if (byId) return byId;
    }
    return list.find((inn) => norm(inn.battingTeamName) === norm(targetName));
  };

  const innA = matchSide(state.teamAId, nameA) || state.innings1;
  const innB =
    matchSide(state.teamBId, nameB) ||
    (innA === state.innings1 ? state.innings2 : state.innings1);

  const hasStarted = (inn?: InningsStateData) =>
    Boolean(inn && (inn.totalRuns > 0 || inn.totalWickets > 0 || (inn.totalOvers && inn.totalOvers !== "0.0")));

  const buildSide = (
    inn: InningsStateData | undefined,
    fallbackText: string | null | undefined,
    isCurrentlyBatting: boolean
  ): ShareCardResolvedSide => {
    if (hasStarted(inn) && inn) {
      return {
        innings: inn,
        runs: inn.totalRuns,
        wickets: inn.totalWickets,
        overs: inn.totalOvers || "0.0",
        runRate: inn.runRate || "0.00",
        started: true,
        scoreLine: `${inn.totalRuns}/${inn.totalWickets} (${inn.totalOvers || "0.0"} ov)`,
      };
    }
    const parsed = parseCricketScoreSummary(fallbackText);
    if (parsed) {
      return {
        innings: inn,
        runs: parsed.runs,
        wickets: parsed.wickets,
        overs: parsed.overs,
        runRate: inn?.runRate || "0.00",
        started: true,
        scoreLine: `${parsed.runs}/${parsed.wickets} (${parsed.overs} ov)`,
      };
    }
    if (fallbackText && fallbackText.trim() && fallbackText.trim() !== "0/0 (0.0 ov)") {
      return {
        innings: inn,
        runs: inn?.totalRuns ?? 0,
        wickets: inn?.totalWickets ?? 0,
        overs: inn?.totalOvers || "0.0",
        runRate: inn?.runRate || "0.00",
        started: true,
        scoreLine: fallbackText.trim(),
      };
    }
    return {
      innings: inn,
      runs: 0,
      wickets: 0,
      overs: "0.0",
      runRate: "0.00",
      started: isCurrentlyBatting || state.status === "COMPLETED",
      scoreLine: isCurrentlyBatting || state.status === "COMPLETED" ? "0/0 (0.0 ov)" : "Yet to bat",
    };
  };

  const activeInn = state.currentInnings === 2 ? state.innings2 : state.innings1;
  const isTeamABattingNow = Boolean(
    activeInn && innA && (activeInn === innA || (activeInn.battingTeamId != null && activeInn.battingTeamId === innA.battingTeamId))
  );

  const sideA = buildSide(innA, opts?.scoreTeamA, isTeamABattingNow);
  const sideB = buildSide(innB, opts?.scoreTeamB, !isTeamABattingNow && state.currentInnings === 2);

  let winnerText = "";
  if (state.status === "COMPLETED") {
    const banner = describeMatchWinnerBanner(opts?.winnerName, opts?.winMargin);
    if (banner) {
      winnerText = banner;
    } else if (state.innings1 && state.innings2 && (hasStarted(state.innings1) || hasStarted(state.innings2))) {
      const first = state.innings1;
      const second = state.innings2;
      const firstName = first.battingTeamName || (first === innA ? nameA : nameB);
      const secondName = second.battingTeamName || (second === innB ? nameB : nameA);
      if (first.totalRuns > second.totalRuns) {
        const diff = first.totalRuns - second.totalRuns;
        winnerText = `${firstName} won by ${diff} ${diff === 1 ? "run" : "runs"}`;
      } else if (second.totalRuns > first.totalRuns) {
        const wkts = Math.max(1, 10 - second.totalWickets);
        winnerText = `${secondName} won by ${wkts} ${wkts === 1 ? "wicket" : "wickets"}`;
      } else {
        winnerText = "Match Tied!";
      }
    } else if (sideA.runs !== sideB.runs) {
      winnerText = `${sideA.runs > sideB.runs ? nameA : nameB} won`;
    } else {
      winnerText = "Match Completed";
    }
  }

  return { sideA, sideB, isTeamABattingNow, winnerText };
}

export function buildDetailInningsFromLiveState(
  state: LiveMatchStateData | null | undefined
): Array<{
  inningsNumber: number;
  battingTeamName: string;
  bowlingTeamName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: string;
  extras: number;
  runRate: string;
  batting: Array<{
    playerId: number;
    playerName: string;
    battingPosition: number;
    runsScored: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    strikeRate: string;
    dismissalType?: string;
  }>;
  bowling: Array<{
    playerId: number;
    playerName: string;
    bowlingOrder: number;
    oversBowled: string;
    maidens: number;
    runsConceded: number;
    wicketsTaken: number;
    economyRate: string;
    dotBalls: number;
    wides: number;
    noBalls: number;
  }>;
}> {
  if (!state) return [];
  const hasActivity = (inn?: InningsStateData) =>
    Boolean(
      inn &&
        (inn.totalRuns > 0 ||
          inn.totalWickets > 0 ||
          (inn.totalOvers && inn.totalOvers !== "0.0") ||
          (inn.batters && inn.batters.length > 0))
    );
  const items: Array<{ num: number; inn: InningsStateData }> = [];
  if (hasActivity(state.innings1)) items.push({ num: 1, inn: state.innings1 });
  if (hasActivity(state.innings2)) items.push({ num: 2, inn: state.innings2 });
  return items.map(({ num, inn }) => {
    const oppName =
      inn.battingTeamId != null && state.teamAId != null && Number(inn.battingTeamId) === Number(state.teamAId)
        ? state.teamBName
        : inn.battingTeamId != null && state.teamBId != null && Number(inn.battingTeamId) === Number(state.teamBId)
          ? state.teamAName
          : inn.battingTeamName?.trim().toLowerCase() === state.teamAName?.trim().toLowerCase()
            ? state.teamBName
            : state.teamAName;
    return {
      inningsNumber: num,
      battingTeamName: inn.battingTeamName,
      bowlingTeamName: oppName || (num === 1 ? state.teamBName : state.teamAName),
      totalRuns: inn.totalRuns,
      totalWickets: inn.totalWickets,
      totalOvers: inn.totalOvers || "0.0",
      extras: 0,
      runRate: inn.runRate || "0.00",
      batting: (inn.batters || []).map((b, idx) => ({
        playerId: b.playerId,
        playerName: b.playerName,
        battingPosition: idx + 1,
        runsScored: b.runs,
        ballsFaced: b.balls,
        fours: b.fours,
        sixes: b.sixes,
        strikeRate: b.strikeRate || "0.00",
        dismissalType: b.isOut ? b.dismissalText || "out" : undefined,
      })),
      bowling: (inn.bowlers || []).map((bw, idx) => ({
        playerId: bw.playerId,
        playerName: bw.playerName,
        bowlingOrder: idx + 1,
        oversBowled: bw.overs || "0.0",
        maidens: bw.maidens ?? 0,
        runsConceded: bw.runs ?? 0,
        wicketsTaken: bw.wickets ?? 0,
        economyRate: bw.economy || "0.00",
        dotBalls: bw.dots ?? 0,
        wides: 0,
        noBalls: 0,
      })),
    };
  });
}

export type { BallEventData, BatterStateData, BowlerStateData, InningsStateData, LiveMatchStateData };
