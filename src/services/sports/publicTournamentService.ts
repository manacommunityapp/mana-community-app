import { apiClient } from "../common/apiClient";
import type { AuctionActionHistoryEntry } from "../../types/api";

export interface PrizeAwardItem {
  title: string;
  amount: string;
  recipient?: string | null;
}

export interface PrizeBreakdown {
  champion?: string | null;
  runnerUp?: string | null;
  thirdPlace?: string | null;
  individualAwards: PrizeAwardItem[];
}

export interface PublicSponsor {
  id: number;
  name: string;
  tier: string;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  tagline?: string | null;
}

export interface PublicConfigSummary {
  configId: number;
  eventId?: number | null;
  tournamentName: string;
  sportName: string;
  sportIcon?: string | null;
  auctionConfigId?: number | null;
}

export interface PublicMatch {
  matchId: number;
  configId?: number | null;
  tournamentName: string;
  sportName: string;
  roundLabel: string;
  teamAId?: number | null;
  teamAName: string;
  teamBId?: number | null;
  teamBName: string;
  scoreTeamA?: string | null;
  scoreTeamB?: string | null;
  winnerName?: string | null;
  status: string;
  scheduledAt?: string | null;
  venueName?: string | null;
  matchSummary?: string | null;
}

export interface PublicStandingRow {
  configId: number;
  teamName: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
}

export interface PublicAuctionTeam {
  id: number;
  teamName: string;
  ownerName?: string | null;
  colorHex?: string | null;
  totalBudget?: number | null;
  remainingBudget?: number | null;
  spent?: number | null;
}

export interface PublicAuctionPlayer {
  id: number;
  name: string;
  role?: string | null;
  status: string;
  basePrice?: number | null;
  soldPrice?: number | null;
  assignedTeamId?: number | null;
  assignedTeamName?: string | null;
}

export interface PublicTournamentMicrosite {
  tournamentId: number;
  name: string;
  description?: string | null;
  bannerImage?: string | null;
  communityName: string;
  eventDateStart?: string | null;
  eventDateEnd?: string | null;
  totalPrizePool?: number | null;
  prizeBreakdown?: PrizeBreakdown | null;
  sponsors: PublicSponsor[];
  configs: PublicConfigSummary[];
  matches: PublicMatch[];
  standings: PublicStandingRow[];
  teams: PublicAuctionTeam[];
  auctionPlayers: PublicAuctionPlayer[];
  bidHistory: AuctionActionHistoryEntry[];
  cachedAt: string;
}

export interface PublicMatchDetail {
  tournamentId?: number | null;
  tournamentName: string;
  communityName: string;
  match: PublicMatch;
  sponsors: PublicSponsor[];
}

export const publicTournamentService = {
  getMicrosite(tournamentId: number | string): Promise<PublicTournamentMicrosite> {
    return apiClient.get<PublicTournamentMicrosite>(`/api/sports/public/tournaments/${tournamentId}`);
  },

  getPublicMatch(matchId: number | string): Promise<PublicMatchDetail> {
    return apiClient.get<PublicMatchDetail>(`/api/sports/public/matches/${matchId}`);
  },

  updatePrizes(
    tournamentId: number,
    payload: { totalPrizePool: number | null; prizeBreakdown: PrizeBreakdown }
  ): Promise<PrizeBreakdown> {
    return apiClient.put<PrizeBreakdown>(`/api/sports/tournaments/${tournamentId}/prizes`, payload);
  },
};
