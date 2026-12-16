import { describe, expect, it } from "vitest";
import { buildEventReadinessAnalytics, type EventReadinessEventInput, type EventReadinessRegistrationInput } from "./sportsEventReadinessAnalytics";
import { buildTeamFormationAnalytics, type PartnerRegistrationInput, type TeamFormationEventInput } from "./sportsTeamFormationAnalytics";

const event = (overrides: Partial<EventReadinessEventInput & TeamFormationEventInput> = {}): EventReadinessEventInput & TeamFormationEventInput => ({
  id: 501,
  name: "TT 19-50 Women",
  sport: "Table Tennis",
  venue: "Indoor Hall",
  status: "REGISTRATION_OPEN",
  capacity: 6,
  minPlayers: 2,
  maxPlayers: 2,
  requiredTeams: 3,
  minAge: 19,
  maxAge: 50,
  gender: "FEMALE",
  formats: ["DOUBLES"],
  tournamentId: 1,
  registered: 4,
  confirmed: 4,
  pending: 0,
  ...overrides,
});

const reg = (overrides: Partial<EventReadinessRegistrationInput> = {}) => ({
  eventId: 501,
  status: "CONFIRMED",
  age: 25,
  gender: "FEMALE",
  verifiedAt: "2026-09-21T10:00:00",
  userId: 1,
  familyMemberId: null,
  participantName: "Player One",
  flatNumber: "A-101",
  ...overrides,
});

