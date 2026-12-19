/**
 * Team formation & partner-matching analytics for the Sports Analytics page.
 *
 * Everything here is derived from data the analytics dashboard already loads:
 * `eventInventory` (capacity / registrations per event) and the registrations of
 * events that form teams. The maths is intentionally pure so it can be unit
 * tested and reused by other admin surfaces.
 *
 * Definitions used across the dashboard:
 * - squad size: 2 for any doubles/pairs format, otherwise the event's configured
 *   minimum players (team sports), otherwise 1 (individual events).
 * - teams formed: confirmed players ÷ squad size, rounded up, so a half-filled
 *   squad still counts as a team that exists.
 * - required teams: the event's explicitly configured target when the organiser
 *   set one, otherwise configured event capacity ÷ squad size. Events with
 *   neither cannot have a target and are surfaced as needing administrator
 *   intervention.
 */

export type TeamFormationStatus = "READY" | "SHORT" | "SETUP";

/** Where the row's team target came from. */
export type TeamTargetSource = "CONFIGURED" | "DERIVED";

export interface TeamFormationEventInput {
  id: number;
  name: string;
  sport: string;
  gender: string;
  formats: string[];
  capacity: number | null;
  minPlayers?: number | null;
  /** Explicit target number of teams configured by the organiser, if any. */
  requiredTeams?: number | null;
  registered: number;
  confirmed: number;
  pending: number;
}

export interface PartnerRegistrationInput {
  id: number;
  eventId: number | null;
  /** Registration status (PENDING / REGISTERED / CONFIRMED ...). */
  status: string;
  /** partnerStatus or partnerConfirmationStatus from the registration record. */
  partnerStatus?: string | null;
}

/** Per-event request counts loaded from the partner-pool summary endpoint. */
export interface PartnerRequestCountInput {
  eventId: number;
  pendingRequests?: number | null;
  acceptedRequests?: number | null;
  declinedRequests?: number | null;
}

export interface TeamFormationRow {
  eventId: number;
  event: string;
  sport: string;
  gender: string;
  formatLabel: string;
  teamSize: number;
  confirmedPlayers: number;
  pendingPlayers: number;
  teamsFormed: number;
  requiredTeams: number | null;
  /** CONFIGURED when the organiser set a target, DERIVED when capacity was used. */
  targetSource: TeamTargetSource | null;
  gap: number | null;
  incompleteTeams: number;
  matchedPartners: number;
  awaitingConfirmation: number;
  /** Pending open-pool asks, included in awaitingConfirmation. */
  pendingPartnerRequests: number;
  openPoolPlayers: number;
  declinedPartners: number;
  status: TeamFormationStatus;
}

export interface PartnerMatchingSummary {
  /** Requests still waiting for an answer plus players sitting in the open pool. */
  openRequests: number;
  matched: number;
  awaitingConfirmation: number;
  unmatched: number;
  declined: number;
  playersAvailableToJoin: number;
  totalTracked: number;
}

export interface TeamFormationTotals {
  events: number;
  individualEvents: number;
  teamsFormed: number;
  requiredTeams: number;
  eventsWithTarget: number;
  incompleteTeams: number;
  playersLookingForPartner: number;
  playersAvailableToJoin: number;
  insufficientRegistrations: number;
  readyForScheduling: number;
  needsIntervention: number;
}

export interface TeamFormationAnalytics {
  rows: TeamFormationRow[];
  partner: PartnerMatchingSummary;
  totals: TeamFormationTotals;
}

const DOUBLES_FORMAT = /(DOUBLES?|PAIRS?|2\s*V\s*2)/i;

const MATCHED_STATUSES = new Set(["CONFIRMED", "ACCEPTED", "APPROVED", "MATCHED", "COMPLETED"]);
const AWAITING_STATUSES = new Set(["PENDING", "SENT", "INVITED", "REQUESTED", "AWAITING", "AWAITING_CONFIRMATION"]);
const OPEN_POOL_STATUSES = new Set([
  "LOOKING_FOR_PARTNER",
  "LOOKING FOR PARTNER",
  "OPEN_POOL",
  "OPEN POOL",
  "SEEKING",
  "SEEKING_PARTNER",
  "UNMATCHED",
  "OPEN",
]);
const DECLINED_STATUSES = new Set(["DECLINED", "REJECTED", "CANCELLED", "CANCELED", "EXPIRED"]);

