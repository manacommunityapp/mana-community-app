import { apiClient } from "../common/apiClient";
import type { PlayoffScheduleInput, PlayoffMatchDraft, RoundTimingAnchor } from "../../app/components/scheduler/playoffSchedule";
import type { ScheduleGenerationLog, PaginatedResponse } from "../../types/api";

export type FeedVisibilityLevel = "tournament" | "event" | "match";
export type FeedPostPolicy = "FINALS_ONLY" | "KNOCKOUTS_ONLY" | "ALL_MATCHES" | "NONE" | "CUSTOM";

export interface FeedBroadcastSettings {
  showInFeed: boolean;
  explicit?: boolean;
  feedPostPolicy?: FeedPostPolicy;
  feedPostStages?: string;
  postToFeed?: boolean | null;
}

/** A match shown in the community feed "Live Now" strip. */
export interface FeedLiveMatch {
  matchId: number;
  configId?: number | null;
  eventId?: number | null;
  sportName?: string | null;
  tournamentName?: string | null;
  eventName?: string | null;
  roundName?: string | null;
  teamAName: string;
  teamBName: string;
  teamAId?: number | null;
  teamBId?: number | null;
  teamALogo?: string | null;
  teamBLogo?: string | null;
  teamAFlat?: string | null;
  teamBFlat?: string | null;
  scoreTeamA?: string | null;
  scoreTeamB?: string | null;
  status: "LIVE" | "COMPLETED" | string;
  winnerName?: string | null;
  scheduledAt?: string | null;
  completedAt?: string | null;
  venueName?: string | null;
}

export interface TournamentTypeInfo {
  id: string;
  name: string;
  description: string;
  teamRange: string;
  formatNote: string;
}

export interface TournamentDropdownItem {
  id: number;
  name: string;
  eventDateStart?: string;
  eventDateEnd?: string;
  maxParticipants?: number;
  status?: string;
}

export interface EventInfo {
  id: number;
  name: string;
  tournamentId?: number | null;
  tournamentName?: string;
  sportId: number;
  sportName: string;
  communityId: number;
  communityName: string;
  eventDateStart: string;
  eventDateEnd: string;
  status: string;
  totalTeams: number;
  venueId?: number;
  venueName?: string;
  gender?: string;
  minAge?: number | null;
  maxAge?: number | null;
  categoryName?: string;
  format?: string[] | string;
  formats?: string[];
  minPlayers?: number;
  maxPlayers?: number;
  scheduleConfigured?: boolean;
  scheduleConfigId?: number | null;
  scheduleStatus?: string | null;
  totalMatches?: number;
  draftMatches?: number;
  scheduledMatches?: number;
  liveMatches?: number;
  completedMatches?: number;
  nextMatchAt?: string | null;
  operationalPhase?: string;
  scheduleSummary?: {
    scheduleConfigured?: boolean;
    configId?: number | null;
    configStatus?: string | null;
    totalMatches?: number;
    draftMatches?: number;
    scheduledMatches?: number;
    liveMatches?: number;
    completedMatches?: number;
    nextMatchAt?: string | null;
  };
}

import type { TournamentBreak } from "../../app/components/scheduler/breakScheduleUtils";

export interface ConfigInfo {
  id: number;
  tournamentName: string;
  tournamentType: string;
  eventName: string;
  eventId: number;
  totalTeams: number;
  startDate: string;
  endDate: string;
  status: string;
  numberOfGroups?: number;
  teamsAdvancingPerGroup?: number;
  swissRounds?: number;
  matchDurationMinutes?: number;
  breakBetweenMatchesMinutes?: number;
  breaksConfig?: TournamentBreak[];
  endTime?: string;
  matchDays?: number[];
  roundTimings?: Record<string, RoundTimingAnchor>;
  venueId?: number;
  pointsForWin?: number;
  pointsForDraw?: number;
  pointsForLoss?: number;
  thirdPlaceMatch?: boolean;
  hasSeeding?: boolean;
  seedingOrder?: string;
  byesFirstRoundOnly?: boolean;
  showByesInBracket?: boolean;
  limitMatchesPerDay?: boolean;
  maxMatchesPerDay?: number;
  usePlayoffDays?: boolean;
  playoffDays?: number[] | null;
  venueAssignType?: string;
  playoffRoundDates?: Record<string, string> | null;
  playoffRoundTimes?: Record<string, string> | null;
  playoffRoundDurations?: Record<string, string> | null;
  playoffRoundModes?: Record<string, 'sequential' | 'same_time' | string> | null;
  sportName?: string;
  tournamentId?: number;
  showInFeed?: boolean | null;
  totalMatches?: number;
  draftMatches?: number;
  scheduledMatches?: number;
  liveMatches?: number;
  completedMatches?: number;
  nextMatchAt?: string | null;
  operationalPhase?: string;
}

// ─── Match Result Types ──────────────────────────────────────────────────────

export interface MatchResultRequestData {
  matchId: number;
  winnerTeamId?: number | null;
  winnerName?: string;
  winnerSide?: "A" | "B" | string;
  scoreTeamA?: string;
  scoreTeamB?: string;
  matchNotes?: string;
  runsTeamA?: number;
  runsTeamB?: number;
  oversTeamA?: number;
  oversTeamB?: number;
  tossWinnerTeamId?: number | null;
  tossDecision?: string;
  preserveDownstream?: boolean;
}

export type TossDecision = "BAT" | "BOWL" | "KICKOFF" | "DEFEND" | "RAID" | "SERVE" | "RECEIVE" | "GO_FIRST" | "GO_SECOND";

export interface MatchTossRequestData {
  tossWinnerTeamId: number;
  tossDecision: TossDecision;
}