describe("buildEventReadinessAnalytics", () => {
  it("flags TT 19-50 Women as needing attention with 2 of 3 teams formed and 67% progress", () => {
    const events = [event()];
    const formation = buildTeamFormationAnalytics(events);

    const analytics = buildEventReadinessAnalytics(events, [], formation, [], []);
    const row = analytics.rows[0];

    expect(row.status).toBe("NEEDS_ATTENTION");
    expect(row.statusLabel).toBe("Needs attention");
    expect(row.teamsFormed).toBe(2);
    expect(row.requiredTeams).toBe(3);
    expect(row.targetEntries).toBe(6);
    expect(row.registrationProgress).toBe(67);
    expect(row.progressBasis).toBe("TEAMS");
    const targetCheck = row.checks.find((check) => check.key === "registrationTarget");
    expect(targetCheck?.status).toBe("FAIL");
    expect(targetCheck?.detail).toContain("2 of 3 required teams formed");
    expect(row.checks.find((check) => check.key === "teamFormation")?.detail).toContain("2 of 3 teams formed");
  });

  it("marks Carrom 15-60 almost ready at 11 of 12 teams formed (92%)", () => {
    const events = [event({
      id: 502,
      name: "Carrom 15-60",
      sport: "Carrom",
      capacity: 24,
      minPlayers: 2,
      maxPlayers: 2,
      requiredTeams: 12,
      minAge: 15,
      maxAge: 60,
      gender: "ALL",
      formats: ["DOUBLES"],
      confirmed: 22,
    })];
    const formation = buildTeamFormationAnalytics(events);

    const row = buildEventReadinessAnalytics(events, [], formation, [], []).rows[0];

    expect(row.teamsFormed).toBe(11);
    expect(row.requiredTeams).toBe(12);
    expect(row.registrationProgress).toBe(92);
    expect(row.status).toBe("ALMOST_READY");
    expect(row.statusLabel).toBe("Almost ready");
  });

  it("shows Basketball registration open when no target is configured", () => {
    const events = [event({
      id: 503,
      name: "Basketball",
      sport: "Basketball",
      capacity: null,
      minPlayers: 5,
      maxPlayers: 5,
      requiredTeams: null,
      minAge: null,
      maxAge: null,
      gender: "OPEN",
      formats: ["LEAGUE"],
      confirmed: 29,
      status: "REGISTRATION OPEN",
    })];

    const row = buildEventReadinessAnalytics(events).rows[0];

    expect(row.status).toBe("REGISTRATION_OPEN");
    expect(row.statusLabel).toBe("Registration open");
    expect(row.targetEntries).toBe(0);
    expect(row.registrationProgress).toBe(0);
    expect(row.confirmed).toBe(29);
    expect(row.checks.find((check) => check.key === "registrationTarget")?.detail).toBe("Registration target not configured");
  });

  it("marks an event ready only when every applicable readiness check passes", () => {
    const events = [event({
      id: 510,
      name: "Ready Doubles",
      capacity: 4,
      requiredTeams: 2,
      confirmed: 4,
      formats: ["DOUBLES"],
    })];
    const registrations = [
      reg({ eventId: 510, userId: 1, participantName: "Player One" }),
      reg({ eventId: 510, userId: 2, participantName: "Player Two" }),
      reg({ eventId: 510, userId: 3, participantName: "Player Three" }),
      reg({ eventId: 510, userId: 4, participantName: "Player Four" }),
    ];
    const partnerRegs: PartnerRegistrationInput[] = registrations.map((registration) => ({
      id: registration.userId ?? 0,
      eventId: 510,
      status: "CONFIRMED",
      partnerStatus: "CONFIRMED",
    }));
    const formation = buildTeamFormationAnalytics(events, partnerRegs);
    const matches = [
      { id: 1, eventId: 510, status: "SCHEDULED", umpires: "Referee One" },
      { id: 2, eventId: 510, status: "PUBLISHED", umpires: "Referee Two" },
    ];
    const payments = [1, 2, 3, 4].map((userId) => ({
      tournamentId: 1,
      playerKey: `user_${userId}`,
      playerName: `Player ${userId}`,
      paymentStatus: "PAID",
      userId,
      source: "SERVER",
    }));

    const row = buildEventReadinessAnalytics(events, registrations, formation, matches, payments).rows[0];

    expect(row.status).toBe("READY");
    expect(row.ready).toBe(true);
    expect(row.failedChecks).toHaveLength(0);
    expect(row.checks.every((check) => check.status === "PASS")).toBe(true);
    expect(row.checks.find((check) => check.key === "payment")?.detail).toBe("4 of 4 participants paid or waived");
  });

  it("fails eligibility for unverified, ineligible or missing-detail registrations", () => {
    const events = [event({ id: 520, minAge: 19, maxAge: 50, gender: "FEMALE", formats: ["SINGLES"], minPlayers: 1, maxPlayers: 1, capacity: 4, requiredTeams: null, confirmed: 3 })];
    const registrations = [
      reg({ eventId: 520, verifiedAt: null }),
      reg({ eventId: 520, userId: 2, age: 17, gender: "FEMALE" }),
      reg({ eventId: 520, userId: 3, age: null, gender: "MALE" }),
    ];

    const row = buildEventReadinessAnalytics(events, registrations).rows[0];
    const eligibility = row.checks.find((check) => check.key === "eligibility");

    expect(eligibility?.status).toBe("FAIL");
    expect(eligibility?.detail).toContain("1 not verified");
    expect(eligibility?.detail).toContain("2 ineligible");
    expect(eligibility?.detail).toContain("1 missing age/gender");
    expect(row.checks.find((check) => check.key === "teamFormation")?.status).toBe("NOT_APPLICABLE");
    expect(row.checks.find((check) => check.key === "partnerConfirmation")?.status).toBe("NOT_APPLICABLE");
  });

  it("marks payment as not applicable when the tournament has no payment records, and fails unpaid participants when fees exist", () => {
    const events = [event({ id: 530, formats: ["SINGLES"], minPlayers: 1, maxPlayers: 1, capacity: 1, requiredTeams: null, confirmed: 1, gender: "ALL", minAge: null, maxAge: null, venue: "Court 1" })];
    const registrations = [reg({ eventId: 530, userId: 1, participantName: "Solo Player" })];

    const notApplicable = buildEventReadinessAnalytics(events, registrations).rows[0];
    expect(notApplicable.checks.find((check) => check.key === "payment")?.status).toBe("NOT_APPLICABLE");

    const unpaid = buildEventReadinessAnalytics(
      events,
      registrations,
      null,
      [{ id: 1, eventId: 530, status: "PUBLISHED", umpires: "Ref" }],
      [{
        tournamentId: 1,
        playerKey: "user_999",
        playerName: "Someone Else",
        paymentStatus: "PAID",
        userId: 999,
        source: "SERVER",
      }],
    ).rows[0];
    const paymentCheck = unpaid.checks.find((check) => check.key === "payment");
    expect(paymentCheck?.status).toBe("FAIL");
    expect(paymentCheck?.detail).toContain("1 of 1 participants unpaid");
  });

  it("fails team formation when a squad is incomplete and requires match officials and published fixtures", () => {
    const events = [event({ id: 540, confirmed: 5, requiredTeams: 3 })];
    const formation = buildTeamFormationAnalytics(events);

    const row = buildEventReadinessAnalytics(
      events,
      [],
      formation,
      [{ id: 1, eventId: 540, status: "DRAFT", umpires: "" }],
      [],
    ).rows[0];

    expect(row.teamsFormed).toBe(3);
    expect(row.checks.find((check) => check.key === "teamFormation")?.status).toBe("FAIL");
    expect(row.checks.find((check) => check.key === "teamFormation")?.detail).toContain("incomplete squad");
    expect(row.checks.find((check) => check.key === "official")?.status).toBe("FAIL");
    expect(row.checks.find((check) => check.key === "schedule")?.status).toBe("FAIL");
  });

  it("orders most urgent events first and summarizes readiness states and checks", () => {
    const events = [
      event({ id: 1, name: "Ready-ish", requiredTeams: 2, confirmed: 4, capacity: 4, status: "CLOSED" }),
      event({ id: 2, name: "No target", capacity: null, requiredTeams: null, status: "REGISTRATION OPEN", formats: ["SINGLES"], minPlayers: 1 }),
      event({ id: 3, name: "Attention", requiredTeams: 3, confirmed: 2, capacity: 6 }),
    ];
    const analytics = buildEventReadinessAnalytics(events);

    expect(analytics.rows[0].eventName).toBe("Attention");
    expect(analytics.summary.needsAttentionEvents).toBe(1);
    expect(analytics.summary.almostReadyEvents).toBe(1);
    expect(analytics.summary.registrationOpenEvents).toBe(1);
    expect(analytics.summary.totalEvents).toBe(3);
    expect(analytics.summary.totalChecks).toBeGreaterThan(0);
    expect(analytics.summary.passedChecks + analytics.summary.failedChecks).toBe(analytics.summary.totalChecks);
  });
});
