/**
 * Tournament scheduling analytics for the Sports Analytics page.
 *
 * Tracks schedule coverage (total / scheduled / published / completed),
 * exceptions (rescheduled, pending results, delayed), stage-wise progress with
 * publication gates, venue utilisation and operational conflicts (team rest,
 * venue clashes, official availability and reserve-day usage).
 *
 * The builder is pure and accepts an injectable `now` so date-sensitive rules
 * stay deterministic in tests.
 */

export type SchedulingStageKey =
  | "GROUP_STAGE"
  | "ROUND_OF_64"
  | "ROUND_OF_32"
  | "ROUND_OF_16"
  | "QUARTER_FINALS"
  | "SEMI_FINALS"
  | "FINALS"
  | "OTHER";

export type StageProgressState = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETE";

export interface SchedulingMatchInput {
  id: number | string;
  configId?: number | null;
  eventId?: number | null;
  tournament?: string | null;
  event?: string | null;
  sport?: string | null;
  stage?: string | null;
  status?: string | null;
  scheduledAt?: string | null;
  startTime?: string | null;
  matchDate?: string | null;
  venue?: string | null;
  venueId?: number | string | null;
  homeTeam?: string | null;
  awayTeam?: string | null;
  teamAId?: number | string | null;
  teamBId?: number | string | null;
  score?: string | null;
  winner?: string | null;
  isCompleted?: boolean;
  umpires?: string | null;
  reserveDayMatch?: boolean | null;
  durationMinutes?: number | null;
  breakBetweenMatchesMinutes?: number | null;
  reserveDaysTotal?: number | null;
  reserveDaysUsed?: number | null;
}

export interface StrictMatchInput extends SchedulingMatchInput {
  roundName?: string | null;
  round?: string | null;
  matchType?: string | null;
}

export interface SchedulingStageRow {
  key: SchedulingStageKey;
  stage: string;
  label: string;
  order: number;
  total: number;
  draft: number;
  published: number;
  scheduled: number;
  completed: number;
  live: number;
  upcoming: number;
  rescheduled: number;
  pendingResults: number;
  delayed: number;
  progressPercent: number;
  state: StageProgressState;
  prerequisiteMet: boolean;
  prerequisiteLabel: string | null;
  publishedPrematurely: boolean;
  blockingStages: Array<{ key: SchedulingStageKey; label: string; completed: number; total: number }>;
  publishGateMessage: string | null;
}

export interface VenueUtilizationRow {
  venue: string;
  matches: number;
  completed: number;
  live: number;
  scheduled: number;
  bookedMinutes: number;
  sharePercent: number;
  utilizationPercent: number;
  conflicts: number;
}

export interface TeamRestIntervalRow {
  team: string;
  matches: number;
  minRestMinutes: number | null;
  averageRestMinutes: number | null;
  requiredRestMinutes: number;
  violations: number;
  overlaps: number;
}

export interface TeamRestSummary {
  trackedTeams: number;
  pairsChecked: number;
  averageRestMinutes: number | null;
  minRestMinutes: number | null;
  requiredRestMinutes: number;
  violations: number;
  backToBackConflicts: number;
  overlapPairs: number;
  teams: TeamRestIntervalRow[];
}

export interface UmpireOfficialRow {
  name: string;
  assignments: number;
  conflicts: number;
}

export interface UmpireAvailabilitySummary {
  assignedMatches: number;
  unassignedMatches: number;
  totalAssignments: number;
  conflicts: number;
  officials: UmpireOfficialRow[];
}

export interface ReserveDayUsage {
  configuredDays: number;
  usedDays: number;
  remainingDays: number;
  reserveDayMatchCount: number;
  utilizationPercent: number;
  overused: boolean;
  unconfiguredReserveMatches: number;
}

export interface SchedulingConflict {
  id: string;
  type: "BACK_TO_BACK" | "VENUE" | "UMPIRE" | "DELAYED" | "RESERVE_DAY" | "STAGE_GATE";
  severity: "WARNING" | "CRITICAL";
  title: string;
  detail: string;
  matchIds: Array<number | string>;
}

