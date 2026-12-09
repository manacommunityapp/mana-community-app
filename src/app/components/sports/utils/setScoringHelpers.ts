import type { ScoringConfig } from "../../../../services/sports/tournamentService";
import { getSportType } from "./sportScoringConstants";

export const SET_BASED_SPORT_TYPES = new Set([
  "BADMINTON",
  "TABLE_TENNIS",
  "TENNIS",
  "VOLLEYBALL",
  "BEACH_VOLLEYBALL",
  "GRASS_VOLLEYBALL",
  "PICKLEBALL",
  "SQUASH",
  "THROWBALL",
]);

export interface SetScoreEntry {
  teamA: string;
  teamB: string;
}

export interface EffectiveSetConfig {
  sportType: string;
  periodsCount: number;
  periodsToWin: number;
  pointsToWinPeriod: number;
  mustWinByTwo: boolean;
  tiebreakPointsToWin: number | null;
}

const DEFAULT_SET_RULES: Record<string, Omit<EffectiveSetConfig, "sportType">> = {
  BADMINTON: { periodsCount: 3, periodsToWin: 2, pointsToWinPeriod: 21, mustWinByTwo: true, tiebreakPointsToWin: 30 },
  TABLE_TENNIS: { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 11, mustWinByTwo: true, tiebreakPointsToWin: null },
  TENNIS: { periodsCount: 3, periodsToWin: 2, pointsToWinPeriod: 6, mustWinByTwo: false, tiebreakPointsToWin: 7 },
  VOLLEYBALL: { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 25, mustWinByTwo: true, tiebreakPointsToWin: 15 },
  BEACH_VOLLEYBALL: { periodsCount: 3, periodsToWin: 2, pointsToWinPeriod: 21, mustWinByTwo: true, tiebreakPointsToWin: 15 },
  GRASS_VOLLEYBALL: { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 25, mustWinByTwo: true, tiebreakPointsToWin: 15 },
  PICKLEBALL: { periodsCount: 3, periodsToWin: 2, pointsToWinPeriod: 11, mustWinByTwo: true, tiebreakPointsToWin: 15 },
  SQUASH: { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 11, mustWinByTwo: true, tiebreakPointsToWin: null },
  THROWBALL: { periodsCount: 5, periodsToWin: 3, pointsToWinPeriod: 25, mustWinByTwo: true, tiebreakPointsToWin: 15 },
};

export function normalizeSportCode(sportName?: string | null): string {
  if (!sportName) return "DEFAULT";
  const mapped = getSportType(sportName);
  if (mapped) return mapped;
  return sportName.trim().toUpperCase().replace(/[\s-]+/g, "_");
}

export function isSetBasedSportName(sportName?: string | null): boolean {
  if (!sportName) return false;
  return SET_BASED_SPORT_TYPES.has(normalizeSportCode(sportName));
}

export function resolveEffectiveSetConfig(
  sportName?: string | null,
  matchConfig?: Partial<ScoringConfig> | null,
  defaultConfig?: Partial<ScoringConfig> | null
): EffectiveSetConfig {
  const sportType = normalizeSportCode(sportName);
  const fallback = DEFAULT_SET_RULES[sportType] || DEFAULT_SET_RULES.BADMINTON;

  const periodsCount =
    (matchConfig?.periodsCount && matchConfig.periodsCount > 0 ? matchConfig.periodsCount : null) ??
    (defaultConfig?.periodsCount && defaultConfig.periodsCount > 0 ? defaultConfig.periodsCount : null) ??
    fallback.periodsCount;

  const periodsToWin =
    (matchConfig?.periodsToWin && matchConfig.periodsToWin > 0 ? matchConfig.periodsToWin : null) ??
    (defaultConfig?.periodsToWin && defaultConfig.periodsToWin > 0 ? defaultConfig.periodsToWin : null) ??
    Math.ceil(periodsCount / 2);

  const pointsToWinPeriod =
    (matchConfig?.pointsToWinPeriod && matchConfig.pointsToWinPeriod > 0 ? matchConfig.pointsToWinPeriod : null) ??
    (defaultConfig?.pointsToWinPeriod && defaultConfig.pointsToWinPeriod > 0 ? defaultConfig.pointsToWinPeriod : null) ??
    fallback.pointsToWinPeriod;

  const mustWinByTwo =
    matchConfig?.mustWinByTwo !== undefined
      ? Boolean(matchConfig.mustWinByTwo)
      : defaultConfig?.mustWinByTwo !== undefined
        ? Boolean(defaultConfig.mustWinByTwo)
        : fallback.mustWinByTwo;

  const tiebreakPointsToWin =
    matchConfig?.tiebreakPointsToWin !== undefined
      ? matchConfig.tiebreakPointsToWin ?? null
      : defaultConfig?.tiebreakPointsToWin !== undefined
        ? defaultConfig.tiebreakPointsToWin ?? null
        : fallback.tiebreakPointsToWin;

  return {
    sportType,
    periodsCount,
    periodsToWin,
    pointsToWinPeriod,
    mustWinByTwo,
    tiebreakPointsToWin,
  };
}

