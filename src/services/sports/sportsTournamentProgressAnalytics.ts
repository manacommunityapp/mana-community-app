/**
 * Tournament Progress & Event Tracking analytics.
 *
 * Derives the tournament lifecycle, current stage, stage distribution, admin
 * checklist, standings and chronological timeline for every sport event from
 * Mana's tournament records: event lifecycle status, configured stages,
 * fixtures and verified match results.
 *
 * Registration counts never determine whether a tournament has started or
 * completed. Those states are derived only from lifecycle status, stage records
 * and match data. The module is pure and accepts an injectable `now`.
 */

export type EventLifecycleStatus =
  | "DRAFT"
  | "REGISTRATION_OPEN"
  | "REGISTRATION_CLOSED"
  | "READY_TO_START"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "ON_HOLD"
  | "UNKNOWN";

export type TournamentStageKey =
  | "REGISTRATION"
  | "GROUP_STAGE"
  | "ROUND_OF_64"
  | "ROUND_OF_32"
  | "ROUND_OF_16"
  | "QUARTER_FINAL"
  | "SEMI_FINAL"
  | "THIRD_PLACE"
  | "FINAL"
  | "OTHER"
  | "COMPLETED";

export type StageDistributionKey =
  | "NOT_STARTED"
  | "GROUP_STAGE"
  | "ROUND_OF_16"
  | "QUARTER_FINAL"
  | "SEMI_FINAL"
  | "FINAL"
  | "COMPLETED"
  | "STAGE_UNAVAILABLE";

export type TournamentStatusGroup =
  | "NOT_STARTED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "AWAITING_UPDATE";

export type StageState = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export type AdminCheckStatus = "PASS" | "PENDING" | "ATTENTION" | "NOT_APPLICABLE";

export interface TournamentProgressEventInput {
  id: number;
  name: string;
  sport?: string | null;
  tournament?: string | null;
  tournamentId?: number | null;
  gender?: string | null;
  formats?: string[] | null;
  tournamentType?: string | null;
  dateStart?: string | null;
  dateEnd?: string | null;
  venue?: string | null;
  status?: string | null;
  confirmed?: number | null;
  pending?: number | null;
  registered?: number | null;
  capacity?: number | null;
  minPlayers?: number | null;
  maxPlayers?: number | null;
  requiredTeams?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  teamsFormed?: number | null;
  entryUnit?: "teams" | "players" | null;
}

export interface TournamentProgressStageInput {
  id: number | string;
  configId?: number | null;
  eventId?: number | null;
  stageName?: string | null;
  stageType?: string | null;
  stageOrder?: number | null;
  stageStatus?: string | null;
  publicationStatus?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface TournamentProgressMatchInput {
  id: number | string;
  configId?: number | null;
  eventId?: number | null;
  tournament?: string | null;
  event?: string | null;
  sport?: string | null;
  stage?: string | null;
  stageId?: number | string | null;
  groupName?: string | null;
  status?: string | null;
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  homeTeam?: string | null;
  awayTeam?: string | null;
  score?: string | null;
  winner?: string | null;
  venue?: string | null;
  isFinal?: boolean;
  isCompleted?: boolean;
}

export interface TournamentProgressRegistrationInput {
  id: number | string;
  eventId?: number | null;
  participant?: string | null;
  relation?: string | null;
  flat?: string | null;
  category?: string | null;
  status?: string | null;
  gender?: string | null;
  age?: number | null;
  registeredAt?: string | null;
  verifiedAt?: string | null;
  partnerStatus?: string | null;
  partnerName?: string | null;
  userId?: number | null;
  familyMemberId?: number | null;
}

export interface TournamentProgressTeamInput {
  id: number | string;
  eventId?: number | null;
  configId?: number | null;
  team?: string | null;
  tournament?: string | null;
  event?: string | null;
  sport?: string | null;
  captain?: string | null;
  players?: string[] | null;
  playerCount?: number | null;
}

export interface TournamentProgressPaymentInput {
  id?: number | string;
  tournamentId: number;
  playerKey?: string | null;
  playerName?: string | null;
  flatNumber?: string | null;
  paymentStatus?: string | null;
  amount?: number | null;
  paymentMode?: string | null;
  paidAt?: string | null;
  source?: string | null;
  userId?: number | null;
  familyMemberId?: number | null;
}

export interface TournamentProgressSources {
  events: TournamentProgressEventInput[];
  matches: TournamentProgressMatchInput[];
  stages?: TournamentProgressStageInput[];
  registrations?: TournamentProgressRegistrationInput[];
  teams?: TournamentProgressTeamInput[];
  payments?: TournamentProgressPaymentInput[];
}

export interface TournamentProgressStageRow {
  id: number | string | null;
  key: TournamentStageKey;
  label: string;
  order: number;
  configured: boolean;
  stageStatus: string | null;
  publicationStatus: string | null;
  startDate: string | null;
  endDate: string | null;
  totalMatches: number;
  completedMatches: number;
  liveMatches: number;
  upcomingMatches: number;
  draftMatches: number;
  publishedMatches: number;
  pendingResults: number;
  progressPercent: number;
  state: StageState;
  gateMessage: string | null;
  publishedPrematurely: boolean;
}

export interface TournamentAdminChecklistItem {
  key: "registrationVerification" | "teamPartnerConfirmation" | "fixtureVenueAssignment" | "resultVerification";
  label: string;
  status: AdminCheckStatus;
  detail: string;
}

export interface TournamentTimelineItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string | null;
  state: "COMPLETE" | "CURRENT" | "PENDING";
}

export interface TournamentProgressEventRow {
  eventId: number;
  eventName: string;
  sport: string;
  tournament: string;
  tournamentId: number | null;
  categoryLabel: string;
  descriptor: string;
  registrationSummary: string;
  partnerGapLabel: string | null;
  registeredCount: number;
  confirmedCount: number;
  pendingCount: number;
  teamsFormed: number;
  requiredTeams: number | null;
  eventStatus: EventLifecycleStatus;
  eventStatusLabel: string;
  statusGroup: TournamentStatusGroup;
  statusDetail: string;
  currentStageKey: TournamentStageKey | null;
  currentStageLabel: string;
  currentRoundLabel: string | null;
  stageProgressLabel: string;
  firstMatchAt: string | null;
  lastMatchAt: string | null;
  nextMatchAt: string | null;
  totalMatches: number;
  scheduledMatches: number;
  liveMatches: number;
  completedMatches: number;
  upcomingMatches: number;
  draftMatches: number;
  pendingResults: number;
  rescheduledMatches: number;
  progressPercent: number;
  stages: TournamentProgressStageRow[];
  checklist: TournamentAdminChecklistItem[];
  timeline: TournamentTimelineItem[];
  pendingActivities: string[];
  upcomingMatch: TournamentProgressMatchInput | null;
  latestResult: TournamentProgressMatchInput | null;
}

export interface TournamentStageDistributionRow {
  key: StageDistributionKey;
  label: string;
  count: number;
  eventIds: number[];
  percentage: number;
}

export interface TournamentProgressOverview {
  totalEvents: number;
  notStartedEvents: number;
  inProgressEvents: number;
  liveEvents: number;
  completedEvents: number;
  awaitingUpdateEvents: number;
  cancelledEvents: number;
  onHoldEvents: number;
  activeStageEvents: number;
  stageProgressSummary: string;
  stageProgressByStage: Array<{ key: TournamentStageKey; label: string; count: number }>;
}

export interface TournamentProgressAnalytics {
  generatedAt: string;
  overview: TournamentProgressOverview;
  rows: TournamentProgressEventRow[];
  stageDistribution: TournamentStageDistributionRow[];
}