export interface MatchResultDetailRequestData {
  matchId: number;
  winnerTeamId?: number | null;
  winnerName?: string;
  winnerSide?: string;
  resultType?: string;
  scoreTeamA?: string;
  scoreTeamB?: string;
  winMargin?: string;
  matchNotes?: string;
  matchSummary?: string;
  tossWinnerTeamId?: number | null;
  tossDecision?: string;
  manOfMatchPlayerId?: number | null;
  bestBatterPlayerId?: number | null;
  bestBowlerPlayerId?: number | null;
  umpires?: string;
  runsTeamA?: number;
  runsTeamB?: number;
  oversTeamA?: number;
  oversTeamB?: number;
  innings?: InningsRequestData[];
  preserveDownstream?: boolean;
}

export interface InningsRequestData {
  inningsNumber: number;
  battingTeamId: number;
  bowlingTeamId: number;
  totalRuns: number;
  totalWickets: number;
  totalOvers: string;
  extras: number;
  extrasDetail?: string;
  target?: number;
  batting?: BattingEntryData[];
  bowling?: BowlingEntryData[];
  fallOfWickets?: string;
}

export interface BattingEntryData {
  playerId: number;
  battingPosition: number;
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  dismissalType?: string;
  dismissedByPlayerId?: number;
  fielderPlayerId?: number;
}

export interface BowlingEntryData {
  playerId: number;
  bowlingOrder: number;
  oversBowled: string;
  maidens: number;
  runsConceded: number;
  wicketsTaken: number;
  dotBalls: number;
  wides: number;
  noBalls: number;
}

export interface MatchDetailData {
  matchId: number;
  sportName?: string;
  roundName: string;
  matchNumber: number;
  scheduledAt: string;
  status: string;
  teamA: { id: number | null; name: string; color: string; logoUrl?: string | null };
  teamB: { id: number | null; name: string; color: string; logoUrl?: string | null };
  resultType?: string;
  scoreTeamA?: string;
  scoreTeamB?: string;
  winMargin?: string;
  winnerName?: string;
  matchSummary?: string;
  matchNotes?: string;
  tossWinnerName?: string;
  tossDecision?: string;
  manOfMatch?: { id: number; name: string; teamName: string };
  bestBatter?: { id: number; name: string; teamName: string };
  bestBowler?: { id: number; name: string; teamName: string };
  umpires?: string;
  venueName?: string;
  courtName?: string;
  innings?: InningsDetailData[];
  topRunScorers?: PlayerStatsData[];
  topWicketTakers?: PlayerStatsData[];
}

export interface BatchRescheduleRequest {
  configId?: number;
  mode: 'TIME_SHIFT' | 'NEW_DATE';
  delayMinutes?: number;
  newDate?: string;
  startTime?: string;
  intervalMinutes?: number;
  fromDateTime?: string;
  matchIds?: number[];
}

export interface BatchRescheduleResponse {
  updatedCount: number;
  message: string;
  updatedMatches: any[];
}

export interface InningsDetailData {
  inningsNumber: number;
  battingTeamId?: number;
  battingTeamName: string;
  bowlingTeamName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: string;
  extras: number;
  extrasDetail?: string;
  target?: number;
  runRate: string;
  batting: BattingRowData[];
  bowling: BowlingRowData[];
  fallOfWickets?: string;
}

export interface BattingRowData {
  playerId: number;
  playerName: string;
  battingPosition: number;
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: string;
  dismissalType?: string;
  dismissedBy?: string;
  fielder?: string;
}

export interface BowlingRowData {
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
}

export interface PlayerStatsData {
  playerId: number;
  playerName: string;
  teamName: string;
  matchesPlayed: number;
  totalRuns: number;
  totalWickets: number;
  battingAverage: string;
  strikeRate: string;
  economyRate: string;
  manOfMatchCount: number;
}

// ─── Live Scoring Types ─────────────────────────────────────────────────────

export interface BallEventRequestData {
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
  expectedVersion?: number;
  fencingToken?: number;
}

export interface BallEventData {
  id: number;
  matchId: number;
  inningsNumber: number;
  overNumber: number;
  ballNumber: number;
  deliveryNumber: number;
  runsScored: number;
  isBoundary: boolean;
  isSix: boolean;
  extrasType?: string;
  extrasRuns: number;
  isWicket: boolean;
  dismissalType?: string;
  dismissedPlayerId?: number;
  dismissedPlayerName?: string;
  fielderId?: number;
  fielderName?: string;
  batsmanId: number;
  batsmanName: string;
  nonStrikerId?: number;
  nonStrikerName?: string;
  bowlerId: number;
  bowlerName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: string;
  commentary?: string;
  timestamp?: string;
  matchVersion?: number;
  scorerFencingToken?: number;
}

export interface LiveMatchStateData {
  matchId: number;
  roundName?: string;
  tournamentName?: string;
  eventName?: string;
  status: string;
  currentInnings: number;
  innings1: InningsStateData;
  innings2: InningsStateData;
  batsmanOnStrikeId?: number;
  batsmanOnStrikeName?: string;
  batsmanNonStrikeId?: number;
  batsmanNonStrikeName?: string;
  currentBowlerId?: number;
  currentBowlerName?: string;
  recentBalls: BallEventData[];
  teamAName: string;
  teamBName: string;
  teamAColor: string;
  teamBColor: string;
  teamAId?: number;
  teamBId?: number;
  teamALogo?: string | null;
  teamBLogo?: string | null;
  teamACaptainName?: string | null;
  teamBCaptainName?: string | null;
  target?: number;
  oversLimit?: number;
  maxOversPerBowler?: number;
  ballsPerOver?: number;
  tossWinnerTeamId?: number;
  tossDecision?: string;
  resultNote?: string;
  tossWinner?: string;
  currentBatsman1?: any;
  matchVersion?: number;
  scorerFencingToken?: number;
  paused?: boolean;
}

export interface EditBallRequestData {
  inningsNumber: number;
  batsmanId?: number;
  nonStrikerId?: number;
  bowlerId?: number;
  runsScored?: number;
  isBoundary?: boolean;
  isSix?: boolean;
  extrasType?: string;
  extrasRuns?: number;
  isWicket?: boolean;
  dismissalType?: string;
  dismissedPlayerId?: number;
  fielderId?: number;
  commentary?: string;
  reason: string;
  expectedVersion?: number;
  fencingToken?: number;
}

