/**
 * Event readiness analytics for the Sports Analytics page.
 *
 * Readiness is never based on registration count alone. Every event is evaluated
 * against a checklist covering registration targets, minimum participation,
 * team formation, partner confirmation, eligibility verification, venue,
 * officials, schedule publication and entry-fee reconciliation (when applicable).
 *
 * The module is intentionally pure so the rules can be unit tested and reused.
 */
import {
  inferTeamSize,
  type TeamFormationAnalytics,
  type TeamFormationRow,
} from "./sportsTeamFormationAnalytics";

export type EventReadinessStatus =
  | "READY"
  | "ALMOST_READY"
  | "NEEDS_ATTENTION"
  | "REGISTRATION_OPEN";

export type ReadinessCheckStatus = "PASS" | "FAIL" | "NOT_APPLICABLE";

export type ReadinessCheckKey =
  | "registrationTarget"
  | "minimumParticipants"
  | "teamFormation"
  | "partnerConfirmation"
  | "eligibility"
  | "venue"
  | "official"
  | "schedule"
  | "payment";

export interface EventReadinessEventInput {
  id: number;
  name: string;
  sport: string;
  venue?: string | null;
  /** Registration / event status label, used to detect open registration. */
  status?: string | null;
  capacity?: number | null;
  minPlayers?: number | null;
  maxPlayers?: number | null;
  requiredTeams?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  gender?: string | null;
  formats?: string[] | null;
  tournamentId?: number | null;
  confirmed: number;
  pending: number;
}

export interface EventReadinessRegistrationInput {
  eventId: number | null | undefined;
  status: string;
  age?: number | null;
  gender?: string | null;
  verifiedAt?: string | null;
  userId?: number | null;
  familyMemberId?: number | null;
  participantName?: string | null;
  flatNumber?: string | null;
}

export interface EventReadinessMatchInput {
  id: number | string;
  eventId?: number | null;
  status?: string | null;
  umpires?: string | null;
}

export interface EventReadinessPaymentInput {
  tournamentId: number;
  playerKey: string;
  playerName?: string | null;
  flatNumber?: string | null;
  paymentStatus: string;
  userId?: number | null;
  familyMemberId?: number | null;
  source?: string | null;
}

export interface EventReadinessCheck {
  key: ReadinessCheckKey;
  label: string;
  status: ReadinessCheckStatus;
  detail: string;
}

export interface EventReadinessRow {
  eventId: number;
  eventName: string;
  sport: string;
  venue: string;
  registrationStatus: string;
  status: EventReadinessStatus;
  statusLabel: string;
  ready: boolean;
  targetEntries: number;
  requiredTeams: number | null;
  teamsFormed: number;
  confirmed: number;
  pending: number;
  registrationProgress: number;
  progressBasis: "TEAMS" | "ENTRIES";
  checks: EventReadinessCheck[];
  failedChecks: EventReadinessCheck[];
  blockerLabels: string[];
  failedCheckCount: number;
  passedCheckCount: number;
}

export interface EventReadinessSummary {
  totalEvents: number;
  readyEvents: number;
  almostReadyEvents: number;
  needsAttentionEvents: number;
  registrationOpenEvents: number;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
}

export interface EventReadinessAnalytics {
  rows: EventReadinessRow[];
  summary: EventReadinessSummary;
}

const CHECK_LABELS: Record<ReadinessCheckKey, string> = {
  registrationTarget: "Registration target achieved",
  minimumParticipants: "Minimum participants achieved",
  teamFormation: "Team formation completed",
  partnerConfirmation: "Partner confirmation completed",
  eligibility: "Eligibility verified",
  venue: "Venue assigned",
  official: "Referee/umpire assigned",
  schedule: "Schedule published",
  payment: "Entry fee / payment completed",
};

const STATUS_LABELS: Record<EventReadinessStatus, string> = {
  READY: "Ready",
  ALMOST_READY: "Almost ready",
  NEEDS_ATTENTION: "Needs attention",
  REGISTRATION_OPEN: "Registration open",
};

const normalizeText = (value?: string | null) =>
  String(value ?? "").trim();

const normalizeUpper = (value?: string | null) =>
  normalizeText(value).toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

const hasValue = (value?: string | null) => {
  const normalized = normalizeText(value);
  return Boolean(normalized && normalized !== "—" && normalized !== "-" && normalized !== "TBD");
};

