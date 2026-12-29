import { describe, expect, it } from "vitest";
import type { AnalyticsData } from "../admin/analyticsService";
import {
  buildAnalyticsCsvContent,
  buildAnalyticsExcelWorkbook,
  buildAnalyticsExportSections,
  buildAnalyticsPdfHtml,
  buildPrizeDistributionRows,
  buildPrizeMatrixRows,
  buildPrizePlanSummary,
  buildTournamentPrizeTotals,
} from "./sportsAnalyticsExport";

const fixture = {
  kpis: {
    totalTournaments: 1,
    totalEvents: 2,
    liveEvents: 1,
    totalMatches: 4,
    eventPlayerEntries: 12,
    tournamentRegistrants: 8,
    paymentCollectedAmount: 2500,
    matchCompletionRate: 50,
  },
  tournamentInventory: [{ name: "Sports Fest 2K26" }],
  eventInventory: [{ name: "TT U12 Boys" }],
  registrationInventory: [{ playerName: "Alex <One>" }],
  paymentInventory: [],
  matchInventory: [],
  teamInventory: [],
  teamFormation: { rows: [], partner: { openRequests: 0 } },
  eventReadiness: { rows: [] },
  schedulingAnalytics: {
    summary: { totalMatches: 4 },
    stages: [],
    venueUtilization: [],
    conflicts: [],
  },
  tournamentProgress: {
    overview: {
      notStartedEvents: 0,
      inProgressEvents: 1,
      stageProgressSummary: "Group Stage 1/2",
      activeStageEvents: 1,
      completedEvents: 0,
    },
    rows: [
      {
        eventName: "TT U12 Boys",
        sport: "Table Tennis",
        tournament: "Sports Fest 2K26",
        eventStatusLabel: "In Progress",
        currentStageLabel: "Group Stage",
        stageProgressLabel: "Group Stage 1/2",
        registrationSummary: "12 registered",
        firstMatchAt: "2026-10-02T10:00:00",
        totalMatches: 4,
        completedMatches: 2,
        upcomingMatches: 2,
        progressPercent: 50,
      },
    ],
    stageDistribution: [{ key: "GROUP_STAGE", label: "Group stage", count: 1, percentage: 100 }],
  },
} as unknown as AnalyticsData;

describe("sportsAnalyticsExport", () => {
  it("collects every analytics dataset into report sections", () => {
    const sections = buildAnalyticsExportSections(fixture);
    const titles = sections.map((section) => section.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Summary",
        "Tournaments",
        "Registrations",
        "Team formation",
        "Event readiness",
        "Scheduling analytics",
        "Tournament progress",
        "Stage distribution",
        "Prize distribution",
        "Prize matrix by sport",
        "Prize plan summary",
        "Tournament prize totals",
      ]),
    );
    const progressSection = sections.find((section) => section.title === "Tournament progress");
    expect(progressSection?.rows[0]).toMatchObject({
      event: "TT U12 Boys",
      status: "In Progress",
      currentStage: "Group Stage",
      progressPercent: 50,
    });
  });

  it("builds CSV content with quoted, escaped values and all sections", () => {
    const csv = buildAnalyticsCsvContent(buildAnalyticsExportSections(fixture));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Registrations"');
    expect(csv).toContain('"Alex <One>"');
    expect(csv).toContain('"Tournament progress"');
    expect(csv).toContain('"Stage distribution"');
  });

  it("builds an Excel workbook with one worksheet per section", () => {
    const workbook = buildAnalyticsExcelWorkbook(buildAnalyticsExportSections(fixture), new Date("2026-12-15T10:00:00"));
    expect(workbook).toContain('<?mso-application progid="Excel.Sheet"?>');
    expect(workbook).toContain('ss:Name="Summary"');
    expect(workbook).toContain('ss:Name="Tournament progress"');
    expect(workbook).toContain('ss:Name="Prize distribution"');
    expect(workbook).toContain('ss:Name="Prize matrix by sport"');
    expect(workbook).toContain('ss:Name="Prize plan summary"');
    expect(workbook).toContain('ss:Name="Tournament prize totals"');
    expect(workbook).toContain("Alex &lt;One&gt;");
    expect(workbook).not.toContain("Alex <One>");
  });

  it("builds a printable PDF report HTML page", () => {
    const html = buildAnalyticsPdfHtml(buildAnalyticsExportSections(fixture), new Date("2026-12-15T10:00:00"));
    expect(html).toContain("Sports Analytics Report");
    expect(html).toContain("Tournament progress");
    expect(html).toContain("Print / Save as PDF");
    expect(html).toContain("Alex &lt;One&gt;");
  });

  it("plans singles, doubles, and team cups and totals them per tournament", () => {
    const prizeData = {
      ...fixture,
      eventInventory: [
        { id: 11, tournament: "LE Emperians Sports fest 2K26", name: "Badminton Singles", sport: "Badminton", formats: ["SINGLES"], status: "COMPLETED", registered: 2, requiredTeams: null },
        { id: 12, tournament: "LE Emperians Sports fest 2K26", name: "Badminton Doubles", sport: "Badminton", formats: ["DOUBLES"], status: "COMPLETED", registered: 4, requiredTeams: null },
        { id: 13, tournament: "LE Emperians Sports fest 2K26", name: "Cricket", sport: "Cricket", formats: ["TEAM"], status: "COMPLETED", registered: 22, requiredTeams: 2 },
        { id: 14, tournament: "LE Emperians Sports fest 2K26", name: "Basketball Kids", sport: "Basketball", formats: ["TEAM"], status: "REGISTRATION_OPEN", registered: 29, requiredTeams: 4 },
      ],
      matchInventory: [{ id: 131, eventId: 13, isFinal: true, isCompleted: true, winner: "Warriors", homeTeam: "Warriors", awayTeam: "Titans", status: "COMPLETED" }],
      teamInventory: [{ id: 131, eventId: 13, team: "Warriors", playerCount: 11, players: [] }],
    } as unknown as AnalyticsData;

    const rows = buildPrizeDistributionRows(prizeData);
    expect(rows.map((row) => row.totalCups)).toEqual([2, 4, 24, 16]);
    expect(rows[2]).toMatchObject({ winner: "Warriors", runnerUp: "Titans", winnerTeamTrophies: 1, runnerUpTeamTrophies: 1, winnerPlayerCups: 11, runnerUpPlayerCups: 11 });
    expect(buildPrizeMatrixRows(prizeData).map((row) => [row.sport, row.format, row.events, row.scheduledEvents, row.unscheduledEvents, row.totalCups])).toEqual([
      ["Badminton", "Doubles", 1, 0, 1, 4],
      ["Badminton", "Singles", 1, 0, 1, 2],
      ["Basketball", "TEAM", 1, 0, 1, 16],
      ["Cricket", "TEAM", 1, 1, 0, 24],
    ]);
    expect(buildPrizePlanSummary(prizeData)).toMatchObject({ eventCount: 4, sportCount: 3, scheduledEventCount: 1, unscheduledEventCount: 3, scheduledCups: 24, unscheduledCups: 22, teamTrophies: 4, teamPlayerCups: 36, totalCups: 46 });
    expect(buildTournamentPrizeTotals(prizeData)).toEqual([{
      tournament: "LE Emperians Sports fest 2K26",
      sportsEvents: 4,
      plannedCups: 46,
      eventsNeedingRoster: 0,
      eventList: "Badminton Singles; Badminton Doubles; Cricket; Basketball Kids",
    }]);
  });
});