export interface TournamentDetailStandingRow {
  rank: number;
  team: string;
  played: number;
  w: number;
  l: number;
  d: number;
  pts: number;
  pct: number;
  form: Array<"W" | "L" | "D">;
}

export interface TournamentDetailStandingsGroup {
  group: string;
  rows: TournamentDetailStandingRow[];
}

export interface TournamentDetailRegistration extends TournamentProgressRegistrationInput {
  paymentStatus: "PAID" | "WAIVED" | "UNPAID" | "UNKNOWN";
}

export interface TournamentDetailFinance {
  available: boolean;
  tournamentScoped: boolean;
  collectedAmount: number;
  paidEntries: number;
  waivedEntries: number;
  localRecords: number;
  expenseTrackingAvailable: boolean;
}

export interface TournamentDetailAuction {
  hasAuctionData: boolean;
  teamCount: number;
  assignedPlayers: number;
}

export interface TournamentFinalRankings {
  champion: string | null;
  runnerUp: string | null;
  thirdPlace: string | null;
  finalScore: string | null;
  finalDate: string | null;
  finalVerified: boolean;
}

export interface TournamentEventDetail {
  row: TournamentProgressEventRow;
  registrations: TournamentDetailRegistration[];
  teams: TournamentProgressTeamInput[];
  matches: TournamentProgressMatchInput[];
  upcomingMatches: TournamentProgressMatchInput[];
  recentResults: TournamentProgressMatchInput[];
  liveMatches: TournamentProgressMatchInput[];
  stages: TournamentProgressStageRow[];
  standings: TournamentDetailStandingsGroup[];
  finalRankings: TournamentFinalRankings;
  finance: TournamentDetailFinance;
  auction: TournamentDetailAuction;
  checklist: TournamentAdminChecklistItem[];
  pendingActivities: string[];
  timeline: TournamentTimelineItem[];
  /** Most recent completed result, surfaced in the event detail results tab. */
  latestResult: TournamentProgressMatchInput | null;
}

export const EVENT_STATUS_LABELS: Record<EventLifecycleStatus, string> = {
  DRAFT: "Draft",
  REGISTRATION_OPEN: "Registration open",
  REGISTRATION_CLOSED: "Registration closed",
  READY_TO_START: "Ready to start",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  ON_HOLD: "On hold",
  UNKNOWN: "Awaiting update",
};

const STAGE_LABELS: Record<TournamentStageKey, string> = {
  REGISTRATION: "Registration",
  GROUP_STAGE: "Group Stage",
  ROUND_OF_64: "Round of 64",
  ROUND_OF_32: "Round of 32",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINAL: "Quarter-finals",
  SEMI_FINAL: "Semi-finals",
  THIRD_PLACE: "Third-place playoff",
  FINAL: "Final",
  OTHER: "Other stage",
  COMPLETED: "Completed",
};

const STAGE_ORDER: Record<TournamentStageKey, number> = {
  REGISTRATION: 0,
  GROUP_STAGE: 10,
  ROUND_OF_64: 20,
  ROUND_OF_32: 30,
  ROUND_OF_16: 40,
  QUARTER_FINAL: 50,
  SEMI_FINAL: 60,
  THIRD_PLACE: 65,
  FINAL: 70,
  OTHER: 80,
  COMPLETED: 90,
};

const DISTRIBUTION_ORDER: Array<{ key: StageDistributionKey; label: string }> = [
  { key: "NOT_STARTED", label: "Not Started" },
  { key: "GROUP_STAGE", label: "Group Stage" },
  { key: "ROUND_OF_16", label: "Round of 16" },
  { key: "QUARTER_FINAL", label: "Quarter-finals" },
  { key: "SEMI_FINAL", label: "Semi-finals" },
  { key: "FINAL", label: "Final" },
  { key: "COMPLETED", label: "Completed" },
  { key: "STAGE_UNAVAILABLE", label: "Stage unavailable" },
];

const COMPLETED_STATUSES = new Set([
  "COMPLETED",
  "FINISHED",
  "RESULT_RECORDED",
  "RESULT VERIFIED",
  "WALKOVER",
  "FORFEITED",
]);
const LIVE_STATUSES = new Set(["LIVE", "IN_PROGRESS", "IN PROGRESS", "RESUMED", "SUSPENDED"]);
const NON_COMPETITIVE_STATUSES = new Set(["CANCELLED", "CANCELED", "BYE", "AUTO_ADVANCED", "AUTO ADVANCED"]);
const DRAFT_STATUSES = new Set(["DRAFT"]);
const PUBLISHED_STATUSES = new Set(["PUBLISHED", "UPDATED"]);

const text = (value: unknown) => String(value ?? "").trim();

export const normalizeLifecycleUpper = (value?: string | null) =>
  text(value).toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

function isCompletedStatus(status?: string | null) {
  return COMPLETED_STATUSES.has(normalizeLifecycleUpper(status));
}

function isLiveStatus(status?: string | null) {
  return LIVE_STATUSES.has(normalizeLifecycleUpper(status));
}

function isDraftStatus(status?: string | null) {
  return DRAFT_STATUSES.has(normalizeLifecycleUpper(status));
}

function isPublishedStatus(status?: string | null) {
  return PUBLISHED_STATUSES.has(normalizeLifecycleUpper(status));
}

function isNonCompetitiveStatus(status?: string | null) {
  return NON_COMPETITIVE_STATUSES.has(normalizeLifecycleUpper(status));
}

