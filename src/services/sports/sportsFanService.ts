import { apiClient } from "../common/apiClient";
import type {
  FanLeaderboardEntry,
  FanMatchCard,
  FanPickRequest,
  FanPickResponse,
  FanProfile,
  MatchPollResponse,
  SquadAppearanceGridResponse,
} from "../../types/sports-fan";

export type FanMatchFilter = "ALL" | "OPEN" | "LIVE" | "COMPLETED";

export const sportsFanService = {
  getMatches(filter: FanMatchFilter = "ALL", sport: string = "CRICKET"): Promise<FanMatchCard[]> {
    return apiClient.get<FanMatchCard[]>(`/api/sports/fan-picks/matches?filter=${filter}&sport=${encodeURIComponent(sport)}`);
  },

  submitPick(payload: FanPickRequest): Promise<FanPickResponse> {
    return apiClient.post<FanPickResponse>("/api/sports/fan-picks", payload);
  },

  updatePick(matchId: number, payload: Omit<FanPickRequest, "matchId">): Promise<FanPickResponse> {
    return apiClient.put<FanPickResponse>(`/api/sports/fan-picks/${matchId}`, { ...payload, matchId });
  },

  getMyPickForMatch(matchId: number): Promise<FanPickResponse | null> {
    return apiClient.get<FanPickResponse | null>(`/api/sports/fan-picks/matches/${matchId}/my-pick`);
  },

  withdrawPick(matchId: number): Promise<void> {
    return apiClient.delete(`/api/sports/fan-picks/${matchId}`);
  },

  getLeaderboard(communityId?: number): Promise<FanLeaderboardEntry[]> {
    const query = communityId ? `?communityId=${communityId}` : "";
    return apiClient.get<FanLeaderboardEntry[]>(`/api/sports/fan-picks/leaderboard${query}`);
  },

  getMyProfile(): Promise<FanProfile> {
    return apiClient.get<FanProfile>("/api/sports/fan-picks/me");
  },

  resolveMatch(matchId: number): Promise<void> {
    return apiClient.post(`/api/sports/fan-picks/matches/${matchId}/resolve`);
  },

  upsertMatchPoll(matchId: number, payload: { question: string; options: string[] }): Promise<MatchPollResponse> {
    return apiClient.put<MatchPollResponse>(`/api/sports/fan-picks/matches/${matchId}/poll`, payload);
  },

  voteMatchPoll(matchId: number, selectedOption: string): Promise<MatchPollResponse> {
    return apiClient.post<MatchPollResponse>(`/api/sports/fan-picks/matches/${matchId}/poll/vote`, { selectedOption });
  },

  getSquadAppearances(configId: number): Promise<SquadAppearanceGridResponse> {
    return apiClient.get<SquadAppearanceGridResponse>(`/api/sports/fan-picks/squad-appearances?configId=${configId}`);
  },
};
