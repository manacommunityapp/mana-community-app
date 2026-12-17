import { describe, expect, it } from "vitest";
import {
  buildTournamentSchedulingAnalytics,
  classifySchedulingStage,
  type SchedulingMatchInput,
} from "./sportsSchedulingAnalytics";

const NOW = new Date("2026-10-10T12:00:00");
const match = (overrides: Partial<SchedulingMatchInput> = {}): SchedulingMatchInput => ({
  id: 1,
  configId: 10,
  eventId: 100,
  stage: "GROUP_STAGE",
  status: "SCHEDULED",
  scheduledAt: "2026-10-11T10:00:00",
  venue: "Ground A",
  homeTeam: "Team Alpha",
  awayTeam: "Team Beta",
  teamAId: 1,
  teamBId: 2,
  durationMinutes: 45,
  breakBetweenMatchesMinutes: 30,
  umpires: "Referee One",
  ...overrides,
});

describe("classifySchedulingStage", () => {
  it("buckets group, quarter-final, semi-final and final stages", () => {
    expect(classifySchedulingStage("LEAGUE_MATCH").label).toBe("Group stage");
    expect(classifySchedulingStage("SWISS_ROUND").key).toBe("GROUP_STAGE");
    expect(classifySchedulingStage("QUARTER_FINAL").key).toBe("QUARTER_FINALS");
    expect(classifySchedulingStage("SEMI_FINAL").key).toBe("SEMI_FINALS");
    expect(classifySchedulingStage("FINAL").key).toBe("FINALS");
    expect(classifySchedulingStage("GRAND_FINAL").key).toBe("FINALS");
    expect(classifySchedulingStage("ROUND_OF_16").key).toBe("ROUND_OF_16");
  });
});

