import { describe, expect, it, vi } from "vitest";
import { applyBidToPlayer, applyBidToTeams, createSpreadRefresh, listsToLoad } from './viewerUpdates';
import type { AuctionBidResponse, AuctionTeam, PlayerWithBidResponse } from "../../../../types/api";

const bid = (teamId: number, bidAmount: number) => ({ teamId, bidAmount, teamName: `T${teamId}` }) as AuctionBidResponse;
const rules = { threshold: 10000, below: 1000, above: 5000 };
const team = (id: number, reservedBudget: number) =>
  ({ id, remainingBudget: 50000, reservedBudget, availableBudget: 50000 - reservedBudget }) as AuctionTeam;

describe("viewer updates from a pushed bid", () => {
  it("shows the new leader and the next bid", () => {
    const player = { playerId: 1, currentBid: 2000, nextBid: 3000 } as PlayerWithBidResponse;
    expect(applyBidToPlayer(player, bid(2, 3000), rules))
      .toMatchObject({ currentBid: 3000, currentBidTeamName: "T2", nextBid: 4000, nextIncrement: 1000 });
    expect(applyBidToPlayer(player, bid(2, 10000), rules)).toMatchObject({ nextBid: 15000 });
  });

  it("moves the held money from the previous leader to the new one", () => {
    const teams = applyBidToTeams([team(1, 2000), team(2, 0), team(3, 0)], bid(2, 3000), { teamId: 1, amount: 2000 });
    expect(teams.map(t => t.availableBudget)).toEqual([50000, 47000, 50000]);
  });

  it("handles a team outbidding the amount it already holds", () => {
    const [updated] = applyBidToTeams([team(1, 2000)], bid(1, 4000), { teamId: 1, amount: 2000 });
    expect(updated.reservedBudget).toBe(4000);
  });
});

describe("createSpreadRefresh", () => {
  it("delays a reload and runs only the latest of each kind", () => {
    vi.useFakeTimers();
    const spread = createSpreadRefresh(8000, () => 0.5);
    const first = vi.fn();
    const latest = vi.fn();

    spread.schedule("teams", first);
    spread.schedule("teams", latest);
    vi.advanceTimersByTime(3999);
    expect(latest).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("forgets what is waiting when cancelled", () => {
    vi.useFakeTimers();
    const spread = createSpreadRefresh(1000);
    const run = vi.fn();
    spread.schedule("teams", run);
    spread.cancel();
    vi.advanceTimersByTime(2000);
    expect(run).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

describe('what the auction page loads', () => {
  it('keeps the large lists away from someone watching the live tab', () => {
    expect(listsToLoad(false, 'live')).toEqual({ eventDetails: false, registrations: false, members: false });
    expect(listsToLoad(false, 'results')).toEqual({ eventDetails: false, registrations: false, members: false });
  });

  it('loads what a viewer opens, never the members', () => {
    expect(listsToLoad(false, 'players')).toMatchObject({ registrations: true, members: false });
    expect(listsToLoad(false, 'registrations')).toMatchObject({ registrations: true, members: false });
    expect(listsToLoad(false, 'overview')).toMatchObject({ eventDetails: true, members: false });
  });

  it('gives organisers everything', () => {
    expect(listsToLoad(true, 'live')).toEqual({ eventDetails: true, registrations: true, members: true });
  });
});