const isActiveConfirmed = (status?: string | null) =>
  ["CONFIRMED", "REGISTERED"].includes(normalizeUpper(status));

const isCancelledOrBye = (status?: string | null) =>
  ["CANCELLED", "CANCELED", "BYE", "AUTO ADVANCED"].includes(normalizeUpper(status));

const check = (
  key: ReadinessCheckKey,
  status: ReadinessCheckStatus,
  detail: string,
): EventReadinessCheck => ({ key, label: CHECK_LABELS[key], status, detail });

function genderExpectation(raw?: string | null): "MALE" | "FEMALE" | null {
  const normalized = normalizeUpper(raw);
  if (!normalized || ["ALL", "ANY", "OPEN", "MIXED", "MIXED DOUBLES", "COED"].includes(normalized)) return null;
  if (/FEMALE|WOMEN|WOMAN|GIRL/.test(normalized)) return "FEMALE";
  if (/MALE|MEN|MAN|BOY/.test(normalized)) return "MALE";
  return null;
}

function participantGender(raw?: string | null): "MALE" | "FEMALE" | null {
  const normalized = normalizeUpper(raw);
  if (!normalized) return null;
  if (/FEMALE|WOMEN|WOMAN|GIRL/.test(normalized)) return "FEMALE";
  if (/MALE|MEN|MAN|BOY/.test(normalized)) return "MALE";
  return null;
}

function normalizeName(value?: string | null) {
  return normalizeText(value).toLowerCase().replace(/\s+/g, " ");
}

function paymentCoversRegistration(
  payment: EventReadinessPaymentInput,
  registration: EventReadinessRegistrationInput,
) {
  if (payment.familyMemberId != null && registration.familyMemberId != null
    && Number(payment.familyMemberId) === Number(registration.familyMemberId)) return true;
  if (payment.userId != null && registration.userId != null
    && Number(payment.userId) === Number(registration.userId)) return true;

  const key = payment.playerKey || "";
  if (registration.familyMemberId != null && key === `fam_${registration.familyMemberId}`) return true;
  if (registration.userId != null && key === `user_${registration.userId}`) return true;
  if (key.startsWith("fam_") || key.startsWith("user_")) return false;

  const paymentName = normalizeName(payment.playerName);
  const registrationName = normalizeName(registration.participantName);
  if (paymentName && registrationName && paymentName === registrationName) return true;
  return false;
}

function resolveRequiredTeams(
  event: EventReadinessEventInput,
  teamSize: number,
  formationRow?: TeamFormationRow,
) {
  if (teamSize <= 1) return null;
  const configured = Number(event.requiredTeams ?? 0);
  if (configured > 0) return Math.round(configured);
  if (formationRow?.requiredTeams != null) return formationRow.requiredTeams;
  const capacity = Number(event.capacity ?? 0);
  return capacity > 0 ? Math.ceil(capacity / teamSize) : null;
}