export function buildSetEntries(
  periodsCount: number,
  existingPeriods?: Array<{ periodNumber: number; scoreTeamA: number; scoreTeamB: number }>
): SetScoreEntry[] {
  const count = Math.max(1, periodsCount, existingPeriods?.length ?? 0);
  const byNumber = new Map<number, { scoreTeamA: number; scoreTeamB: number }>();
  for (const period of existingPeriods || []) {
    byNumber.set(period.periodNumber, period);
  }
  return Array.from({ length: count }, (_, idx) => {
    const found = byNumber.get(idx + 1);
    return found
      ? { teamA: String(found.scoreTeamA), teamB: String(found.scoreTeamB) }
      : { teamA: "", teamB: "" };
  });
}

export function formatSetRulesSummary(config: EffectiveSetConfig): string {
  const deuce = config.mustWinByTwo ? " · Win by 2" : "";
  const cap = config.tiebreakPointsToWin ? ` · Cap ${config.tiebreakPointsToWin}` : "";
  return `Best of ${config.periodsCount} sets (first to ${config.periodsToWin}) · ${config.pointsToWinPeriod} pts${deuce}${cap}`;
}

export interface ValidatedSetResult {
  valid: boolean;
  error?: string;
  completeSets: Array<{ periodNumber: number; teamA: string; teamB: string }>;
  winsA: number;
  winsB: number;
  winnerSide: "A" | "B" | null;
  summary: string;
}

export function validateAndSummarizeSetScores(
  games: SetScoreEntry[],
  config: EffectiveSetConfig,
  selectedWinnerSide?: "A" | "B" | null,
  resultType = "WIN"
): ValidatedSetResult {
  const indexed = games.map((game, index) => ({
    teamA: game.teamA.trim(),
    teamB: game.teamB.trim(),
    periodNumber: index + 1,
  }));

  if (indexed.some((g) => Boolean(g.teamA) !== Boolean(g.teamB))) {
    return {
      valid: false,
      error: "Enter both participants' scores for each set.",
      completeSets: [],
      winsA: 0,
      winsB: 0,
      winnerSide: null,
      summary: "",
    };
  }

  for (let i = 0; i < indexed.length; i++) {
    const cur = indexed[i];
    if (i > 0 && (cur.teamA || cur.teamB) && indexed.slice(0, i).some((prev) => !prev.teamA || !prev.teamB)) {
      return {
        valid: false,
        error: "Enter set scores in order without skipping a set.",
        completeSets: [],
        winsA: 0,
        winsB: 0,
        winnerSide: null,
        summary: "",
      };
    }
    if (cur.teamA && cur.teamB) {
      if (!/^\d+$/.test(cur.teamA) || !/^\d+$/.test(cur.teamB)) {
        return {
          valid: false,
          error: "Set scores must be whole non-negative numbers.",
          completeSets: [],
          winsA: 0,
          winsB: 0,
          winnerSide: null,
          summary: "",
        };
      }
      if (Number(cur.teamA) === Number(cur.teamB)) {
        return {
          valid: false,
          error: `Set ${cur.periodNumber} must have a winner (no tied set scores).`,
          completeSets: [],
          winsA: 0,
          winsB: 0,
          winnerSide: null,
          summary: "",
        };
      }
    }
  }

  const completeSets = indexed.filter((g) => g.teamA !== "" && g.teamB !== "");
  const minSetsRequired = resultType === "WIN" ? Math.max(1, config.periodsToWin || 1) : 0;

  if (resultType === "WIN" && completeSets.length < minSetsRequired) {
    return {
      valid: false,
      error: `Enter the score for at least ${minSetsRequired} ${minSetsRequired === 1 ? "set" : "sets"}.`,
      completeSets,
      winsA: 0,
      winsB: 0,
      winnerSide: null,
      summary: "",
    };
  }

  const winsA = completeSets.filter((g) => Number(g.teamA) > Number(g.teamB)).length;
  const winsB = completeSets.filter((g) => Number(g.teamB) > Number(g.teamA)).length;
  const winnerSide = winsA === winsB ? null : winsA > winsB ? "A" : "B";

  if (resultType === "WIN" && (!winnerSide || (selectedWinnerSide && selectedWinnerSide !== winnerSide))) {
    return {
      valid: false,
      error: "The set scores must show a clear winner and match the selected winner.",
      completeSets,
      winsA,
      winsB,
      winnerSide,
      summary: "",
    };
  }

  const summary =
    completeSets.length > 0
      ? `Set scores: ${completeSets.map((g) => `Set ${g.periodNumber}: ${g.teamA}-${g.teamB}`).join("; ")}`
      : "";

  return {
    valid: true,
    completeSets,
    winsA,
    winsB,
    winnerSide,
    summary,
  };
}
