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

/** For these, `tiebreakPointsToWin` is the length of the deciding set. Elsewhere it caps a set. */
export function hasDecidingSet(sportType: string): boolean {
  return ["VOLLEYBALL", "BEACH_VOLLEYBALL", "GRASS_VOLLEYBALL", "THROWBALL"].includes(sportType);
}

type SetRules = Partial<ScoringConfig> | null | undefined;

/** Points a set is played to. */
export function setPointTarget(sportType: string, config: SetRules, setNumber: number): number {
  const target =
    config?.pointsToWinPeriod ?? DEFAULT_SET_RULES[sportType]?.pointsToWinPeriod ?? 21;
  if (!hasDecidingSet(sportType)) return target;
  const sets = config?.periodsCount ?? DEFAULT_SET_RULES[sportType].periodsCount;
  const deciding = config ? config.tiebreakPointsToWin : DEFAULT_SET_RULES[sportType].tiebreakPointsToWin;
  // A value of the set target or more is left over from when this field was read as a cap.
  return sets > 1 && setNumber >= sets && deciding && deciding < target ? deciding : target;
}

/** Whether a set at this score is over. */
export function isSetWon(
  scoreA: number,
  scoreB: number,
  sportType: string,
  config: SetRules,
  setNumber: number
): boolean {
  const target = setPointTarget(sportType, config, setNumber);
  const reached = scoreA >= target || scoreB >= target;
  const lead = Math.abs(scoreA - scoreB);
  const cap = hasDecidingSet(sportType)
    ? undefined
    : config?.tiebreakPointsToWin ??
      (sportType === "BADMINTON" ? 30 : sportType === "PICKLEBALL" ? 15 : undefined);

  if (cap && (scoreA >= cap || scoreB >= cap)) return true;
  if (sportType === "TENNIS") {
    return (reached && lead >= 2) || (Math.max(scoreA, scoreB) === 7 && Math.min(scoreA, scoreB) === 6);
  }
  if (config?.mustWinByTwo ?? true) return reached && lead >= 2;
  return reached;
}

export function formatSetRulesSummary(config: EffectiveSetConfig): string {
  const deuce = config.mustWinByTwo ? " · Win by 2" : "";
  const limit = hasDecidingSet(config.sportType) ? "Deciding set" : "Cap";
  const cap = config.tiebreakPointsToWin ? ` · ${limit} ${config.tiebreakPointsToWin}` : "";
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