function timeValue(raw?: string | null): number | null {
  const value = text(raw);
  if (!value || value === "-" || value === "—") return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function validTimestamp(raw?: string | null): string | null {
  return timeValue(raw) != null ? text(raw) : null;
}

export function normalizeStageKey(raw?: string | null): TournamentStageKey {
  const normalized = normalizeLifecycleUpper(raw);
  if (!normalized) return "OTHER";
  if (/QUARTER/.test(normalized)) return "QUARTER_FINAL";
  if (/SEMI/.test(normalized) && !/QUARTER/.test(normalized)) return "SEMI_FINAL";
  if (/THIRD|3RD/.test(normalized)) return "THIRD_PLACE";
  if (/ROUND\s*OF\s*16|PRE\s*QUARTER|ROUND 16/.test(normalized)) return "ROUND_OF_16";
  if (/ROUND\s*OF\s*32/.test(normalized)) return "ROUND_OF_32";
  if (/ROUND\s*OF\s*64/.test(normalized)) return "ROUND_OF_64";
  if (/SUPER\s*FINAL/.test(normalized)) return "FINAL";
  if (/FINAL/.test(normalized)) return "FINAL";
  if (/GROUP|LEAGUE|SWISS|ELIMINATOR|QUALIFIER/.test(normalized)) return "GROUP_STAGE";
  if (/COMPLETED/.test(normalized)) return "COMPLETED";
  if (/REGISTRATION/.test(normalized)) return "REGISTRATION";
  return "OTHER";
}

function isFinalStageMatch(match: TournamentProgressMatchInput) {
  if (match.isFinal) return true;
  const key = normalizeStageKey(match.stage);
  return key === "FINAL";
}

function registrationUnit(event: TournamentProgressEventInput): "teams" | "players" {
  if (event.entryUnit === "teams") return "teams";
  if (event.entryUnit === "players") return "players";
  const formats = (event.formats || []).map((format) => normalizeLifecycleUpper(format));
  if (event.requiredTeams != null && event.requiredTeams > 0) return "teams";
  if (formats.some((format) => /DOUBLE|TEAM/.test(format))) return "teams";
  if (event.minPlayers != null && event.minPlayers >= 2) return "teams";
  return "players";
}

function genderLabel(raw?: string | null) {
  const normalized = normalizeLifecycleUpper(raw);
  if (!normalized || normalized === "ALL" || normalized === "ANY" || normalized === "OPEN") return "Open";
  if (/FEMALE|WOMEN|WOMAN|GIRL/.test(normalized)) return /GIRL/.test(normalized) ? "Girls" : "Women";
  if (/MALE|MEN|BOY/.test(normalized)) return /BOY/.test(normalized) ? "Boys" : "Men";
  if (/MIXED|COED/.test(normalized)) return "Mixed";
  return text(raw);
}

function formatLabel(raw?: string | null) {
  const normalized = normalizeLifecycleUpper(raw);
  if (!normalized) return "";
  if (/DOUBLE/.test(normalized)) return "Doubles";
  if (/SINGLE/.test(normalized)) return "Singles";
  if (/TEAM/.test(normalized)) return "Team sport";
  if (/RELAY/.test(normalized)) return "Relay";
  return normalized.toLowerCase().replace(/\b\w/g, (character) => character.toUpperCase());
}

function eventDescriptor(event: TournamentProgressEventInput) {
  const formats = (event.formats || []).map(formatLabel).filter(Boolean);
  const isTeamSport = formats.includes("Team sport") || normalizeLifecycleUpper(event.tournamentType) === "TEAM";
  const parts: string[] = [];
  const gender = genderLabel(event.gender);
  if (isTeamSport) {
    if (gender && gender !== "Open") parts.push(gender);
    parts.push("Team sport");
  } else {
    if (gender) parts.push(gender);
    formats.forEach((label) => {
      if (!parts.includes(label)) parts.push(label);
    });
  }
  if (!parts.length && /SKATING|RACE|ATHLETICS|SWIM|MARATHON/i.test(text(event.sport))) {
    parts.push("Individual");
  }
  return parts.join(" · ") || "Sport event";
}

function registrationSummary(event: TournamentProgressEventInput) {
  const confirmed = Math.max(0, Number(event.confirmed ?? 0));
  const pending = Math.max(0, Number(event.pending ?? 0));
  const registered = Math.max(0, Number(event.registered ?? confirmed + pending));
  const teamsFormed = event.teamsFormed != null ? Math.max(0, Number(event.teamsFormed)) : null;
  const unit = registrationUnit(event);
  if (unit === "teams" && teamsFormed != null) {
    return `${teamsFormed} ${teamsFormed === 1 ? "team" : "teams"}`;
  }
  const count = pending > 0 && confirmed === 0 ? pending : Math.max(confirmed, registered);
  return `${count} ${count === 1 ? "player" : "players"}`;
}

function statusFromRawEvent(rawStatus?: string | null): EventLifecycleStatus {
  const normalized = normalizeLifecycleUpper(rawStatus);
  if (!normalized || normalized === "-" || normalized === "—" || normalized === "UNKNOWN") return "UNKNOWN";
  if (normalized === "DRAFT") return "DRAFT";
  if (normalized === "REGISTRATION OPEN" || normalized === "OPEN" || normalized === "REGISTRATIONS OPEN") return "REGISTRATION_OPEN";
  if (normalized === "REGISTRATION CLOSED" || normalized === "CLOSED" || normalized === "REGISTRATIONS CLOSED") return "REGISTRATION_CLOSED";
  if (normalized === "READY TO START" || normalized === "READY") return "READY_TO_START";
  if (normalized === "IN PROGRESS" || normalized === "LIVE" || normalized === "ACTIVE" || normalized === "STARTED") return "IN_PROGRESS";
  if (normalized === "COMPLETED" || normalized === "FINISHED" || normalized === "CONCLUDED") return "COMPLETED";
  if (normalized === "CANCELLED" || normalized === "CANCELED") return "CANCELLED";
  if (normalized === "ON HOLD" || normalized === "PAUSED" || normalized === "HOLD") return "ON_HOLD";
  return "UNKNOWN";
}

function statusGroupFor(status: EventLifecycleStatus): TournamentStatusGroup {
  if (status === "COMPLETED") return "COMPLETED";
  if (status === "CANCELLED") return "CANCELLED";
  if (status === "UNKNOWN") return "AWAITING_UPDATE";
  if (status === "IN_PROGRESS" || status === "ON_HOLD") return "IN_PROGRESS";
  return "NOT_STARTED";
}

interface AnalyzedEvent {
  row: TournamentProgressEventRow;
  eventMatches: TournamentProgressMatchInput[];
  eventRegistrations: TournamentProgressRegistrationInput[];
  eventTeams: TournamentProgressTeamInput[];
  eventPayments: TournamentProgressPaymentInput[];
  eventStages: TournamentProgressStageInput[];
}

function analyzeEvent(
  event: TournamentProgressEventInput,
  sources: TournamentProgressSources,
  now: Date,
): AnalyzedEvent {
  const eventId = Number(event.id);
  const eventsStages = (sources.stages || []).filter((stage) => Number(stage.eventId) === eventId);
  const configIds = new Set<number>();
  if (event.tournamentId != null) {
    // Config ids are linked through matches too; stages already carry eventId or configId.
  }
  const eventMatches = (sources.matches || []).filter((match) => Number(match.eventId) === eventId);
  eventMatches.forEach((match) => {
    if (match.configId != null) configIds.add(Number(match.configId));
  });
  eventsStages.forEach((stage) => {
    if (stage.configId != null) configIds.add(Number(stage.configId));
  });
  const linkedStages = eventsStages.length
    ? eventsStages
    : (sources.stages || []).filter((stage) => stage.configId != null && configIds.has(Number(stage.configId)));
  const eventRegistrations = (sources.registrations || []).filter((registration) => Number(registration.eventId) === eventId);
  const eventTeams = (sources.teams || []).filter((team) =>
    (team.eventId != null && Number(team.eventId) === eventId)
    || (team.configId != null && configIds.has(Number(team.configId)))
    || (!team.eventId && text(team.event) === text(event.name)),
  );
  const tournamentId = event.tournamentId ?? null;
  const eventPayments = tournamentId == null
    ? []
    : (sources.payments || []).filter((payment) => Number(payment.tournamentId) === Number(tournamentId));

  const competitiveMatches = eventMatches.filter((match) => !isNonCompetitiveStatus(match.status) && !isNonCompetitiveStatus(match.isCompleted ? "COMPLETED" : ""));
  const totalMatches = competitiveMatches.length;
  const completedMatches = competitiveMatches.filter((match) => isCompletedStatus(match.status) || match.isCompleted).length;
  const liveMatches = competitiveMatches.filter((match) => isLiveStatus(match.status)).length;
  const draftMatches = competitiveMatches.filter((match) => isDraftStatus(match.status)).length;
  const rescheduledMatches = competitiveMatches.filter((match) => {
    const normalized = normalizeLifecycleUpper(match.status);
    return normalized === "RESCHEDULED" || normalized === "POSTPONED";
  }).length;
  const nowMs = now.getTime();
  const pendingResults = competitiveMatches.filter((match) => {
    if (isCompletedStatus(match.status) || match.isCompleted) {
      const normalized = normalizeLifecycleUpper(match.status);
      if (normalized === "UNDER REVIEW" || normalized === "UNDER_REVIEW") return true;
      return false;
    }
    if (isNonCompetitiveStatus(match.status)) return false;
    const scheduled = timeValue(match.scheduledAt);
    return (scheduled != null && scheduled < nowMs) || normalizeLifecycleUpper(match.status) === "UNDER REVIEW";
  }).length;
  const upcomingMatches = competitiveMatches.filter((match) => {
    if (isCompletedStatus(match.status) || match.isCompleted) return false;
    if (isNonCompetitiveStatus(match.status)) return false;
    if (normalizeLifecycleUpper(match.status) === "UNDER REVIEW") return false;
    const scheduled = timeValue(match.scheduledAt);
    return scheduled == null || scheduled >= nowMs;
  });
  const scheduledMatches = competitiveMatches.filter((match) => {
    const normalized = normalizeLifecycleUpper(match.status);
    if (["PUBLISHED", "SCHEDULED", "CONFIRMED", "CHECK IN OPEN", "RESCHEDULED"].includes(normalized)) return true;
    return isCompletedStatus(match.status) || isLiveStatus(match.status);
  }).length;

  const allCompetitiveCompleted = totalMatches > 0 && completedMatches === totalMatches;
  const finalMatch = competitiveMatches.find((match) => isFinalStageMatch(match));
  const finalCompleted = finalMatch ? isCompletedStatus(finalMatch.status) || Boolean(finalMatch.isCompleted) : false;

  // Build stage rows: configured stages first, otherwise infer from fixture stage labels.
  const stageDefinitions: Array<{
    id: number | string | null;
    key: TournamentStageKey;
    label: string;
    order: number;
    configured: boolean;
    raw: TournamentProgressStageInput | null;
  }> = [];

  if (linkedStages.length > 0) {
    [...linkedStages]
      .sort((left, right) => Number(left.stageOrder ?? 0) - Number(right.stageOrder ?? 0))
      .forEach((stage, index) => {
        const key = normalizeStageKey(stage.stageType || stage.stageName);
        stageDefinitions.push({
          id: stage.id,
          key,
          label: text(stage.stageName) || STAGE_LABELS[key],
          order: Number(stage.stageOrder ?? index + 1),
          configured: true,
          raw: stage,
        });
      });
  } else {
    const inferred = new Map<string, { key: TournamentStageKey; label: string; firstIndex: number }>();
    competitiveMatches.forEach((match, index) => {
      const rawStage = text(match.stage);
      const key = normalizeStageKey(rawStage || (isFinalStageMatch(match) ? "FINAL" : ""));
      if (key === "OTHER" && !rawStage) return;
      if (!inferred.has(key)) {
        inferred.set(key, { key, label: rawStage || STAGE_LABELS[key], firstIndex: index });
      }
    });
    [...inferred.values()]
      .sort((left, right) => STAGE_ORDER[left.key] - STAGE_ORDER[right.key] || left.firstIndex - right.firstIndex)
      .forEach((stage, index) => {
        stageDefinitions.push({
          id: null,
          key: stage.key,
          label: stage.label,
          order: STAGE_ORDER[stage.key] + index * 0.01,
          configured: false,
          raw: null,
        });
      });
  }

  const stageMatchMatches = (stage: { id: number | string | null; key: TournamentStageKey; label: string }, match: TournamentProgressMatchInput) => {
    if (stage.id != null && match.stageId != null && String(match.stageId) === String(stage.id)) return true;
    const matchKey = normalizeStageKey(match.stage);
    if (matchKey !== "OTHER" && matchKey === stage.key) return true;
    return normalizeLifecycleUpper(match.stage) === normalizeLifecycleUpper(stage.label);
  };

  const stageRows: TournamentProgressStageRow[] = stageDefinitions.map((definition) => {
    const matches = competitiveMatches.filter((match) => stageMatchMatches(definition, match));
    const completed = matches.filter((match) => isCompletedStatus(match.status) || match.isCompleted).length;
    const live = matches.filter((match) => isLiveStatus(match.status)).length;
    const pending = matches.filter((match) => {
      if (isCompletedStatus(match.status) || match.isCompleted) return normalizeLifecycleUpper(match.status) === "UNDER REVIEW";
      const scheduled = timeValue(match.scheduledAt);
      return (scheduled != null && scheduled < nowMs) || normalizeLifecycleUpper(match.status) === "UNDER REVIEW";
    }).length;
    const draft = matches.filter((match) => isDraftStatus(match.status)).length;
    const published = matches.filter((match) => isPublishedStatus(match.status) || isCompletedStatus(match.status) || match.isCompleted).length;
    const upcoming = matches.filter((match) => {
      if (isCompletedStatus(match.status) || match.isCompleted || isNonCompetitiveStatus(match.status)) return false;
      const scheduled = timeValue(match.scheduledAt);
      return scheduled == null || scheduled >= nowMs;
    }).length;
    const requestedStatus = normalizeLifecycleUpper(definition.raw?.stageStatus);
    const matchesComplete = matches.length > 0 && completed === matches.length;
    const state: StageState = requestedStatus === "COMPLETED" || matchesComplete
      ? "COMPLETED"
      : (live > 0 || completed > 0 || ["IN PROGRESS", "ONGOING", "LIVE", "STARTED"].includes(requestedStatus))
        ? "IN_PROGRESS"
        : "NOT_STARTED";
    return {
      id: definition.id,
      key: definition.key,
      label: definition.label,
      order: definition.order,
      configured: definition.configured,
      stageStatus: definition.raw?.stageStatus ? text(definition.raw.stageStatus) : null,
      publicationStatus: definition.raw?.publicationStatus ? text(definition.raw.publicationStatus) : null,
      startDate: validTimestamp(definition.raw?.startDate),
      endDate: validTimestamp(definition.raw?.endDate),
      totalMatches: matches.length,
      completedMatches: completed,
      liveMatches: live,
      upcomingMatches: upcoming,
      draftMatches: draft,
      publishedMatches: published,
      pendingResults: pending,
      progressPercent: matches.length > 0
        ? Math.round((completed / matches.length) * 100)
        : state === "COMPLETED" ? 100 : 0,
      state,
      gateMessage: null,
      publishedPrematurely: false,
    };
  });

  stageRows.forEach((stage) => {
    const blocking = stageRows.filter((other) => other.order < stage.order && other.state !== "COMPLETED");
    if (blocking.length > 0) {
      const names = blocking.map((other) => other.label).join(", ");
      stage.gateMessage = `Waiting for ${names} to complete before ${stage.label} progresses.`;
      stage.publishedPrematurely = stage.publishedMatches > 0 || normalizeLifecycleUpper(stage.publicationStatus) === "PUBLISHED";
    }
  });

  const rawStatus = statusFromRawEvent(event.status);
  const configuredStagesAllComplete = stageRows.length > 0 && stageRows.every((stage) => stage.state === "COMPLETED");
  const inferredCompleted = allCompetitiveCompleted
    && Boolean(finalMatch && finalCompleted)
    && (stageRows.length === 0 || configuredStagesAllComplete);

  let eventStatus: EventLifecycleStatus;
  if (rawStatus === "CANCELLED") eventStatus = "CANCELLED";
  else if (rawStatus === "ON_HOLD") eventStatus = "ON_HOLD";
  else if (rawStatus === "COMPLETED" || inferredCompleted) eventStatus = "COMPLETED";
  else if (completedMatches > 0 || liveMatches > 0 || rawStatus === "IN_PROGRESS") eventStatus = "IN_PROGRESS";
  else if (rawStatus === "READY_TO_START") eventStatus = "READY_TO_START";
  else if (rawStatus === "REGISTRATION_CLOSED") eventStatus = "REGISTRATION_CLOSED";
  else if (rawStatus === "REGISTRATION_OPEN") eventStatus = "REGISTRATION_OPEN";
  else if (rawStatus === "DRAFT") eventStatus = "DRAFT";
  else if (eventMatches.length > 0 || stageRows.length > 0) eventStatus = "READY_TO_START";
  else eventStatus = "UNKNOWN";

  const statusGroup = statusGroupFor(eventStatus);
  let currentStageKey: TournamentStageKey | null = null;
  if (eventStatus === "COMPLETED") {
    currentStageKey = "COMPLETED";
  } else if (eventStatus === "CANCELLED" || eventStatus === "UNKNOWN") {
    currentStageKey = null;
  } else if (statusGroup === "NOT_STARTED" && eventStatus !== "ON_HOLD") {
    currentStageKey = "REGISTRATION";
  } else if (stageRows.length > 0) {
    const liveStage = stageRows.find((stage) => stage.liveMatches > 0);
    if (liveStage) {
      currentStageKey = liveStage.key;
    } else {
      const nextStage = [...stageRows].sort((left, right) => left.order - right.order).find((stage) => stage.state !== "COMPLETED");
      const lastStage = [...stageRows].sort((left, right) => right.order - left.order)[0];
      currentStageKey = nextStage?.key ?? lastStage?.key ?? null;
    }
  } else if (liveMatches > 0 || completedMatches > 0) {
    const liveOrIncomplete = competitiveMatches.find((match) => isLiveStatus(match.status) || (!isCompletedStatus(match.status) && !match.isCompleted));
    currentStageKey = normalizeStageKey(liveOrIncomplete?.stage);
  }

  const currentStageLabel = currentStageKey ? STAGE_LABELS[currentStageKey] : "—";
  const statusDetail = eventStatus === "UNKNOWN"
    ? "Status unavailable"
    : eventStatus === "COMPLETED"
      ? "All tournament stages finished"
      : eventStatus === "IN_PROGRESS"
        ? (liveMatches > 0 ? `${liveMatches} live match${liveMatches === 1 ? "" : "es"}` : `${completedMatches}/${totalMatches} matches completed`)
        : eventStatus === "READY_TO_START"
          ? "Fixtures / requirements ready, awaiting first match"
          : eventStatus === "REGISTRATION_OPEN"
            ? "Registration in progress"
            : eventStatus === "REGISTRATION_CLOSED"
              ? "Registration closed"
              : eventStatus === "DRAFT"
                ? "Event being configured"
                : eventStatus === "ON_HOLD"
                  ? "Tournament temporarily paused"
                  : eventStatus === "CANCELLED"
                    ? "Tournament cancelled"
                    : "Awaiting tournament update";

  const firstMatchAt = validTimestamp(
    [...competitiveMatches]
      .map((match) => match.scheduledAt)
      .filter((value): value is string => timeValue(value) != null)
      .sort((left, right) => (timeValue(left) ?? 0) - (timeValue(right) ?? 0))[0],
  );
  const lastMatchAt = validTimestamp(
    [...competitiveMatches]
      .map((match) => match.completedAt || match.scheduledAt)
      .filter((value): value is string => timeValue(value) != null)
      .sort((left, right) => (timeValue(right) ?? 0) - (timeValue(left) ?? 0))[0],
  );
  const upcomingSorted = [...upcomingMatches]
    .filter((match) => !isDraftStatus(match.status) || timeValue(match.scheduledAt) != null)
    .sort((left, right) => (timeValue(left.scheduledAt) ?? Number.MAX_SAFE_INTEGER) - (timeValue(right.scheduledAt) ?? Number.MAX_SAFE_INTEGER));
  const nextMatchAt = validTimestamp(upcomingSorted[0]?.scheduledAt);
  const completedSorted = [...competitiveMatches]
    .filter((match) => isCompletedStatus(match.status) || match.isCompleted)
    .sort((left, right) => (timeValue(right.completedAt || right.scheduledAt) ?? 0) - (timeValue(left.completedAt || left.scheduledAt) ?? 0));

  const confirmedCount = Math.max(0, Number(event.confirmed ?? eventRegistrations.filter((registration) => ["CONFIRMED", "REGISTERED"].includes(normalizeLifecycleUpper(registration.status))).length ?? 0));
  const pendingCount = Math.max(0, Number(event.pending ?? eventRegistrations.filter((registration) => normalizeLifecycleUpper(registration.status) === "PENDING").length ?? 0));
  const registeredCount = Math.max(confirmedCount + pendingCount, Number(event.registered ?? 0));
  const teamsFormed = event.teamsFormed != null
    ? Math.max(0, Number(event.teamsFormed))
    : eventTeams.length;
  const requiredTeams = event.requiredTeams ?? null;
  const partnerGap = requiredTeams != null && teamsFormed < requiredTeams ? requiredTeams - teamsFormed : null;
  const partnerGapLabel = partnerGap && partnerGap > 0
    ? `Partner gap: ${partnerGap} ${partnerGap === 1 ? "team" : "teams"}`
    : null;

  const hasTeamRequirement = requiredTeams != null || eventTeams.length > 0 || registrationUnit(event) === "teams";
  const checklist: TournamentAdminChecklistItem[] = [];

  const verifiedRegistrations = eventRegistrations.filter((registration) => Boolean(validTimestamp(registration.verifiedAt))).length;
  if (confirmedCount + pendingCount === 0 && eventRegistrations.length === 0) {
    checklist.push({
      key: "registrationVerification",
      label: "Registration and eligibility verification",
      status: "PENDING",
      detail: "No registrations recorded yet",
    });
  } else if (eventRegistrations.length > 0 && verifiedRegistrations < eventRegistrations.length) {
    checklist.push({
      key: "registrationVerification",
      label: "Registration and eligibility verification",
      status: "ATTENTION",
      detail: `${eventRegistrations.length - verifiedRegistrations} registration${eventRegistrations.length - verifiedRegistrations === 1 ? "" : "s"} awaiting eligibility verification`,
    });
  } else if (pendingCount > 0) {
    checklist.push({
      key: "registrationVerification",
      label: "Registration and eligibility verification",
      status: "ATTENTION",
      detail: `${pendingCount} pending registration${pendingCount === 1 ? "" : "s"} awaiting approval`,
    });
  } else {
    checklist.push({
      key: "registrationVerification",
      label: "Registration and eligibility verification",
      status: "PASS",
      detail: eventRegistrations.length > 0
        ? `${verifiedRegistrations} registration${verifiedRegistrations === 1 ? "" : "s"} verified`
        : `${confirmedCount} confirmed registration${confirmedCount === 1 ? "" : "s"}`,
    });
  }

  if (!hasTeamRequirement) {
    checklist.push({
      key: "teamPartnerConfirmation",
      label: "Team/partner confirmation",
      status: "NOT_APPLICABLE",
      detail: "Individual event — no team or partner requirement",
    });
  } else {
    const target = requiredTeams ?? (teamsFormed || eventTeams.length);
    if (teamsFormed > 0 && (requiredTeams == null || teamsFormed >= requiredTeams)) {
      checklist.push({
        key: "teamPartnerConfirmation",
        label: "Team/partner confirmation",
        status: "PASS",
        detail: requiredTeams != null ? `${teamsFormed}/${requiredTeams} required teams confirmed` : `${teamsFormed} team${teamsFormed === 1 ? "" : "s"} confirmed`,
      });
    } else if (teamsFormed > 0) {
      checklist.push({
        key: "teamPartnerConfirmation",
        label: "Team/partner confirmation",
        status: "ATTENTION",
        detail: `${teamsFormed}/${target} teams formed — ${Math.max(0, target - teamsFormed)} remaining`,
      });
    } else {
      checklist.push({
        key: "teamPartnerConfirmation",
        label: "Team/partner confirmation",
        status: "PENDING",
        detail: requiredTeams != null ? `0/${requiredTeams} teams confirmed` : "Team/partner confirmation pending",
      });
    }
  }

  if (totalMatches === 0) {
    checklist.push({
      key: "fixtureVenueAssignment",
      label: "Fixture and venue assignment",
      status: "PENDING",
      detail: "No fixtures generated yet",
    });
  } else {
    const missingVenue = competitiveMatches.filter((match) => !text(match.venue) || text(match.venue) === "-" || text(match.venue) === "—").length;
    if (missingVenue > 0) {
      checklist.push({
        key: "fixtureVenueAssignment",
        label: "Fixture and venue assignment",
        status: "ATTENTION",
        detail: `${missingVenue} of ${totalMatches} fixture${totalMatches === 1 ? "" : "s"} missing venue`,
      });
    } else if (draftMatches > 0) {
      checklist.push({
        key: "fixtureVenueAssignment",
        label: "Fixture and venue assignment",
        status: "ATTENTION",
        detail: `${draftMatches} draft fixture${draftMatches === 1 ? "" : "s"} awaiting publication`,
      });
    } else {
      checklist.push({
        key: "fixtureVenueAssignment",
        label: "Fixture and venue assignment",
        status: "PASS",
        detail: `${totalMatches} fixture${totalMatches === 1 ? "" : "s"} scheduled with venue`,
      });
    }
  }

  if (totalMatches === 0) {
    checklist.push({
      key: "resultVerification",
      label: "Match result verification",
      status: "PENDING",
      detail: "No match results recorded yet",
    });
  } else if (pendingResults > 0) {
    checklist.push({
      key: "resultVerification",
      label: "Match result verification",
      status: "ATTENTION",
      detail: `${pendingResults} match${pendingResults === 1 ? "" : "s"} awaiting verified result`,
    });
  } else if (completedMatches === totalMatches) {
    checklist.push({
      key: "resultVerification",
      label: "Match result verification",
      status: "PASS",
      detail: `${completedMatches}/${totalMatches} match results verified`,
    });
  } else {
    checklist.push({
      key: "resultVerification",
      label: "Match result verification",
      status: "PENDING",
      detail: `${completedMatches}/${totalMatches} matches completed, ${totalMatches - completedMatches} remaining`,
    });
  }

  const pendingActivities = checklist
    .filter((item) => item.status === "PENDING" || item.status === "ATTENTION")
    .map((item) => `${item.label}: ${item.detail}`);
  if (rescheduledMatches > 0) pendingActivities.push(`${rescheduledMatches} rescheduled/postponed fixture${rescheduledMatches === 1 ? "" : "s"} to confirm`);

  // Timeline is derived from recorded registrations, team records, stages and results.
  const timeline: TournamentTimelineItem[] = [];
  const registrationTimes = eventRegistrations
    .map((registration) => validTimestamp(registration.registeredAt))
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => (timeValue(left) ?? 0) - (timeValue(right) ?? 0));
  if (registrationTimes.length > 0) {
    timeline.push({
      id: `${eventId}-registration-open`,
      title: "Registration opened",
      detail: `First registration recorded · ${eventRegistrations.length} registration${eventRegistrations.length === 1 ? "" : "s"}`,
      timestamp: registrationTimes[0],
      state: "COMPLETE",
    });
  } else if (eventStatus === "REGISTRATION_OPEN") {
    timeline.push({
      id: `${eventId}-registration-open`,
      title: "Registration opened",
      detail: "Registration is open; registration history unavailable",
      timestamp: null,
      state: "CURRENT",
    });
  }
  if (["REGISTRATION_CLOSED", "READY_TO_START", "IN_PROGRESS", "COMPLETED", "ON_HOLD"].includes(eventStatus)) {
    timeline.push({
      id: `${eventId}-registration-closed`,
      title: "Registration closed",
      detail: registrationTimes.length > 0
        ? `Latest registration recorded${registrationTimes.length > 0 ? ` · ${eventRegistrations.length} total` : ""}`
        : "Registration closure status recorded; timestamp unavailable",
      timestamp: null,
      state: "COMPLETE",
    });
  } else if (eventStatus === "REGISTRATION_OPEN") {
    timeline.push({
      id: `${eventId}-registration-closed`,
      title: "Registration closes",
      detail: "Registration is still open",
      timestamp: null,
      state: "PENDING",
    });
  }
  if (hasTeamRequirement) {
    const teamComplete = requiredTeams != null ? teamsFormed >= requiredTeams : teamsFormed > 0;
    timeline.push({
      id: `${eventId}-teams-finalized`,
      title: "Teams finalized",
      detail: requiredTeams != null
        ? `${teamsFormed} of ${requiredTeams} teams formed`
        : `${teamsFormed} team${teamsFormed === 1 ? "" : "s"} formed`,
      timestamp: null,
      state: teamComplete ? "COMPLETE" : teamsFormed > 0 ? "CURRENT" : "PENDING",
    });
  }
  const sortedStages = [...stageRows].sort((left, right) => left.order - right.order);
  sortedStages.forEach((stage) => {
    const stageMatches = competitiveMatches.filter((match) => stageMatchMatches({ id: stage.id, key: stage.key, label: stage.label }, match));
    const stageDates = stageMatches
      .map((match) => validTimestamp(match.scheduledAt))
      .filter((value): value is string => Boolean(value))
      .sort((left, right) => (timeValue(left) ?? 0) - (timeValue(right) ?? 0));
    const stageCompletedDates = stageMatches
      .filter((match) => isCompletedStatus(match.status) || match.isCompleted)
      .map((match) => validTimestamp(match.completedAt || match.scheduledAt))
      .filter((value): value is string => Boolean(value))
      .sort((left, right) => (timeValue(right) ?? 0) - (timeValue(left) ?? 0));
    if (stage.state === "COMPLETED") {
      timeline.push({
        id: `${eventId}-${stage.key}-started`,
        title: `${stage.label} started`,
        detail: `${stage.totalMatches} match${stage.totalMatches === 1 ? "" : "es"} recorded`,
        timestamp: stageDates[0] ?? stage.startDate,
        state: "COMPLETE",
      });
      timeline.push({
        id: `${eventId}-${stage.key}-completed`,
        title: `${stage.label} completed`,
        detail: `${stage.completedMatches}/${stage.totalMatches} match${stage.totalMatches === 1 ? "" : "es"} completed`,
        timestamp: stageCompletedDates[0] ?? stage.endDate,
        state: "COMPLETE",
      });
    } else if (stage.state === "IN_PROGRESS") {
      timeline.push({
        id: `${eventId}-${stage.key}-progress`,
        title: `${stage.label} in progress`,
        detail: `${stage.completedMatches}/${stage.totalMatches} match${stage.totalMatches === 1 ? "" : "es"} completed`,
        timestamp: stageDates[0] ?? stage.startDate,
        state: "CURRENT",
      });
    } else {
      timeline.push({
        id: `${eventId}-${stage.key}-pending`,
        title: `${stage.label}`,
        detail: stage.configured ? "Stage configured; awaiting fixtures / completion" : "Awaiting stage data",
        timestamp: stage.startDate,
        state: "PENDING",
      });
    }
  });
  if (finalCompleted && finalMatch) {
    const winner = text(finalMatch.winner) || "Winner pending verification";
    timeline.push({
      id: `${eventId}-final-winner`,
      title: "Final and winner declared",
      detail: `${winner}${text(finalMatch.score) && text(finalMatch.score) !== "-" ? ` · ${text(finalMatch.score)}` : ""}`,
      timestamp: validTimestamp(finalMatch.completedAt || finalMatch.scheduledAt),
      state: "COMPLETE",
    });
  }
  if (eventStatus === "COMPLETED") {
    timeline.push({
      id: `${eventId}-completed`,
      title: "Tournament completed",
      detail: "All recorded tournament stages and results are complete",
      timestamp: validTimestamp(finalMatch?.completedAt || finalMatch?.scheduledAt) ?? lastMatchAt,
      state: "COMPLETE",
    });
  }

  const progressPercent = totalMatches > 0
    ? Math.round((completedMatches / totalMatches) * 100)
    : eventStatus === "COMPLETED" ? 100 : 0;

  const stageProgressLabel = currentStageKey && currentStageKey !== "REGISTRATION" && currentStageKey !== "COMPLETED"
    ? `${currentStageLabel} · ${progressPercent}%`
    : currentStageLabel;

  const row: TournamentProgressEventRow = {
    eventId,
    eventName: text(event.name) || `Event ${eventId}`,
    sport: text(event.sport) || "—",
    tournament: text(event.tournament) || "—",
    tournamentId,
    categoryLabel: `${eventDescriptor(event)} · ${registrationSummary(event)}`,
    descriptor: eventDescriptor(event),
    registrationSummary: registrationSummary(event),
    partnerGapLabel,
    registeredCount,
    confirmedCount,
    pendingCount,
    teamsFormed,
    requiredTeams,
    eventStatus,
    eventStatusLabel: EVENT_STATUS_LABELS[eventStatus],
    statusGroup,
    statusDetail,
    currentStageKey,
    currentStageLabel,
    currentRoundLabel: currentStageKey && currentStageKey !== "REGISTRATION" && currentStageKey !== "COMPLETED" ? currentStageLabel : null,
    stageProgressLabel,
    firstMatchAt,
    lastMatchAt,
    nextMatchAt,
    totalMatches,
    scheduledMatches,
    liveMatches,
    completedMatches,
    upcomingMatches: upcomingMatches.length,
    draftMatches,
    pendingResults,
    rescheduledMatches,
    progressPercent,
    stages: sortedStages,
    checklist,
    timeline,
    pendingActivities,
    upcomingMatch: upcomingSorted[0] ?? null,
    latestResult: completedSorted[0] ?? null,
  };

  return {
    row,
    eventMatches: competitiveMatches,
    eventRegistrations,
    eventTeams,
    eventPayments,
    eventStages: linkedStages,
  };
}

