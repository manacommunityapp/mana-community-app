import type { GenericMatchState } from "../../../../services/sports/tournamentService";

/** The two scores on a match share card. Set sports show the set being played and the sets won. */
export function shareCardScores(state: GenericMatchState, setBased: boolean): [string, string] {
  const current = setBased ? state.periods?.find((p) => p.periodNumber === state.currentPeriod) : undefined;

  const side = (total: number | undefined, points: number | undefined, sets: number | undefined) => {
    if (!setBased) return String(total ?? 0);
    const won = `${sets ?? 0} ${sets === 1 ? "set" : "sets"}`;
    return state.status === "COMPLETED" ? won : `${points ?? 0} (${won})`;
  };

  return [
    side(state.scoreTeamA, current?.scoreTeamA, state.periodsWonA),
    side(state.scoreTeamB, current?.scoreTeamB, state.periodsWonB),
  ];
}

export function shareCardStatus(state: GenericMatchState): string {
  if (state.status === "COMPLETED") return state.resultNote || "MATCH CONCLUDED";
  return state.status === "LIVE" || state.status === "IN_PROGRESS" ? "LIVE SCORE" : "UPCOMING";
}
