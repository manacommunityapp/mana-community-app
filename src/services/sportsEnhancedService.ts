import api from './axiosInstance';
import { apiClient } from './common/apiClient';
import type {
  CricketScorecard, PlayerProfile, LeaderboardEntry,
  LeaderboardCategory, LeaderboardPeriod, SportType,
  MatchPhoto, MatchRatingSummary, Badge,
} from '../types/sports-enhanced';

export const sportsEnhancedService = {
  // ── Cricket Scorecard ──────────────────────────────────────────
  async getScorecard(matchId: number): Promise<CricketScorecard> {
    const { data } = await api.get(`/sports/matches/${matchId}/scorecard`);
    return data;
  },

  async saveScorecard(matchId: number, payload: Partial<CricketScorecard>): Promise<CricketScorecard> {
    const { data } = await api.put(`/sports/matches/${matchId}/scorecard`, payload);
    return data;
  },

  // ── Player Profile ─────────────────────────────────────────────
  async getPlayerProfile(userId: number): Promise<PlayerProfile> {
    return apiClient.get<PlayerProfile>(`/sports/players/${userId}`);
  },

  async getMyProfile(): Promise<PlayerProfile> {
    return apiClient.get<PlayerProfile>('/sports/players/me');
  },

  // ── Leaderboard ────────────────────────────────────────────────
  async getLeaderboard(
    sport: SportType | 'ALL',
    category: LeaderboardCategory,
    period: LeaderboardPeriod,
  ): Promise<LeaderboardEntry[]> {
    const { data } = await api.get('/sports/leaderboard', {
      params: {
        sport:    sport === 'ALL' ? undefined : sport,
        category,
        period,
      },
    });
    return data;
  },

  // ── Badges ────────────────────────────────────────────────────
  async getAllBadges(): Promise<Badge[]> {
    return apiClient.get<Badge[]>('/sports/badges');
  },

  // ── Match Photos ───────────────────────────────────────────────
  async getMatchPhotos(matchId: number): Promise<MatchPhoto[]> {
    const { data } = await api.get(`/sports/matches/${matchId}/photos`);
    return data;
  },

  async uploadMatchPhoto(matchId: number, file: File, caption?: string): Promise<MatchPhoto> {
    const form = new FormData();
    form.append('file', file);
    if (caption) form.append('caption', caption);
    const { data } = await api.post(`/sports/matches/${matchId}/photos`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async togglePhotoLike(matchId: number, photoId: number): Promise<void> {
    await api.post(`/sports/matches/${matchId}/photos/${photoId}/like`);
  },

  async deleteMatchPhoto(matchId: number, photoId: number): Promise<void> {
    await api.delete(`/sports/matches/${matchId}/photos/${photoId}`);
  },

  // ── Peer Ratings ───────────────────────────────────────────────
  async getMatchRatings(matchId: number): Promise<MatchRatingSummary> {
    const { data } = await api.get(`/sports/matches/${matchId}/ratings`);
    return data;
  },

  async submitRatings(
    matchId: number,
    ratings: { playerId: number; stars: number; reaction?: string; isManOfMatch: boolean }[],
  ): Promise<void> {
    await api.post(`/sports/matches/${matchId}/ratings`, { ratings });
  },
};