export interface SchedulingSummary {
  totalMatches: number;
  scheduledMatches: number;
  publishedMatches: number;
  completedMatches: number;
  rescheduledMatches: number;
  pendingResults: number;
  upcomingMatches: number;
  liveMatches: number;
  draftMatches: number;
  delayedMatches: number;
  cancelledMatches: number;
  completionRate: number;
  publishRate: number;
  venueCount: number;
  venueConflicts: number;
  backToBackMatchConflicts: number;
  teamRestViolations: number;
  umpireConflicts: number;
  unassignedUmpireMatches: number;
  reserveDayMatches: number;
  configuredReserveDays: number;
  usedReserveDays: number;
}

export interface TournamentSchedulingAnalytics {
  summary: SchedulingSummary;
  stages: SchedulingStageRow[];
  venueUtilization: VenueUtilizationRow[];
  teamRest: TeamRestSummary;
  umpireAvailability: UmpireAvailabilitySummary;
  reserveDays: ReserveDayUsage;
  delayedMatches: SchedulingConflict[];
  conflicts: SchedulingConflict[];
}

export interface SchedulingAnalyticsOptions {
  now?: Date;
  /** Used when a match/config does not provide a duration. */
  defaultDurationMinutes?: number;
  /** Used when a match/config does not provide a required rest gap. */
  defaultRestMinutes?: number;
  /** Grace period before an unstarted fixture is treated as delayed. */
  delayGraceMinutes?: number;
}

const DEFAULT_DURATION_MINUTES = 45;
const DEFAULT_REST_MINUTES = 30;
const DEFAULT_DELAY_GRACE_MINUTES = 15;

const normalizeText = (value?: string | null) => String(value ?? "").trim();
const normalizeUpper = (value?: string | null) =>
  normalizeText(value).toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

const hasValue = (value?: string | null) => {
  const normalized = normalizeText(value);
  return Boolean(normalized && normalized !== "—" && normalized !== "-" && normalized !== "TBD");
};

export function parseScheduledDate(raw?: string | null): number | null {
  if (!hasValue(raw)) return null;
  const text = normalizeText(raw);
  let parsed = Date.parse(text);
  if (Number.isNaN(parsed) && /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(text)) {
    parsed = Date.parse(text.replace(" ", "T"));
  }
  if (Number.isNaN(parsed) && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
    parsed = Date.parse(`${text}T00:00:00`);
  }
  return Number.isNaN(parsed) ? null : parsed;
}

const isDraftStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return !normalized || normalized === "DRAFT";
};

const isCancelledStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return ["CANCELLED", "CANCELED"].includes(normalized);
};

const isByeStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return ["BYE", "AUTO ADVANCED"].includes(normalized);
};

const isCompletedStatus = (status?: string | null, flag?: boolean) => {
  if (flag) return true;
  const normalized = normalizeUpper(status);
  return [
    "COMPLETED",
    "FINISHED",
    "RESULT RECORDED",
    "WALKOVER",
    "FORFEITED",
    "ABANDONED",
    "NO RESULT",
    "BYE",
    "AUTO ADVANCED",
  ].includes(normalized);
};

const isLiveStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return ["LIVE", "IN PROGRESS", "SUSPENDED", "RESUMED", "UNDER REVIEW"].includes(normalized);
};

const isRescheduledStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return ["RESCHEDULED", "POSTPONED"].includes(normalized);
};

const isScheduledStatus = (status?: string | null) => {
  const normalized = normalizeUpper(status);
  return ["SCHEDULED", "PUBLISHED", "CONFIRMED", "CHECK IN OPEN", "RESCHEDULED"].includes(normalized);
};

const hasResultRecorded = (match: SchedulingMatchInput) => {
  const status = normalizeUpper(match.status);
  if (["WALKOVER", "FORFEITED", "ABANDONED", "NO RESULT"].includes(status)) return true;
  if (hasValue(match.winner)) return true;
  const score = normalizeText(match.score);
  return Boolean(score && score !== "—" && score !== "-");
};

interface StageDefinition {
  key: SchedulingStageKey;
  label: string;
  order: number;
}

const STAGE_ORDER: Record<SchedulingStageKey, number> = {
  GROUP_STAGE: 10,
  ROUND_OF_64: 16,
  ROUND_OF_32: 18,
  ROUND_OF_16: 20,
  QUARTER_FINALS: 30,
  SEMI_FINALS: 40,
  FINALS: 50,
  OTHER: 60,
};