export interface InningsStateData {
  battingTeamId?: number;
  battingTeamName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: string;
  runRate: string;
  batters: BatterStateData[];
  bowlers: BowlerStateData[];
  thisOver: string[];
}

export interface BatterStateData {
  playerId: number;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: string;
  isOut: boolean;
  dismissalText?: string;
}

export interface BowlerStateData {
  playerId: number;
  playerName: string;
  overs: string;
  runs: number;
  wickets: number;
  maidens: number;
  economy: string;
  dots: number;
}

// ─── Generic Scoring Types ──────────────────────────────────────────────────

export interface GenericScoreRequest {
  matchId: number;
  teamId: number;
  playerId?: number;
  eventType: string;
  periodNumber: number;
  matchMinute?: number;
  pointsAwarded?: number;
  description?: string;
  secondaryPlayerId?: number;
  commandId?: string;
  expectedVersion?: number;
  fencingToken?: number;
}

export interface GenericScoreEvent {
  id: number;
  matchId: number;
  teamId: number;
  teamName: string;
  playerId?: number;
  playerName?: string;
  eventType: string;
  periodNumber: number;
  matchMinute?: number;
  pointsAwarded: number;
  description?: string;
  secondaryPlayerId?: number;
  secondaryPlayerName?: string;
  timestamp?: string;
}

export interface PeriodScore {
  periodNumber: number;
  periodLabel: string;
  scoreTeamA: number;
  scoreTeamB: number;
}

export interface ScoringConfig {
  id?: number;
  configId?: number;
  sportType: string;
  periodsCount: number;
  pointsToWinPeriod?: number;
  mustWinByTwo: boolean;
  periodsToWin?: number;
  periodDurationMinutes?: number;
  hasOvertime: boolean;
  hasPenaltyShootout: boolean;
  tiebreakPointsToWin?: number;
  scoringRulesJson?: string;
  oversPerInnings?: number;
  maxOversPerBowler?: number;
  ballsPerOver?: number;
  breakDurationMinutes?: number;
  targetScore?: number;
}

export interface GenericMatchState {
  matchId: number;
  roundName?: string;
  tournamentName?: string;
  eventName?: string;
  status: string;
  sportType: string;
  teamAId: number;
  teamAName: string;
  teamAColor: string;
  teamALogo?: string | null;
  teamBId: number;
  teamBName: string;
  teamBColor: string;
  teamBLogo?: string | null;
  currentPeriod: number;
  scoreTeamA: number;
  scoreTeamB: number;
  periodsWonA: number;
  periodsWonB: number;
  periods: PeriodScore[];
  recentEvents: GenericScoreEvent[];
  tossWinnerTeamId?: number | null;
  tossDecision?: TossDecision | null;
  scoringConfig?: ScoringConfig;
  scoreA?: number;
  scoreB?: number;
  setsWonA?: number;
  setsWonB?: number;
  sport?: string;
  resultNote?: string;
  matchFormat?: string;
  matchVersion?: number;
  scorerFencingToken?: number;
}

export interface PlayerMatchStats {
  playerId: number;
  playerName: string;
  teamName: string;
  sportType: string;
  stats: Record<string, any>;
}

// ─── Generic Leaderboard Types ──────────────────────────────────────────────

export interface GenericLeaderboardEntry {
  playerId: number;
  playerName: string;
  teamId: number;
  teamName: string;
  category: string;
  value: number;
  matchesPlayed: number;
  rank: number;
}

// ─── Race / Time-Based Sports Types ─────────────────────────────────────────

/** Someone who can be given a time. `playerId` is null for an entrant known only as a team. */
export interface RaceAthlete {
  playerId: number | null;
  teamId: number | null;
  name: string;
  teamName: string | null;
}

export interface RaceResultRequest {
  matchId: number;
  /** Left out for an entrant with no player record yet; the server makes one from `teamId`. */
  playerId?: number;
  teamId?: number;
  heatNumber?: number;
  laneNumber?: number;
  finishTimeMillis?: number;
  formattedTime?: string;
  raceStatus: "FINISHED" | "DNF" | "DNS" | "DQ";
  splitTimes?: string[];
  notes?: string;
}

export interface RaceResult {
  id: number;
  matchId: number;
  playerId: number;
  playerName: string;
  teamId?: number;
  teamName?: string;
  heatNumber?: number;
  laneNumber?: number;
  finishTimeMillis?: number;
  formattedTime?: string;
  raceStatus: string;
  overallRank?: number;
  heatRank?: number;
  personalBestMillis?: number;
  isPersonalBest?: boolean;
  splitTimes?: string[];
  notes?: string;
}

// Module-level caches for /tournament/{configId}/matches
const inFlightMatchesPromises = new Map<number, Promise<any[]>>();
interface MatchesCacheEntry {
  data: any[];
  timestamp: number;
}
const matchesCache = new Map<number, MatchesCacheEntry>();
const MATCHES_CACHE_TTL_MS = 5000;

export function invalidateMatchesCache(configId?: number): void {
  if (configId != null) {
    matchesCache.delete(configId);
    inFlightMatchesPromises.delete(configId);
  } else {
    matchesCache.clear();
    inFlightMatchesPromises.clear();
  }
}