/** Normalises raw partner status strings into a comparable token. */
export function normalizePartnerStatus(raw?: string | null): string {
  return String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

/** Squad size implied by the event formats and team configuration. */
export function inferTeamSize(event: Pick<TeamFormationEventInput, "formats" | "minPlayers">): number {
  const formats = (event.formats || []).map((format) => String(format ?? "").trim());
  const minPlayers = Number(event.minPlayers ?? 0);

  if (formats.some((format) => DOUBLES_FORMAT.test(format))) return 2;
  if (Number.isFinite(minPlayers) && minPlayers > 1) return Math.round(minPlayers);
  return 1;
}

/** Maps a registration's partner status to one of the matching buckets. */
export function classifyPartnerStatus(raw?: string | null): "MATCHED" | "AWAITING" | "UNMATCHED" | "DECLINED" | "NONE" {
  const status = normalizePartnerStatus(raw);
  if (!status) return "NONE";
  if (MATCHED_STATUSES.has(status)) return "MATCHED";
  if (AWAITING_STATUSES.has(status)) return "AWAITING";
  if (DECLINED_STATUSES.has(status)) return "DECLINED";
  if (OPEN_POOL_STATUSES.has(status)) return "UNMATCHED";
  return "NONE";
}

const isActiveRegistration = (status?: string | null) =>
  !["WITHDRAWN", "REJECTED", "CANCELLED", "CANCELED"].includes(String(status ?? "").trim().toUpperCase());

const toCount = (value: number | null | undefined) => {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
};

export function buildTeamFormationAnalytics(
  events: TeamFormationEventInput[],
  partnerRegistrations: PartnerRegistrationInput[] = [],
  partnerRequestCounts: PartnerRequestCountInput[] = [],
): TeamFormationAnalytics {
  const partnerByEvent = new Map<number, { matched: number; awaiting: number; unmatched: number; declined: number }>();

  partnerRegistrations.forEach((registration) => {
    if (!isActiveRegistration(registration.status)) return;
    const eventId = Number(registration.eventId);
    if (!Number.isFinite(eventId)) return;

    const bucket = classifyPartnerStatus(registration.partnerStatus);
    if (bucket === "NONE") return;

    const current = partnerByEvent.get(eventId) ?? { matched: 0, awaiting: 0, unmatched: 0, declined: 0 };
    if (bucket === "MATCHED") current.matched += 1;
    else if (bucket === "AWAITING") current.awaiting += 1;
    else if (bucket === "UNMATCHED") current.unmatched += 1;
    else if (bucket === "DECLINED") current.declined += 1;
    partnerByEvent.set(eventId, current);
  });

  // Pending pool asks are an additional "awaiting an answer" signal on top of the
  // named partner invitations carried by the registrations themselves.
  const pendingRequestsByEvent = new Map<number, number>();
  partnerRequestCounts.forEach((count) => {
    const eventId = Number(count.eventId);
    if (!Number.isFinite(eventId)) return;
    const pending = toCount(count.pendingRequests);
    if (pending > 0) pendingRequestsByEvent.set(eventId, (pendingRequestsByEvent.get(eventId) ?? 0) + pending);
  });

  const rows: TeamFormationRow[] = events
    .map((event) => {
      const teamSize = inferTeamSize(event);
      const confirmedPlayers = toCount(event.confirmed);
      const capacity = toCount(event.capacity);
      const configuredTarget = Math.round(toCount(event.requiredTeams));
      const teamsFormed = teamSize > 1 ? Math.ceil(confirmedPlayers / teamSize) : 0;
      const derivedTarget = teamSize > 1 && capacity > 0 ? Math.ceil(capacity / teamSize) : null;
      const requiredTeams = teamSize > 1 ? (configuredTarget > 0 ? configuredTarget : derivedTarget) : null;
      const targetSource: TeamTargetSource | null =
        requiredTeams == null ? null : configuredTarget > 0 ? "CONFIGURED" : "DERIVED";
      const gap = requiredTeams == null ? null : Math.max(0, requiredTeams - teamsFormed);
      const partners = teamSize === 2
        ? partnerByEvent.get(Number(event.id)) ?? { matched: 0, awaiting: 0, unmatched: 0, declined: 0 }
        : { matched: 0, awaiting: 0, unmatched: 0, declined: 0 };
      const pendingPartnerRequests = teamSize === 2 ? pendingRequestsByEvent.get(Number(event.id)) ?? 0 : 0;

      const status: TeamFormationStatus = requiredTeams == null ? "SETUP" : gap === 0 ? "READY" : "SHORT";

      return {
        eventId: Number(event.id),
        event: event.name,
        sport: event.sport,
        gender: event.gender,
        formatLabel: (event.formats || []).join(", "),
        teamSize,
        confirmedPlayers,
        pendingPlayers: toCount(event.pending),
        teamsFormed,
        requiredTeams,
        targetSource,
        gap,
        incompleteTeams: teamSize > 1 && confirmedPlayers > 0 && confirmedPlayers % teamSize !== 0 ? 1 : 0,
        matchedPartners: partners.matched,
        awaitingConfirmation: partners.awaiting + pendingPartnerRequests,
        pendingPartnerRequests,
        openPoolPlayers: partners.unmatched,
        declinedPartners: partners.declined,
        status,
      };
    })
    .filter((row) => row.teamSize > 1)
    .sort((a, b) => {
      // Most urgent first: unconfigured targets, then largest gaps, then name.
      if (a.status === "SETUP" && b.status !== "SETUP") return -1;
      if (b.status === "SETUP" && a.status !== "SETUP") return 1;
      const gapDelta = (b.gap ?? 0) - (a.gap ?? 0);
      if (gapDelta !== 0) return gapDelta;
      return a.event.localeCompare(b.event);
    });

  const partner = rows.reduce<PartnerMatchingSummary>(
    (summary, row) => ({
      openRequests: summary.openRequests + row.awaitingConfirmation + row.openPoolPlayers,
      matched: summary.matched + row.matchedPartners,
      awaitingConfirmation: summary.awaitingConfirmation + row.awaitingConfirmation,
      unmatched: summary.unmatched + row.openPoolPlayers,
      declined: summary.declined + row.declinedPartners,
      playersAvailableToJoin: summary.playersAvailableToJoin + row.openPoolPlayers + row.declinedPartners,
      totalTracked:
        summary.totalTracked + row.matchedPartners + row.awaitingConfirmation + row.openPoolPlayers + row.declinedPartners,
    }),
    { openRequests: 0, matched: 0, awaitingConfirmation: 0, unmatched: 0, declined: 0, playersAvailableToJoin: 0, totalTracked: 0 },
  );

  const totals: TeamFormationTotals = {
    events: rows.length,
    individualEvents: Math.max(0, events.length - rows.length),
    teamsFormed: rows.reduce((sum, row) => sum + row.teamsFormed, 0),
    requiredTeams: rows.reduce((sum, row) => sum + (row.requiredTeams ?? 0), 0),
    eventsWithTarget: rows.filter((row) => row.requiredTeams != null).length,
    incompleteTeams: rows.reduce((sum, row) => sum + row.incompleteTeams, 0),
    playersLookingForPartner: rows.reduce((sum, row) => sum + row.openPoolPlayers, 0),
    playersAvailableToJoin: rows.reduce((sum, row) => sum + row.openPoolPlayers + row.declinedPartners, 0),
    insufficientRegistrations: rows.filter((row) => (row.gap ?? 0) > 0).length,
    readyForScheduling: rows.filter((row) => row.status === "READY").length,
    needsIntervention: rows.filter((row) => row.status === "SETUP" || (row.gap ?? 0) > 0 || row.declinedPartners > 0).length,
  };

  return { rows, partner, totals };
}