const STAGE_LABELS: Record<SchedulingStageKey, string> = {
  GROUP_STAGE: "Group stage",
  ROUND_OF_64: "Round of 64",
  ROUND_OF_32: "Round of 32",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINALS: "Finals",
  OTHER: "Other matches",
};

export function classifySchedulingStage(rawStage?: string | null): StageDefinition {
  const normalized = normalizeUpper(rawStage);
  if (!normalized || normalized === "—") {
    return { key: "OTHER", label: "Unstaged", order: STAGE_ORDER.OTHER };
  }
  if (normalized.includes("QUARTER")) {
    return { key: "QUARTER_FINALS", label: STAGE_LABELS.QUARTER_FINALS, order: STAGE_ORDER.QUARTER_FINALS };
  }
  if (normalized.includes("SEMI")) {
    return { key: "SEMI_FINALS", label: STAGE_LABELS.SEMI_FINALS, order: STAGE_ORDER.SEMI_FINALS };
  }
  if (normalized.includes("FINAL") && !normalized.includes("QUARTER") && !normalized.includes("SEMI")) {
    return { key: "FINALS", label: STAGE_LABELS.FINALS, order: STAGE_ORDER.FINALS };
  }
  if (normalized.includes("GROUP") || normalized.includes("LEAGUE") || normalized.includes("POOL") || normalized.includes("SWISS") || normalized.includes("ROUND ROBIN")) {
    return { key: "GROUP_STAGE", label: STAGE_LABELS.GROUP_STAGE, order: STAGE_ORDER.GROUP_STAGE };
  }
  if (normalized.includes("ROUND OF 64")) return { key: "ROUND_OF_64", label: STAGE_LABELS.ROUND_OF_64, order: STAGE_ORDER.ROUND_OF_64 };
  if (normalized.includes("ROUND OF 32")) return { key: "ROUND_OF_32", label: STAGE_LABELS.ROUND_OF_32, order: STAGE_ORDER.ROUND_OF_32 };
  if (normalized.includes("ROUND OF 16")) return { key: "ROUND_OF_16", label: STAGE_LABELS.ROUND_OF_16, order: STAGE_ORDER.ROUND_OF_16 };
  if (normalized.includes("THIRD PLACE") || normalized.includes("3RD PLACE")) {
    return { key: "OTHER", label: "Third place", order: STAGE_ORDER.OTHER };
  }
  return { key: "OTHER", label: rawStage ? normalizeText(rawStage) : STAGE_LABELS.OTHER, order: STAGE_ORDER.OTHER };
}

function matchStage(match: SchedulingMatchInput): StageDefinition {
  const extended = match as StrictMatchInput;
  const raw = extended.stage || extended.roundName || extended.round || extended.matchType || "";
  return classifySchedulingStage(raw);
}

const durationFor = (match: SchedulingMatchInput, fallback: number) => {
  const value = Number(match.durationMinutes);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : fallback;
};

const restFor = (match: SchedulingMatchInput, fallback: number) => {
  const value = Number(match.breakBetweenMatchesMinutes);
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : fallback;
};

const matchLabel = (match: SchedulingMatchInput) => {
  const home = hasValue(match.homeTeam) ? normalizeText(match.homeTeam) : "TBD";
  const away = hasValue(match.awayTeam) ? normalizeText(match.awayTeam) : "TBD";
  return `${home} vs ${away}`;
};

const venueKey = (match: SchedulingMatchInput) => {
  if (hasValue(match.venue)) return `name:${normalizeText(match.venue).toLowerCase()}`;
  if (match.venueId != null && String(match.venueId).trim()) return `id:${match.venueId}`;
  return null;
};

const venueName = (match: SchedulingMatchInput) => {
  if (hasValue(match.venue)) return normalizeText(match.venue);
  if (match.venueId != null && String(match.venueId).trim()) return `Venue #${match.venueId}`;
  return "Unassigned venue";
};

const isRealTeam = (value?: string | number | null) => {
  if (value == null) return false;
  const text = String(value).trim();
  if (!text || text === "—" || text === "-" || text === "TBD" || text === "TBA") return false;
  if (/^(winner|loser|qualifier|runner[\s-]?up|semi[\s-]?final|quarter[\s-]?final|group)\b/i.test(text)) return false;
  return true;
};