export function buildEventReadinessAnalytics(
  events: EventReadinessEventInput[],
  registrations: EventReadinessRegistrationInput[] = [],
  teamFormation?: TeamFormationAnalytics | null,
  matches: EventReadinessMatchInput[] = [],
  payments: EventReadinessPaymentInput[] = [],
): EventReadinessAnalytics {
  const formationByEvent = new Map<number, TeamFormationRow>();
  (teamFormation?.rows || []).forEach((row) => formationByEvent.set(Number(row.eventId), row));

  const registrationsByEvent = new Map<number, EventReadinessRegistrationInput[]>();
  registrations.forEach((registration) => {
    const eventId = Number(registration.eventId);
    if (!Number.isFinite(eventId)) return;
    const bucket = registrationsByEvent.get(eventId) || [];
    bucket.push(registration);
    registrationsByEvent.set(eventId, bucket);
  });

  const matchesByEvent = new Map<number, EventReadinessMatchInput[]>();
  matches.forEach((match) => {
    const eventId = Number(match.eventId);
    if (!Number.isFinite(eventId)) return;
    const bucket = matchesByEvent.get(eventId) || [];
    bucket.push(match);
    matchesByEvent.set(eventId, bucket);
  });

  const paymentsByTournament = new Map<number, EventReadinessPaymentInput[]>();
  payments.forEach((payment) => {
    const tourId = Number(payment.tournamentId);
    if (!Number.isFinite(tourId)) return;
    const bucket = paymentsByTournament.get(tourId) || [];
    bucket.push(payment);
    paymentsByTournament.set(tourId, bucket);
  });

  const rows: EventReadinessRow[] = events.map((event) => {
    const eventId = Number(event.id);
    const teamSize = inferTeamSize({ formats: event.formats || [], minPlayers: event.minPlayers });
    const isTeamEvent = teamSize > 1;
    const isDoubles = teamSize === 2;
    const formationRow = formationByEvent.get(eventId);
    const confirmed = Math.max(0, Number(event.confirmed ?? 0));
    const pending = Math.max(0, Number(event.pending ?? 0));
    const capacity = Math.max(0, Number(event.capacity ?? 0));
    const requiredTeams = resolveRequiredTeams(event, teamSize, formationRow);
    const teamsFormed = isTeamEvent
      ? formationRow?.teamsFormed ?? Math.ceil(confirmed / teamSize)
      : 0;
    const incompleteTeams = formationRow?.incompleteTeams
      ?? (isTeamEvent && confirmed > 0 && confirmed % teamSize !== 0 ? 1 : 0);

    const targetEntries = isTeamEvent && requiredTeams != null && requiredTeams > 0
      ? requiredTeams * teamSize
      : capacity > 0 ? capacity : 0;

    const eventRegs = registrationsByEvent.get(eventId) || [];
    const confirmedRegs = eventRegs.filter((registration) => isActiveConfirmed(registration.status));
    const eventMatches = matchesByEvent.get(eventId) || [];
    const eventPayments = event.tournamentId != null
      ? paymentsByTournament.get(Number(event.tournamentId)) || []
      : [];

    const checks: EventReadinessCheck[] = [];

    // 1. Registration target achieved
    if (targetEntries <= 0) {
      checks.push(check("registrationTarget", "FAIL", "Registration target not configured"));
    } else if (isTeamEvent && requiredTeams != null) {
      const targetAchieved = teamsFormed >= requiredTeams && confirmed >= targetEntries;
      checks.push(check(
        "registrationTarget",
        targetAchieved ? "PASS" : "FAIL",
        `${teamsFormed} of ${requiredTeams} required teams formed · ${confirmed} of ${targetEntries} entries confirmed`,
      ));
    } else {
      checks.push(check(
        "registrationTarget",
        confirmed >= targetEntries ? "PASS" : "FAIL",
        `${confirmed} of ${targetEntries} entries confirmed`,
      ));
    }

    // 2. Minimum number of participants achieved
    const minimumParticipants = isTeamEvent ? teamSize : 1;
    checks.push(check(
      "minimumParticipants",
      confirmed >= minimumParticipants ? "PASS" : "FAIL",
      `${confirmed} of ${minimumParticipants} minimum participant${minimumParticipants === 1 ? "" : "s"} confirmed`,
    ));

    // 3. Team formation completed
    if (!isTeamEvent) {
      checks.push(check("teamFormation", "NOT_APPLICABLE", "Individual event"));
    } else if (requiredTeams == null) {
      checks.push(check("teamFormation", "FAIL", "Team target not configured"));
    } else {
      const formationComplete = teamsFormed >= requiredTeams && incompleteTeams === 0;
      const detail = `${teamsFormed} of ${requiredTeams} teams formed${incompleteTeams > 0 ? ` · ${incompleteTeams} incomplete squad${incompleteTeams === 1 ? "" : "s"}` : ""}`;
      checks.push(check("teamFormation", formationComplete ? "PASS" : "FAIL", detail));
    }

    // 4. Partner confirmation completed
    if (!isDoubles) {
      checks.push(check("partnerConfirmation", "NOT_APPLICABLE", "Not a doubles/pairs format"));
    } else if (!formationRow) {
      checks.push(check("partnerConfirmation", "FAIL", "Partner data unavailable for this event"));
    } else {
      const partnerComplete = formationRow.awaitingConfirmation === 0
        && formationRow.openPoolPlayers === 0
        && formationRow.declinedPartners === 0
        && formationRow.matchedPartners > 0;
      let detail = `${formationRow.matchedPartners} matched partner${formationRow.matchedPartners === 1 ? "" : "s"}`;
      if (!partnerComplete) {
        const parts: string[] = [];
        if (formationRow.matchedPartners === 0) parts.push("no confirmed partners");
        if (formationRow.awaitingConfirmation > 0) parts.push(`${formationRow.awaitingConfirmation} awaiting confirmation`);
        if (formationRow.openPoolPlayers > 0) parts.push(`${formationRow.openPoolPlayers} unmatched`);
        if (formationRow.declinedPartners > 0) parts.push(`${formationRow.declinedPartners} declined`);
        detail = parts.join(" · ") || "partner confirmations pending";
      }
      checks.push(check("partnerConfirmation", partnerComplete ? "PASS" : "FAIL", detail));
    }

    // 5. Eligibility verified
    if (confirmedRegs.length === 0) {
      checks.push(check("eligibility", "FAIL", "No confirmed participants to verify"));
    } else {
      const expectedGender = genderExpectation(event.gender);
      const minAge = event.minAge != null && Number.isFinite(Number(event.minAge)) ? Number(event.minAge) : null;
      const maxAge = event.maxAge != null && Number.isFinite(Number(event.maxAge)) ? Number(event.maxAge) : null;
      let unverified = 0;
      let ineligible = 0;
      let missingDetails = 0;
      confirmedRegs.forEach((registration) => {
        const verified = Boolean(normalizeText(registration.verifiedAt));
        if (!verified) unverified += 1;
        const regGender = participantGender(registration.gender);
        const regAge = registration.age != null && Number.isFinite(Number(registration.age))
          ? Number(registration.age)
          : null;
        const ageConstrained = minAge != null || maxAge != null;
        if (expectedGender && !regGender) missingDetails += 1;
        if (ageConstrained && regAge == null) missingDetails += 1;

        const genderViolation = expectedGender && regGender && regGender !== expectedGender;
        const ageViolation = regAge != null
          && ((minAge != null && regAge < minAge) || (maxAge != null && regAge > maxAge));
        if (genderViolation || ageViolation) ineligible += 1;
      });
      const eligible = unverified === 0 && ineligible === 0 && missingDetails === 0;
      let detail = `${confirmedRegs.length} participant${confirmedRegs.length === 1 ? "" : "s"} verified`;
      if (!eligible) {
        const parts: string[] = [];
        if (unverified > 0) parts.push(`${unverified} not verified`);
        if (ineligible > 0) parts.push(`${ineligible} ineligible`);
        if (missingDetails > 0) parts.push(`${missingDetails} missing age/gender`);
        detail = parts.join(" · ");
      }
      checks.push(check("eligibility", eligible ? "PASS" : "FAIL", detail));
    }

    // 6. Venue assigned
    const venueAssigned = hasValue(event.venue);
    checks.push(check(
      "venue",
      venueAssigned ? "PASS" : "FAIL",
      venueAssigned ? normalizeText(event.venue) : "Venue not assigned",
    ));

    // 7. Referee / umpire assigned
    const playableMatches = eventMatches.filter((match) => !isCancelledOrBye(match.status));
    if (playableMatches.length === 0) {
      checks.push(check("official", "FAIL", "No match schedule generated yet"));
    } else {
      const missingOfficials = playableMatches.filter((match) => !normalizeText(match.umpires)).length;
      checks.push(check(
        "official",
        missingOfficials === 0 ? "PASS" : "FAIL",
        missingOfficials === 0
          ? `${playableMatches.length} match${playableMatches.length === 1 ? "" : "es"} have officials assigned`
          : `${missingOfficials} of ${playableMatches.length} matches without a referee/umpire`,
      ));
    }

    // 8. Schedule published
    if (playableMatches.length === 0) {
      checks.push(check("schedule", "FAIL", "Schedule not published"));
    } else {
      const draftCount = playableMatches.filter((match) => {
        const status = normalizeUpper(match.status);
        return !status || status === "DRAFT";
      }).length;
      const publishedCount = playableMatches.length - draftCount;
      checks.push(check(
        "schedule",
        draftCount === 0 ? "PASS" : "FAIL",
        draftCount === 0
          ? `${publishedCount} of ${playableMatches.length} matches published`
          : `${draftCount} of ${playableMatches.length} matches still in draft`,
      ));
    }

    // 9. Entry fee / payment completed, if applicable
    const validTournamentPayments = eventPayments.filter((payment) => {
      const status = normalizeUpper(payment.paymentStatus);
      const source = normalizeUpper(payment.source);
      return (status === "PAID" || status === "WAIVED") && source !== "LOCAL";
    });
    if (eventPayments.length === 0) {
      checks.push(check("payment", "NOT_APPLICABLE", "No entry fee / payment records for this tournament"));
    } else if (confirmedRegs.length === 0) {
      checks.push(check("payment", "FAIL", "No confirmed participants to reconcile"));
    } else {
      const unpaidRegistrations = confirmedRegs.filter((registration) =>
        !validTournamentPayments.some((payment) => paymentCoversRegistration(payment, registration)));
      const covered = confirmedRegs.length - unpaidRegistrations.length;
      checks.push(check(
        "payment",
        unpaidRegistrations.length === 0 ? "PASS" : "FAIL",
        unpaidRegistrations.length === 0
          ? `${covered} of ${confirmedRegs.length} participants paid or waived`
          : `${unpaidRegistrations.length} of ${confirmedRegs.length} participants unpaid`,
      ));
    }

    const failedChecks = checks.filter((item) => item.status === "FAIL");
    const passedCheckCount = checks.filter((item) => item.status === "PASS").length;
    const registrationProgress = isTeamEvent && requiredTeams != null && requiredTeams > 0
      ? Math.min(100, Math.round((teamsFormed / requiredTeams) * 100))
      : targetEntries > 0
        ? Math.min(100, Math.round((confirmed / targetEntries) * 100))
        : 0;
    const progressBasis: "TEAMS" | "ENTRIES" = isTeamEvent && requiredTeams != null && requiredTeams > 0
      ? "TEAMS"
      : "ENTRIES";

    const registrationOpen = /REGISTRATION OPEN|OPEN|ACTIVE/.test(normalizeUpper(event.status));
    let status: EventReadinessStatus;
    if (failedChecks.length === 0) status = "READY";
    else if (targetEntries <= 0) status = registrationOpen ? "REGISTRATION_OPEN" : "NEEDS_ATTENTION";
    else if (registrationProgress >= 80) status = "ALMOST_READY";
    else status = "NEEDS_ATTENTION";

    return {
      eventId,
      eventName: event.name,
      sport: event.sport,
      venue: normalizeText(event.venue) || "—",
      registrationStatus: normalizeText(event.status) || "—",
      status,
      statusLabel: STATUS_LABELS[status],
      ready: status === "READY",
      targetEntries,
      requiredTeams,
      teamsFormed,
      confirmed,
      pending,
      registrationProgress,
      progressBasis,
      checks,
      failedChecks,
      blockerLabels: failedChecks.map((item) => item.label),
      failedCheckCount: failedChecks.length,
      passedCheckCount,
    };
  });

  // Most urgent first: needs attention, then almost ready, then open setup, then ready.
  const rank: Record<EventReadinessStatus, number> = {
    NEEDS_ATTENTION: 0,
    ALMOST_READY: 1,
    REGISTRATION_OPEN: 2,
    READY: 3,
  };
  rows.sort((a, b) => {
    const delta = rank[a.status] - rank[b.status];
    if (delta !== 0) return delta;
    if (a.failedCheckCount !== b.failedCheckCount) return b.failedCheckCount - a.failedCheckCount;
    return a.eventName.localeCompare(b.eventName);
  });

  const applicableChecks = rows.flatMap((row) => row.checks.filter((item) => item.status !== "NOT_APPLICABLE"));
  const summary: EventReadinessSummary = {
    totalEvents: rows.length,
    readyEvents: rows.filter((row) => row.status === "READY").length,
    almostReadyEvents: rows.filter((row) => row.status === "ALMOST_READY").length,
    needsAttentionEvents: rows.filter((row) => row.status === "NEEDS_ATTENTION").length,
    registrationOpenEvents: rows.filter((row) => row.status === "REGISTRATION_OPEN").length,
    totalChecks: applicableChecks.length,
    passedChecks: applicableChecks.filter((item) => item.status === "PASS").length,
    failedChecks: applicableChecks.filter((item) => item.status === "FAIL").length,
  };

  return { rows, summary };
}
