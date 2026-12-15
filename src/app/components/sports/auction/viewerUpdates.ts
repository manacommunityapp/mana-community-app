/**
 * Keeps a viewer's auction screen current from the pushed events alone.
 *
 * With hundreds of people watching, reloading on every bid would be thousands of requests at once,
 * far past the server's limits, and the organiser's own buttons share those limits. So viewers
 * apply each bid themselves and spread the few reloads they still need over several seconds.
 */
import type { AuctionBidResponse, AuctionTeam, PlayerWithBidResponse } from "../../../../types/api";

export interface IncrementRules {
  threshold: number;
  below: number;
  above: number;
}

export function applyBidToPlayer(
  player: PlayerWithBidResponse, bid: AuctionBidResponse, rules: IncrementRules,
): PlayerWithBidResponse {
  const nextIncrement = bid.bidAmount >= rules.threshold ? rules.above : rules.below;
  return {
    ...player,
    currentBid: bid.bidAmount,
    currentBidTeamName: bid.teamName,
    nextIncrement,
    nextBid: bid.bidAmount + nextIncrement,
  };
}

/** The leading bid holds money back: it moves from the previous leader to the new one. */
export function applyBidToTeams(
  teams: AuctionTeam[], bid: AuctionBidResponse, previous: { teamId: number; amount: number } | null,
): AuctionTeam[] {
  return teams.map((team) => {
    let change = 0;
    if (previous && team.id === previous.teamId) change -= previous.amount;
    if (team.id === bid.teamId) change += bid.bidAmount;
    if (change === 0) return team;
    const reservedBudget = Math.max(0, (team.reservedBudget ?? 0) + change);
    return { ...team, reservedBudget, availableBudget: Math.max(0, (team.remainingBudget ?? 0) - reservedBudget) };
  });
}

/**
 * Runs each kind of reload once, after a random delay, so that viewers do not all ask the server in
 * the same instant. A newer request of the same kind replaces the one still waiting.
 */
export function createSpreadRefresh(maxDelayMs: number, random: () => number = Math.random) {
  const waiting = new Map<string, { timer: ReturnType<typeof setTimeout>; run: () => void }>();
  return {
    schedule(kind: string, run: () => void): void {
      const pending = waiting.get(kind);
      if (pending) {
        pending.run = run;
        return;
      }
      const entry = { run, timer: setTimeout(() => {
        waiting.delete(kind);
        entry.run();
      }, Math.floor(random() * maxDelayMs)) };
      waiting.set(kind, entry);
    },
    cancel(): void {
      waiting.forEach(({ timer }) => clearTimeout(timer));
      waiting.clear();
    },
  };
}

/**
 * Which of the large lists the auction page loads. Organisers work with all of them. A viewer
 * gets only what the open tab shows, so a big audience does not ask for them all at once.
 */
export function listsToLoad(managesAuction: boolean, tab: string) {
  return {
    eventDetails: managesAuction || tab === 'overview' || tab === 'teams',
    registrations: managesAuction || tab === 'players' || tab === 'registrations',
    members: managesAuction,
  };
}
