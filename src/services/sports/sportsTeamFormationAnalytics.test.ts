import { describe, expect, it } from "vitest";
import {
  buildTeamFormationAnalytics,
  classifyPartnerStatus,
  inferTeamSize,
  normalizePartnerStatus,
  type TeamFormationEventInput,
} from "./sportsTeamFormationAnalytics";

const event = (overrides: Partial<TeamFormationEventInput> = {}): TeamFormationEventInput => ({
  id: 1,
  name: "TT 19-50 Women",
  sport: "Table Tennis",
  gender: "WOMEN",
  formats: ["DOUBLES"],
  capacity: 6,
  minPlayers: null,
  requiredTeams: null,
  registered: 4,
  confirmed: 4,
  pending: 0,
  ...overrides,
});

describe("inferTeamSize", () => {
  it("treats doubles and pairs formats as two-player teams", () => {
    expect(inferTeamSize({ formats: ["DOUBLES"] })).toBe(2);
    expect(inferTeamSize({ formats: ["MIXED DOUBLES"] })).toBe(2);
    expect(inferTeamSize({ formats: ["PAIRS"] })).toBe(2);
    expect(inferTeamSize({ formats: ["2V2"] })).toBe(2);
  });

  it("uses the configured minimum players for squad sports", () => {
    expect(inferTeamSize({ formats: ["LEAGUE"], minPlayers: 11 })).toBe(11);
    expect(inferTeamSize({ formats: ["LEAGUE"], minPlayers: 5 })).toBe(5);
  });

  it("treats individual events as one-player entries", () => {
    expect(inferTeamSize({ formats: ["SINGLES"], minPlayers: null })).toBe(1);
    expect(inferTeamSize({ formats: [], minPlayers: 0 })).toBe(1);
  });
});

describe("partner status classification", () => {
  it("normalises separators and casing", () => {
    expect(normalizePartnerStatus(" looking_for-partner ")).toBe("LOOKING FOR PARTNER");
  });

  it("maps every supported status into a matching bucket", () => {
    expect(classifyPartnerStatus("CONFIRMED")).toBe("MATCHED");
    expect(classifyPartnerStatus("accepted")).toBe("MATCHED");
    expect(classifyPartnerStatus("PENDING")).toBe("AWAITING");
    expect(classifyPartnerStatus("LOOKING_FOR_PARTNER")).toBe("UNMATCHED");
    expect(classifyPartnerStatus("OPEN_POOL")).toBe("UNMATCHED");
    expect(classifyPartnerStatus("DECLINED")).toBe("DECLINED");
    expect(classifyPartnerStatus("")).toBe("NONE");
    expect(classifyPartnerStatus("SOMETHING_ELSE")).toBe("NONE");
  });
});