function teamEntries(match: SchedulingMatchInput): Array<{ key: string; name: string }> {
  const teams: Array<{ key: string; name: string }> = [];
  const homeName = hasValue(match.homeTeam) ? normalizeText(match.homeTeam) : "";
  const awayName = hasValue(match.awayTeam) ? normalizeText(match.awayTeam) : "";
  if (match.teamAId != null && String(match.teamAId).trim() && (isRealTeam(homeName) || !homeName)) {
    teams.push({ key: `id:${match.teamAId}`, name: homeName || `Team #${match.teamAId}` });
  } else if (isRealTeam(homeName)) {
    teams.push({ key: `name:${homeName.toLowerCase()}`, name: homeName });
  }
  if (match.teamBId != null && String(match.teamBId).trim() && (isRealTeam(awayName) || !awayName)) {
    teams.push({ key: `id:${match.teamBId}`, name: awayName || `Team #${match.teamBId}` });
  } else if (isRealTeam(awayName)) {
    teams.push({ key: `name:${awayName.toLowerCase()}`, name: awayName });
  }
  return teams.filter((team, index, all) => all.findIndex((item) => item.key === team.key) === index);
}

function parseOfficials(raw?: string | null): string[] {
  if (!hasValue(raw)) return [];
  return normalizeText(raw)
    .split(/[,;|/\n]+/)
    .map((name) => name.trim())
    .filter((name) => hasValue(name) && !/^(tbd|tba|to be decided)$/i.test(name))
    .filter((name, index, all) => all.findIndex((item) => item.toLowerCase() === name.toLowerCase()) === index);
}

interface PreparedMatch {
  match: SchedulingMatchInput;
  start: number | null;
  end: number | null;
  stage: StageDefinition;
  durationMinutes: number;
  breakMinutes: number;
  draft: boolean;
  cancelled: boolean;
  bye: boolean;
  completed: boolean;
  live: boolean;
  rescheduled: boolean;
  scheduled: boolean;
  published: boolean;
  upcoming: boolean;
  delayed: boolean;
  pendingResult: boolean;
  officials: string[];
}