export const tournamentService = {
  /** GET /api/tournament/types */
  async getTournamentTypes(): Promise<TournamentTypeInfo[]> {
    return apiClient.get<TournamentTypeInfo[]>("/tournament/types");
  },

  /** GET /api/tournament/tournaments */
  async getTournamentsForDropdown(): Promise<TournamentDropdownItem[]> {
    try {
      const data = await apiClient.get<TournamentDropdownItem[]>("/tournament/tournaments");
      return Array.isArray(data) ? data : [];
    } catch (_err) {
      try {
        const fallback = await apiClient.get<any[]>("/tournaments/community");
        if (Array.isArray(fallback)) {
          return fallback.map((t) => ({
            id: t.id,
            name: t.name,
            eventDateStart: t.eventDateStart,
            eventDateEnd: t.eventDateEnd,
            maxParticipants: t.maxParticipants,
            status: t.registrationStatus,
          }));
        }
      } catch {
        // ignore
      }
      return [];
    }
  },

  /** GET /api/tournament/events */
  async getEventsForDropdown(communityId?: number): Promise<EventInfo[]> {
    try {
      const url = communityId ? `/tournament/events?communityId=${communityId}` : "/tournament/events";
      const data = await apiClient.get<EventInfo[]>(url);
      return Array.isArray(data) ? data : [];
    } catch (_err) {
      return [];
    }
  },

  /** GET /api/tournament/configs */
  async getConfigs(): Promise<ConfigInfo[]> {
    try {
      const data = await apiClient.get<ConfigInfo[]>("/tournament/configs");
      return Array.isArray(data) ? data : [];
    } catch (_err) {
      return [];
    }
  },

  /** Strict analytics read that preserves API errors so the admin dashboard can flag missing schedule data. */
  async getConfigsForAnalytics(): Promise<ConfigInfo[]> {
    const data = await apiClient.get<ConfigInfo[]>("/tournament/configs");
    return Array.isArray(data) ? data : [];
  },

  /** POST /api/tournament/config */
  async createConfig(data: any): Promise<ConfigInfo> {
    return apiClient.post<ConfigInfo>("/tournament/config", data);
  },

  /** PUT /api/tournament/config/{id} */
  async updateConfig(id: number, data: any): Promise<ConfigInfo> {
    return apiClient.put<ConfigInfo>(`/tournament/config/${id}`, data);
  },

  /** DELETE /api/tournament/config/{id} - Delete draft tournament configuration */
  async deleteConfig(id: number): Promise<void> {
    return apiClient.delete<void>(`/tournament/config/${id}`);
  },

  /** POST /api/tournament/config/{id}/publish - Publish tournament configuration and fixtures */
  async publishTournamentConfig(id: number): Promise<ConfigInfo> {
    return apiClient.post<ConfigInfo>(`/tournament/config/${id}/publish`);
  },

  /** GET /api/tournament/{configId}/teams */
  async getConfigTeams(configId: number): Promise<any[]> {
    try {
      const data = await apiClient.get<any[]>(`/tournament/${configId}/teams`);
      return Array.isArray(data) ? data : [];
    } catch (_err) {
      return [];
    }
  },

  /** POST /api/tournament/{configId}/manual/groups/assign */
  async assignTeamsToGroups(configId: number, assignments: { teamId: number | string, groupId: string }[]): Promise<string> {
    const payload = assignments.map(a => ({
      teamId: Number(a.teamId),
      groupId: a.groupId,
    })).filter(a => !isNaN(a.teamId) && a.teamId > 0);
    return apiClient.post<string>(`/tournament/${configId}/manual/groups/assign`, payload);
  },

  /** POST /api/tournament/{configId}/manual/matches */
  async scheduleManualMatch(configId: number, matchData: {
    homeTeamId: number | string | null;
    awayTeamId: number | string | null;
    matchType: string;
    stage: string;
    startTime: string;
    venueId?: number | null;
    courtId?: number | null;
    durationMinutes?: number;
    homeName?: string | null;
    awayName?: string | null;
    homeFlat?: string | null;
    awayFlat?: string | null;
  }): Promise<any> {
    const payload = {
      homeTeamId: (matchData.homeTeamId && !isNaN(Number(matchData.homeTeamId))) ? Number(matchData.homeTeamId) : null,
      awayTeamId: (matchData.awayTeamId && !isNaN(Number(matchData.awayTeamId))) ? Number(matchData.awayTeamId) : null,
      matchType: matchData.matchType,
      stage: matchData.stage,
      startTime: matchData.startTime,
      venueId: (matchData.venueId && !isNaN(Number(matchData.venueId))) ? Number(matchData.venueId) : null,
      courtId: (matchData.courtId && !isNaN(Number(matchData.courtId))) ? Number(matchData.courtId) : null,
      durationMinutes: matchData.durationMinutes || 60,
      homeName: matchData.homeName || null,
      awayName: matchData.awayName || null,
      homeFlat: matchData.homeFlat || null,
      awayFlat: matchData.awayFlat || null,
    };
    return apiClient.post<any>(`/tournament/${configId}/manual/matches`, payload);
  },

  /** DELETE /api/tournament/match/{matchId} - Delete an individual match */
  async deleteMatch(matchId: number): Promise<void> {
    return apiClient.delete<void>(`/tournament/match/${matchId}`);
  },

  /** PUT /api/tournament/match/{matchId}/reschedule - Update scheduled date/time and optional venue/court */
  async rescheduleMatch(matchId: number, data: { scheduledAt: string; venue?: string; court?: string }): Promise<any> {
    invalidateMatchesCache();
    return apiClient.put<any>(`/tournament/match/${matchId}/reschedule`, data);
  },

  /** PUT /api/tournament/match/{matchId}/participants - Assign or update participants on any pre-score or pre-finish match. */
  async updateKnockoutMatchParticipants(
    matchId: number,
    data: {
      teamAId?: number | null;
      teamBId?: number | null;
      scheduledAt?: string | null;
      allowDuplicateInRound?: boolean;
    }
  ): Promise<any> {
    invalidateMatchesCache();
    return apiClient.put<any>(`/tournament/match/${matchId}/participants`, data);
  },

  /** PUT /api/tournament/match/{matchId}/admin-fix - Admin: set winner, reset result, or re-link the next round. */
  async adminFixKnockoutMatch(matchId: number, data: { winnerTeamId?: number | null; resetResult?: boolean; nextMatchId?: number | null; nextSlot?: "A" | "B" | null }): Promise<any> {
    invalidateMatchesCache();
    return apiClient.put<any>(`/tournament/match/${matchId}/admin-fix`, data);
  },

  /** POST /api/tournament/{configId}/matches/batch-reschedule - Batch reschedule / time-shift remaining uncompleted matches */
  async batchRescheduleMatches(configId: number, data: BatchRescheduleRequest): Promise<BatchRescheduleResponse> {
    invalidateMatchesCache(configId);
    return apiClient.post<BatchRescheduleResponse>(`/tournament/${configId}/matches/batch-reschedule`, data);
  },

  /** PUT /api/tournament/{configId}/matches/status - Publish schedule */
  async publishSchedule(configId: number): Promise<any> {
    return this.updateMatchesStatus(configId, 'PUBLISHED');
  },

  /** POST /api/tournament/{configId}/matches/bulk - Save all generated matches */
  async saveMatchesBulk(configId: number, matches: any[]): Promise<any> {
    invalidateMatchesCache(configId);
    return apiClient.post<any>(`/tournament/${configId}/matches/bulk`, { matches });
  },

  /** GET /api/tournament/{configId}/schedule - Fetch full schedule including groups, standings, and matches */
  async getSchedule(configId: number): Promise<any> {
    try {
      return await apiClient.get<any>(`/tournament/${configId}/schedule`);
    } catch (_err) {
      return { configId, groups: [], rounds: [], allMatches: [] };
    }
  },

  /** Invalidate in-memory matches cache for a config or all configs */
  invalidateMatchesCache(configId?: number): void {
    invalidateMatchesCache(configId);
  },

  /** GET /api/tournament/{configId}/matches - Fetch all matches for a config with in-flight deduplication and short TTL caching */
  async getMatchesByConfigId(configId: number, forceRefresh = false): Promise<any[]> {
    if (!configId) return [];

    // 1. Check TTL cache if not forcing refresh
    if (!forceRefresh) {
      const cached = matchesCache.get(configId);
      if (cached && Date.now() - cached.timestamp < MATCHES_CACHE_TTL_MS) {
        return [...cached.data];
      }
    }

    // 2. In-flight request deduplication: return existing promise if already in-flight
    const existingPromise = inFlightMatchesPromises.get(configId);
    if (existingPromise && !forceRefresh) {
      return existingPromise;
    }

    // 3. Dispatch HTTP request and store in-flight promise
    const fetchPromise = (async () => {
      try {
        const data = await apiClient.get<any[]>(`/tournament/${configId}/matches`);
        const result = Array.isArray(data) ? data : [];
        matchesCache.set(configId, { data: result, timestamp: Date.now() });
        return result;
      } catch (_err) {
        return [];
      } finally {
        inFlightMatchesPromises.delete(configId);
      }
    })();

    inFlightMatchesPromises.set(configId, fetchPromise);
    return fetchPromise;
  },

  /** Strict analytics read; shares the same deduplication and short TTL cache. */
  async getMatchesByConfigIdForAnalytics(configId: number, forceRefresh = false): Promise<any[]> {
    if (!configId) return [];

    if (!forceRefresh) {
      const cached = matchesCache.get(configId);
      if (cached && Date.now() - cached.timestamp < MATCHES_CACHE_TTL_MS) {
        return [...cached.data];
      }
    }

    const existingPromise = inFlightMatchesPromises.get(configId);
    if (existingPromise && !forceRefresh) {
      return existingPromise;
    }

    const fetchPromise = (async () => {
      try {
        const data = await apiClient.get<any[]>(`/tournament/${configId}/matches`);
        const result = Array.isArray(data) ? data : [];
        matchesCache.set(configId, { data: result, timestamp: Date.now() });
        return result;
      } finally {
        inFlightMatchesPromises.delete(configId);
      }
    })();

    inFlightMatchesPromises.set(configId, fetchPromise);
    return fetchPromise;
  },

  /** Alias for getMatchesByConfigId */
  async getSavedMatchesByConfigId(configId: number, forceRefresh = false): Promise<any[]> {
    return this.getMatchesByConfigId(configId, forceRefresh);
  },

  /** PUT /api/tournament/{configId}/matches/status - Update status of all matches */
  async updateMatchesStatus(configId: number, status: 'SCHEDULED' | 'DRAFT' | 'PUBLISHED'): Promise<any> {
    invalidateMatchesCache(configId);
    return apiClient.put<any>(`/tournament/${configId}/matches/status`, { status });
  },

  /** DELETE /api/tournament/{configId}/matches - Delete all matches for a config */
  async deleteMatchesByConfigId(configId: number): Promise<any> {
    invalidateMatchesCache(configId);
    return apiClient.delete<any>(`/tournament/${configId}/matches`);
  },

  /** POST /api/tournament/playoff/generate - Stateless: generate the playoff (rounds-to-final) bracket */
  async generatePlayoffBracket(input: PlayoffScheduleInput): Promise<PlayoffMatchDraft[]> {
    return apiClient.post<PlayoffMatchDraft[]>("/tournament/playoff/generate", input);
  },

  /**
   * POST /api/tournament/schedule/save - Unified, deferred transactional save.
   * Persists the config + all customized matches together in one transaction.
   * Replaces the separate createConfig + saveMatchesBulk + updateMatchesStatus calls.
   */
  async saveSchedule(payload: {
    configId: number | null;
    status: "DRAFT" | "PUBLISHED";
    config: any;
    matches: any[];
  }): Promise<{ config: ConfigInfo; savedMatches: number }> {
    invalidateMatchesCache(payload.configId ?? undefined);
    try {
      return await apiClient.post<{ config: ConfigInfo; savedMatches: number }>(
        "/tournament/schedule/save",
        payload
      );
    } catch (err: any) {
      console.error("[tournamentService.saveSchedule] Backend save error:", err);
      // Only fallback to mock if the client is truly offline or network is disconnected
      const isOffline = typeof window !== "undefined" && (!window.navigator.onLine || err?.message?.includes("Network Error"));
      if (isOffline) {
        console.warn("[tournamentService.saveSchedule] Offline network detected, using local mock");
        return {
          config: {
            id: payload.configId || Math.floor(Math.random() * 1000) + 200,
            tournamentName: payload.config?.tournamentName || "Custom Tournament",
            tournamentType: payload.config?.tournamentType || "GROUP_PLAYOFF",
            eventName: payload.config?.eventName || "Sport Championship",
            eventId: payload.config?.eventId || 1,
            totalTeams: payload.matches?.length || 8,
            startDate: payload.config?.startDate || new Date().toISOString().split("T")[0],
            endDate: payload.config?.endDate || new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0],
            status: payload.status,
          },
          savedMatches: payload.matches?.length || 0,
        };
      }
      throw err;
    }
  },

  /** POST /api/tournament/match/result — basic result (scores + winner) */
  async recordResult(data: MatchResultRequestData): Promise<any> {
    invalidateMatchesCache();
    return apiClient.post<any>("/tournament/match/result", data);
  },

  /** POST /api/tournament/match/result/detail — detailed result with scorecard */
  async recordDetailedResult(data: MatchResultDetailRequestData): Promise<MatchDetailData> {
    invalidateMatchesCache();
    return apiClient.post<MatchDetailData>("/tournament/match/result/detail", data);
  },

  /** GET /api/tournament/match/{matchId}/detail — full match detail with scorecard */
  async getMatchDetail(matchId: number): Promise<MatchDetailData> {
    return apiClient.get<MatchDetailData>(`/tournament/match/${matchId}/detail`);
  },

  /** PUT /api/tournament/match/{matchId}/toss — save cricket toss before scoring */
  async recordMatchToss(matchId: number, data: MatchTossRequestData): Promise<MatchDetailData> {
    invalidateMatchesCache();
    return apiClient.put<MatchDetailData>(`/tournament/match/${matchId}/toss`, data);
  },

  /** Strict analytics read for winner/result data. */
  async getMatchDetailForAnalytics(matchId: number): Promise<MatchDetailData> {
    return apiClient.get<MatchDetailData>(`/tournament/match/${matchId}/detail`);
  },

  /** GET /api/tournament/{configId}/leaderboard?type=runs|wickets|mvp */
  async getLeaderboard(configId: number, type: string = "runs"): Promise<PlayerStatsData[]> {
    return apiClient.get<PlayerStatsData[]>(`/tournament/${configId}/leaderboard?type=${type}`);
  },

  /** GET /api/tournament/player/{playerId}/stats — career stats across tournaments */
  async getPlayerStats(playerId: number): Promise<PlayerStatsData[]> {
    return apiClient.get<PlayerStatsData[]>(`/tournament/player/${playerId}/stats`);
  },

  /** GET /api/tournament/match/{matchId}/live — full live match state */
  async getLiveMatchState(matchId: number, bypassCache = false): Promise<LiveMatchStateData> {
    return apiClient.get<LiveMatchStateData>(`/tournament/match/${matchId}/live`, { bypassCache });
  },

  /** GET /api/tournament/match/{matchId}/events?afterSequence={seq} — missed live scoring events */
  async getMissedEvents(matchId: number, afterSequence: number = 0): Promise<any[]> {
    return apiClient.get<any[]>(`/tournament/match/${matchId}/events?afterSequence=${afterSequence}`);
  },

  /** POST /api/tournament/match/{matchId}/scorer-lease/claim */
  async claimScorerLease(matchId: number, takeover: boolean = false, ttlMinutes?: number): Promise<{
    matchId: number; scorerUserId?: number; fencingToken: number; matchVersion: number; expiresAt: string;
  }> {
    const qs = new URLSearchParams({ takeover: String(takeover) });
    if (ttlMinutes) qs.set("ttlMinutes", String(ttlMinutes));
    return apiClient.post(`/tournament/match/${matchId}/scorer-lease/claim?${qs.toString()}`, {});
  },

  /** POST /api/tournament/match/{matchId}/scorer-lease/heartbeat */
  async heartbeatScorerLease(matchId: number, fencingToken?: number): Promise<{
    matchId: number; scorerUserId?: number; fencingToken: number; matchVersion: number; expiresAt: string;
  }> {
    const qs = fencingToken != null ? `?fencingToken=${fencingToken}` : "";
    return apiClient.post(`/tournament/match/${matchId}/scorer-lease/heartbeat${qs}`, {});
  },

  /** POST /api/tournament/match/{matchId}/scorer-lease/release */
  async releaseScorerLease(matchId: number, fencingToken?: number): Promise<void> {
    const qs = fencingToken != null ? `?fencingToken=${fencingToken}` : "";
    await apiClient.post(`/tournament/match/${matchId}/scorer-lease/release${qs}`, {});
  },

  /** GET /api/tournament/match/{matchId}/scorecard/export — download completed match CSV */
  async exportMatchScorecardCsv(matchId: number): Promise<string> {
    return apiClient.get<string>(`/tournament/match/${matchId}/scorecard/export`);
  },

  /** POST /api/tournament/match/{matchId}/ball — record a ball (REST fallback) */
  async recordBall(matchId: number, data: BallEventRequestData): Promise<BallEventData> {
    return apiClient.post<BallEventData>(`/tournament/match/${matchId}/ball`, data);
  },

  /** POST /api/tournament/match/{matchId}/correct-last-ball — replace the last ball in one step */
  async correctLastBall(matchId: number, data: BallEventRequestData): Promise<BallEventData> {
    return apiClient.post<BallEventData>(`/tournament/match/${matchId}/correct-last-ball`, data);
  },

  /** POST /api/tournament/match/{matchId}/balls/{ballId}/edit — edit any recorded delivery in the innings */
  async editBall(matchId: number, ballId: number, data: EditBallRequestData): Promise<BallEventData> {
    return apiClient.post<BallEventData>(`/tournament/match/${matchId}/balls/${ballId}/edit`, data);
  },

  /** GET /api/sports/matches/{matchId}/balls — list active deliveries (optionally filtered by innings) */
  async getBallEvents(matchId: number, innings?: number): Promise<BallEventData[]> {
    const qs = innings != null ? `?innings=${innings}` : "";
    return apiClient.get<BallEventData[]>(`/sports/matches/${matchId}/balls${qs}`);
  },

  /** POST /api/tournament/match/{matchId}/start-innings */
  async startInnings(
    matchId: number,
    inningsNumber: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<LiveMatchStateData> {
    const params = new URLSearchParams({ inningsNumber: String(inningsNumber) });
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    return apiClient.post<LiveMatchStateData>(`/tournament/match/${matchId}/start-innings?${params.toString()}`, {});
  },

  /** POST /api/tournament/match/{matchId}/reopen */
  async reopenCricketMatch(
    matchId: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<LiveMatchStateData> {
    const params = new URLSearchParams();
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.post<LiveMatchStateData>(`/tournament/match/${matchId}/reopen${qs}`, {});
  },

  /** POST /api/tournament/match/{matchId}/pause — pause or resume scoring on every device */
  async setScoringPaused(matchId: number, paused: boolean, fencingToken?: number): Promise<LiveMatchStateData> {
    const params = new URLSearchParams({ paused: String(paused) });
    if (fencingToken != null) params.set("fencingToken", String(fencingToken));
    return apiClient.post<LiveMatchStateData>(`/tournament/match/${matchId}/pause?${params.toString()}`, {});
  },

  /** POST /api/tournament/match/{matchId}/undo — undo last ball (REST fallback) */
  async undoLastBall(
    matchId: number,
    inningsNumber: number = 1,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<BallEventData> {
    const params = new URLSearchParams({ inningsNumber: String(inningsNumber) });
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    return apiClient.post<BallEventData>(`/tournament/match/${matchId}/undo?${params.toString()}`, {});
  },

  // ─── Generic Scoring API Methods ────────────────────────────────────────────

  /** POST /api/tournament/match/generic/score — record a generic scoring event */
  async recordGenericScore(data: GenericScoreRequest): Promise<GenericScoreEvent> {
    return apiClient.post<GenericScoreEvent>("/tournament/match/generic/score", data);
  },

  /** POST /api/tournament/match/generic/{matchId}/undo — undo last event */
  async undoGenericEvent(
    matchId: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<GenericScoreEvent> {
    const params = new URLSearchParams();
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.post<GenericScoreEvent>(`/tournament/match/generic/${matchId}/undo${qs}`, {});
  },

  /** GET /api/tournament/match/generic/{matchId}/state — get generic match state */
  async getGenericMatchState(matchId: number): Promise<GenericMatchState> {
    return apiClient.get<GenericMatchState>(`/tournament/match/generic/${matchId}/state`);
  },

  /** POST /api/tournament/match/generic/{matchId}/period/{periodNumber}/complete */
  async completePeriod(
    matchId: number,
    periodNumber: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<void> {
    const params = new URLSearchParams();
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.post<void>(`/tournament/match/generic/${matchId}/period/${periodNumber}/complete${qs}`, {});
  },

  /** POST /api/tournament/match/generic/{matchId}/period/{periodNumber}/score */
  async recordPeriodScore(
    matchId: number,
    periodNumber: number,
    scoreA: number,
    scoreB: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<void> {
    return apiClient.post<void>(`/tournament/match/generic/${matchId}/period/${periodNumber}/score`, {
      scoreA,
      scoreB,
      ...(concurrency?.expectedVersion != null ? { expectedVersion: concurrency.expectedVersion } : {}),
      ...(concurrency?.fencingToken != null ? { fencingToken: concurrency.fencingToken } : {}),
    });
  },

  /** PUT /api/tournament/match/generic/{matchId}/periods */
  async replacePeriodScores(
    matchId: number,
    periods: Array<{ periodNumber: number; scoreA: number; scoreB: number }>,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<Array<{ periodNumber: number; periodLabel: string; scoreTeamA: number; scoreTeamB: number }>> {
    const params = new URLSearchParams();
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.put(`/tournament/match/generic/${matchId}/periods${qs}`, periods);
  },

  /** POST /api/tournament/match/generic/{matchId}/reopen */
  async reopenGenericMatch(
    matchId: number,
    concurrency?: { expectedVersion?: number; fencingToken?: number }
  ): Promise<GenericMatchState> {
    const params = new URLSearchParams();
    if (concurrency?.expectedVersion != null) params.set("expectedVersion", String(concurrency.expectedVersion));
    if (concurrency?.fencingToken != null) params.set("fencingToken", String(concurrency.fencingToken));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.post<GenericMatchState>(`/tournament/match/generic/${matchId}/reopen${qs}`, {});
  },

  /** GET /api/tournament/match/generic/{matchId}/player-stats */
  async getGenericPlayerStats(matchId: number): Promise<PlayerMatchStats[]> {
    return apiClient.get<PlayerMatchStats[]>(`/tournament/match/generic/${matchId}/player-stats`);
  },

  /** GET /api/tournament/match/generic/scoring-config/defaults/{sportType} */
  async getDefaultScoringConfig(sportType: string): Promise<ScoringConfig> {
    return apiClient.get<ScoringConfig>(`/tournament/match/generic/scoring-config/defaults/${sportType}`);
  },

  /** GET /api/tournament/match/generic/scoring-config/{configId} */
  async getScoringConfig(configId: number): Promise<ScoringConfig> {
    return apiClient.get<ScoringConfig>(`/tournament/match/generic/scoring-config/${configId}`);
  },

  /** POST /api/tournament/match/generic/scoring-config */
  async saveScoringConfig(data: ScoringConfig, clearMatchOverrides = false): Promise<ScoringConfig> {
    const query = clearMatchOverrides ? "?clearMatchOverrides=true" : "";
    return apiClient.post<ScoringConfig>(`/tournament/match/generic/scoring-config${query}`, data);
  },

  /** GET /api/tournament/match/generic/match/{matchId}/config */
  async getMatchScoringConfig(matchId: number): Promise<ScoringConfig> {
    return apiClient.get<ScoringConfig>(`/tournament/match/generic/match/${matchId}/config`);
  },

  /** PUT /api/tournament/match/generic/match/{matchId}/config-override */
  async updateMatchConfigOverride(matchId: number, override: string | ScoringConfig | Record<string, any>): Promise<ScoringConfig> {
    const payload = typeof override === "string" ? { overrideJson: override } : override;
    return apiClient.put<ScoringConfig>(`/tournament/match/generic/match/${matchId}/config-override`, payload);
  },

  // ─── Generic Leaderboard API Methods ─────────────────────────────────────────

  async getGenericLeaderboard(configId: number, category: string): Promise<GenericLeaderboardEntry[]> {
    return apiClient.get<GenericLeaderboardEntry[]>(`/tournament/${configId}/leaderboard/generic?category=${encodeURIComponent(category)}`);
  },

  async getGenericLeaderboardCategories(configId: number): Promise<string[]> {
    return apiClient.get<string[]>(`/tournament/${configId}/leaderboard/generic/categories`);
  },

  // ─── Race / Time-Based Sports API Methods ────────────────────────────────────

  async recordRaceResult(req: RaceResultRequest): Promise<RaceResult> {
    return apiClient.post<RaceResult>("/tournament/match/race/result", req);
  },

  async getRaceAthletes(matchId: number): Promise<RaceAthlete[]> {
    const athletes = await apiClient.get<RaceAthlete[]>(`/tournament/match/race/${matchId}/athletes`);
    return Array.isArray(athletes) ? athletes : [];
  },

  async getRaceResults(matchId: number): Promise<RaceResult[]> {
    return apiClient.get<RaceResult[]>(`/tournament/match/race/${matchId}/results`);
  },

  async getRaceHeatResults(matchId: number, heatNumber: number): Promise<RaceResult[]> {
    return apiClient.get<RaceResult[]>(`/tournament/match/race/${matchId}/heat/${heatNumber}`);
  },

  async getPlayerRaceHistory(playerId: number): Promise<RaceResult[]> {
    return apiClient.get<RaceResult[]>(`/tournament/match/race/player/${playerId}/history`);
  },

  async recalculateRaceRanks(matchId: number): Promise<RaceResult[]> {
    return apiClient.post<RaceResult[]>(`/tournament/match/race/${matchId}/recalculate-ranks`, {});
  },

  // ─── Community Feed Visibility ───────────────────────────────────────────────

  /**
   * Set the "show on community feed" flag at tournament / event / match level.
   * `showInFeed: null` resets to "inherit" (not applicable for tournaments, where null = off).
   * `cascade` clears overrides below the chosen level so everything inside follows it.
   */
  async setFeedVisibility(
    level: FeedVisibilityLevel,
    id: number,
    showInFeed: boolean | null,
    cascade = false,
  ): Promise<void> {
    const segment = level === "tournament" ? "tournaments" : level === "event" ? "events" : "matches";
    await apiClient.put(`/sports/${segment}/${id}/feed-visibility`, { showInFeed, cascade });
  },

  /** Get feed visibility and stage policy for a tournament, event, or match. */
  async getFeedVisibility(
    level: FeedVisibilityLevel,
    id: number,
  ): Promise<FeedBroadcastSettings> {
    const segment = level === "tournament" ? "tournaments" : level === "event" ? "events" : "matches";
    return apiClient.get<FeedBroadcastSettings>(`/sports/${segment}/${id}/feed-visibility`);
  },

  /** Configure both live strip visibility and completed match feed-posting policy. */
  async setFeedSettings(
    level: FeedVisibilityLevel,
    id: number,
    settings: {
      showInFeed?: boolean | null;
      feedPostPolicy?: FeedPostPolicy;
      feedPostStages?: string;
      postToFeed?: boolean | null;
      cascade?: boolean;
    },
  ): Promise<void> {
    const segment = level === "tournament" ? "tournaments" : level === "event" ? "events" : "matches";
    await apiClient.put(`/sports/${segment}/${id}/feed-visibility`, settings);
  },

  /** Manually publish an official result post to the community feed for a completed match. */
  async publishMatchResultToFeed(
    matchId: number,
  ): Promise<{ matchId: number; postId: number; success: boolean; message?: string }> {
    return apiClient.post<{ matchId: number; postId: number; success: boolean; message?: string }>(
      `/sports/matches/${matchId}/publish-result-post`,
      {},
    );
  },

  /** Live matches (and ones completed in the last ~15 min) flagged for the community feed. */
  async getLiveFeedMatches(communityId?: number | null): Promise<FeedLiveMatch[]> {
    const qs = communityId ? `?communityId=${communityId}` : "";
    return apiClient.get<FeedLiveMatch[]>(`/sports/live-feed${qs}`);
  },

  /** Upcoming scheduled matches flagged for the community feed. */
  async getUpcomingFeedMatches(communityId?: number | null, limit = 15): Promise<FeedLiveMatch[]> {
    const params = new URLSearchParams();
    if (communityId) params.set("communityId", String(communityId));
    if (limit) params.set("limit", String(limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.get<FeedLiveMatch[]>(`/sports/upcoming-feed${qs}`).catch(() => []);
  },

  /** Recently completed matches with winner details and scores for the results modal. */
  async getRecentCompletedMatches(communityId?: number | null, limit = 30): Promise<FeedLiveMatch[]> {
    const params = new URLSearchParams();
    if (communityId) params.set("communityId", String(communityId));
    if (limit) params.set("limit", String(limit));
    const qs = params.toString() ? `?${params.toString()}` : "";
    return apiClient.get<FeedLiveMatch[]>(`/sports/recent-completed${qs}`);
  },
};


