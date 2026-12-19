import { apiClient } from "../common/apiClient";

/**
 * Typed client for the Phase 2 analytics contract:
 *
 *  - `GET /api/sports/analytics/summary` returns aggregate-only registration data
 *    (counts, breakdowns, monthly trend) with no participant rows.
 *  - `GET /api/sports/analytics/registrations` returns one server-paginated page of
 *    participant rows with filtering, search and sorting applied in the database.
 *
 * These endpoints complement the legacy `dashboard-data` snapshot; callers can fall
 * back to the snapshot when either endpoint is unavailable.
 */

export interface AnalyticsPageMeta {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** Mirrors the backend `RegistrationPageRow` projection. */
export interface AnalyticsRegistrationRow {
  id: number;
  eventId: number | null;
  eventName: string | null;
  sport: string | null;
  tournamentId: number | null;
  tournament: string | null;
  userId: number | null;
  familyMemberId: number | null;
  participantName: string | null;
  gender: string | null;
  age: number | null;
  categoryName: string | null;
  flatNumber: string | null;
  relation: string | null;
  role: string | null;
  status: string | null;
  registeredAt: string | null;
  verifiedAt: string | null;
  lookingForPartner: boolean | null;
  partnerConfirmationStatus: string | null;
}

export interface AnalyticsRegistrationPage {
  content: AnalyticsRegistrationRow[];
  meta: AnalyticsPageMeta;
}

export interface RegistrationPageRequest {
  page?: number;
  size?: number;
  eventId?: number | null;
  tournamentId?: number | null;
  sport?: string | null;
  /** A single status, a comma-separated list, `ACTIVE` (default) or `ALL`. */
  status?: string | string[] | null;
  search?: string | null;
  sortBy?: "registeredAt" | "name" | "event" | "status";
  sortDirection?: "asc" | "desc";
  year?: number | string | null;
  timeRange?: string | null;
  communityId?: number | null;
}

export interface RegistrationStatusCount {
  status: string;
  count: number;
  percentage: number;
}

export interface DemographicCount {
  key: string;
  count: number;
}

export interface SportRegistrationSummary {
  sportId: number | null;
  sportName: string;
  icon: string | null;
  eventCount: number;
  registrations: number;
  confirmed: number;
}

export interface TournamentRegistrationSummary {
  id: number;
  name: string;
  status: string | null;
  startDate: string | null;
  endDate: string | null;
  eventCount: number;
  registrations: number;
  confirmed: number;
  pending: number;
  registeredUsers: number;
  sports: string[];
}

export interface EventRegistrationSummary {
  id: number;
  name: string;
  tournamentId: number | null;
  sport: string | null;
  status: string | null;
  registered: number;
  confirmed: number;
  pending: number;
}

export interface RegistrationTrendPoint {
  month: string;
  registrations: number;
  players: number;
}

/** Per-event partner matching counts, mirroring the backend classifier. */
export interface EventPartnerSummary {
  eventId: number;
  matched: number;
  awaiting: number;
  unmatched: number;
  declined: number;
}

export interface RegistrationAggregates {
  totalRegistrations: number;
  confirmedRegistrations: number;
  pendingRegistrations: number;
  uniqueParticipants: number;
  statusCounts: RegistrationStatusCount[];
  genders: DemographicCount[];
  ageGroups: DemographicCount[];
  flats: DemographicCount[];
  sports: SportRegistrationSummary[];
  tournaments: TournamentRegistrationSummary[];
  events: EventRegistrationSummary[];
  monthlyTrend: RegistrationTrendPoint[];
  partnerByEvent: EventPartnerSummary[];
}

export interface AnalyticsSummaryPayload {
  registrationAggregates: RegistrationAggregates;
  totalEvents: number;
  totalTournaments: number;
  generatedAt: string;
}

export interface AnalyticsSummaryRequest {
  sport?: string | null;
  tournamentId?: number | null;
  year?: number | string | null;
  timeRange?: string | null;
  communityId?: number | null;
}

const withoutAll = (value?: string | null): string | undefined => {
  const trimmed = String(value ?? "").trim();
  return trimmed && trimmed.toUpperCase() !== "ALL" ? trimmed : undefined;
};

const positiveInt = (value?: number | string | null): number | undefined => {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : undefined;
};

export async function fetchRegistrationPage(
  request: RegistrationPageRequest = {},
): Promise<AnalyticsRegistrationPage> {
  const status = Array.isArray(request.status) ? request.status.join(",") : request.status;
  return apiClient.get<AnalyticsRegistrationPage>("/api/sports/analytics/registrations", {
    bypassCache: true,
    params: {
      page: Math.max(1, Math.floor(request.page ?? 1)),
      size: Math.min(200, Math.max(1, Math.floor(request.size ?? 25))),
      eventId: positiveInt(request.eventId),
      tournamentId: positiveInt(request.tournamentId),
      sport: withoutAll(request.sport),
      status: withoutAll(status),
      q: String(request.search ?? "").trim() || undefined,
      sortBy: request.sortBy,
      sortDirection: request.sortDirection,
      year: positiveInt(request.year),
      timeRange: withoutAll(request.timeRange),
      communityId: positiveInt(request.communityId),
    },
  });
}

export async function fetchAnalyticsSummary(
  request: AnalyticsSummaryRequest = {},
): Promise<AnalyticsSummaryPayload> {
  return apiClient.get<AnalyticsSummaryPayload>("/api/sports/analytics/summary", {
    params: {
      sport: withoutAll(request.sport),
      tournamentId: positiveInt(request.tournamentId),
      year: positiveInt(request.year),
      timeRange: withoutAll(request.timeRange),
      communityId: positiveInt(request.communityId),
    },
  });
}