describe("buildTeamFormationAnalytics", () => {
  it("derives teams formed, targets and gaps", () => {
    const analytics = buildTeamFormationAnalytics([event()]);

    expect(analytics.rows).toHaveLength(1);
    const [row] = analytics.rows;
    expect(row.teamsFormed).toBe(2);
    expect(row.requiredTeams).toBe(3);
    expect(row.gap).toBe(1);
    expect(row.incompleteTeams).toBe(0);
    expect(row.status).toBe("SHORT");
    expect(analytics.totals).toMatchObject({
      events: 1,
      teamsFormed: 2,
      requiredTeams: 3,
      insufficientRegistrations: 1,
      readyForScheduling: 0,
      needsIntervention: 1,
    });
  });

  it("flags a partially filled squad as incomplete", () => {
    const analytics = buildTeamFormationAnalytics([event({ confirmed: 5, registered: 5 })]);

    expect(analytics.rows[0].teamsFormed).toBe(3);
    expect(analytics.rows[0].incompleteTeams).toBe(1);
  });

  it("marks events without a configured capacity as needing a target", () => {
    const analytics = buildTeamFormationAnalytics([event({ capacity: null })]);

    expect(analytics.rows[0].requiredTeams).toBeNull();
    expect(analytics.rows[0].targetSource).toBeNull();
    expect(analytics.rows[0].gap).toBeNull();
    expect(analytics.rows[0].status).toBe("SETUP");
    expect(analytics.totals.eventsWithTarget).toBe(0);
    expect(analytics.totals.needsIntervention).toBe(1);
  });

  it("prefers the explicitly configured target over the capacity-derived target", () => {
    const analytics = buildTeamFormationAnalytics([event({ capacity: 6, requiredTeams: 5 })]);

    expect(analytics.rows[0].requiredTeams).toBe(5);
    expect(analytics.rows[0].targetSource).toBe("CONFIGURED");
    expect(analytics.rows[0].gap).toBe(3);
    expect(analytics.rows[0].status).toBe("SHORT");
  });

  it("accepts a configured target even when capacity is missing", () => {
    const analytics = buildTeamFormationAnalytics([event({ capacity: null, requiredTeams: 2, confirmed: 4, registered: 4 })]);

    expect(analytics.rows[0].requiredTeams).toBe(2);
    expect(analytics.rows[0].targetSource).toBe("CONFIGURED");
    expect(analytics.rows[0].gap).toBe(0);
    expect(analytics.rows[0].status).toBe("READY");
    expect(analytics.totals.eventsWithTarget).toBe(1);
    expect(analytics.totals.needsIntervention).toBe(0);
  });

  it("labels capacity-derived targets as derived", () => {
    const analytics = buildTeamFormationAnalytics([event({ capacity: 6, requiredTeams: null })]);

    expect(analytics.rows[0].requiredTeams).toBe(3);
    expect(analytics.rows[0].targetSource).toBe("DERIVED");
  });

  it("marks events that met their target as ready", () => {
    const analytics = buildTeamFormationAnalytics([event({ confirmed: 6, registered: 6 })]);

    expect(analytics.rows[0].gap).toBe(0);
    expect(analytics.rows[0].status).toBe("READY");
    expect(analytics.totals.readyForScheduling).toBe(1);
    expect(analytics.totals.insufficientRegistrations).toBe(0);
  });

  it("sorts unconfigured targets first, then the largest gaps", () => {
    const analytics = buildTeamFormationAnalytics([
      event({ id: 1, name: "Ready event", confirmed: 6, capacity: 6 }),
      event({ id: 2, name: "Small gap", confirmed: 2, capacity: 6 }),
      event({ id: 3, name: "No target", capacity: null }),
      event({ id: 4, name: "Large gap", confirmed: 0, capacity: 6 }),
    ]);

    expect(analytics.rows.map((row) => row.event)).toEqual([
      "No target",
      "Large gap",
      "Small gap",
      "Ready event",
    ]);
  });

  it("aggregates partner matching buckets from doubles registrations only", () => {
    const analytics = buildTeamFormationAnalytics(
      [
        event({ id: 1, formats: ["DOUBLES"] }),
        event({ id: 2, name: "Cricket Cup", sport: "Cricket", formats: ["LEAGUE"], minPlayers: 11, capacity: 22, confirmed: 11 }),
      ],
      [
        { id: 10, eventId: 1, status: "CONFIRMED", partnerStatus: "CONFIRMED" },
        { id: 11, eventId: 1, status: "CONFIRMED", partnerStatus: "CONFIRMED" },
        { id: 12, eventId: 1, status: "REGISTERED", partnerStatus: "PENDING" },
        { id: 13, eventId: 1, status: "REGISTERED", partnerStatus: "LOOKING_FOR_PARTNER" },
        { id: 14, eventId: 1, status: "REGISTERED", partnerStatus: "DECLINED" },
        { id: 15, eventId: 1, status: "WITHDRAWN", partnerStatus: "LOOKING_FOR_PARTNER" },
        { id: 16, eventId: 2, status: "CONFIRMED", partnerStatus: "LOOKING_FOR_PARTNER" },
        { id: 17, eventId: null, status: "CONFIRMED", partnerStatus: "LOOKING_FOR_PARTNER" },
      ],
    );

    expect(analytics.partner).toEqual({
      openRequests: 2,
      matched: 2,
      awaitingConfirmation: 1,
      unmatched: 1,
      declined: 1,
      playersAvailableToJoin: 2,
      totalTracked: 5,
    });
    expect(analytics.totals.playersLookingForPartner).toBe(1);
    expect(analytics.totals.playersAvailableToJoin).toBe(2);
    expect(analytics.totals.needsIntervention).toBe(2);
  });

  it("folds pending pool requests into the awaiting-confirmation bucket", () => {
    const analytics = buildTeamFormationAnalytics(
      [event({ id: 1, capacity: 6, confirmed: 4 })],
      [
        { id: 10, eventId: 1, status: "REGISTERED", partnerStatus: "OPEN" },
        { id: 11, eventId: 1, status: "REGISTERED", partnerStatus: "OPEN" },
      ],
      [{ eventId: 1, pendingRequests: 3, acceptedRequests: 1, declinedRequests: 2 }],
    );

    expect(analytics.rows[0].pendingPartnerRequests).toBe(3);
    expect(analytics.rows[0].awaitingConfirmation).toBe(3);
    expect(analytics.partner).toMatchObject({
      openRequests: 5,
      matched: 0,
      awaitingConfirmation: 3,
      unmatched: 2,
      declined: 0,
    });
    expect(analytics.totals.playersLookingForPartner).toBe(2);
  });

  it("adds pool requests to named partner invitations", () => {
    const analytics = buildTeamFormationAnalytics(
      [event({ id: 1 })],
      [{ id: 10, eventId: 1, status: "REGISTERED", partnerStatus: "PENDING" }],
      [{ eventId: 1, pendingRequests: 2 }],
    );

    expect(analytics.rows[0].awaitingConfirmation).toBe(3);
    expect(analytics.rows[0].pendingPartnerRequests).toBe(2);
  });

  it("ignores pool request counts for non-doubles events", () => {
    const analytics = buildTeamFormationAnalytics(
      [event({ id: 2, formats: ["LEAGUE"], sport: "Cricket", minPlayers: 11, capacity: 22, confirmed: 11 })],
      [],
      [{ eventId: 2, pendingRequests: 4 }],
    );

    expect(analytics.rows[0].pendingPartnerRequests).toBe(0);
    expect(analytics.rows[0].awaitingConfirmation).toBe(0);
    expect(analytics.partner.awaitingConfirmation).toBe(0);
  });

  it("excludes individual events from team formation but counts them", () => {
    const analytics = buildTeamFormationAnalytics([
      event({ id: 1, formats: ["SINGLES"], capacity: 32, confirmed: 12 }),
      event({ id: 2, formats: ["DOUBLES"], capacity: 6, confirmed: 4 }),
    ]);

    expect(analytics.rows).toHaveLength(1);
    expect(analytics.rows[0].eventId).toBe(2);
    expect(analytics.totals.individualEvents).toBe(1);
    expect(analytics.totals.events).toBe(1);
  });

  it("counts a squad event with fewer players than one team as short", () => {
    const analytics = buildTeamFormationAnalytics([
      event({ formats: ["LEAGUE"], sport: "Cricket", minPlayers: 11, capacity: 22, confirmed: 4, registered: 4 }),
    ]);

    expect(analytics.rows[0].teamsFormed).toBe(1);
    expect(analytics.rows[0].incompleteTeams).toBe(1);
    expect(analytics.rows[0].gap).toBe(1);
  });
});
