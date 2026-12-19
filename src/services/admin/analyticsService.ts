import { apiClient, getActiveContextIds, getStoredUser } from "../common/apiClient";
import { sportsAdminService, type AdminEventRow, type AdminRegistrationRow } from "../sports/sportsAdminService";
import { sportsEventService } from "../sports/sportsEventService";
import { tournamentService, type ConfigInfo } from "../sports/tournamentService";
import { tournamentStageService } from "../sports/tournamentStageService";
import {
  buildTournamentProgressAnalytics,
  type TournamentProgressAnalytics,
  type TournamentProgressSources,
} from "../sports/sportsTournamentProgressAnalytics";
import { tournamentPaymentService, type TournamentPaymentsSource, type TournamentPlayerPayment } from "../sports/tournamentPaymentService";
import { auctionService } from "../sports/auctionService";
import {
  buildTeamFormationAnalytics,
  inferTeamSize,
  type PartnerRegistrationInput,
  type PartnerRequestCountInput,
  type TeamFormationAnalytics,
} from "../sports/sportsTeamFormationAnalytics";
import { buildEventReadinessAnalytics, type EventReadinessAnalytics } from "../sports/sportsEventReadinessAnalytics";
import { buildTournamentSchedulingAnalytics, type TournamentSchedulingAnalytics } from "../sports/sportsSchedulingAnalytics";
import type { EventRegistration, SportsEvent, AuctionConfigResponse, AuctionTeam } from "../../types/api";

const SPORT_COLORS = ["#818cf8", "#34d399", "#a78bfa", "#f472b6", "#fbbf24", "#38bdf8", "#fb923c", "#4ade80"];
const GRADIENT_CLASSES = ["from-indigo-400 to-violet-500", "from-emerald-400 to-teal-500", "from-violet-400 to-purple-500", "from-pink-400 to-rose-500"];

export interface AnalyticsKPI { totalEvents: number; activePlayers: number; liveEvents: number; totalTournaments: number; openRegistrations: number; yourRegistrations: number; tournamentRegistrants: number; eventPlayerEntries: number; paymentCollectedAmount: number; paidTournamentPlayers: number; waivedTournamentPlayers: number; matchCompletionRate: number; capacityFillRate: number; capacityTracked: boolean; totalMatches: number }
export interface MonthlyEventRow { month: string; [sportName: string]: string | number }
export interface SportShareEntry { name: string; value: number; color: string; count: number }
export interface DemographicsData { gender: { name: string; value: number; count: number; color: string }[]; ageGroups: { group: string; count: number; percentage: number; color: string }[]; blockDistribution: { block: string; players: number; color: string }[] }
export interface VenueUtilizationEntry { name: string; eventsCount: number; percentage: number; city?: string }
export interface SportLeaderEntry { rank: number; name: string; category: string; metricLabel: string; metricValue: string | number; subMetric?: string; sport: string; avatar: string; color: string }
export interface StandingRow { rank: number; team: string; w: number; l: number; d: number; pts: number; pct: number; form?: ("W" | "L" | "D")[] }
export interface SportsAnalyticsFilterEvent { id: number; tournamentId: number | null; tournament: string; name: string; sport: string; gender: string; formats: string[] }
export interface SportsAnalyticsEventRow { id: number; tournamentId?: number | null; tournament: string; name: string; sport: string; gender: string; formats: string[]; tournamentType?: string | null; date: string; dateEnd?: string; venue: string; status: string; capacity: number | null; minAge?: number | null; maxAge?: number | null; minPlayers?: number | null; maxPlayers?: number | null; requiredTeams?: number | null; registered: number; confirmed: number; pending: number }
export interface SportsAnalyticsTournamentRow { id: number; name: string; status: string; startDate: string | null; endDate: string | null; sports: string[]; eventCount: number; registrations: number; registeredUsers: number }
export interface SportsAnalyticsPaymentRow { id: number | string; tournamentId: number; tournament: string; playerKey: string; playerName: string; flatNumber: string; paymentStatus: "PAID" | "WAIVED"; amount: number; paymentMode: string; transactionRef: string; paidAt: string; markedBy: string; source: TournamentPaymentsSource; userId?: number | null; familyMemberId?: number | null }
export interface SportsAnalyticsRegistrationRow { id: number; participant: string; relation: string; event: string; tournament: string; sport: string; category: string; status: string; flat: string; registeredAt: string; eventId?: number | null; partnerStatus?: string | null; partnerName?: string | null; gender?: string | null; age?: number | null; verifiedAt?: string | null; userId?: number | null; familyMemberId?: number | null }
export interface SportsAnalyticsMatchRow { id: number | string; configId?: number | null; eventId?: number | null; tournament: string; event: string; sport: string; stage: string; stageId?: number | string | null; groupName?: string | null; homeTeam: string; awayTeam: string; score: string; winner: string; scheduledAt: string; startedAt?: string | null; completedAt?: string | null; venue: string; status: string; isFinal: boolean; isCompleted: boolean; teamAId?: number | string | null; teamBId?: number | string | null; venueId?: number | null; umpires?: string | null; reserveDayMatch?: boolean; durationMinutes?: number | null; breakBetweenMatchesMinutes?: number | null; reserveDaysTotal?: number; reserveDaysUsed?: number }
export interface SportsAnalyticsTeamRow { id: number; configId?: number | null; eventId?: number | null; team: string; tournament: string; event: string; sport: string; captain: string; players: string[]; playerCount: number }
export interface SportsAnalyticsStageRow { id: number; configId: number; eventId?: number | null; stageName: string; stageType: string; stageOrder: number; stageStatus: string; publicationStatus: string; startDate?: string | null; endDate?: string | null }
export interface ParticipationTrendRow { month: string; players: number; events: number }
export interface AnalyticsData {
  kpis: AnalyticsKPI; monthlyEvents: MonthlyEventRow[]; sportShare: SportShareEntry[]; participationTrend: ParticipationTrendRow[];
  demographics: DemographicsData; venueUtilization: VenueUtilizationEntry[]; sportLeaders: Record<string, SportLeaderEntry[]>;
  standings: Record<string, StandingRow[]>; sportNames: string[]; sportColorMap: Record<string, string>;
  tournamentOptions: { id: number; name: string }[]; eventOptions: SportsAnalyticsFilterEvent[]; availableYears: number[];
  eventInventory: SportsAnalyticsEventRow[]; tournamentInventory: SportsAnalyticsTournamentRow[]; paymentInventory: SportsAnalyticsPaymentRow[];
  registrationInventory: SportsAnalyticsRegistrationRow[]; matchInventory: SportsAnalyticsMatchRow[]; teamInventory: SportsAnalyticsTeamRow[];
  stageInventory: SportsAnalyticsStageRow[];
  teamFormation: TeamFormationAnalytics;
  eventReadiness: EventReadinessAnalytics;
  schedulingAnalytics: TournamentSchedulingAnalytics;
  tournamentProgress: TournamentProgressAnalytics;
  tournamentProgressSources?: TournamentProgressSources;
  dataWarnings: string[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const label = (value?: string | null) => value?.trim() || "—";
const cleanScheduleTitle = (value?: string | null) => String(value || "").trim().replace(/\s+(?:(?:fixture|match)\s+)?schedule(?:\s+(?:config|configuration))?$/i, "").trim();
const validScoreValue = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (value == null || (typeof value === "number" && !Number.isFinite(value))) continue;
    const normalized = String(value).trim();
    if (!normalized || /^(nan|undefined|null)$/i.test(normalized)) continue;
    return normalized;
  }
  return null;
};
const statusIs = (value: string | null | undefined, ...statuses: string[]) => statuses.includes(String(value || "").toUpperCase());
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).join("").toUpperCase().slice(0, 2);

function inDateRange(raw: string | null | undefined, range: string | undefined, now: Date): boolean {
  if (!raw || !range || range === "ALL") return true;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return false;
  if (range === "THIS_YEAR") return date.getFullYear() === now.getFullYear();
  return date.getTime() >= now.getTime() - 30 * 86400000 && date.getTime() <= now.getTime();
}

function makeStandings(configs: ConfigInfo[], matchesByConfig: Map<number, any[]>, getTournamentName: (eventId: number, fallback?: string) => string): Record<string, StandingRow[]> {
  const result: Record<string, StandingRow[]> = {};
  configs.forEach((config) => {
    const teams = new Map<string, { w: number; l: number; d: number; pts: number; form: ("W" | "L" | "D")[] }>();
    (matchesByConfig.get(config.id) || []).forEach((match: any) => {
      const home = match.homeTeamName || match.homeTeam?.name || match.teamA?.name || match.team1Name || "";
      const away = match.awayTeamName || match.awayTeam?.name || match.teamB?.name || match.team2Name || "";
      const hs = match.homeScore ?? match.team1Score ?? match.scoreTeamA ?? match.scoreA;
      const as = match.awayScore ?? match.team2Score ?? match.scoreTeamB ?? match.scoreB;
      if (!home || !away || hs == null || as == null || !statusIs(match.status, "COMPLETED", "FINISHED", "RESULT_RECORDED")) return;
      if (!teams.has(home)) teams.set(home, { w: 0, l: 0, d: 0, pts: 0, form: [] });
      if (!teams.has(away)) teams.set(away, { w: 0, l: 0, d: 0, pts: 0, form: [] });
      const h = teams.get(home)!; const a = teams.get(away)!;
      if (Number(hs) > Number(as)) { h.w++; h.pts += config.pointsForWin ?? 3; h.form.push("W"); a.l++; a.pts += config.pointsForLoss ?? 0; a.form.push("L"); }
      else if (Number(hs) < Number(as)) { a.w++; a.pts += config.pointsForWin ?? 3; a.form.push("W"); h.l++; h.pts += config.pointsForLoss ?? 0; h.form.push("L"); }
      else { h.d++; a.d++; h.pts += config.pointsForDraw ?? 1; a.pts += config.pointsForDraw ?? 1; h.form.push("D"); a.form.push("D"); }
    });
    const rows = [...teams.entries()].map(([team, row]) => ({ rank: 0, team, ...row, pct: row.w + row.l + row.d ? row.w / (row.w + row.l + row.d) : 0, form: row.form.slice(-5) }))
      .sort((a, b) => b.pts - a.pts || b.pct - a.pct).map((row, index) => ({ ...row, rank: index + 1 }));
    if (rows.length) result[getTournamentName(Number(config.eventId), config.tournamentName || config.eventName || `Tournament ${config.id}`)] = rows;
  });
  return result;
}

