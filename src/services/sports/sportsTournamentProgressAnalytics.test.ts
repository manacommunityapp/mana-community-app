import { describe, expect, it } from "vitest";
import {
  buildTournamentEventDetail,
  buildTournamentProgressAnalytics,
  normalizeStageKey,
  type TournamentProgressEventInput,
  type TournamentProgressMatchInput,
  type TournamentProgressSources,
  type TournamentProgressStageInput,
} from "./sportsTournamentProgressAnalytics";

const NOW = new Date("2026-10-15T12:00:00");

const event = (overrides: Partial<TournamentProgressEventInput> = {}): TournamentProgressEventInput => ({
  id: 1,
  name: "TT U12 Boys",
  sport: "Table Tennis",
  tournament: "Sports Fest 2K26",
  tournamentId: 10,
  gender: "MALE",
  formats: ["SINGLES"],
  dateStart: "2026-10-01",
  dateEnd: "2026-10-05",
  venue: "Indoor Hall",
  status: "REGISTRATION_OPEN",
  registered: 0,
  confirmed: 0,
  pending: 0,
  ...overrides,
});

const match = (overrides: Partial<TournamentProgressMatchInput> = {}): TournamentProgressMatchInput => ({
  id: 1,
  configId: 100,
  eventId: 1,
  stage: "GROUP_STAGE",
  status: "SCHEDULED",
  scheduledAt: "2026-10-02T10:00:00",
  homeTeam: "Team Alpha",
  awayTeam: "Team Beta",
  score: "—",
  winner: "—",
  venue: "Court 1",
  isFinal: false,
  isCompleted: false,
  ...overrides,
});

const sources = (overrides: Partial<TournamentProgressSources> = {}): TournamentProgressSources => ({
  events: [event()],
  matches: [],
  stages: [],
  registrations: [],
  teams: [],
  payments: [],
  ...overrides,
});

describe("normalizeStageKey", () => {
  it("recognises knockout, group and final stage aliases", () => {
    expect(normalizeStageKey("GROUP_STAGE")).toBe("GROUP_STAGE");
    expect(normalizeStageKey("LEAGUE_MATCH")).toBe("GROUP_STAGE");
    expect(normalizeStageKey("ROUND_OF_16")).toBe("ROUND_OF_16");
    expect(normalizeStageKey("Quarter-final")).toBe("QUARTER_FINAL");
    expect(normalizeStageKey("SEMI_FINAL")).toBe("SEMI_FINAL");
    expect(normalizeStageKey("GRAND_FINAL")).toBe("FINAL");
  });
});

