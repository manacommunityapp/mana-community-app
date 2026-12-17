import { describe, expect, it } from "vitest";
import type { AnalyticsData } from "../admin/analyticsService";
import {
  buildAnalyticsCsvContent,
  buildAnalyticsExcelWorkbook,
  buildAnalyticsExportSections,
  buildAnalyticsPdfHtml,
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
});