interface RawSportsAnalyticsSnapshot {
  fetchedAt: number;
  overview: Awaited<ReturnType<typeof sportsAdminService.getOverview>>;
  configResult: { configs: ConfigInfo[]; available: boolean };
  auctionResult: { configs: AuctionConfigResponse[]; available: boolean };
  eventPageResult: { events: SportsEvent[]; available: boolean };
  sourceEvents: AdminEventRow[];
  summaryRegistrations: AdminRegistrationRow[];
  eventGroups: Map<string, AdminEventRow[]>;
  ambiguousKeys: Set<string>;
  registrationRowsNeedNameMatching: boolean;
  detailedRegistrationResults: Array<{ eventId: number; rows: EventRegistration[]; loaded: boolean }>;
  paymentResultsByTournamentId: Map<number, { tournament: any; payments: Record<string, TournamentPlayerPayment>; source: TournamentPaymentsSource; serverPlayerKeys: string[] }>;
  matchResultsByConfigId: Map<number, { configId: number; matches: any[]; loaded: boolean }>;
  stageResultsByConfigId: Map<number, { configId: number; eventId: number | null; stages: any[]; loaded: boolean }>;
  finalDetailsByMatchId: Map<string, any>;
  teamResultsByConfigId: Map<number, { config: AuctionConfigResponse; teams: AuctionTeam[]; loaded: boolean }>;
  partnerRegistrations: PartnerRegistrationInput[];
  partnerRequestCounts: PartnerRequestCountInput[];
  partnerRegistrationsLoaded: boolean;
  partnerRequestCountsLoaded: boolean;
  partnerEventsLimited: boolean;
}

// The snapshot is a large payload, so it is served straight from memory while it is
// fresh. Between TTL and MAX_STALE it is still served immediately, and a background
// refresh replaces it for the next read (stale-while-revalidate). That keeps filter
// changes and revisits instant without showing data older than the max-stale window.
const RAW_SNAPSHOT_TTL_MS = 5 * 60_000;
const RAW_SNAPSHOT_MAX_STALE_MS = 30 * 60_000;
const PARTNER_EVENT_FETCH_LIMIT = 60;

/**
 * The snapshot holds tenant-scoped data, so cache it per community + user + role set.
 * A switch-community or re-login therefore cannot read the previous tenant's snapshot.
 */
function getRawSnapshotCacheKey(): string {
  const context = getActiveContextIds();
  const roles = [...(getStoredUser()?.roles || [])].sort().join(",");
  return `${context.communityId ?? "all"}:${context.userId ?? "anon"}:${roles}`;
}

let rawSnapshotCache: { key: string; snapshot: RawSportsAnalyticsSnapshot } | null = null;
let rawSnapshotInFlight: { key: string; promise: Promise<RawSportsAnalyticsSnapshot> } | null = null;

/** Drops the in-memory analytics snapshot so the next read fetches fresh tenant data. */
export function invalidateAnalyticsSnapshotCache(): void {
  rawSnapshotCache = null;
  rawSnapshotInFlight = null;
}

const normalizeReg = (value: string | null | undefined) => String(value || "").trim().toLowerCase();
const regSummaryKey = (name: string | null | undefined, sport: string | null | undefined) => `${normalizeReg(name)}|${normalizeReg(sport)}`;

interface BackendDashboardDataPayload {
  tournaments: Array<{
    id: number;
    name: string;
    registrationStatus?: string | null;
    maxParticipants?: number | null;
    eventDateStart?: string | null;
    eventDateEnd?: string | null;
  }>;
  events: Array<{
    id: number;
    name: string;
    eventDateStart?: string | null;
    eventDateEnd?: string | null;
    format?: string[] | null;
    tournamentType?: string | null;
    gender?: string | null;
    minAge?: number | null;
    maxAge?: number | null;
    maxParticipants?: number | null;
    registrationStatus?: string | null;
    auctionStatus?: string | null;
    sportName?: string | null;
    tournamentId?: number | null;
    venueName?: string | null;
    venueCity?: string | null;
    minPlayers?: number | null;
    maxPlayers?: number | null;
    requiredTeams?: number | null;
  }>;
  registrations: Array<{
    id: number;
    eventId?: number | null;
    userId?: number | null;
    familyMemberId?: number | null;
    participantName?: string | null;
    gender?: string | null;
    age?: number | null;
    categoryName?: string | null;
    flatNumber?: string | null;
    relation?: string | null;
    role?: string | null;
    status?: string | null;
    registeredAt?: string | null;
    verifiedAt?: string | null;
    lookingForPartner?: boolean | null;
    partnerConfirmationStatus?: string | null;
  }>;
  partnerRequestCounts?: Array<{
    eventId: number;
    pendingRequests?: number | null;
    acceptedRequests?: number | null;
    declinedRequests?: number | null;
    cancelledRequests?: number | null;
    expiredRequests?: number | null;
  }>;
  payments: Array<{
    id: number;
    tournamentId: number;
    tournamentName?: string | null;
    playerKey: string;
    playerName?: string | null;
    flatNumber?: string | null;
    paymentStatus: string;
    amount: number;
    paymentMode?: string | null;
    transactionRef?: string | null;
    paidAt?: string | null;
    markedByUserName?: string | null;
    userId?: number | null;
    familyMemberId?: number | null;
  }>;
  scheduleConfigs: Array<{
    id: number;
    eventId?: number | null;
    tournamentName?: string | null;
    sportName?: string | null;
    eventName?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    matchDurationMinutes?: number | null;
    breakBetweenMatchesMinutes?: number | null;
    reserveDaysTotal?: number | null;
    reserveDaysUsed?: number | null;
  }>;
  matches: Array<{
    id: number;
    configId: number;
    stage?: string | null;
    stageId?: number | null;
    groupName?: string | null;
    status?: string | null;
    scheduledAt?: string | null;
    startedAt?: string | null;
    completedAt?: string | null;
    homeTeam?: string | null;
    awayTeam?: string | null;
    scoreTeamA?: string | null;
    scoreTeamB?: string | null;
    winnerName?: string | null;
    winnerSide?: string | null;
    venueName?: string | null;
    teamAId?: number | null;
    teamBId?: number | null;
    winnerTeamId?: number | null;
    umpires?: string | null;
    reserveDayMatch?: boolean | null;
    durationMinutes?: number | null;
    venueId?: number | null;
  }>;
  stages?: Array<{
    id: number;
    configId: number;
    eventId?: number | null;
    stageName?: string | null;
    stageType?: string | null;
    stageOrder?: number | null;
    stageStatus?: string | null;
    publicationStatus?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  }>;
  teams: Array<{
    id: number;
    configId: number;
    tournamentName?: string | null;
    eventName?: string | null;
    sportName?: string | null;
    teamName?: string | null;
    captainName?: string | null;
    players?: string[] | null;
  }>;
}