function distributionKeyFor(row: TournamentProgressEventRow): StageDistributionKey {
  if (row.eventStatus === "COMPLETED") return "COMPLETED";
  if (row.statusGroup === "NOT_STARTED" || row.statusGroup === "AWAITING_UPDATE" || row.statusGroup === "CANCELLED") return "NOT_STARTED";
  if (row.currentStageKey === "GROUP_STAGE") return "GROUP_STAGE";
  if (row.currentStageKey === "ROUND_OF_16") return "ROUND_OF_16";
  if (row.currentStageKey === "QUARTER_FINAL") return "QUARTER_FINAL";
  if (row.currentStageKey === "SEMI_FINAL" || row.currentStageKey === "THIRD_PLACE") return "SEMI_FINAL";
  if (row.currentStageKey === "FINAL") return "FINAL";
  return "STAGE_UNAVAILABLE";
}

export function buildTournamentProgressAnalytics(
  sources: TournamentProgressSources,
  options: { now?: Date } = {},
): TournamentProgressAnalytics {
  const now = options.now ?? new Date();
  const analyzed = (sources.events || []).map((event) => analyzeEvent(event, sources, now));
  const rows = analyzed.map((item) => item.row);

  const notStartedEvents = rows.filter((row) => row.statusGroup === "NOT_STARTED").length;
  const inProgressEvents = rows.filter((row) => row.eventStatus === "IN_PROGRESS").length;
  const liveEvents = rows.filter((row) => row.liveMatches > 0).length;
  const completedEvents = rows.filter((row) => row.eventStatus === "COMPLETED").length;
  const awaitingUpdateEvents = rows.filter((row) => row.statusGroup === "AWAITING_UPDATE").length;
  const cancelledEvents = rows.filter((row) => row.eventStatus === "CANCELLED").length;
  const onHoldEvents = rows.filter((row) => row.eventStatus === "ON_HOLD").length;

  const activeStages = rows.filter((row) =>
    row.eventStatus === "IN_PROGRESS"
    || ["GROUP_STAGE", "ROUND_OF_16", "QUARTER_FINAL", "SEMI_FINAL", "FINAL"].includes(row.currentStageKey || ""),
  );
  const stageOrderKeys: TournamentStageKey[] = ["GROUP_STAGE", "ROUND_OF_16", "QUARTER_FINAL", "SEMI_FINAL", "FINAL"];
  const stageProgressByStage = stageOrderKeys.map((key) => ({
    key,
    label: STAGE_LABELS[key],
    count: rows.filter((row) => row.currentStageKey === key).length,
  }));
  const activeInStageKeys = stageProgressByStage.filter((stage) => stage.count > 0);
  const stageProgressSummary = activeInStageKeys.length > 0
    ? activeInStageKeys.map((stage) => `${stage.label} ${stage.count}`).join(" · ")
    : "Group / Quarter / Semi / Final";

  const totalEvents = rows.length;
  const stageDistribution: TournamentStageDistributionRow[] = DISTRIBUTION_ORDER.map(({ key, label }) => {
    const eventIds = rows.filter((row) => distributionKeyFor(row) === key).map((row) => row.eventId);
    return {
      key,
      label,
      count: eventIds.length,
      eventIds,
      percentage: totalEvents > 0 ? Math.round((eventIds.length / totalEvents) * 100) : 0,
    };
  });

  return {
    generatedAt: now.toISOString(),
    overview: {
      totalEvents,
      notStartedEvents,
      inProgressEvents,
      liveEvents,
      completedEvents,
      awaitingUpdateEvents,
      cancelledEvents,
      onHoldEvents,
      activeStageEvents: activeStages.length,
      stageProgressSummary,
      stageProgressByStage,
    },
    rows,
    stageDistribution,
  };
}