export function buildTournamentSchedulingAnalytics(
  matches: SchedulingMatchInput[] = [],
  options: SchedulingAnalyticsOptions = {},
): TournamentSchedulingAnalytics {
  const nowMs = (options.now ?? new Date()).getTime();
  const defaultDuration = options.defaultDurationMinutes ?? DEFAULT_DURATION_MINUTES;
  const defaultRest = options.defaultRestMinutes ?? DEFAULT_REST_MINUTES;
  const delayGraceMs = (options.delayGraceMinutes ?? DEFAULT_DELAY_GRACE_MINUTES) * 60000;

  const prepared: PreparedMatch[] = matches.map((match) => {
    const start = parseScheduledDate(match.scheduledAt || match.startTime || match.matchDate);
    const durationMinutes = durationFor(match, defaultDuration);
    const end = start != null ? start + durationMinutes * 60000 : null;
    const draft = isDraftStatus(match.status);
    const cancelled = isCancelledStatus(match.status);
    const bye = isByeStatus(match.status);
    const completed = isCompletedStatus(match.status, match.isCompleted);
    const live = !completed && !cancelled && !bye && isLiveStatus(match.status);
    const rescheduled = isRescheduledStatus(match.status);
    const scheduled = !completed && !live && !cancelled && !bye && isScheduledStatus(match.status);
    const published = !draft && !cancelled && !bye;
    const upcoming = published && !completed && !live && start != null && start > nowMs;
    const delayed = published && !completed && !live && !cancelled && !bye
      && start != null && nowMs > start + delayGraceMs;
    const pendingResult = (!completed && !cancelled && !bye && (live || (start != null && start <= nowMs)))
      || (completed && !hasResultRecorded(match));
    return {
      match,
      start,
      end,
      stage: matchStage(match),
      durationMinutes,
      breakMinutes: restFor(match, defaultRest),
      draft,
      cancelled,
      bye,
      completed,
      live,
      rescheduled,
      scheduled,
      published,
      upcoming,
      delayed,
      pendingResult,
      officials: parseOfficials(match.umpires),
    };
  });

  const directedConflicts: SchedulingConflict[] = [];

  // ── Stage-wise progress with publication gates ───────────────────────────
  const stageBuckets = new Map<string, { definition: StageDefinition; items: PreparedMatch[] }>();
  prepared.forEach((item) => {
    const key = item.stage.key === "OTHER" ? `OTHER:${item.stage.label}` : item.stage.key;
    const existing = stageBuckets.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      stageBuckets.set(key, { definition: item.stage, items: [item] });
    }
  });

  const sortedStageBuckets = [...stageBuckets.values()].sort((a, b) => {
    if (a.definition.order !== b.definition.order) return a.definition.order - b.definition.order;
    return a.definition.label.localeCompare(b.definition.label);
  });

  const stageRows: SchedulingStageRow[] = sortedStageBuckets.map(({ definition, items }) => {
    const total = items.length;
    const completed = items.filter((item) => item.completed).length;
    const draft = items.filter((item) => item.draft).length;
    const published = items.filter((item) => item.published).length;
    const scheduled = items.filter((item) => item.scheduled).length;
    const live = items.filter((item) => item.live).length;
    const upcoming = items.filter((item) => item.upcoming).length;
    const rescheduled = items.filter((item) => item.rescheduled).length;
    const pendingResults = items.filter((item) => item.pendingResult).length;
    const delayed = items.filter((item) => item.delayed).length;
    const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const state: StageProgressState = total > 0 && completed === total
      ? "COMPLETE"
      : published > 0 || live > 0 || completed > 0 || scheduled > 0 || rescheduled > 0
        ? "IN_PROGRESS"
        : "NOT_STARTED";
    return {
      key: definition.key,
      stage: definition.key,
      label: definition.label,
      order: definition.order,
      total,
      draft,
      published,
      scheduled,
      completed,
      live,
      upcoming,
      rescheduled,
      pendingResults,
      delayed,
      progressPercent,
      state,
      prerequisiteMet: true,
      prerequisiteLabel: null,
      publishedPrematurely: false,
      blockingStages: [],
      publishGateMessage: null,
    };
  });

  const progressionStages = stageRows.filter((row) => row.key !== "OTHER");
  stageRows.forEach((row) => {
    if (row.key === "OTHER") return;
    const blocking = progressionStages
      .filter((candidate) => candidate.order < row.order && candidate.completed < candidate.total)
      .map((candidate) => ({
        key: candidate.key,
        label: candidate.label,
        completed: candidate.completed,
        total: candidate.total,
      }));
    row.blockingStages = blocking;
    row.prerequisiteMet = blocking.length === 0;
    row.prerequisiteLabel = blocking.length
      ? blocking.map((stage) => `${stage.label} (${stage.completed}/${stage.total} completed)`).join(", ")
      : null;
    row.publishedPrematurely = !row.prerequisiteMet && row.published > 0;
    if (!row.prerequisiteMet) {
      row.publishGateMessage = row.publishedPrematurely
        ? `${row.label} published before ${row.prerequisiteLabel}.`
        : `Hold ${row.label} publication until ${row.prerequisiteLabel}.`;
    }
    if (row.publishedPrematurely) {
      directedConflicts.push({
        id: `stage-gate-${row.key}`,
        type: "STAGE_GATE",
        severity: "WARNING",
        title: `${row.label} published early`,
        detail: `${row.published} of ${row.total} ${row.label.toLowerCase()} matches are published while ${row.prerequisiteLabel}.`,
        matchIds: [],
      });
    }
  });

  // ── Venue conflicts and utilisation ──────────────────────────────────────
  const venues = new Map<string, { name: string; items: PreparedMatch[]; conflicts: number }>();
  prepared.forEach((item) => {
    if (item.cancelled || item.bye) return;
    const key = venueKey(item.match);
    if (!key) return;
    const existing = venues.get(key);
    if (existing) existing.items.push(item);
    else venues.set(key, { name: venueName(item.match), items: [item], conflicts: 0 });
  });

  let venueConflictCount = 0;
  venues.forEach((venue) => {
    const timed = venue.items.filter((item) => item.start != null && item.end != null)
      .sort((a, b) => (a.start as number) - (b.start as number));
    for (let i = 0; i < timed.length; i += 1) {
      for (let j = i + 1; j < timed.length; j += 1) {
        const a = timed[i];
        const b = timed[j];
        if ((b.start as number) >= (a.end as number)) break;
        venue.conflicts += 1;
        venueConflictCount += 1;
        directedConflicts.push({
          id: `venue-${venue.name}-${a.match.id}-${b.match.id}`,
          type: "VENUE",
          severity: "CRITICAL",
          title: `Venue clash at ${venue.name}`,
          detail: `${matchLabel(a.match)} overlaps ${matchLabel(b.match)} (${venue.name}).`,
          matchIds: [a.match.id, b.match.id],
        });
      }
    }
  });

  const totalBookedMinutes = [...venues.values()].reduce(
    (sum, venue) => sum + venue.items.reduce((venueSum, item) => venueSum + item.durationMinutes, 0),
    0,
  );
  const maxVenueMinutes = Math.max(0, ...[...venues.values()].map((venue) =>
    venue.items.reduce((sum, item) => sum + item.durationMinutes, 0)));
  const venueUtilization: VenueUtilizationRow[] = [...venues.values()]
    .map((venue) => {
      const bookedMinutes = venue.items.reduce((sum, item) => sum + item.durationMinutes, 0);
      return {
        venue: venue.name,
        matches: venue.items.length,
        completed: venue.items.filter((item) => item.completed).length,
        live: venue.items.filter((item) => item.live).length,
        scheduled: venue.items.filter((item) => item.scheduled).length,
        bookedMinutes,
        sharePercent: totalBookedMinutes > 0 ? Math.round((bookedMinutes / totalBookedMinutes) * 100) : 0,
        utilizationPercent: maxVenueMinutes > 0 ? Math.round((bookedMinutes / maxVenueMinutes) * 100) : 0,
        conflicts: venue.conflicts,
      };
    })
    .sort((a, b) => b.bookedMinutes - a.bookedMinutes || b.matches - a.matches || a.venue.localeCompare(b.venue));

  // ── Team rest intervals and back-to-back conflicts ───────────────────────
  const teamMatches = new Map<string, { name: string; items: PreparedMatch[] }>();
  prepared.forEach((item) => {
    if (item.cancelled || item.bye || item.start == null) return;
    teamEntries(item.match).forEach((team) => {
      const existing = teamMatches.get(team.key);
      if (existing) existing.items.push(item);
      else teamMatches.set(team.key, { name: team.name, items: [item] });
    });
  });

  let pairsChecked = 0;
  let totalRestMinutes = 0;
  let minRestMinutes: number | null = null;
  let totalViolations = 0;
  let overlapPairs = 0;
  const teamRows: TeamRestIntervalRow[] = [];
  teamMatches.forEach((team) => {
    if (team.items.length < 2) return;
    const ordered = [...team.items].sort((a, b) => (a.start as number) - (b.start as number));
    let teamMin: number | null = null;
    let teamSum = 0;
    let teamPairs = 0;
    let teamViolations = 0;
    let teamOverlaps = 0;
    let requiredRest = defaultRest;
    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1];
      const current = ordered[index];
      const previousEnd = previous.start != null ? previous.start + previous.durationMinutes * 60000 : null;
      if (previousEnd == null || current.start == null) continue;
      const rest = Math.round((current.start - previousEnd) / 60000);
      const required = Math.max(previous.breakMinutes, current.breakMinutes);
      requiredRest = Math.max(requiredRest, required);
      teamPairs += 1;
      pairsChecked += 1;
      teamSum += rest;
      totalRestMinutes += rest;
      teamMin = teamMin == null ? rest : Math.min(teamMin, rest);
      minRestMinutes = minRestMinutes == null ? rest : Math.min(minRestMinutes, rest);
      if (rest < 0) {
        teamOverlaps += 1;
        overlapPairs += 1;
      }
      if (rest < required) {
        teamViolations += 1;
        totalViolations += 1;
        const critical = rest < 0;
        directedConflicts.push({
          id: `rest-${team.name}-${previous.match.id}-${current.match.id}`,
          type: "BACK_TO_BACK",
          severity: critical ? "CRITICAL" : "WARNING",
          title: critical ? "Overlapping team fixtures" : "Back-to-back match conflict",
          detail: `${team.name} has ${rest < 0 ? `${Math.abs(rest)} min overlap` : `${rest} min rest`} between ${matchLabel(previous.match)} and ${matchLabel(current.match)}; ${required} min rest required.`,
          matchIds: [previous.match.id, current.match.id],
        });
      }
    }
    teamRows.push({
      team: team.name,
      matches: team.items.length,
      minRestMinutes: teamMin,
      averageRestMinutes: teamPairs > 0 ? Math.round(teamSum / teamPairs) : null,
      requiredRestMinutes: requiredRest,
      violations: teamViolations,
      overlaps: teamOverlaps,
    });
  });
  teamRows.sort((a, b) => b.violations - a.violations || (a.minRestMinutes ?? 0) - (b.minRestMinutes ?? 0) || a.team.localeCompare(b.team));

  const teamRest: TeamRestSummary = {
    trackedTeams: teamRows.length,
    pairsChecked,
    averageRestMinutes: pairsChecked > 0 ? Math.round(totalRestMinutes / pairsChecked) : null,
    minRestMinutes,
    requiredRestMinutes: defaultRest,
    violations: totalViolations,
    backToBackConflicts: totalViolations,
    overlapPairs,
    teams: teamRows,
  };

  // ── Umpire / referee availability and conflicts ──────────────────────────
  const officialMatches = new Map<string, { name: string; items: PreparedMatch[]; conflicts: number }>();
  let assignedMatches = 0;
  let unassignedMatches = 0;
  let totalAssignments = 0;
  prepared.forEach((item) => {
    if (item.cancelled || item.bye) return;
    if (item.officials.length === 0) {
      unassignedMatches += 1;
      return;
    }
    assignedMatches += 1;
    totalAssignments += item.officials.length;
    item.officials.forEach((official) => {
      const key = official.toLowerCase();
      const existing = officialMatches.get(key);
      if (existing) existing.items.push(item);
      else officialMatches.set(key, { name: official, items: [item], conflicts: 0 });
    });
  });

  let umpireConflictCount = 0;
  const officialRows: UmpireOfficialRow[] = [];
  officialMatches.forEach((official) => {
    const timed = official.items.filter((item) => item.start != null && item.end != null)
      .sort((a, b) => (a.start as number) - (b.start as number));
    for (let i = 0; i < timed.length; i += 1) {
      for (let j = i + 1; j < timed.length; j += 1) {
        const a = timed[i];
        const b = timed[j];
        if ((b.start as number) >= (a.end as number)) break;
        official.conflicts += 1;
        umpireConflictCount += 1;
        directedConflicts.push({
          id: `umpire-${official.name}-${a.match.id}-${b.match.id}`,
          type: "UMPIRE",
          severity: "CRITICAL",
          title: `Official double-booked: ${official.name}`,
          detail: `${official.name} is assigned to overlapping matches ${matchLabel(a.match)} and ${matchLabel(b.match)}.`,
          matchIds: [a.match.id, b.match.id],
        });
      }
    }
    officialRows.push({
      name: official.name,
      assignments: official.items.length,
      conflicts: official.conflicts,
    });
  });
  officialRows.sort((a, b) => b.conflicts - a.conflicts || b.assignments - a.assignments || a.name.localeCompare(b.name));

  const umpireAvailability: UmpireAvailabilitySummary = {
    assignedMatches,
    unassignedMatches,
    totalAssignments,
    conflicts: umpireConflictCount,
    officials: officialRows,
  };

  // ── Reserve-day usage ─────────────────────────────────────────────────────
  const configReserve = new Map<string, { total: number; used: number }>();
  let reserveDayMatchCount = 0;
  prepared.forEach((item) => {
    if (item.match.reserveDayMatch) reserveDayMatchCount += 1;
    const configId = item.match.configId != null ? String(item.match.configId) : null;
    if (!configId) return;
    const total = Math.max(0, Number(item.match.reserveDaysTotal ?? 0) || 0);
    const used = Math.max(0, Number(item.match.reserveDaysUsed ?? 0) || 0);
    const existing = configReserve.get(configId);
    if (!existing) {
      configReserve.set(configId, { total, used });
    } else {
      existing.total = Math.max(existing.total, total);
      existing.used = Math.max(existing.used, used);
    }
  });
  const configuredDays = [...configReserve.values()].reduce((sum, item) => sum + item.total, 0);
  const usedDays = [...configReserve.values()].reduce((sum, item) => sum + item.used, 0);
  const hasReserveConfig = configuredDays > 0 || usedDays > 0;
  const reserveDays: ReserveDayUsage = {
    configuredDays,
    usedDays,
    remainingDays: Math.max(0, configuredDays - usedDays),
    reserveDayMatchCount,
    utilizationPercent: configuredDays > 0 ? Math.min(100, Math.round((usedDays / configuredDays) * 100)) : 0,
    overused: hasReserveConfig && usedDays > configuredDays,
    unconfiguredReserveMatches: reserveDayMatchCount > 0 && configuredDays === 0 ? reserveDayMatchCount : 0,
  };
  if (reserveDays.overused) {
    directedConflicts.push({
      id: "reserve-day-overused",
      type: "RESERVE_DAY",
      severity: "CRITICAL",
      title: "Reserve days overused",
      detail: `${usedDays} reserve day${usedDays === 1 ? "" : "s"} used against ${configuredDays} configured.`,
      matchIds: [],
    });
  } else if (reserveDays.unconfiguredReserveMatches > 0) {
    directedConflicts.push({
      id: "reserve-day-unconfigured",
      type: "RESERVE_DAY",
      severity: "WARNING",
      title: "Reserve-day matches without reserve-day quota",
      detail: `${reserveDays.unconfiguredReserveMatches} match${reserveDays.unconfiguredReserveMatches === 1 ? "" : "es"} placed on a reserve day but no reserve days are configured.`,
      matchIds: [],
    });
  }

  // ── Delayed matches ───────────────────────────────────────────────────────
  const delayedMatches: SchedulingConflict[] = prepared
    .filter((item) => item.delayed)
    .map((item) => ({
      id: `delayed-${item.match.id}`,
      type: "DELAYED" as const,
      severity: "WARNING" as const,
      title: "Delayed match",
      detail: `${matchLabel(item.match)} was scheduled for ${normalizeText(item.match.scheduledAt)} and has not started.`,
      matchIds: [item.match.id],
    }));
  directedConflicts.push(...delayedMatches);

  // ── Summary ───────────────────────────────────────────────────────────────
  const totalMatches = prepared.length;
  const completedMatches = prepared.filter((item) => item.completed).length;
  const publishedMatches = prepared.filter((item) => item.published).length;
  const scheduledMatches = prepared.filter((item) => item.scheduled).length;
  const rescheduledMatches = prepared.filter((item) => item.rescheduled).length;
  const pendingResults = prepared.filter((item) => item.pendingResult).length;
  const upcomingMatches = prepared.filter((item) => item.upcoming).length;
  const liveMatches = prepared.filter((item) => item.live).length;
  const draftMatches = prepared.filter((item) => item.draft).length;
  const cancelledMatches = prepared.filter((item) => item.cancelled).length;

  const summary: SchedulingSummary = {
    totalMatches,
    scheduledMatches,
    publishedMatches,
    completedMatches,
    rescheduledMatches,
    pendingResults,
    upcomingMatches,
    liveMatches,
    draftMatches,
    delayedMatches: delayedMatches.length,
    cancelledMatches,
    completionRate: totalMatches > 0 ? Math.round((completedMatches / totalMatches) * 100) : 0,
    publishRate: totalMatches > 0 ? Math.round((publishedMatches / totalMatches) * 100) : 0,
    venueCount: venueUtilization.length,
    venueConflicts: venueConflictCount,
    backToBackMatchConflicts: teamRest.backToBackConflicts,
    teamRestViolations: teamRest.violations,
    umpireConflicts: umpireConflictCount,
    unassignedUmpireMatches: unassignedMatches,
    reserveDayMatches: reserveDayMatchCount,
    configuredReserveDays: configuredDays,
    usedReserveDays: usedDays,
  };

  const severityRank: Record<SchedulingConflict["severity"], number> = { CRITICAL: 0, WARNING: 1 };
  const conflicts = [...directedConflicts].sort((a, b) => {
    const rank = severityRank[a.severity] - severityRank[b.severity];
    if (rank !== 0) return rank;
    return a.title.localeCompare(b.title) || a.detail.localeCompare(b.detail);
  });

  return {
    summary,
    stages: stageRows,
    venueUtilization,
    teamRest,
    umpireAvailability,
    reserveDays,
    delayedMatches,
    conflicts,
  };
}