async function tryBuildSnapshotFromDashboardEndpoint(): Promise<RawSportsAnalyticsSnapshot | null> {
  try {
    const d = await apiClient.get<BackendDashboardDataPayload>("/api/sports/analytics/dashboard-data");
    if (!d || !Array.isArray(d.events) || !Array.isArray(d.tournaments)) return null;

    const sourceEvents: AdminEventRow[] = d.events.map((e) => ({
      id: e.id,
      name: e.name,
      eventDateStart: e.eventDateStart || null,
      eventDateEnd: e.eventDateEnd || null,
      format: e.format || null,
      tournamentType: e.tournamentType || null,
      gender: e.gender || null,
      minAge: e.minAge ?? null,
      maxAge: e.maxAge ?? null,
      maxParticipants: e.maxParticipants ?? null,
      minPlayers: e.minPlayers ?? null,
      maxPlayers: e.maxPlayers ?? null,
      requiredTeams: e.requiredTeams ?? null,
      registrationStatus: e.registrationStatus || null,
      auctionStatus: e.auctionStatus || null,
      sport: e.sportName ? { name: e.sportName, icon: null, iconUrl: null } : null,
      tournamentId: e.tournamentId ?? null,
      venue: e.venueName ? { name: e.venueName, city: e.venueCity || undefined } : null,
    }));

    const eventById = new Map(sourceEvents.map((e) => [Number(e.id), e]));
    const eventsByTournament = new Map<number, AdminEventRow[]>();
    sourceEvents.forEach((ev) => {
      if (ev.tournamentId != null) {
        const tid = Number(ev.tournamentId);
        const bucket = eventsByTournament.get(tid);
        if (bucket) bucket.push(ev);
        else eventsByTournament.set(tid, [ev]);
      }
    });

    const summaryRegistrations: AdminRegistrationRow[] = (d.registrations || []).map((r) => {
      const ev = r.eventId != null ? eventById.get(Number(r.eventId)) : undefined;
      return {
        id: r.id,
        eventId: r.eventId ?? null,
        userId: r.userId ?? null,
        familyMemberId: r.familyMemberId ?? null,
        participantName: r.participantName ?? null,
        gender: r.gender ?? null,
        age: r.age ?? null,
        categoryName: r.categoryName ?? null,
        playerName: r.participantName ?? null,
        flatNumber: r.flatNumber ?? null,
        relation: r.relation ?? null,
        role: r.role ?? null,
        status: r.status || "CONFIRMED",
        eventName: ev?.name ?? "",
        sportName: ev?.sport?.name ?? "",
        registeredAt: r.registeredAt ?? null,
        verifiedAt: r.verifiedAt ?? null,
        email: null,
        proposedTeamName: null,
        lookingForPartner: r.lookingForPartner ?? null,
        partnerConfirmationStatus: r.partnerConfirmationStatus ?? null,
      };
    });

    const eventGroups = new Map<string, AdminEventRow[]>();
    sourceEvents.forEach((event) => {
      const key = regSummaryKey(event.name, event.sport?.name);
      const bucket = eventGroups.get(key);
      if (bucket) bucket.push(event);
      else eventGroups.set(key, [event]);
    });

    const paymentMap = new Map<number, { tournament: any; payments: Record<string, TournamentPlayerPayment>; source: TournamentPaymentsSource; serverPlayerKeys: string[] }>();
    d.tournaments.forEach((t) => {
      paymentMap.set(Number(t.id), {
        tournament: { ...t, events: eventsByTournament.get(Number(t.id)) || [] },
        payments: {},
        source: "SERVER",
        serverPlayerKeys: [],
      });
    });
    (d.payments || []).forEach((p) => {
      const tid = Number(p.tournamentId);
      const entry = paymentMap.get(tid);
      if (!entry || !p.playerKey) return;
      entry.serverPlayerKeys.push(p.playerKey);
      entry.payments[p.playerKey] = {
        id: p.id,
        tournamentId: tid,
        playerKey: p.playerKey,
        playerName: p.playerName || "Participant",
        flatNumber: p.flatNumber || "",
        paymentStatus: p.paymentStatus as any,
        amount: p.amount ?? 0,
        paymentMode: (p.paymentMode || "OTHER") as any,
        transactionRef: p.transactionRef || "",
        paidAt: p.paidAt || "",
        markedByUserName: p.markedByUserName || "—",
        userId: p.userId ?? null,
        familyMemberId: p.familyMemberId ?? null,
      } as TournamentPlayerPayment;
    });

    const configs: ConfigInfo[] = (d.scheduleConfigs || []).map((c) => ({
      id: c.id,
      eventId: c.eventId ?? 0,
      tournamentName: c.tournamentName || "",
      sportName: c.sportName || "",
      eventName: c.eventName || "",
      startDate: c.startDate || "",
      endDate: c.endDate || "",
      matchDurationMinutes: c.matchDurationMinutes ?? undefined,
      breakBetweenMatchesMinutes: c.breakBetweenMatchesMinutes ?? undefined,
      reserveDaysTotal: c.reserveDaysTotal ?? 0,
      reserveDaysUsed: c.reserveDaysUsed ?? 0,
    } as ConfigInfo & { reserveDaysTotal?: number; reserveDaysUsed?: number }));
    const configById = new Map(configs.map((config) => [Number(config.id), config]));

    const matchMap = new Map<number, { configId: number; matches: any[]; loaded: boolean }>();
    configs.forEach((c) => matchMap.set(c.id, { configId: c.id, matches: [], loaded: true }));
    (d.matches || []).forEach((m) => {
      const bucket = matchMap.get(m.configId);
      if (!bucket) return;
      bucket.matches.push({
        id: m.id,
        matchId: m.id,
        stage: m.stage || "",
        stageId: m.stageId ?? null,
        groupName: m.groupName || null,
        status: m.status || "",
        scheduledAt: m.scheduledAt || "",
        startedAt: m.startedAt || null,
        completedAt: m.completedAt || null,
        homeTeamName: m.homeTeam || "",
        awayTeamName: m.awayTeam || "",
        teamA: m.teamAId ? { id: m.teamAId, name: m.homeTeam } : undefined,
        teamB: m.teamBId ? { id: m.teamBId, name: m.awayTeam } : undefined,
        winner: m.winnerTeamId ? { id: m.winnerTeamId, name: m.winnerName } : undefined,
        winnerSide: m.winnerSide,
        scoreTeamA: m.scoreTeamA,
        scoreTeamB: m.scoreTeamB,
        winnerName: m.winnerName || "",
        venueName: m.venueName || "",
        venueId: m.venueId ?? null,
        umpires: m.umpires || "",
        reserveDayMatch: Boolean(m.reserveDayMatch),
        durationMinutes: m.durationMinutes ?? null,
      });
    });

    const stageMap = new Map<number, { configId: number; eventId: number | null; stages: any[]; loaded: boolean }>();
    configs.forEach((c) => stageMap.set(c.id, { configId: c.id, eventId: Number(c.eventId) || null, stages: [], loaded: true }));
    (d.stages || []).forEach((s) => {
      const cfg = configById.get(Number(s.configId));
      let bucket = stageMap.get(s.configId);
      if (!bucket) {
        bucket = { configId: s.configId, eventId: s.eventId ?? (cfg ? Number(cfg.eventId) || null : null), stages: [], loaded: true };
        stageMap.set(s.configId, bucket);
      }
      bucket.stages.push({
        id: s.id,
        configId: s.configId,
        eventId: s.eventId ?? bucket.eventId,
        stageName: s.stageName || "",
        stageType: s.stageType || "",
        stageOrder: s.stageOrder ?? 0,
        stageStatus: s.stageStatus || "NOT_GENERATED",
        publicationStatus: s.publicationStatus || "UNPUBLISHED",
        startDate: s.startDate ?? null,
        endDate: s.endDate ?? null,
      });
    });

    const auctionConfigsMap = new Map<number, AuctionConfigResponse>();
    const teamsMap = new Map<number, { config: AuctionConfigResponse; teams: AuctionTeam[]; loaded: boolean }>();
    (d.teams || []).forEach((t) => {
      if (!auctionConfigsMap.has(t.configId)) {
        const linkedConfig = configById.get(Number(t.configId));
        const cfg = {
          id: t.configId,
          eventId: linkedConfig?.eventId ?? undefined,
          seasonName: t.tournamentName || "",
          eventName: t.eventName || "",
          sportName: t.sportName || "",
        } as AuctionConfigResponse;
        auctionConfigsMap.set(t.configId, cfg);
        teamsMap.set(t.configId, { config: cfg, teams: [], loaded: true });
      }
      teamsMap.get(t.configId)!.teams.push({
        id: t.id,
        teamName: t.teamName || "",
        ownerName: t.captainName || "",
        captainUser: t.captainName ? { fullName: t.captainName } : undefined,
        players: (t.players || []).map((name) => ({ name })),
      } as unknown as AuctionTeam);
    });

    const partnerRegistrations: PartnerRegistrationInput[] = summaryRegistrations.flatMap((registration) => {
      const eventId = registration.eventId == null ? NaN : Number(registration.eventId);
      if (!Number.isFinite(eventId)) return [];
      const partnerStatus = registration.partnerConfirmationStatus || (registration.lookingForPartner ? "OPEN" : null);
      if (!partnerStatus) return [];
      return [{ id: registration.id, eventId, status: registration.status || "", partnerStatus }];
    });
    const partnerRequestCounts: PartnerRequestCountInput[] = (d.partnerRequestCounts || [])
      .filter((count) => Number.isFinite(Number(count.eventId)))
      .map((count) => ({
        eventId: Number(count.eventId),
        pendingRequests: count.pendingRequests ?? 0,
        acceptedRequests: count.acceptedRequests ?? 0,
        declinedRequests: count.declinedRequests ?? 0,
      }));

    return {
      fetchedAt: Date.now(),
      overview: {
        tournaments: d.tournaments.map((t) => ({ ...t, events: eventsByTournament.get(Number(t.id)) || [] })) as any,
        events: sourceEvents,
        registrations: summaryRegistrations,
      } as any,
      configResult: { configs, available: true },
      auctionResult: { configs: Array.from(auctionConfigsMap.values()), available: true },
      eventPageResult: { events: sourceEvents as any, available: true },
      sourceEvents,
      summaryRegistrations,
      eventGroups,
      ambiguousKeys: new Set<string>(),
      registrationRowsNeedNameMatching: false,
      detailedRegistrationResults: [],
      paymentResultsByTournamentId: paymentMap,
      matchResultsByConfigId: matchMap,
      stageResultsByConfigId: stageMap,
      finalDetailsByMatchId: new Map(),
      teamResultsByConfigId: teamsMap,
      partnerRegistrations,
      partnerRequestCounts,
      partnerRegistrationsLoaded: true,
      partnerRequestCountsLoaded: true,
      partnerEventsLimited: false,
    };
  } catch {
    return null;
  }
}