function parseScore(score?: string | null): [number | null, number | null] {
  const raw = text(score);
  if (!raw || raw === "-" || raw === "—") return [null, null];
  const parts = raw.split(/\s*(?:-|–|—|:|vs\.?|\/)\s*/i).filter(Boolean);
  if (parts.length < 2) return [null, null];
  const first = Number.parseFloat(parts[0]);
  const second = Number.parseFloat(parts[1]);
  return [Number.isFinite(first) ? first : null, Number.isFinite(second) ? second : null];
}

function buildStandings(matches: TournamentProgressMatchInput[]): TournamentDetailStandingsGroup[] {
  const groups = new Map<string, Map<string, TournamentDetailStandingRow>>();
  matches.forEach((match) => {
    if (!(isCompletedStatus(match.status) || match.isCompleted)) return;
    const home = text(match.homeTeam);
    const away = text(match.awayTeam);
    if (!home || !away || home === "-" || away === "-") return;
    const groupName = text(match.groupName) || "Overall standings";
    if (!groups.has(groupName)) groups.set(groupName, new Map());
    const table = groups.get(groupName)!;
    const ensure = (team: string) => {
      if (!table.has(team)) {
        table.set(team, { rank: 0, team, played: 0, w: 0, l: 0, d: 0, pts: 0, pct: 0, form: [] });
      }
      return table.get(team)!;
    };
    const homeRow = ensure(home);
    const awayRow = ensure(away);
    homeRow.played += 1;
    awayRow.played += 1;
    const [homeScore, awayScore] = parseScore(match.score);
    let result: "HOME" | "AWAY" | "DRAW" | null = null;
    const winner = text(match.winner);
    if (winner && winner.toLowerCase() === "draw") result = "DRAW";
    else if (winner && winner.toLowerCase() === home.toLowerCase()) result = "HOME";
    else if (winner && winner.toLowerCase() === away.toLowerCase()) result = "AWAY";
    else if (homeScore != null && awayScore != null) {
      result = homeScore === awayScore ? "DRAW" : homeScore > awayScore ? "HOME" : "AWAY";
    }
    if (result === "HOME") {
      homeRow.w += 1; homeRow.pts += 3; homeRow.form.push("W");
      awayRow.l += 1; awayRow.form.push("L");
    } else if (result === "AWAY") {
      awayRow.w += 1; awayRow.pts += 3; awayRow.form.push("W");
      homeRow.l += 1; homeRow.form.push("L");
    } else if (result === "DRAW") {
      homeRow.d += 1; awayRow.d += 1;
      homeRow.pts += 1; awayRow.pts += 1;
      homeRow.form.push("D"); awayRow.form.push("D");
    }
  });
  return [...groups.entries()].map(([group, table]) => ({
    group,
    rows: [...table.values()]
      .map((row) => ({
        ...row,
        pct: row.played > 0 ? row.w / row.played : 0,
        form: row.form.slice(-5),
      }))
      .sort((left, right) => right.pts - left.pts || right.w - left.w || left.team.localeCompare(right.team))
      .map((row, index) => ({ ...row, rank: index + 1 })),
  }));
}