describe("buildTournamentProgressAnalytics", () => {
  it("keeps events not started when only registrations exist and never fabricates progress from counts", () => {
    const analytics = buildTournamentProgressAnalytics(
      sources({
        events: [event({ registered: 32, confirmed: 30, pending: 2, status: "REGISTRATION_OPEN" })],
        registrations: Array.from({ length: 30 }, (_, index) => ({
          id: index + 1,
          eventId: 1,
          participant: `Player ${index + 1}`,
          status: "CONFIRMED",
          registeredAt: "2026-09-20T10:00:00",
        })),
      }),
      { now: NOW },
    );

    const row = analytics.rows[0];
    expect(row.eventStatus).toBe("REGISTRATION_OPEN");
    expect(row.statusGroup).toBe("NOT_STARTED");
    expect(row.currentStageKey).toBe("REGISTRATION");
    expect(row.totalMatches).toBe(0);
    expect(row.completedMatches).toBe(0);
    expect(row.progressPercent).toBe(0);
    expect(row.firstMatchAt).toBeNull();
    expect(analytics.overview.notStartedEvents).toBe(1);
    expect(analytics.overview.inProgressEvents).toBe(0);
    expect(analytics.overview.completedEvents).toBe(0);
    expect(analytics.stageDistribution.find((stage) => stage.key === "NOT_STARTED")?.count).toBe(1);
  });

  it("tracks in-progress group stage progress from actual fixtures and verified results", () => {
    const analytics = buildTournamentProgressAnalytics(
      sources({
        events: [event({ status: "IN_PROGRESS" })],
        matches: [
          match({ id: 1, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T10:00:00", completedAt: "2026-10-02T11:00:00", groupName: "Group A", score: "11 – 7", winner: "Team Alpha" }),
          match({ id: 2, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T12:00:00", completedAt: "2026-10-02T13:00:00", groupName: "Group A", score: "9 – 11", winner: "Team Charlie", homeTeam: "Team Beta", awayTeam: "Team Charlie" }),
          match({ id: 3, status: "LIVE", scheduledAt: "2026-10-15T11:30:00", homeTeam: "Team Alpha", awayTeam: "Team Delta" }),
          match({ id: 4, status: "PUBLISHED", scheduledAt: "2026-10-16T10:00:00", homeTeam: "Team Beta", awayTeam: "Team Delta" }),
        ],
        stages: [
          { id: 11, configId: 100, eventId: 1, stageName: "Group Stage", stageType: "GROUP_STAGE", stageOrder: 1, stageStatus: "PUBLISHED", publicationStatus: "PUBLISHED" },
          { id: 12, configId: 100, eventId: 1, stageName: "Semi-finals", stageType: "SEMI_FINAL", stageOrder: 2, stageStatus: "NOT_GENERATED", publicationStatus: "UNPUBLISHED" },
          { id: 13, configId: 100, eventId: 1, stageName: "Final", stageType: "FINAL", stageOrder: 3, stageStatus: "NOT_GENERATED", publicationStatus: "UNPUBLISHED" },
        ],
      }),
      { now: NOW },
    );

    const row = analytics.rows[0];
    expect(row.eventStatus).toBe("IN_PROGRESS");
    expect(row.currentStageKey).toBe("GROUP_STAGE");
    expect(row.firstMatchAt).toBe("2026-10-02T10:00:00");
    expect(row.totalMatches).toBe(4);
    expect(row.completedMatches).toBe(2);
    expect(row.liveMatches).toBe(1);
    expect(row.upcomingMatches).toBe(1);
    expect(row.progressPercent).toBe(50);
    expect(row.upcomingMatch?.id).toBe(4);
    expect(row.latestResult?.id).toBe(2);
    expect(row.stages.map((stage) => stage.label)).toEqual(["Group Stage", "Semi-finals", "Final"]);
    expect(row.stages[0].completedMatches).toBe(2);
    expect(row.stages[0].state).toBe("IN_PROGRESS");
    expect(analytics.overview.inProgressEvents).toBe(1);
    expect(analytics.overview.liveEvents).toBe(1);
    expect(analytics.overview.stageProgressByStage.find((stage) => stage.key === "GROUP_STAGE")?.count).toBe(1);
    expect(analytics.stageDistribution.find((stage) => stage.key === "GROUP_STAGE")?.count).toBe(1);

    const detail = buildTournamentEventDetail(1, analytics, sources({
      events: [event({ status: "IN_PROGRESS" })],
      matches: [
        match({ id: 1, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T10:00:00", completedAt: "2026-10-02T11:00:00", groupName: "Group A", score: "11 – 7", winner: "Team Alpha" }),
        match({ id: 2, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T12:00:00", completedAt: "2026-10-02T13:00:00", groupName: "Group A", score: "9 – 11", winner: "Team Charlie", homeTeam: "Team Beta", awayTeam: "Team Charlie" }),
      ],
    }), { now: NOW });
    expect(detail).not.toBeNull();
    expect(detail?.standings).toHaveLength(1);
    expect(detail?.standings[0].group).toBe("Group A");
    expect(detail?.standings[0].rows[0].team).toBe("Team Alpha");
    expect(detail?.standings[0].rows[0].pts).toBe(3);
    expect(detail?.standings[0].rows[0].form).toEqual(["W"]);
  });

  it("supports direct-knockout formats without forcing a group stage", () => {
    const stages: TournamentProgressStageInput[] = [
      { id: 21, configId: 200, eventId: 2, stageName: "Quarter-finals", stageType: "QUARTER_FINAL", stageOrder: 1, stageStatus: "PUBLISHED", publicationStatus: "PUBLISHED", startDate: "2026-10-02" },
      { id: 22, configId: 200, eventId: 2, stageName: "Semi-finals", stageType: "SEMI_FINAL", stageOrder: 2, stageStatus: "PUBLISHED", publicationStatus: "PUBLISHED", startDate: "2026-10-04" },
      { id: 23, configId: 200, eventId: 2, stageName: "Final", stageType: "FINAL", stageOrder: 3, stageStatus: "NOT_GENERATED", publicationStatus: "UNPUBLISHED", startDate: "2026-10-06" },
    ];
    const analytics = buildTournamentProgressAnalytics(
      sources({
        events: [event({ id: 2, name: "Badminton Senior Men's", sport: "Badminton", status: "IN_PROGRESS" })],
        matches: [
          match({ id: 21, eventId: 2, configId: 200, stage: "QUARTER_FINAL", stageId: 21, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T10:00:00", score: "21 – 15", winner: "Team Alpha" }),
          match({ id: 22, eventId: 2, configId: 200, stage: "QUARTER_FINAL", stageId: 21, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T11:00:00", score: "21 – 18", winner: "Team Charlie", homeTeam: "Team Beta", awayTeam: "Team Charlie" }),
          match({ id: 23, eventId: 2, configId: 200, stage: "SEMI_FINAL", stageId: 22, status: "PUBLISHED", scheduledAt: "2026-10-16T10:00:00", homeTeam: "Team Alpha", awayTeam: "Team Charlie" }),
          match({ id: 24, eventId: 2, configId: 200, stage: "FINAL", stageId: 23, status: "DRAFT", scheduledAt: "2026-10-18T10:00:00" }),
        ],
        stages,
      }),
      { now: NOW },
    );

    const row = analytics.rows[0];
    expect(row.stages.map((stage) => stage.key)).toEqual(["QUARTER_FINAL", "SEMI_FINAL", "FINAL"]);
    expect(row.stages.some((stage) => stage.key === "GROUP_STAGE")).toBe(false);
    expect(row.currentStageKey).toBe("SEMI_FINAL");
    expect(row.stages[0].state).toBe("COMPLETED");
    expect(row.stages[1].state).toBe("NOT_STARTED");
    expect(analytics.stageDistribution.find((stage) => stage.key === "GROUP_STAGE")?.count).toBe(0);
    expect(analytics.stageDistribution.find((stage) => stage.key === "SEMI_FINAL")?.count).toBe(1);
  });

  it("marks a tournament completed from a verified final and exposes champion, runner-up and final rankings", () => {
    const data = sources({
      events: [event({ id: 3, name: "Cricket U18", sport: "Cricket", status: "IN_PROGRESS", formats: ["TEAM"], tournamentType: "TEAM" })],
      matches: [
        match({ id: 31, eventId: 3, configId: 300, stage: "SEMI_FINAL", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-10T10:00:00", completedAt: "2026-10-10T12:00:00", score: "120 – 110", winner: "Team Alpha" }),
        match({ id: 32, eventId: 3, configId: 300, stage: "FINAL", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-12T10:00:00", completedAt: "2026-10-12T14:00:00", homeTeam: "Team Alpha", awayTeam: "Team Gamma", score: "150 – 140", winner: "Team Alpha", isFinal: true }),
      ],
      stages: [
        { id: 31, configId: 300, eventId: 3, stageName: "Semi-finals", stageType: "SEMI_FINAL", stageOrder: 1, stageStatus: "COMPLETED", publicationStatus: "PUBLISHED" },
        { id: 32, configId: 300, eventId: 3, stageName: "Final", stageType: "FINAL", stageOrder: 2, stageStatus: "COMPLETED", publicationStatus: "PUBLISHED" },
      ],
    });
    const analytics = buildTournamentProgressAnalytics(data, { now: NOW });
    const row = analytics.rows[0];
    expect(row.eventStatus).toBe("COMPLETED");
    expect(row.currentStageKey).toBe("COMPLETED");
    expect(row.progressPercent).toBe(100);
    expect(analytics.overview.completedEvents).toBe(1);
    expect(analytics.stageDistribution.find((stage) => stage.key === "COMPLETED")?.count).toBe(1);

    const detail = buildTournamentEventDetail(3, analytics, data, { now: NOW });
    expect(detail?.finalRankings.finalVerified).toBe(true);
    expect(detail?.finalRankings.champion).toBe("Team Alpha");
    expect(detail?.finalRankings.runnerUp).toBe("Team Gamma");
    expect(detail?.finalRankings.finalScore).toBe("150 – 140");
    expect(detail?.timeline.some((item) => item.title === "Final and winner declared")).toBe(true);
  });

  it("counts each event once in stage distribution by its current active stage", () => {
    const events: TournamentProgressEventInput[] = [
      event({ id: 1, name: "TT U12 Boys", status: "REGISTRATION_OPEN" }),
      event({ id: 2, name: "TT Under 19", sport: "Table Tennis", status: "IN_PROGRESS" }),
      event({ id: 3, name: "Skating", sport: "Skating", status: "IN_PROGRESS" }),
      event({ id: 4, name: "Basketball", sport: "Basketball", status: "IN_PROGRESS" }),
      event({ id: 5, name: "Cricket U18", sport: "Cricket", status: "COMPLETED" }),
    ];
    const matches: TournamentProgressMatchInput[] = [
      match({ id: 1, eventId: 2, configId: 200, stage: "QUARTER_FINAL", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T10:00:00", winner: "Team Alpha" }),
      match({ id: 2, eventId: 2, configId: 200, stage: "SEMI_FINAL", status: "PUBLISHED", scheduledAt: "2026-10-16T10:00:00" }),
      match({ id: 3, eventId: 3, configId: 300, stage: "FINAL", status: "LIVE", scheduledAt: "2026-10-15T11:00:00" }),
      match({ id: 4, eventId: 4, configId: 400, stage: "GROUP_STAGE", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-02T10:00:00", winner: "Team A" }),
    ];
    const analytics = buildTournamentProgressAnalytics(sources({ events, matches }), { now: NOW });
    expect(analytics.stageDistribution.reduce((sum, row) => sum + row.count, 0)).toBe(events.length);
    expect(analytics.stageDistribution.find((row) => row.key === "NOT_STARTED")?.eventIds).toEqual([1]);
    expect(analytics.stageDistribution.find((row) => row.key === "SEMI_FINAL")?.eventIds).toEqual([2]);
    expect(analytics.stageDistribution.find((row) => row.key === "FINAL")?.eventIds).toEqual([3]);
    expect(analytics.stageDistribution.find((row) => row.key === "GROUP_STAGE")?.eventIds).toEqual([4]);
    expect(analytics.stageDistribution.find((row) => row.key === "COMPLETED")?.eventIds).toEqual([5]);
  });

  it("builds complete event detail with registrations, teams, finance and checklist", () => {
    const data = sources({
      events: [event({ id: 4, name: "TT 19-50 Women", gender: "FEMALE", formats: ["DOUBLES"], minPlayers: 2, maxPlayers: 2, requiredTeams: 3, status: "REGISTRATION_CLOSED", confirmed: 4, registered: 4 })],
      registrations: [
        { id: 1, eventId: 4, participant: "Asha", flat: "A-101", category: "Women", status: "CONFIRMED", registeredAt: "2026-09-20T10:00:00", verifiedAt: "2026-09-21T10:00:00", partnerStatus: "CONFIRMED", partnerName: "Meera" },
        { id: 2, eventId: 4, participant: "Meera", flat: "A-102", category: "Women", status: "CONFIRMED", registeredAt: "2026-09-20T10:05:00", verifiedAt: "2026-09-21T10:00:00", partnerStatus: "CONFIRMED", partnerName: "Asha" },
        { id: 3, eventId: 4, participant: "Riya", flat: "A-103", category: "Women", status: "CONFIRMED", registeredAt: "2026-09-20T10:10:00", verifiedAt: "2026-09-21T10:00:00", partnerStatus: "CONFIRMED", partnerName: "Sana" },
        { id: 4, eventId: 4, participant: "Sana", flat: "A-104", category: "Women", status: "CONFIRMED", registeredAt: "2026-09-20T10:15:00", verifiedAt: "2026-09-21T10:00:00", partnerStatus: "CONFIRMED", partnerName: "Riya" },
      ],
      teams: [
        { id: 41, eventId: 4, configId: 400, team: "Smash Sisters", captain: "Asha", players: ["Asha", "Meera"], playerCount: 2 },
      ],
      payments: [
        { id: 1, tournamentId: 10, playerKey: "u-1", playerName: "Asha", paymentStatus: "PAID", amount: 500, source: "SERVER", userId: 1 },
        { id: 2, tournamentId: 10, playerKey: "u-2", playerName: "Meera", paymentStatus: "LOCAL", amount: 500, source: "LOCAL", userId: 2 },
      ],
    });
    const analytics = buildTournamentProgressAnalytics(data, { now: NOW });
    const detail = buildTournamentEventDetail(4, analytics, data, { now: NOW });
    expect(detail).not.toBeNull();
    expect(detail?.registrations).toHaveLength(4);
    expect(detail?.registrations.find((registration) => registration.participant === "Asha")?.paymentStatus).toBe("PAID");
    expect(detail?.teams[0].team).toBe("Smash Sisters");
    expect(detail?.teams[0].captain).toBe("Asha");
    expect(detail?.auction.hasAuctionData).toBe(true);
    expect(detail?.auction.teamCount).toBe(1);
    expect(detail?.auction.assignedPlayers).toBe(2);
    expect(detail?.finance.collectedAmount).toBe(500);
    expect(detail?.finance.paidEntries).toBe(1);
    expect(detail?.finance.localRecords).toBe(1);
    expect(detail?.checklist.length).toBeGreaterThan(0);
    expect(detail?.timeline.length).toBeGreaterThan(0);
  });
});