async function fetchAndCacheSnapshot(cacheKey: string): Promise<RawSportsAnalyticsSnapshot> {
  if (rawSnapshotInFlight?.key === cacheKey) {
    return rawSnapshotInFlight.promise;
  }

  const run = async (): Promise<RawSportsAnalyticsSnapshot> => {
    // Fast path: 1 single custom-projection endpoint replaces 25-40+ N+1 REST calls
    const singleShot = await tryBuildSnapshotFromDashboardEndpoint();
    if (singleShot) {
      rawSnapshotCache = { key: cacheKey, snapshot: singleShot };
      return singleShot;
    }

    const [overview, configResult, auctionResult, eventPageResult] = await Promise.all([
      sportsAdminService.getOverview(),
      tournamentService.getConfigsForAnalytics().then((configs) => ({ configs, available: true })).catch(() => ({ configs: [] as ConfigInfo[], available: false })),
      auctionService.getAllCommunityConfigs().then((configs) => ({ configs, available: true })).catch(() => ({ configs: [] as AuctionConfigResponse[], available: false })),
      sportsEventService.getAllSportsEventsPaged().then((events) => ({ events, available: true })).catch(() => ({ events: [] as SportsEvent[], available: false })),
    ]);

    const configs = configResult.configs;
    const auctionConfigs = auctionResult.configs;
    const pagedEvents = eventPageResult.events;
    const sourceEvents: AdminEventRow[] = pagedEvents.length ? pagedEvents.map((event) => {
      const fullEvent = event as SportsEvent & { tournamentId?: number | null };
      return {
        id: event.id, name: event.name, eventDateStart: event.eventDateStart || null, eventDateEnd: event.eventDateEnd || null,
        format: event.format || null, tournamentType: typeof event.tournamentType === "string" ? event.tournamentType : null,
        gender: event.gender || null, minAge: event.minAge ?? null, maxAge: event.maxAge ?? null, maxParticipants: event.maxParticipants ?? null,
        minPlayers: event.minPlayers ?? null, maxPlayers: event.maxPlayers ?? null,
        requiredTeams: event.requiredTeams ?? null,
        registrationStatus: (event as any).registrationStatus || (event as any).status || event.tournament?.registrationStatus || null, auctionStatus: event.auctionStatus || null,
        sport: event.sport ? { name: event.sport.name || event.sportName || null, icon: event.sport.icon || null, iconUrl: event.sport.iconUrl || null } : event.sportName ? { name: event.sportName, icon: null, iconUrl: null } : null,
        tournamentId: fullEvent.tournamentId ?? event.tournament?.id ?? null,
        venue: event.venue ? { name: event.venue.name, city: event.venue.city } : event.venueName ? { name: event.venueName } : null,
      };
    }) : overview.events || [];

    const registrationSource = Array.isArray(overview.registrations)
      ? overview.registrations
      : [...(overview.confirmedRegistrations || []), ...(overview.pendingRegistrations || [])];
    const summaryRegistrations: AdminRegistrationRow[] = registrationSource
      .filter((registration) => statusIs(registration.status, "PENDING", "REGISTERED", "CONFIRMED"));

    const eventGroups = new Map<string, AdminEventRow[]>();
    sourceEvents.forEach((event) => {
      const key = regSummaryKey(event.name, event.sport?.name);
      const bucket = eventGroups.get(key);
      if (bucket) bucket.push(event);
      else eventGroups.set(key, [event]);
    });
    const ambiguousKeys = new Set([...eventGroups.entries()].filter(([, grouped]) => grouped.length > 1).map(([key]) => key));
    const registrationRowsNeedNameMatching = summaryRegistrations.some((registration) => registration.eventId == null);
    const ambiguousEvents = registrationRowsNeedNameMatching
      ? sourceEvents.filter((event) => ambiguousKeys.has(regSummaryKey(event.name, event.sport?.name)))
      : [];

    // Deduplicate ambiguous-event registration lookup into ONE batch call
    const ambiguousEventIds = Array.from(new Set(ambiguousEvents.map((e) => Number(e.id))));
    const teamFormingEventIds = Array.from(new Set(sourceEvents
      .filter((event) => inferTeamSize({ formats: event.format || [], minPlayers: event.minPlayers }) === 2)
      .map((event) => Number(event.id))
      .filter((id) => Number.isFinite(id))));
    const scopedTeamEventIds = teamFormingEventIds.slice(0, PARTNER_EVENT_FETCH_LIMIT);
    const partnerEventsLimited = teamFormingEventIds.length > PARTNER_EVENT_FETCH_LIMIT;
    const registrationLookupIds = Array.from(new Set([...ambiguousEventIds, ...scopedTeamEventIds]));

    const fetchRegistrationsMap = async (): Promise<{ map: Map<number, EventRegistration[]>; batchFailed: boolean }> => {
      const map = new Map<number, EventRegistration[]>();
      if (registrationLookupIds.length === 0) return { map, batchFailed: false };
      try {
        const rows = await sportsEventService.getRegistrationsBatch(registrationLookupIds);
        for (const id of registrationLookupIds) map.set(id, []);
        for (const row of rows || []) {
          const eid = Number((row as any).event?.id ?? (row as any).eventId);
          if (!Number.isFinite(eid)) continue;
          const bucket = map.get(eid) || [];
          bucket.push(row);
          map.set(eid, bucket);
        }
        return { map, batchFailed: false };
      } catch {
        return { map, batchFailed: true };
      }
    };

    const fetchPartnerRequestCounts = async (): Promise<{ counts: PartnerRequestCountInput[]; loaded: boolean }> => {
      if (scopedTeamEventIds.length === 0) return { counts: [], loaded: true };
      try {
        return { counts: await sportsEventService.getPartnerRequestSummary(scopedTeamEventIds), loaded: true };
      } catch {
        return { counts: [], loaded: false };
      }
    };

    // Run all secondary fetches in a single parallel batch instead of sequential waterfalls
    const [batchedRegs, partnerSummary, allPaymentResults, allMatchResults, allTeamResults, allStageResults] = await Promise.all([
      fetchRegistrationsMap(),
      fetchPartnerRequestCounts(),
      Promise.all((overview.tournaments || []).map(async (tournament) => {
        try {
          const result = await tournamentPaymentService.getPaymentsWithSource(tournament.id);
          return { tournament, ...result };
        } catch {
          return { tournament, payments: {} as Record<string, TournamentPlayerPayment>, source: "LOCAL" as const, serverPlayerKeys: [] as string[] };
        }
      })),
      Promise.all(configs.map(async (config) => {
        try { return { configId: config.id, matches: await tournamentService.getMatchesByConfigIdForAnalytics(config.id), loaded: true }; }
        catch { return { configId: config.id, matches: [] as any[], loaded: false }; }
      })),
      Promise.all(auctionConfigs.map(async (config) => {
        try { return { config, teams: await auctionService.getTeamsSummary(config.id), loaded: true }; }
        catch { return { config, teams: [] as AuctionTeam[], loaded: false }; }
      })),
      Promise.all(configs.map(async (config) => {
        try {
          const stages = await tournamentStageService.getStages(config.id);
          return { configId: config.id, eventId: Number(config.eventId) || null, stages: Array.isArray(stages) ? stages : [], loaded: true };
        } catch {
          return { configId: config.id, eventId: Number(config.eventId) || null, stages: [] as any[], loaded: false };
        }
      })),
    ]);

    const detailedRegistrationResults = ambiguousEvents.map((event) => ({
      eventId: event.id,
      rows: batchedRegs.map.get(Number(event.id)) || ([] as EventRegistration[]),
      loaded: !batchedRegs.batchFailed,
    }));

    // Partner matching is computed once per snapshot instead of on every filter change.
    const partnerRegistrations: PartnerRegistrationInput[] = scopedTeamEventIds.flatMap((eventId) =>
      (batchedRegs.map.get(eventId) || []).flatMap((row) => {
        const partnerStatus = row.partnerConfirmationStatus || (row.lookingForPartner ? "OPEN" : row.partnerStatus) || null;
        if (!partnerStatus) return [];
        return [{ id: row.id, eventId, status: row.status, partnerStatus }];
      }),
    );

    const isCompleted = (match: any) => statusIs(match.status, "COMPLETED", "FINISHED", "RESULT_RECORDED");
    const stageLabel = (match: any) => String(match.stage || match.roundName || match.round || match.matchType || "").replace(/[_-]/g, " ").trim();
    const isFinal = (match: any) => /\bfinal\b/i.test(stageLabel(match)) && !/\b(semi|quarter|preliminary)\b/i.test(stageLabel(match));
    const finalsNeedingDetail = allMatchResults
      .flatMap((r) => r.matches)
      .filter((match: any) => isCompleted(match) && isFinal(match)
        && !String(match.winnerName || match.winnerTeamName || match.winner?.name || "").trim()
        && Number.isFinite(Number(match.id ?? match.matchId)));
    const finalDetailResults = await Promise.all(finalsNeedingDetail.map(async (match: any) => {
      try { return { id: String(match.id ?? match.matchId), detail: await tournamentService.getMatchDetailForAnalytics(Number(match.id ?? match.matchId)) }; }
      catch { return { id: String(match.id ?? match.matchId), detail: null }; }
    }));

    const snapshot: RawSportsAnalyticsSnapshot = {
      fetchedAt: Date.now(),
      overview,
      configResult,
      auctionResult,
      eventPageResult,
      sourceEvents,
      summaryRegistrations,
      eventGroups,
      ambiguousKeys,
      registrationRowsNeedNameMatching,
      detailedRegistrationResults,
      paymentResultsByTournamentId: new Map(allPaymentResults.map((r) => [Number(r.tournament.id), r])),
      matchResultsByConfigId: new Map(allMatchResults.map((r) => [r.configId, r])),
      stageResultsByConfigId: new Map(allStageResults.map((r) => [r.configId, r])),
      finalDetailsByMatchId: new Map(finalDetailResults.map(({ id, detail }) => [id, detail])),
      teamResultsByConfigId: new Map(allTeamResults.map((r) => [r.config.id, r])),
      partnerRegistrations,
      partnerRequestCounts: partnerSummary.counts,
      partnerRegistrationsLoaded: !batchedRegs.batchFailed,
      partnerRequestCountsLoaded: partnerSummary.loaded,
      partnerEventsLimited,
    };
    rawSnapshotCache = { key: cacheKey, snapshot };
    return snapshot;
  };

  const promise = run().finally(() => {
    if (rawSnapshotInFlight?.promise === promise) rawSnapshotInFlight = null;
  });
  rawSnapshotInFlight = { key: cacheKey, promise };
  return promise;
}

async function loadRawAnalyticsSnapshot(forceRefresh = false): Promise<RawSportsAnalyticsSnapshot> {
  const cacheKey = getRawSnapshotCacheKey();
  const cached = rawSnapshotCache?.key === cacheKey ? rawSnapshotCache.snapshot : null;
  if (!forceRefresh && cached) {
    const age = Date.now() - cached.fetchedAt;
    if (age < RAW_SNAPSHOT_TTL_MS) {
      return cached;
    }
    if (age < RAW_SNAPSHOT_MAX_STALE_MS) {
      // Serve the stale snapshot immediately and refresh it in the background so a
      // filter change or route revisit never waits on the big payload again.
      void fetchAndCacheSnapshot(cacheKey).catch(() => undefined);
      return cached;
    }
  }
  return fetchAndCacheSnapshot(cacheKey);
}

/**
 * Warms the analytics snapshot (and its chunk) before the user opens the page so
 * the route does not start its data load from zero. Safe to call repeatedly; the
 * in-flight deduplication means concurrent prefetch/page loads share one request.
 */
export function prefetchAnalyticsSnapshot(): void {
  if (typeof window === "undefined") return;
  void loadRawAnalyticsSnapshot().catch(() => undefined);
}