function unpaidStatusForRegistration(
  registration: TournamentProgressRegistrationInput,
  payments: TournamentProgressPaymentInput[],
) {
  if (!payments.length) return "UNKNOWN" as const;
  const match = payments.find((payment) => {
    if (text(payment.source).toUpperCase() === "LOCAL") return false;
    if (payment.familyMemberId != null && registration.familyMemberId != null && Number(payment.familyMemberId) === Number(registration.familyMemberId)) return true;
    if (payment.userId != null && registration.userId != null && Number(payment.userId) === Number(registration.userId)) return true;
    const key = text(payment.playerKey).toLowerCase();
    const name = text(registration.participant).toLowerCase();
    if (text(payment.playerName).toLowerCase() === name && name) return true;
    const flat = text(registration.flat).toLowerCase();
    if (flat && flat !== "-" && text(payment.flatNumber).toLowerCase() === flat) return true;
    return Boolean(key && name && (key === name || key.endsWith(`:${name}`) || key.endsWith(`|${name}`)));
  });
  if (!match) return "UNPAID" as const;
  const status = normalizeLifecycleUpper(match.paymentStatus);
  if (status === "PAID") return "PAID" as const;
  if (status === "WAIVED") return "WAIVED" as const;
  return "UNPAID" as const;
}