describe("buildTournamentSchedulingAnalytics", () => {
  it("tracks total, scheduled, published, completed, rescheduled, pending, upcoming and delayed matches", () => {
    const matches = [
      match({ id: 1, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-09T10:00:00", score: "21-15", winner: "Team Alpha" }),
      match({ id: 2, status: "SCHEDULED", scheduledAt: "2026-10-11T10:00:00" }),
      match({ id: 3, status: "DRAFT", scheduledAt: "2026-10-11T12:00:00" }),
      match({ id: 4, status: "PUBLISHED", scheduledAt: "2026-10-12T10:00:00" }),
      match({ id: 5, status: "RESCHEDULED", scheduledAt: "2026-10-13T10:00:00" }),
      match({ id: 6, status: "LIVE", scheduledAt: "2026-10-10T11:45:00" }),
      match({ id: 7, status: "SCHEDULED", scheduledAt: "2026-10-10T09:00:00" }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const { summary } = analytics;

    expect(summary.totalMatches).toBe(7);
    expect(summary.draftMatches).toBe(1);
    expect(summary.publishedMatches).toBe(6);
    expect(summary.scheduledMatches).toBe(4);
    expect(summary.completedMatches).toBe(1);
    expect(summary.rescheduledMatches).toBe(1);
    expect(summary.liveMatches).toBe(1);
    expect(summary.upcomingMatches).toBe(3);
    expect(summary.delayedMatches).toBe(1);
    // Live match plus the overdue fixture plus the live match also awaiting completion.
    expect(summary.pendingResults).toBe(2);
    expect(analytics.delayedMatches).toHaveLength(1);
    expect(analytics.delayedMatches[0].matchIds).toEqual([7]);
    expect(summary.completionRate).toBe(14);
    expect(summary.publishRate).toBe(86);
  });

  it("builds stage-wise progress and blocks quarter-final publication until group results are complete", () => {
    const matches = [
      match({ id: 1, stage: "GROUP_STAGE", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-09T09:00:00", score: "2-0", winner: "Team Alpha" }),
      match({ id: 2, stage: "GROUP_STAGE", status: "SCHEDULED", scheduledAt: "2026-10-11T09:00:00" }),
      match({ id: 3, stage: "QUARTER_FINAL", status: "PUBLISHED", scheduledAt: "2026-10-12T09:00:00" }),
      match({ id: 4, stage: "SEMI_FINAL", status: "DRAFT", scheduledAt: "2026-10-13T09:00:00" }),
      match({ id: 5, stage: "FINAL", status: "DRAFT", scheduledAt: "2026-10-14T09:00:00" }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const [group, quarter, semi, final] = analytics.stages;

    expect(analytics.stages.map((stage) => stage.label)).toEqual(["Group stage", "Quarter-finals", "Semi-finals", "Finals"]);
    expect(group.progressPercent).toBe(50);
    expect(group.state).toBe("IN_PROGRESS");
    expect(quarter.prerequisiteMet).toBe(false);
    expect(quarter.publishedPrematurely).toBe(true);
    expect(quarter.publishGateMessage).toContain("Group stage (1/2 completed)");
    expect(quarter.blockingStages).toEqual([{ key: "GROUP_STAGE", label: "Group stage", completed: 1, total: 2 }]);
    expect(semi.publishGateMessage).toContain("Hold Semi-finals publication");
    expect(final.state).toBe("NOT_STARTED");
    expect(analytics.conflicts.some((conflict) => conflict.type === "STAGE_GATE" && conflict.title.includes("Quarter-finals"))).toBe(true);
  });

  it("opens the stage gate once the previous stage is complete", () => {
    const matches = [
      match({ id: 1, stage: "GROUP_STAGE", status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-09T09:00:00", score: "2-0", winner: "Team Alpha" }),
      match({ id: 2, stage: "QUARTER_FINAL", status: "PUBLISHED", scheduledAt: "2026-10-12T09:00:00" }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const quarter = analytics.stages.find((stage) => stage.key === "QUARTER_FINALS");

    expect(quarter?.prerequisiteMet).toBe(true);
    expect(quarter?.publishedPrematurely).toBe(false);
    expect(analytics.conflicts.some((conflict) => conflict.type === "STAGE_GATE")).toBe(false);
  });

  it("tracks back-to-back conflicts and team rest intervals", () => {
    const matches = [
      match({ id: 1, homeTeam: "Team Alpha", awayTeam: "Team Beta", teamAId: 1, teamBId: 2, scheduledAt: "2026-10-11T10:00:00", durationMinutes: 45, breakBetweenMatchesMinutes: 30 }),
      match({ id: 2, homeTeam: "Team Alpha", awayTeam: "Team Gamma", teamAId: 1, teamBId: 3, scheduledAt: "2026-10-11T11:00:00", durationMinutes: 45, breakBetweenMatchesMinutes: 30 }),
      match({ id: 3, homeTeam: "Team Alpha", awayTeam: "Team Delta", teamAId: 1, teamBId: 4, scheduledAt: "2026-10-11T13:00:00", durationMinutes: 45, breakBetweenMatchesMinutes: 30 }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const alpha = analytics.teamRest.teams.find((team) => team.team === "Team Alpha");

    expect(analytics.summary.backToBackMatchConflicts).toBe(1);
    expect(analytics.teamRest.overlapPairs).toBe(0);
    expect(alpha).toMatchObject({
      matches: 3,
      minRestMinutes: 15,
      violations: 1,
    });
    expect(alpha?.requiredRestMinutes).toBe(30);
    expect(analytics.conflicts.filter((conflict) => conflict.type === "BACK_TO_BACK")).toHaveLength(1);
  });

  it("detects overlapping team fixtures as critical conflicts", () => {
    const matches = [
      match({ id: 1, homeTeam: "Team Alpha", awayTeam: "Team Beta", teamAId: 1, teamBId: 2, scheduledAt: "2026-10-11T10:00:00", durationMinutes: 60 }),
      match({ id: 2, homeTeam: "Team Alpha", awayTeam: "Team Gamma", teamAId: 1, teamBId: 3, scheduledAt: "2026-10-11T10:30:00", durationMinutes: 60 }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });

    expect(analytics.teamRest.overlapPairs).toBe(1);
    expect(analytics.conflicts.some((conflict) => conflict.type === "BACK_TO_BACK" && conflict.severity === "CRITICAL")).toBe(true);
  });

  it("detects venue conflicts and reports venue utilisation", () => {
    const matches = [
      match({ id: 1, venue: "Ground A", scheduledAt: "2026-10-11T10:00:00", durationMinutes: 60, homeTeam: "A", awayTeam: "B", teamAId: 1, teamBId: 2 }),
      match({ id: 2, venue: "Ground A", scheduledAt: "2026-10-11T10:30:00", durationMinutes: 60, homeTeam: "C", awayTeam: "D", teamAId: 3, teamBId: 4 }),
      match({ id: 3, venue: "Ground B", scheduledAt: "2026-10-11T10:30:00", durationMinutes: 45, homeTeam: "E", awayTeam: "F", teamAId: 5, teamBId: 6 }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const groundA = analytics.venueUtilization.find((venue) => venue.venue === "Ground A");
    const groundB = analytics.venueUtilization.find((venue) => venue.venue === "Ground B");

    expect(analytics.summary.venueConflicts).toBe(1);
    expect(groundA).toMatchObject({ matches: 2, bookedMinutes: 120, conflicts: 1, utilizationPercent: 100 });
    expect(groundB).toMatchObject({ matches: 1, bookedMinutes: 45, conflicts: 0, utilizationPercent: 38 });
    expect(analytics.summary.venueCount).toBe(2);
    expect(analytics.conflicts.some((conflict) => conflict.type === "VENUE" && conflict.severity === "CRITICAL")).toBe(true);
  });

  it("tracks umpire availability, double-booking and unassigned matches", () => {
    const matches = [
      match({ id: 1, umpires: "Alex, Sam", scheduledAt: "2026-10-11T10:00:00", durationMinutes: 60, homeTeam: "A", awayTeam: "B", teamAId: 1, teamBId: 2 }),
      match({ id: 2, umpires: "Alex", scheduledAt: "2026-10-11T10:30:00", durationMinutes: 60, homeTeam: "C", awayTeam: "D", teamAId: 3, teamBId: 4 }),
      match({ id: 3, umpires: "", scheduledAt: "2026-10-11T13:00:00", homeTeam: "E", awayTeam: "F", teamAId: 5, teamBId: 6 }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    const availability = analytics.umpireAvailability;

    expect(availability.assignedMatches).toBe(2);
    expect(availability.unassignedMatches).toBe(1);
    expect(availability.totalAssignments).toBe(3);
    expect(availability.conflicts).toBe(1);
    expect(availability.officials.find((official) => official.name === "Alex")).toMatchObject({ assignments: 2, conflicts: 1 });
    expect(availability.officials.find((official) => official.name === "Sam")).toMatchObject({ assignments: 1, conflicts: 0 });
    expect(analytics.summary.umpireConflicts).toBe(1);
    expect(analytics.conflicts.some((conflict) => conflict.type === "UMPIRE" && conflict.title.includes("Alex"))).toBe(true);
  });

  it("reports reserve-day usage and flags overuse", () => {
    const matches = [
      match({
        id: 1,
        configId: 10,
        reserveDayMatch: true,
        reserveDaysTotal: 2,
        reserveDaysUsed: 1,
        scheduledAt: "2026-10-11T10:00:00",
      }),
      match({
        id: 2,
        configId: 10,
        reserveDayMatch: false,
        reserveDaysTotal: 2,
        reserveDaysUsed: 1,
        scheduledAt: "2026-10-11T12:00:00",
      }),
    ];

    const analytics = buildTournamentSchedulingAnalytics(matches, { now: NOW });
    expect(analytics.reserveDays).toEqual({
      configuredDays: 2,
      usedDays: 1,
      remainingDays: 1,
      reserveDayMatchCount: 1,
      utilizationPercent: 50,
      overused: false,
      unconfiguredReserveMatches: 0,
    });
    expect(analytics.summary).toMatchObject({
      configuredReserveDays: 2,
      usedReserveDays: 1,
      reserveDayMatches: 1,
    });

    const overused = buildTournamentSchedulingAnalytics(
      [match({ configId: 11, reserveDaysTotal: 1, reserveDaysUsed: 2 })],
      { now: NOW },
    );
    expect(overused.reserveDays.overused).toBe(true);
    expect(overused.conflicts.some((conflict) => conflict.type === "RESERVE_DAY" && conflict.severity === "CRITICAL")).toBe(true);
  });

  it("treats a completed match without a recorded result as pending", () => {
    const analytics = buildTournamentSchedulingAnalytics(
      [match({ id: 1, status: "COMPLETED", isCompleted: true, scheduledAt: "2026-10-09T10:00:00" })],
      { now: NOW },
    );

    expect(analytics.summary.completedMatches).toBe(1);
    expect(analytics.summary.pendingResults).toBe(1);
  });
});