export const analyticsService = {
  async getAnalyticsData(filter?: { timeRange?: string; sport?: string; tournamentId?: number | string; gender?: string; format?: string; eventId?: number | string; year?: number | string; forceRefresh?: boolean }): Promise<AnalyticsData> {
    const snapshot = await loadRawAnalyticsSnapshot(Boolean(filter?.forceRefresh));
    const {
      overview,
      configResult,
      auctionResult,
      eventPageResult,
      sourceEvents,
      summaryRegistrations,
      eventGroups,
      ambiguousKeys,
      registrationRowsNeedNameMatching,
      detailedRegistrationResults,
      paymentResultsByTournamentId,
      matchResultsByConfigId,
      stageResultsByConfigId,
      finalDetailsByMatchId,
      teamResultsByConfigId,
      partnerRegistrations: snapshotPartnerRegistrations,
      partnerRequestCounts: snapshotPartnerRequestCounts,
      partnerRegistrationsLoaded,
      partnerRequestCountsLoaded,
      partnerEventsLimited,
    } = snapshot;
    const now = new Date();
    const dataWarnings: string[] = [];
    const configs = configResult.configs;
    const auctionConfigs = auctionResult.configs;
    const pagedEvents = eventPageResult.events;
    const completeEventListAvailable = eventPageResult.available && (pagedEvents.length > 0 || !(overview.events || []).length);
    if (!completeEventListAvailable) dataWarnings.push("Could not load the full paginated sports event list. The dashboard is using the admin overview, which may omit venue details and is limited to 100 events.");
    if (!configResult.available) dataWarnings.push("Tournament schedule configurations could not be loaded. Match and standings sections may be incomplete.");
    if (!auctionResult.available) dataWarnings.push("Auction configurations could not be loaded. Team and squad records may be incomplete.");
    const normalize = normalizeReg;
    const summaryKey = regSummaryKey;
    const detailedEventIds = new Set(detailedRegistrationResults.filter((result) => result.loaded).map((result) => result.eventId));
    const fullyLoadedAmbiguousKeys = new Set([...eventGroups.entries()]
      .filter(([key, grouped]) => ambiguousKeys.has(key) && grouped.every((event) => detailedEventIds.has(event.id)))
      .map(([key]) => key));
    const fullyLoadedAmbiguousEventIds = new Set([...fullyLoadedAmbiguousKeys].flatMap((key) => (eventGroups.get(key) || []).map((event) => event.id)));
    // Precompute id/name lookups so the registration mapping below stays O(n) instead of
    // scanning the full event list once per registration.
    const sourceEventById = new Map<number, AdminEventRow>();
    const sourceEventByName = new Map<string, AdminEventRow>();
    sourceEvents.forEach((event) => {
      const id = Number(event.id);
      if (!sourceEventById.has(id)) sourceEventById.set(id, event);
      const nameKey = normalize(event.name);
      if (!sourceEventByName.has(nameKey)) sourceEventByName.set(nameKey, event);
    });
    const summaryRowsMapped: EventRegistration[] = summaryRegistrations.flatMap((registration) => {
      const key = summaryKey(registration.eventName, registration.sportName);
      const candidates = eventGroups.get(key) || [];
      const matchingEvent = registration.eventId != null
        ? sourceEventById.get(Number(registration.eventId))
        : candidates[0] || sourceEventByName.get(normalize(registration.eventName));
      if (fullyLoadedAmbiguousKeys.has(key)) return [];
      return [{
        id: registration.id, playerName: registration.participantName || registration.playerName || undefined, email: registration.email || undefined,
        flatNumber: registration.flatNumber || undefined, relation: registration.relation || undefined, age: registration.age ?? undefined,
        gender: registration.gender || undefined,
        role: registration.role || undefined, status: (registration.status || "UNKNOWN") as EventRegistration["status"],
        registeredAt: registration.registeredAt || undefined,
        verifiedAt: registration.verifiedAt || undefined,
        user: registration.userId != null ? { id: registration.userId, fullName: registration.participantName || registration.playerName || undefined, gender: registration.gender || undefined } as unknown as EventRegistration["user"] : undefined,
        familyMember: registration.familyMemberId != null ? { id: registration.familyMemberId, name: registration.participantName || registration.playerName || undefined, relation: registration.relation || undefined, age: registration.age ?? undefined, gender: registration.gender || undefined } as any : undefined,
        event: matchingEvent ? { id: matchingEvent.id, name: matchingEvent.name, sport: matchingEvent.sport ? { name: matchingEvent.sport.name } : undefined } as EventRegistration["event"] : undefined,
        category: registration.categoryName || registration.role ? { name: registration.categoryName || registration.role || undefined } as NonNullable<EventRegistration["category"]> : undefined,
      } as EventRegistration];
    });
    const detailedRows = detailedRegistrationResults.filter((result) => fullyLoadedAmbiguousEventIds.has(result.eventId)).flatMap((result) => result.rows);
    const unmatchedRegistrationCount = summaryRowsMapped.filter((registration) => !registration.event?.id).length;
    if (unmatchedRegistrationCount) dataWarnings.push(`${unmatchedRegistrationCount} registration record(s) could not be linked to an event in the loaded event list.`);
    if (summaryRegistrations.length && summaryRowsMapped.some((registration) => !(registration as any).familyMember && !(registration.user as any)?.gender)) dataWarnings.push("Some registered participant records do not include gender or family-member details, so demographic breakdowns may be incomplete.");
    if (registrationRowsNeedNameMatching && [...ambiguousKeys].some((key) => !fullyLoadedAmbiguousKeys.has(key))) dataWarnings.push("Some events share the same name and sport. Event-specific registration lookup was unavailable for one or more of them, so registration matching may be incomplete.");
    const allRegistrations: EventRegistration[] = [...summaryRowsMapped, ...detailedRows]
      .filter((registration) => !statusIs(registration.status, "WITHDRAWN", "REJECTED"));
    const allSports = Array.from(new Set(sourceEvents.map((event) => event.sport?.name).filter((name): name is string => Boolean(name)))).sort();
    const colorMap = Object.fromEntries(allSports.map((sport, index) => [sport, SPORT_COLORS[index % SPORT_COLORS.length]]));
    const matchesSport = (sport?: string | null) => !filter?.sport || filter.sport === "ALL" || String(sport || "").toLowerCase() === filter.sport.toLowerCase();
    const tournamentIdByEventId = new Map<number, number>();
    const tournamentNameById = new Map<number, string>();
    (overview.tournaments || []).forEach((tournament) => tournamentNameById.set(Number(tournament.id), String(tournament.name || "").trim()));
    (overview.tournaments || []).forEach((tournament) => (tournament.events || []).forEach((event) => {
      tournamentIdByEventId.set(Number(event.id), Number(tournament.id));
    }));
    sourceEvents.forEach((event) => {
      if (event.tournamentId != null) tournamentIdByEventId.set(Number(event.id), Number(event.tournamentId));
    });
    const getTournamentName = (eventId: number, fallback?: string) => {
      const tournamentId = tournamentIdByEventId.get(Number(eventId));
      const actualName = tournamentId == null ? "" : tournamentNameById.get(tournamentId) || "";
      return actualName || cleanScheduleTitle(fallback) || `Tournament ${tournamentId ?? eventId}`;
    };
    const selectedTournamentId = filter?.tournamentId && filter.tournamentId !== "ALL" ? Number(filter.tournamentId) : null;
    const selectedYear = filter?.year && filter.year !== "ALL" ? Number(filter.year) : null;
    const eventYear = (raw?: string | null) => {
      const match = String(raw || "").match(/^(\d{4})/);
      return match ? Number(match[1]) : null;
    };
    const sourceYears = [...sourceEvents.map((event) => eventYear(event.eventDateStart)), ...(overview.tournaments || []).flatMap((tournament) => [eventYear(tournament.eventDateStart), eventYear(tournament.eventDateEnd)])]
      .filter((year): year is number => year != null);
    const availableYears = [...new Set(sourceYears)].sort((a, b) => b - a);
    const tournamentOptions = (overview.tournaments || []).map((tournament) => ({ id: Number(tournament.id), name: tournament.name }));
    const normalizeFilterValue = (value: unknown) => String(value ?? "").trim().toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
    const selectedGender = normalizeFilterValue(filter?.gender);
    const selectedFormat = normalizeFilterValue(filter?.format);
    const selectedEventId = filter?.eventId && filter.eventId !== "ALL" ? Number(filter.eventId) : null;
    const hasGenderFilter = selectedGender !== "" && selectedGender !== "ALL";
    const hasFormatFilter = selectedFormat !== "" && selectedFormat !== "ALL";
    const hasEventFilter = selectedEventId != null && Number.isFinite(selectedEventId);
    const hasEventScopeFilter = hasGenderFilter || hasFormatFilter || hasEventFilter;
    const eventFormats = (event: AdminEventRow) => (event.format || []).map(normalizeFilterValue).filter(Boolean);
    const eventOptions: SportsAnalyticsFilterEvent[] = sourceEvents.map((event) => ({
        id: Number(event.id),
        tournamentId: tournamentIdByEventId.get(Number(event.id)) ?? null,
        tournament: getTournamentName(Number(event.id)),
        name: event.name,
        sport: label(event.sport?.name),
        gender: normalizeFilterValue(event.gender),
        formats: eventFormats(event),
      }));
    const events = sourceEvents.filter((event) => matchesSport(event.sport?.name)
      && (selectedTournamentId == null || tournamentIdByEventId.get(Number(event.id)) === selectedTournamentId)
      && (!hasGenderFilter || normalizeFilterValue(event.gender) === selectedGender)
      && (!hasFormatFilter || eventFormats(event).includes(selectedFormat))
      && (!hasEventFilter || Number(event.id) === selectedEventId)
      && (selectedYear == null || eventYear(event.eventDateStart) === selectedYear)
      && inDateRange(event.eventDateStart, filter?.timeRange, now));
    const eventIds = new Set(events.map((event) => Number(event.id)));
    const eventMap = sourceEventById;
    const registrations = allRegistrations.filter((row) => eventIds.has(Number(row.event?.id)));
    const participantKey = (row: EventRegistration) => {
      const registration = row as EventRegistration & { familyMemberId?: number; participantUserId?: number; familyMember?: { id?: number }; user?: { id?: number } };
      if (registration.familyMember?.id ?? registration.familyMemberId) return `family:${registration.familyMember?.id ?? registration.familyMemberId}`;
      if (registration.participantUserId ?? registration.user?.id) return `user:${registration.participantUserId ?? registration.user?.id}`;
      const playerName = String(row.playerName || "").trim().toLocaleLowerCase();
      return playerName ? `name:${playerName}` : `registration:${row.id}`;
    };
    const uniquePlayersByTournament = new Map<number, Set<string>>();
    registrations.forEach((registration) => {
      const eventId = Number(registration.event?.id);
      const tournamentId = tournamentIdByEventId.get(eventId);
      if (tournamentId == null) return;
      const participants = uniquePlayersByTournament.get(tournamentId) || new Set<string>();
      participants.add(participantKey(registration));
      uniquePlayersByTournament.set(tournamentId, participants);
    });
    const registrationsByEvent = new Map<number, EventRegistration[]>();
    allRegistrations.forEach((row) => {
      const id = Number(row.event?.id);
      const bucket = registrationsByEvent.get(id);
      if (bucket) bucket.push(row);
      else registrationsByEvent.set(id, [row]);
    });
    const eventsByTournamentId = new Map<number, AdminEventRow[]>();
    events.forEach((event) => {
      const tournamentId = tournamentIdByEventId.get(Number(event.id));
      if (tournamentId == null) return;
      const bucket = eventsByTournamentId.get(tournamentId);
      if (bucket) bucket.push(event);
      else eventsByTournamentId.set(tournamentId, [event]);
    });
    const tournaments = (overview.tournaments || []).filter((tournament) => (selectedTournamentId == null || Number(tournament.id) === selectedTournamentId)
      && (eventsByTournamentId.has(Number(tournament.id)) || !hasEventScopeFilter && (!filter?.sport || filter.sport === "ALL") && (!filter?.timeRange || filter.timeRange === "ALL") && selectedYear == null));
    const scopedTournamentNameById = new Map(tournaments.map((tournament) => [Number(tournament.id), tournament.name]));
    const tournamentNameForEvent = (eventId: number | null | undefined, fallback = "-"): string => {
      if (eventId == null) return fallback;
      const tournamentId = tournamentIdByEventId.get(Number(eventId));
      return (tournamentId == null ? undefined : scopedTournamentNameById.get(tournamentId)) || fallback;
    };
    if (hasEventScopeFilter) {
      dataWarnings.push("Payments are tracked at tournament level, so payment totals are unavailable for gender, format, or individual event filters.");
    }
    // Tournament ids that own at least one matching-sport source event, computed once
    // instead of scanning every event for every tournament.
    const sportTournamentIds = new Set<number>();
    if (filter?.sport && filter.sport !== "ALL") {
      sourceEvents.forEach((event) => {
        if (!matchesSport(event.sport?.name)) return;
        const tournamentId = tournamentIdByEventId.get(Number(event.id));
        if (tournamentId != null) sportTournamentIds.add(tournamentId);
      });
    }
    const paymentTournaments = (hasEventScopeFilter ? [] : overview.tournaments || []).filter((tournament) =>
      (selectedTournamentId == null || Number(tournament.id) === selectedTournamentId)
      && ((!filter?.sport || filter.sport === "ALL")
        || tournament.events?.some((event) => matchesSport(event.sport?.name))
        || sportTournamentIds.has(Number(tournament.id)))
    );
    const paymentResults = paymentTournaments.map((tournament) =>
      paymentResultsByTournamentId.get(Number(tournament.id)) || {
        tournament,
        payments: {} as Record<string, TournamentPlayerPayment>,
        source: "LOCAL" as const,
        serverPlayerKeys: [] as string[],
      }
    );
    if (paymentResults.some((result) => result.source !== "SERVER")) {
      dataWarnings.push("The payments API was unavailable for one or more tournaments. Browser-local payment rows are shown as unverified and excluded from collected totals.");
    }
    const paymentInventory: SportsAnalyticsPaymentRow[] = paymentResults.flatMap(({ tournament, payments, serverPlayerKeys }) =>
      Object.entries(payments).map(([playerKey, payment]) => ({
        id: payment.id || `${tournament.id}-${playerKey}`,
        tournamentId: tournament.id,
        tournament: tournament.name,
        playerKey,
        playerName: payment.playerName || "Participant",
        flatNumber: payment.flatNumber || "",
        paymentStatus: payment.paymentStatus as "PAID" | "WAIVED",
        amount: Number.isFinite(Number(payment.amount)) ? Number(payment.amount) : 0,
        paymentMode: payment.paymentMode || "—",
        transactionRef: payment.transactionRef || "",
        paidAt: payment.paidAt || payment.createdAt || "",
        markedBy: payment.markedByUserName || "—",
        source: serverPlayerKeys.includes(playerKey) ? "SERVER" as const : "LOCAL" as const,
        userId: payment.userId ?? null,
        familyMemberId: payment.familyMemberId ?? null,
      }))
    ).filter((payment) => ["PAID", "WAIVED"].includes(payment.paymentStatus)
      && ((!filter?.timeRange || filter.timeRange === "ALL") || Boolean(payment.paidAt && inDateRange(payment.paidAt, filter.timeRange, now)))
      && (selectedYear == null || eventYear(payment.paidAt) === selectedYear));
    const collectedPaymentRows = paymentInventory.filter((payment) => payment.source === "SERVER" && payment.paymentStatus === "PAID");
    const paymentCollectedAmount = collectedPaymentRows.reduce((sum, payment) => sum + Math.max(0, payment.amount), 0);
    const paidTournamentPlayers = new Set(collectedPaymentRows.map((payment) => `${payment.tournamentId}:${payment.playerKey}`)).size;
    const waivedTournamentPlayers = new Set(paymentInventory.filter((payment) => payment.source === "SERVER" && payment.paymentStatus === "WAIVED").map((payment) => `${payment.tournamentId}:${payment.playerKey}`)).size;
    const tournamentInventory: SportsAnalyticsTournamentRow[] = tournaments.map((tournament) => {
      const relatedEvents = eventsByTournamentId.get(Number(tournament.id)) || [];
      return { id: tournament.id, name: tournament.name, status: label(tournament.registrationStatus), startDate: tournament.eventDateStart, endDate: tournament.eventDateEnd,
        sports: [...new Set(relatedEvents.map((event) => event.sport?.name).filter((name): name is string => Boolean(name)))], eventCount: relatedEvents.length,
        registrations: relatedEvents.reduce((sum, event) => sum + (registrationsByEvent.get(Number(event.id))?.length || 0), 0),
        registeredUsers: uniquePlayersByTournament.get(Number(tournament.id))?.size || 0 };
    });
    const eventInventory: SportsAnalyticsEventRow[] = events.map((event) => {
      const entries = registrationsByEvent.get(Number(event.id)) || [];
      return { id: event.id, tournamentId: tournamentIdByEventId.get(Number(event.id)) ?? null, tournament: tournamentNameForEvent(event.id), name: event.name,
        sport: label(event.sport?.name), tournamentType: event.tournamentType || null, date: label(event.eventDateStart), dateEnd: event.eventDateEnd || undefined, venue: label(event.venue?.name), status: label(event.registrationStatus), capacity: event.maxParticipants,
        minAge: event.minAge ?? null, maxAge: event.maxAge ?? null,
        minPlayers: event.minPlayers, maxPlayers: event.maxPlayers,
        requiredTeams: event.requiredTeams ?? null,
        gender: label(event.gender), formats: eventFormats(event), registered: entries.length, confirmed: entries.filter((row) => statusIs(row.status, "REGISTERED", "CONFIRMED")).length, pending: entries.filter((row) => statusIs(row.status, "PENDING")).length };
    });
    const registrationInventory: SportsAnalyticsRegistrationRow[] = registrations.map((registration) => {
      const event = eventMap.get(Number(registration.event?.id));
      const familyMember = (registration as any).familyMember as { name?: string; relation?: string; gender?: string; age?: number } | undefined;
      const rawAge = registration.age ?? familyMember?.age;
      const age = rawAge != null && Number.isFinite(Number(rawAge)) ? Number(rawAge) : null;
      const gender = familyMember?.gender || registration.gender || (registration.user as any)?.gender || null;
      return { id: registration.id, participant: label(registration.playerName || familyMember?.name || registration.user?.fullName), relation: label(registration.relation || familyMember?.relation), event: label(event?.name),
        tournament: event ? tournamentNameForEvent(event.id, "—") : "—", sport: label(event?.sport?.name), category: label(registration.category?.name || registration.role),
        status: registration.status, flat: label(registration.flatNumber), registeredAt: label(registration.registeredAt),
        eventId: event?.id ?? registration.event?.id ?? null,
        partnerStatus: registration.partnerConfirmationStatus || registration.partnerStatus || null,
        partnerName: registration.partnerName || registration.partner?.fullName || registration.partnerFamilyMember?.name || null,
        gender, age,
        verifiedAt: registration.verifiedAt ?? (registration as any).verifiedAt ?? null,
        userId: (registration as any).userId ?? registration.user?.id ?? null,
        familyMemberId: (registration as any).familyMemberId ?? (registration as any).familyMember?.id ?? null };
    });

    // Partner matching is precomputed once per snapshot (a single batch at snapshot
    // load) and only re-scoped here, so changing filters no longer fires REST calls.
    const teamFormingEventIds = events
      .filter((event) => inferTeamSize({ formats: eventFormats(event), minPlayers: event.minPlayers }) === 2)
      .map((event) => Number(event.id));
    const teamFormingEventIdSet = new Set(teamFormingEventIds);
    if (partnerEventsLimited) {
      dataWarnings.push(`Partner matching is limited to the first ${PARTNER_EVENT_FETCH_LIMIT} team events in the loaded snapshot. Narrow the filters to see the rest.`);
    }
    if (!partnerRegistrationsLoaded) dataWarnings.push("Team event registration lists could not be loaded. Partner-matching figures may be incomplete.");
    if (!partnerRequestCountsLoaded) dataWarnings.push("Open partner-request counts could not be loaded. Awaiting-confirmation figures may exclude pool requests.");
    const partnerRegistrations: PartnerRegistrationInput[] = teamFormingEventIds.length === 0
      ? []
      : snapshotPartnerRegistrations.filter((row) => teamFormingEventIdSet.has(Number(row.eventId)));
    const partnerRequestCounts: PartnerRequestCountInput[] = teamFormingEventIds.length === 0
      ? []
      : snapshotPartnerRequestCounts.filter((row) => teamFormingEventIdSet.has(Number(row.eventId)));
    const teamFormation = buildTeamFormationAnalytics(eventInventory, partnerRegistrations, partnerRequestCounts);

    const relatedConfigs = configs.filter((config) => matchesSport(config.sportName || eventMap.get(Number(config.eventId))?.sport?.name) &&
      (eventIds.has(Number(config.eventId)) || !hasEventScopeFilter && (!filter?.sport || filter.sport === "ALL") && (!filter?.timeRange || filter.timeRange === "ALL") && selectedTournamentId == null && selectedYear == null));
    const matchResults = relatedConfigs.map((config) =>
      matchResultsByConfigId.get(config.id) || { configId: config.id, matches: [] as any[], loaded: false }
    );
    if (matchResults.some((result) => !result.loaded)) dataWarnings.push("One or more saved match schedules could not be loaded from the tournament service.");
    const matchesByConfig = new Map<number, any[]>(matchResults.map((result) => [result.configId, result.matches]));
    const scopedMatches = relatedConfigs.flatMap((config) => (matchesByConfig.get(config.id) || []).filter((match: any) => {
      const scheduledAt = match.scheduledAt || match.startTime || match.matchDate;
      return inDateRange(scheduledAt, filter?.timeRange, now) && (selectedYear == null || eventYear(scheduledAt) === selectedYear);
    }).map((match: any) => ({ config, match })));
    const isCompletedMatch = (match: any) => statusIs(match.status, "COMPLETED", "FINISHED", "RESULT_RECORDED");
    const getStage = (match: any) => String(match.stage || match.roundName || match.round || match.matchType || "").replace(/[_-]/g, " ").trim();
    const isFinalMatch = (match: any) => /\bfinal\b/i.test(getStage(match)) && !/\b(semi|quarter|preliminary)\b/i.test(getStage(match));
    const matchInventory: SportsAnalyticsMatchRow[] = scopedMatches.map(({ config, match }: any) => {
      const event = eventMap.get(Number(config.eventId));
      const detail = finalDetailsByMatchId.get(String(match.id ?? match.matchId));
      const homeTeam = match.homeTeamName || match.homeTeam?.name || match.teamA?.name || match.team1Name || detail?.teamA?.name;
      const awayTeam = match.awayTeamName || match.awayTeam?.name || match.teamB?.name || match.team2Name || detail?.teamB?.name;
      const homeScore = validScoreValue(match.homeScore, match.team1Score, match.scoreTeamA, match.scoreA, detail?.scoreTeamA);
      const awayScore = validScoreValue(match.awayScore, match.team2Score, match.scoreTeamB, match.scoreB, detail?.scoreTeamB);
      const homeNumeric = Number(homeScore);
      const awayNumeric = Number(awayScore);
      const explicitWinner = String(match.winnerName || match.winnerTeamName || match.winner?.name || detail?.winnerName || "").trim();
      const scoreWinner = homeScore != null && awayScore != null && Number.isFinite(homeNumeric) && Number.isFinite(awayNumeric)
        ? homeNumeric === awayNumeric ? "Draw" : homeNumeric > awayNumeric ? String(homeTeam || "") : String(awayTeam || "")
        : "";
      const stage = getStage(match);
      return { id: match.id ?? match.matchId ?? `${config.id}-${match.matchNumber ?? "match"}`, configId: config.id, eventId: Number(config.eventId) || event?.id || null, tournament: getTournamentName(Number(config.eventId), config.tournamentName), event: label(config.eventName || event?.name), sport: label(config.sportName || event?.sport?.name),
        stage: label(stage), stageId: match.stageId ?? null, groupName: match.groupName || match.group?.groupName || null,
        homeTeam: label(homeTeam), awayTeam: label(awayTeam), score: homeScore != null || awayScore != null ? `${homeScore ?? "—"} – ${awayScore ?? "—"}` : "—",
        winner: explicitWinner || scoreWinner, scheduledAt: label(match.scheduledAt || match.startTime || match.matchDate),
        startedAt: match.startedAt || null, completedAt: match.completedAt || null,
        venue: label(match.venueName || match.venue?.name || detail?.venueName), status: label(match.status),
        isFinal: isFinalMatch(match), isCompleted: isCompletedMatch(match),
        teamAId: match.teamAId ?? match.teamA?.id ?? detail?.teamAId ?? null,
        teamBId: match.teamBId ?? match.teamB?.id ?? detail?.teamBId ?? null,
        venueId: match.venueId ?? match.venue?.id ?? detail?.venueId ?? null,
        umpires: match.umpires ?? detail?.umpires ?? null,
        reserveDayMatch: Boolean(match.reserveDayMatch),
        durationMinutes: match.durationMinutes ?? config.matchDurationMinutes ?? null,
        breakBetweenMatchesMinutes: config.breakBetweenMatchesMinutes ?? null,
        reserveDaysTotal: Number((config as any).reserveDaysTotal ?? 0),
        reserveDaysUsed: Number((config as any).reserveDaysUsed ?? 0) };
    });
    const eventReadiness = buildEventReadinessAnalytics(
      eventInventory,
      registrationInventory.map((registration) => ({
        eventId: registration.eventId ?? null,
        status: registration.status,
        age: registration.age ?? null,
        gender: registration.gender ?? null,
        verifiedAt: registration.verifiedAt ?? null,
        userId: registration.userId ?? null,
        familyMemberId: registration.familyMemberId ?? null,
        participantName: registration.participant,
        flatNumber: registration.flat,
      })),
      teamFormation,
      matchInventory.map((match) => ({
        id: match.id,
        eventId: match.eventId ?? null,
        status: match.status,
        umpires: match.umpires ?? null,
      })),
      paymentInventory.map((payment) => ({
        tournamentId: payment.tournamentId,
        playerKey: payment.playerKey,
        playerName: payment.playerName,
        flatNumber: payment.flatNumber,
        paymentStatus: payment.paymentStatus,
        userId: payment.userId ?? null,
        familyMemberId: payment.familyMemberId ?? null,
        source: payment.source,
      })),
    );
    const schedulingAnalytics = buildTournamentSchedulingAnalytics(matchInventory, { now });

    const stageInventory: SportsAnalyticsStageRow[] = relatedConfigs.flatMap((config) => {
      const event = eventMap.get(Number(config.eventId));
      const result = stageResultsByConfigId.get(config.id);
      if (!result) return [];
      return result.stages.map((stage: any) => ({
        id: Number(stage.id),
        configId: config.id,
        eventId: result.eventId ?? (Number(config.eventId) || event?.id || null),
        stageName: label(stage.stageName),
        stageType: label(stage.stageType),
        stageOrder: Number(stage.stageOrder ?? 0),
        stageStatus: label(stage.stageStatus),
        publicationStatus: label(stage.publicationStatus),
        startDate: stage.startDate || null,
        endDate: stage.endDate || null,
      }));
    });
    if (relatedConfigs.some((config) => stageResultsByConfigId.get(config.id)?.loaded === false)) {
      dataWarnings.push("One or more stage configurations could not be loaded from the tournament service.");
    }

    const relatedAuctions = auctionConfigs.filter((config) => matchesSport(config.sportName) && (eventIds.has(Number(config.eventId)) || !hasEventScopeFilter && (!filter?.sport || filter.sport === "ALL") && (!filter?.timeRange || filter.timeRange === "ALL") && selectedTournamentId == null && selectedYear == null));
    const teamResults = relatedAuctions.map((config) =>
      teamResultsByConfigId.get(config.id) || { config, teams: [] as AuctionTeam[], loaded: false }
    );
    if (teamResults.some((result) => !result.loaded)) dataWarnings.push("One or more auction team rosters could not be loaded.");
    const teamInventory: SportsAnalyticsTeamRow[] = teamResults.flatMap(({ config, teams }) => teams.map((team, index) => ({ id: team.id || config.id * 10000 + index, configId: config.id, eventId: Number(config.eventId) || eventMap.get(Number(config.eventId))?.id || null, team: label(team.teamName || team.name),
      tournament: label(config.seasonName), event: label(config.eventName || eventMap.get(Number(config.eventId))?.name), sport: label(config.sportName),
      captain: label(team.captainUser?.fullName || team.ownerName || team.ownerUser?.fullName), players: (team.players || []).map((player) => player.name || player.playerName).filter((name): name is string => Boolean(name)), playerCount: (team.players || []).length })));

    const teamsFormedByEvent = new Map<number, number>();
    teamFormation.rows.forEach((row) => teamsFormedByEvent.set(Number(row.eventId), Number(row.teamsFormed ?? 0)));
    const tournamentProgressSources: TournamentProgressSources = {
        events: eventInventory.map((event) => ({
          id: event.id,
          name: event.name,
          sport: event.sport,
          tournament: event.tournament,
          tournamentId: event.tournamentId ?? null,
          gender: event.gender,
          formats: event.formats,
          tournamentType: event.tournamentType ?? null,
          dateStart: event.date,
          dateEnd: event.dateEnd ?? null,
          venue: event.venue,
          status: event.status,
          confirmed: event.confirmed,
          pending: event.pending,
          registered: event.registered,
          capacity: event.capacity,
          minPlayers: event.minPlayers ?? null,
          maxPlayers: event.maxPlayers ?? null,
          requiredTeams: event.requiredTeams ?? null,
          minAge: event.minAge ?? null,
          maxAge: event.maxAge ?? null,
          teamsFormed: teamsFormedByEvent.has(Number(event.id)) ? teamsFormedByEvent.get(Number(event.id))! : null,
        })),
        matches: matchInventory.map((match) => ({
          id: match.id,
          configId: match.configId ?? null,
          eventId: match.eventId ?? null,
          tournament: match.tournament,
          event: match.event,
          sport: match.sport,
          stage: match.stage,
          stageId: match.stageId ?? null,
          groupName: match.groupName ?? null,
          status: match.status,
          scheduledAt: match.scheduledAt,
          startedAt: match.startedAt ?? null,
          completedAt: match.completedAt ?? null,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          score: match.score,
          winner: match.winner,
          venue: match.venue,
          isFinal: match.isFinal,
          isCompleted: match.isCompleted,
        })),
        stages: stageInventory.map((stage) => ({
          id: stage.id,
          configId: stage.configId,
          eventId: stage.eventId ?? null,
          stageName: stage.stageName,
          stageType: stage.stageType,
          stageOrder: stage.stageOrder,
          stageStatus: stage.stageStatus,
          publicationStatus: stage.publicationStatus,
          startDate: stage.startDate ?? null,
          endDate: stage.endDate ?? null,
        })),
        registrations: registrationInventory.map((registration) => ({
          id: registration.id,
          eventId: registration.eventId ?? null,
          participant: registration.participant,
          relation: registration.relation,
          flat: registration.flat,
          category: registration.category,
          status: registration.status,
          gender: registration.gender ?? null,
          age: registration.age ?? null,
          registeredAt: registration.registeredAt,
          verifiedAt: registration.verifiedAt ?? null,
          partnerStatus: registration.partnerStatus ?? null,
          partnerName: registration.partnerName ?? null,
          userId: registration.userId ?? null,
          familyMemberId: registration.familyMemberId ?? null,
        })),
        teams: teamInventory.map((team) => ({
          id: team.id,
          eventId: team.eventId ?? null,
          configId: team.configId ?? null,
          team: team.team,
          tournament: team.tournament,
          event: team.event,
          sport: team.sport,
          captain: team.captain,
          players: team.players,
          playerCount: team.playerCount,
        })),
        payments: paymentInventory.map((payment) => ({
          id: payment.id,
          tournamentId: payment.tournamentId,
          playerKey: payment.playerKey,
          playerName: payment.playerName,
          flatNumber: payment.flatNumber,
          paymentStatus: payment.paymentStatus,
          amount: payment.amount,
          paymentMode: payment.paymentMode,
          paidAt: payment.paidAt,
          source: payment.source,
          userId: payment.userId ?? null,
          familyMemberId: payment.familyMemberId ?? null,
        })),
    };
    const tournamentProgress = buildTournamentProgressAnalytics(tournamentProgressSources, { now });

    const sportNames = filter?.sport && filter.sport !== "ALL" ? [filter.sport] : allSports;
    const eventsBySport: Record<string, number> = {}; sportNames.forEach((sport) => eventsBySport[sport] = 0);
    events.forEach((event) => { if (event.sport?.name) eventsBySport[event.sport.name] = (eventsBySport[event.sport.name] || 0) + 1; });
    const eventTotal = events.length;
    const sportShare = sportNames.map((name) => ({ name, count: eventsBySport[name] || 0, value: eventTotal ? Math.round((eventsBySport[name] || 0) / eventTotal * 100) : 0, color: colorMap[name] || SPORT_COLORS[0] })).filter((row) => row.count > 0).sort((a, b) => b.count - a.count);
    const monthlyActivity = new Map<string, { events: number; players: Set<string>; sports: Record<string, number> }>();
    const monthActivity = (date: Date) => {
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!monthlyActivity.has(key)) monthlyActivity.set(key, { events: 0, players: new Set(), sports: Object.fromEntries(sportNames.map((sport) => [sport, 0])) });
      return monthlyActivity.get(key)!;
    };
    events.forEach((event) => { if (!event.eventDateStart || !event.sport?.name) return; const date = new Date(event.eventDateStart); if (!Number.isNaN(date.getTime())) { const activity = monthActivity(date); activity.events++; activity.sports[event.sport.name] = (activity.sports[event.sport.name] || 0) + 1; } });
    registrations.forEach((row) => { if (!row.registeredAt || !inDateRange(row.registeredAt, filter?.timeRange, now)) return; const date = new Date(row.registeredAt); if (Number.isNaN(date.getTime())) return; monthActivity(date).players.add(String((row as any).familyMemberId ?? (row as any).participantUserId ?? row.user?.id ?? row.playerName ?? row.id)); });
    const monthlyEvents: MonthlyEventRow[] = [...monthlyActivity.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, activity]) => {
      const [year, month] = key.split("-").map(Number);
      return { month: `${MONTHS[month - 1]} ${year}`, ...activity.sports };
    });
    const participationTrend = [...monthlyActivity.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, activity]) => {
      const [year, month] = key.split("-").map(Number);
      return { month: `${MONTHS[month - 1]} ${year}`, players: activity.players.size, events: activity.events };
    });
    const venueCounts = new Map<string, { count: number; city?: string }>();
    events.forEach((event) => { if (!event.venue?.name) return; const existing = venueCounts.get(event.venue.name); venueCounts.set(event.venue.name, { count: (existing?.count || 0) + 1, city: event.venue.city || existing?.city }); });
    const venueUtilization = [...venueCounts].map(([name, value]) => ({ name, eventsCount: value.count, percentage: eventTotal ? Math.round(value.count / eventTotal * 100) : 0, city: value.city })).sort((a, b) => b.eventsCount - a.eventsCount);
    const genderCounts = new Map<string, number>(); const ageCounts = [0, 0, 0, 0]; const flatCounts = new Map<string, number>();
    registrations.forEach((row) => {
      const gender = String((row as any).familyMember?.gender || (row.user as any)?.gender || "").toUpperCase();
      if (!gender) return;
      const genderLabel = gender.includes("FEMALE") || gender.includes("WOMEN") ? "Female" : gender.includes("MALE") || gender.includes("MEN") ? "Male" : gender.includes("MIXED") || gender === "ALL" ? "Mixed / all" : gender ? "Other" : "Not provided";
      genderCounts.set(genderLabel, (genderCounts.get(genderLabel) || 0) + 1);
      const participantAge = row.age ?? (row as any).familyMember?.age;
      if (participantAge != null && Number.isFinite(Number(participantAge)) && Number(participantAge) >= 0) ageCounts[Number(participantAge) <= 12 ? 0 : Number(participantAge) <= 18 ? 1 : Number(participantAge) < 45 ? 2 : 3]++;
      if (row.flatNumber?.trim()) flatCounts.set(row.flatNumber.trim(), (flatCounts.get(row.flatNumber.trim()) || 0) + 1);
    });
    const genderPalette = ["#6366f1", "#ec4899", "#10b981", "#94a3b8"];
    const totalGender = [...genderCounts.values()].reduce((sum, value) => sum + value, 0);
    const demographics: DemographicsData = {
      gender: [...genderCounts].map(([name, count], index) => ({ name, count, value: totalGender ? Math.round(count / totalGender * 100) : 0, color: genderPalette[index % genderPalette.length] })),
      ageGroups: ["0–12", "13–18", "19–44", "45+"].map((group, index) => ({ group, count: ageCounts[index], percentage: ageCounts.reduce((sum, value) => sum + value, 0) ? Math.round(ageCounts[index] / ageCounts.reduce((sum, value) => sum + value, 0) * 100) : 0, color: ["#38bdf8", "#818cf8", "#34d399", "#fbbf24"][index] })).filter((item) => item.count > 0),
      blockDistribution: [...flatCounts].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([block, players], index) => ({ block, players, color: ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4"][index] })),
    };
    const leaderPeopleBySport = new Map<string, Map<string, { name: string; count: number; flat?: string }>>();
    registrations.forEach((row) => {
      const sport = eventMap.get(Number(row.event?.id))?.sport?.name || row.event?.sport?.name;
      const name = row.playerName || row.user?.fullName;
      if (!sport || !name) return;
      let people = leaderPeopleBySport.get(sport);
      if (!people) {
        people = new Map();
        leaderPeopleBySport.set(sport, people);
      }
      const item = people.get(name) || { name, count: 0, flat: row.flatNumber };
      item.count++;
      people.set(name, item);
    });
    const leaders: Record<string, SportLeaderEntry[]> = {};
    sportNames.forEach((sport) => {
      const people = leaderPeopleBySport.get(sport);
      leaders[sport] = people
        ? [...people.values()].sort((a, b) => b.count - a.count).slice(0, 5).map((person, index) => ({ rank: index + 1, name: person.name, category: "Registered participant", metricLabel: "registrations", metricValue: person.count, subMetric: person.flat ? `Flat ${person.flat}` : undefined, sport, avatar: initials(person.name), color: GRADIENT_CLASSES[index % GRADIENT_CLASSES.length] }))
        : [];
    });
    const totalGames = matchInventory.length; const completed = matchInventory.filter((match) => statusIs(match.status, "COMPLETED", "FINISHED", "RESULT_RECORDED")).length;
    const participants = new Set(registrations.map((row) => String((row as any).familyMember?.id ?? (row as any).familyMemberId ?? (row as any).participantUserId ?? row.user?.id ?? row.playerName ?? row.id)));
    const capacityEvents = events.filter((event) => Number(event.maxParticipants) > 0); const capacity = capacityEvents.reduce((sum, event) => sum + Number(event.maxParticipants || 0), 0);
    const capacityFillRate = capacity ? Math.min(100, Math.round(capacityEvents.reduce((sum, event) => sum + (registrationsByEvent.get(Number(event.id))?.length || 0), 0) / capacity * 100)) : 0;
    return {
      kpis: { totalEvents: events.length, activePlayers: participants.size, liveEvents: matchInventory.filter((match) => statusIs(match.status, "LIVE", "IN_PROGRESS")).length, totalTournaments: tournamentInventory.length,
        openRegistrations: events.filter((event) => statusIs(event.registrationStatus, "OPEN", "REGISTRATION_OPEN")).length, yourRegistrations: registrations.length,
        tournamentRegistrants: tournamentInventory.reduce((sum, tournament) => sum + tournament.registeredUsers, 0), eventPlayerEntries: registrations.length,
        paymentCollectedAmount, paidTournamentPlayers, waivedTournamentPlayers,
        matchCompletionRate: totalGames ? Math.round(completed / totalGames * 100) : 0, capacityFillRate, capacityTracked: capacity > 0, totalMatches: totalGames },
      monthlyEvents, sportShare, participationTrend, demographics, venueUtilization, sportLeaders: leaders,
      standings: makeStandings(relatedConfigs, matchesByConfig, getTournamentName), sportNames, sportColorMap: colorMap, tournamentOptions, eventOptions, availableYears, eventInventory, tournamentInventory, paymentInventory, registrationInventory, matchInventory, teamInventory, stageInventory, teamFormation, eventReadiness, schedulingAnalytics, tournamentProgress, tournamentProgressSources, dataWarnings,
    };
  },
};