export function buildTournamentEventDetail(
  eventId: number,
  analytics: TournamentProgressAnalytics,
  sources: TournamentProgressSources,
  options: { now?: Date } = {},
): TournamentEventDetail | null {
  const event = (sources.events || []).find((item) => Number(item.id) === Number(eventId));
  if (!event) return null;
  const now = options.now ?? new Date();
  const analyzed = analyzeEvent(event, sources, now);
  const row = analytics.rows.find((item) => Number(item.eventId) === Number(eventId)) || analyzed.row;

  const registrations: TournamentDetailRegistration[] = [...analyzed.eventRegistrations]
    .sort((left, right) => (timeValue(right.registeredAt) ?? 0) - (timeValue(left.registeredAt) ?? 0))
    .map((registration) => ({
      ...registration,
      paymentStatus: unpaidStatusForRegistration(registration, analyzed.eventPayments),
    }));

  const matches = [...analyzed.eventMatches]
    .sort((left, right) => (timeValue(left.scheduledAt) ?? Number.MAX_SAFE_INTEGER) - (timeValue(right.scheduledAt) ?? Number.MAX_SAFE_INTEGER));
  const upcomingMatches = matches.filter((match) => {
    if (isCompletedStatus(match.status) || match.isCompleted || isNonCompetitiveStatus(match.status)) return false;
    const scheduled = timeValue(match.scheduledAt);
    return scheduled == null || scheduled >= now.getTime();
  });
  const recentResults = [...matches]
    .filter((match) => isCompletedStatus(match.status) || match.isCompleted)
    .sort((left, right) => (timeValue(right.completedAt || right.scheduledAt) ?? 0) - (timeValue(left.completedAt || left.scheduledAt) ?? 0));
  const liveMatches = matches.filter((match) => isLiveStatus(match.status));

  const finalMatch = matches.find((match) => isFinalStageMatch(match));
  const finalVerified = Boolean(finalMatch && (isCompletedStatus(finalMatch.status) || finalMatch.isCompleted));
  let champion: string | null = null;
  let runnerUp: string | null = null;
  if (finalVerified && finalMatch) {
    const winner = text(finalMatch.winner);
    const home = text(finalMatch.homeTeam);
    const away = text(finalMatch.awayTeam);
    champion = winner && winner.toLowerCase() !== "draw" ? winner : null;
    if (champion && home.toLowerCase() === champion.toLowerCase()) runnerUp = away || null;
    else if (champion && away.toLowerCase() === champion.toLowerCase()) runnerUp = home || null;
  }
  const thirdPlaceMatch = matches.find((match) => normalizeStageKey(match.stage) === "THIRD_PLACE" && (isCompletedStatus(match.status) || match.isCompleted));
  const thirdPlace = thirdPlaceMatch ? (text(thirdPlaceMatch.winner) || null) : null;

  const serverPaid = analyzed.eventPayments.filter((payment) => normalizeLifecycleUpper(payment.source) !== "LOCAL" && normalizeLifecycleUpper(payment.paymentStatus) === "PAID");
  const serverWaived = analyzed.eventPayments.filter((payment) => normalizeLifecycleUpper(payment.source) !== "LOCAL" && normalizeLifecycleUpper(payment.paymentStatus) === "WAIVED");
  const localRecords = analyzed.eventPayments.filter((payment) => normalizeLifecycleUpper(payment.source) === "LOCAL").length;
  const finance: TournamentDetailFinance = {
    available: analyzed.eventPayments.length > 0,
    tournamentScoped: true,
    collectedAmount: serverPaid.reduce((sum, payment) => sum + Math.max(0, Number(payment.amount ?? 0)), 0),
    paidEntries: new Set(serverPaid.map((payment) => text(payment.playerKey) || String(payment.id ?? ""))).size,
    waivedEntries: new Set(serverWaived.map((payment) => text(payment.playerKey) || String(payment.id ?? ""))).size,
    localRecords,
    expenseTrackingAvailable: false,
  };

  const assignedPlayers = analyzed.eventTeams.reduce((sum, team) => sum + (team.playerCount != null ? Number(team.playerCount) : (team.players || []).length), 0);

  return {
    row,
    registrations,
    teams: analyzed.eventTeams,
    matches,
    upcomingMatches,
    recentResults,
    liveMatches,
    stages: row.stages,
    standings: buildStandings(matches),
    finalRankings: {
      champion,
      runnerUp,
      thirdPlace,
      finalScore: finalMatch && text(finalMatch.score) && text(finalMatch.score) !== "-" ? text(finalMatch.score) : null,
      finalDate: finalMatch ? validTimestamp(finalMatch.completedAt || finalMatch.scheduledAt) : null,
      finalVerified,
    },
    finance,
    auction: {
      hasAuctionData: analyzed.eventTeams.length > 0,
      teamCount: analyzed.eventTeams.length,
      assignedPlayers,
    },
    checklist: row.checklist,
    pendingActivities: row.pendingActivities,
    timeline: row.timeline,
    latestResult: row.latestResult ?? recentResults[0] ?? null,
  };
}
