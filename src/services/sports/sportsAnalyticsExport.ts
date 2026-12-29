import type { AnalyticsData, SportsAnalyticsEventRow } from "../admin/analyticsService";
import { escapeHtml } from "../../utils/sanitize";
import { wirePrintWindow } from "../../utils/printWindow";

export interface AnalyticsExportSection {
  title: string;
  rows: Array<Record<string, unknown>>;
}

export type AnalyticsExportFormat = "csv" | "xls" | "pdf" | "image";

export interface PrizeDistributionRow {
  tournament: string;
  event: string;
  sport: string;
  format: string;
  eventStatus: string;
  scheduleStatus: "Scheduled / completed" | "Unscheduled";
  winner: string;
  runnerUp: string;
  winnerTeamTrophies: number;
  runnerUpTeamTrophies: number;
  winnerPlayerCups: number | "TBD";
  runnerUpPlayerCups: number | "TBD";
  totalCups: number | "TBD";
  estimateStatus: string;
  rule: string;
}

export interface PrizeMatrixRow {
  sport: string;
  format: string;
  events: number;
  scheduledEvents: number;
  unscheduledEvents: number;
  categoriesAndEvents: string;
  winnerCups: number;
  runnerUpCups: number;
  teamTrophies: number;
  playerCups: number;
  totalCups: number;
  estimatedTeamEvents: number;
}

export interface PrizePlanSummary {
  eventCount: number;
  sportCount: number;
  scheduledEventCount: number;
  unscheduledEventCount: number;
  scheduledCups: number;
  unscheduledCups: number;
  winnerCups: number;
  runnerUpCups: number;
  singlesAndDoublesCups: number;
  teamTrophies: number;
  teamPlayerCups: number;
  totalCups: number;
  estimatedTeamEvents: number;
}

export interface TournamentPrizeTotalsRow {
  tournament: string;
  sportsEvents: number;
  plannedCups: number;
  eventsNeedingRoster: number;
  eventList: string;
}

function normalizedName(value?: string | null): string {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function buildPrizeDistributionRows(data: AnalyticsData): PrizeDistributionRow[] {
  return data.eventInventory.map((event) => {
    const formatText = [...(event.formats || []), event.name].join(" ").toLowerCase();
    const individualSport = /\b(chess|carrom|athletics|running|marathon|race|swimming|archery|shooting|boxing|wrestling|table tennis|badminton|tennis|squash|pickleball)\b/i.test(event.sport);
    const isDoubles = /\bdoubles?\b/.test(formatText);
    const isSingles = !isDoubles && (/\bsingles?\b/.test(formatText) || individualSport);
    const finals = data.matchInventory.filter((match) => Number(match.eventId) === Number(event.id) && match.isFinal && match.isCompleted);
    const final = finals.find((match) => match.winner && match.winner.toLowerCase() !== "draw") || finals[0];
    const winner = final?.winner || "";
    const runnerUp = final && winner
      ? normalizedName(winner) === normalizedName(final.homeTeam) ? final.awayTeam
        : normalizedName(winner) === normalizedName(final.awayTeam) ? final.homeTeam : ""
      : "";
    const finalRecorded = Boolean(final && winner);
    const hasScheduledFixtures = data.matchInventory.some((match) => Number(match.eventId) === Number(event.id)
      && (Boolean(String(match.scheduledAt || "").trim()) || match.isCompleted || ["SCHEDULED", "LIVE", "IN_PROGRESS"].includes(String(match.status || "").toUpperCase())));

    if (isDoubles) {
      return {
        tournament: event.tournament, event: event.name, sport: event.sport, format: "Doubles",
        eventStatus: event.status, scheduleStatus: hasScheduledFixtures ? "Scheduled / completed" : "Unscheduled", winner: winner || "Pending", runnerUp: runnerUp || "Pending",
        winnerTeamTrophies: 0, runnerUpTeamTrophies: 0, winnerPlayerCups: 2, runnerUpPlayerCups: 2, totalCups: 4,
        estimateStatus: finalRecorded ? "Final recorded" : "Planned from event format",
        rule: "2 winner cups + 2 runner-up cups",
      };
    }
    if (isSingles) {
      return {
        tournament: event.tournament, event: event.name, sport: event.sport, format: "Singles",
        eventStatus: event.status, scheduleStatus: hasScheduledFixtures ? "Scheduled / completed" : "Unscheduled", winner: winner || "Pending", runnerUp: runnerUp || "Pending",
        winnerTeamTrophies: 0, runnerUpTeamTrophies: 0, winnerPlayerCups: 1, runnerUpPlayerCups: 1, totalCups: 2,
        estimateStatus: finalRecorded ? "Final recorded" : "Planned from event format",
        rule: "1 winner cup + 1 runner-up cup",
      };
    }

    const eventTeams = data.teamInventory.filter((team) => Number(team.eventId) === Number(event.id));
    const winnerTeam = eventTeams.find((team) => normalizedName(team.team) === normalizedName(winner));
    const runnerUpTeam = eventTeams.find((team) => normalizedName(team.team) === normalizedName(runnerUp));
    const rosterCount = (team: typeof winnerTeam) => team ? Math.max(0, Number(team.playerCount ?? team.players?.length ?? 0)) : 0;
    const largestRosters = eventTeams.map(rosterCount).filter((count) => count > 0).sort((left, right) => right - left);
    const registrationEstimate = event.requiredTeams && event.registered
      ? Math.max(1, Math.round(event.registered / Math.max(1, Number(event.requiredTeams))))
      : 0;
    const exactWinnerRoster = rosterCount(winnerTeam);
    const exactRunnerUpRoster = rosterCount(runnerUpTeam);
    const winnerPlayers = exactWinnerRoster || (!finalRecorded ? largestRosters[0] || registrationEstimate : registrationEstimate);
    const runnerUpPlayers = exactRunnerUpRoster || (!finalRecorded ? largestRosters[1] || registrationEstimate : registrationEstimate);
    const hasBothRosters = winnerPlayers > 0 && runnerUpPlayers > 0;
    const totalCups: number | "TBD" = hasBothRosters ? 2 + winnerPlayers + runnerUpPlayers : "TBD";
    const estimateStatus = finalRecorded
      ? exactWinnerRoster && exactRunnerUpRoster ? "Both finalist rosters available"
        : hasBothRosters ? "One or both finalist rosters estimated" : "Finalist rosters needed"
      : hasBothRosters ? eventTeams.length >= 2 ? "Estimated from team rosters" : "Estimated from registrations / teams"
        : "Team rosters needed";
    return {
      tournament: event.tournament, event: event.name, sport: event.sport,
      format: event.formats?.join(", ") || "Team event",
      eventStatus: event.status, scheduleStatus: hasScheduledFixtures ? "Scheduled / completed" : "Unscheduled", winner: winner || "Pending", runnerUp: runnerUp || "Pending",
      winnerTeamTrophies: 1, runnerUpTeamTrophies: 1,
      winnerPlayerCups: winnerPlayers || "TBD", runnerUpPlayerCups: runnerUpPlayers || "TBD",
      totalCups, estimateStatus,
      rule: "1 winner team cup + 1 runner-up team cup + 1 player cup per player on each team",
    };
  });
}

export function buildPrizeMatrixRows(data: AnalyticsData): PrizeMatrixRow[] {
  const grouped = new Map<string, PrizeDistributionRow[]>();
  for (const row of buildPrizeDistributionRows(data)) {
    const key = `${row.sport}::${row.format}`;
    const rows = grouped.get(key) || [];
    rows.push(row);
    grouped.set(key, rows);
  }
  return [...grouped.values()].map((rows) => {
    const first = rows[0];
    const teamRows = rows.filter((row) => row.format !== "Singles" && row.format !== "Doubles");
    const teamTrophies = teamRows.reduce((sum, row) => sum + row.winnerTeamTrophies + row.runnerUpTeamTrophies, 0);
    const playerCups = teamRows.reduce((sum, row) => sum
      + (typeof row.winnerPlayerCups === "number" ? row.winnerPlayerCups : 0)
      + (typeof row.runnerUpPlayerCups === "number" ? row.runnerUpPlayerCups : 0), 0);
    return {
      sport: first.sport,
      format: first.format,
      events: rows.length,
      scheduledEvents: rows.filter((row) => row.scheduleStatus === "Scheduled / completed").length,
      unscheduledEvents: rows.filter((row) => row.scheduleStatus === "Unscheduled").length,
      categoriesAndEvents: rows.map((row) => `${row.tournament}: ${row.event}${row.scheduleStatus === "Unscheduled" ? " (unscheduled)" : ""}`).join("; "),
      winnerCups: rows.reduce((sum, row) => sum + row.winnerTeamTrophies + (typeof row.winnerPlayerCups === "number" ? row.winnerPlayerCups : 0), 0),
      runnerUpCups: rows.reduce((sum, row) => sum + row.runnerUpTeamTrophies + (typeof row.runnerUpPlayerCups === "number" ? row.runnerUpPlayerCups : 0), 0),
      teamTrophies,
      playerCups,
      totalCups: rows.reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0),
      estimatedTeamEvents: teamRows.filter((row) => row.estimateStatus.includes("estimated") || row.estimateStatus.includes("Estimated")).length,
    };
  }).sort((left, right) => left.sport.localeCompare(right.sport) || left.format.localeCompare(right.format));
}

export function buildPrizePlanSummary(data: AnalyticsData): PrizePlanSummary {
  const rows = buildPrizeDistributionRows(data);
  const matrix = buildPrizeMatrixRows(data);
  const teamRows = rows.filter((row) => row.format !== "Singles" && row.format !== "Doubles");
  const teamTrophies = teamRows.reduce((sum, row) => sum + row.winnerTeamTrophies + row.runnerUpTeamTrophies, 0);
  const teamPlayerCups = teamRows.reduce((sum, row) => sum
    + (typeof row.winnerPlayerCups === "number" ? row.winnerPlayerCups : 0)
    + (typeof row.runnerUpPlayerCups === "number" ? row.runnerUpPlayerCups : 0), 0);
  const singlesAndDoublesCups = rows.filter((row) => row.format === "Singles" || row.format === "Doubles")
    .reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0);
  const scheduledCups = rows.filter((row) => row.scheduleStatus === "Scheduled / completed")
    .reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0);
  const unscheduledCups = rows.filter((row) => row.scheduleStatus === "Unscheduled")
    .reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0);
  return {
    eventCount: rows.length,
    sportCount: new Set(rows.map((row) => row.sport)).size,
    scheduledEventCount: rows.filter((row) => row.scheduleStatus === "Scheduled / completed").length,
    unscheduledEventCount: rows.filter((row) => row.scheduleStatus === "Unscheduled").length,
    scheduledCups,
    unscheduledCups,
    winnerCups: rows.reduce((sum, row) => sum + row.winnerTeamTrophies + (typeof row.winnerPlayerCups === "number" ? row.winnerPlayerCups : 0), 0),
    runnerUpCups: rows.reduce((sum, row) => sum + row.runnerUpTeamTrophies + (typeof row.runnerUpPlayerCups === "number" ? row.runnerUpPlayerCups : 0), 0),
    singlesAndDoublesCups,
    teamTrophies,
    teamPlayerCups,
    totalCups: singlesAndDoublesCups + teamRows.reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0),
    estimatedTeamEvents: teamRows.filter((row) => row.estimateStatus.includes("estimated") || row.estimateStatus.includes("Estimated")).length,
  };
}

export function buildTournamentPrizeTotals(data: AnalyticsData): TournamentPrizeTotalsRow[] {
  const grouped = new Map<string, PrizeDistributionRow[]>();
  for (const row of buildPrizeDistributionRows(data)) {
    const rows = grouped.get(row.tournament) || [];
    rows.push(row);
    grouped.set(row.tournament, rows);
  }
  return [...grouped.entries()].map(([tournament, rows]) => ({
    tournament,
    sportsEvents: rows.length,
    plannedCups: rows.reduce((sum, row) => sum + (typeof row.totalCups === "number" ? row.totalCups : 0), 0),
    eventsNeedingRoster: rows.filter((row) => row.totalCups === "TBD").length,
    eventList: rows.map((row) => row.event).join("; "),
  })).sort((left, right) => left.tournament.localeCompare(right.tournament));
}

const formatCellText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(formatCellText).filter(Boolean).join("; ");
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
};

const csvQuote = (value: unknown) => `"${formatCellText(value).replace(/"/g, '""')}"`;

const dateStamp = (date: Date) => date.toISOString().slice(0, 10);

const formatReportDate = (date: Date) =>
  date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatReportShortDate = (raw?: string | null) => {
  if (!raw) return "-";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
};

const formatReportCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

function columnsForRows(rows: Array<Record<string, unknown>>): string[] {
  return Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
}

/**
 * All analytics datasets in the same order used by the downloadable report.
 * Keeping this pure makes CSV/Excel/PDF/image exports share one source of truth.
 */
export function buildAnalyticsExportSections(data: AnalyticsData): AnalyticsExportSection[] {
  const pendingMatches = data.matchInventory.filter((match) => {
    const status = String(match.status || "").trim().toUpperCase();
    return !match.isCompleted && !["LIVE", "IN_PROGRESS", "CANCELLED", "CANCELED", "WALKOVER", "WALK_OVER", "FORFEIT", "BYE"].includes(status);
  });
  const unscheduledMatches = pendingMatches.filter((match) =>
    !String(match.scheduledAt || "").trim() || /unscheduled|not scheduled/i.test(match.status || ""),
  );
  const eventWinners = data.matchInventory
    .filter((match) => match.isFinal && match.isCompleted && match.winner && match.winner.toLowerCase() !== "draw")
    .map((match) => ({
      tournament: match.tournament,
      event: match.event,
      sport: match.sport,
      stage: match.stage,
      champion: match.winner,
      runnerUp: match.winner.toLowerCase() === match.homeTeam.toLowerCase() ? match.awayTeam
        : match.winner.toLowerCase() === match.awayTeam.toLowerCase() ? match.homeTeam : "",
      score: match.score,
      completedAt: match.completedAt || match.scheduledAt,
      status: match.status,
    }));
  return [
    { title: "Summary", rows: Object.entries(data.kpis).map(([metric, value]) => ({ metric, value })) },
    { title: "Tournaments", rows: data.tournamentInventory.map((row) => ({ ...row })) },
    { title: "Events", rows: data.eventInventory.map((row) => ({ ...row })) },
    { title: "All event statuses", rows: data.eventInventory.map((row) => ({
      tournament: row.tournament,
      event: row.name,
      sport: row.sport,
      status: row.status,
      startDate: row.date,
      endDate: row.dateEnd,
      venue: row.venue,
      registered: row.registered,
      confirmed: row.confirmed,
      pendingRegistrations: row.pending,
    })) },
    { title: "Registrations", rows: data.registrationInventory.map((row) => ({ ...row })) },
    { title: "Tournament payments", rows: data.paymentInventory.map((row) => ({ ...row })) },
    { title: "Matches", rows: data.matchInventory.map((row) => ({ ...row })) },
    { title: "Pending matches", rows: pendingMatches.map((row) => ({ ...row })) },
    { title: "Unscheduled matches", rows: unscheduledMatches.map((row) => ({ ...row })) },
    { title: "Winners and runners-up", rows: eventWinners },
    { title: "Prize distribution", rows: buildPrizeDistributionRows(data).map((row) => ({ ...row })) },
    { title: "Prize matrix by sport", rows: buildPrizeMatrixRows(data).map((row) => ({ ...row })) },
    { title: "Prize plan summary", rows: [{ ...buildPrizePlanSummary(data) }] },
    { title: "Tournament prize totals", rows: buildTournamentPrizeTotals(data).map((row) => ({ ...row })) },
    { title: "Teams and squads", rows: data.teamInventory.map((row) => ({ ...row })) },
    { title: "Team formation", rows: data.teamFormation.rows.map((row) => ({ ...row })) },
    { title: "Partner matching", rows: [{ ...data.teamFormation.partner }] },
    {
      title: "Event readiness",
      rows: data.eventReadiness.rows.map((row) => ({
        event: row.eventName,
        sport: row.sport,
        status: row.statusLabel,
        progressPercent: row.registrationProgress,
        passedChecks: row.passedCheckCount,
        failedChecks: row.failedCheckCount,
        blockers: row.blockerLabels.join("; "),
        checks: row.checks.map((check) => `${check.label}: ${check.status} (${check.detail})`).join(" | "),
      })),
    },
    { title: "Scheduling analytics", rows: [{ ...data.schedulingAnalytics.summary }] },
    { title: "Stage-wise scheduling", rows: data.schedulingAnalytics.stages.map((row) => ({ ...row })) },
    { title: "Venue utilization", rows: data.schedulingAnalytics.venueUtilization.map((row) => ({ ...row })) },
    { title: "Scheduling conflicts", rows: data.schedulingAnalytics.conflicts.map((row) => ({ ...row })) },
    {
      title: "Tournament progress",
      rows: data.tournamentProgress.rows.map((row) => ({
        event: row.eventName,
        sport: row.sport,
        tournament: row.tournament,
        status: row.eventStatusLabel,
        currentStage: row.currentStageLabel,
        stageProgress: row.stageProgressLabel,
        registrations: row.registrationSummary,
        firstMatch: row.firstMatchAt,
        totalMatches: row.totalMatches,
        completedMatches: row.completedMatches,
        upcomingMatches: row.upcomingMatches,
        progressPercent: row.progressPercent,
      })),
    },
    {
      title: "Stage distribution",
      rows: data.tournamentProgress.stageDistribution.map((row) => ({
        stage: row.label,
        count: row.count,
        percentage: row.percentage,
      })),
    },
  ];
}

export function buildAnalyticsCsvContent(sections: AnalyticsExportSection[]): string {
  const lines: string[] = [];
  for (const section of sections) {
    lines.push(csvQuote(section.title));
    if (!section.rows.length) {
      lines.push(csvQuote("No records"));
      lines.push("");
      continue;
    }
    const columns = columnsForRows(section.rows);
    lines.push(columns.map(csvQuote).join(","));
    for (const row of section.rows) {
      lines.push(columns.map((column) => csvQuote(row[column])).join(","));
    }
    lines.push("");
  }
  return "\uFEFF" + lines.join("\r\n");
}

function sanitizeSheetName(title: string, usedNames: Set<string>): string {
  const base = title.replace(/[\\/:*?"<>|[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "Sheet";
  let candidate = base;
  let suffix = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const tail = ` (${suffix++})`;
    candidate = `${base.slice(0, 31 - tail.length)}${tail}`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function excelCell(value: unknown, styleId = "Cell"): string {
  const text = formatCellText(value);
  const isNumber = typeof value === "number" && Number.isFinite(value);
  return `<Cell ss:StyleID="${styleId}"><Data ss:Type="${isNumber ? "Number" : "String"}">${escapeHtml(text)}</Data></Cell>`;
}

/** Excel 2003 XML workbook with one worksheet per analytics dataset. */
export function buildAnalyticsExcelWorkbook(sections: AnalyticsExportSection[], generatedAt = new Date()): string {
  const usedNames = new Set<string>();
  const generatedLabel = `Generated: ${formatReportDate(generatedAt)}`;
  const worksheets = sections.map((section) => {
    const sheetName = sanitizeSheetName(section.title, usedNames);
    const columns = section.rows.length ? columnsForRows(section.rows) : ["Data"];
    const rows = section.rows.length ? section.rows : [{ Data: "No records" }];
    const headerCells = columns.map((column) => excelCell(column, "Header")).join("");
    const bodyRows = rows
      .map((row) => `<Row>${columns.map((column) => excelCell(row[column])).join("")}</Row>`)
      .join("");
    const columnCount = Math.max(1, columns.length);
    return `<Worksheet ss:Name="${escapeHtml(sheetName)}"><Table ss:ExpandedColumnCount="${columnCount}" ss:ExpandedRowCount="${rows.length + 4}" x:FullColumns="1" x:FullRows="1">
<Row>${excelCell(section.title, "Title")}</Row>
<Row>${excelCell(generatedLabel)}</Row>
<Row/>
<Row>${headerCells}</Row>
${bodyRows}
</Table><WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><DisplayGridlines/></WorksheetOptions></Worksheet>`;
  }).join("\n");

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
<Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Top"/><Font ss:FontName="Calibri" ss:Size="11"/></Style>
<Style ss:ID="Title"><Font ss:Bold="1" ss:Size="13" ss:Color="#1E293B"/></Style>
<Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#4F46E5" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
<Style ss:ID="Cell"><Alignment ss:Vertical="Top" ss:WrapText="1"/></Style>
</Styles>
${worksheets}
</Workbook>`;
}

export function buildAnalyticsPdfHtml(sections: AnalyticsExportSection[], generatedAt = new Date(), reportTitle = "Sports Analytics Report"): string {
  const generatedLabel = formatReportDate(generatedAt);
  const sectionsHtml = sections.map((section) => {
    const columns = section.rows.length ? columnsForRows(section.rows) : [];
    const headerHtml = columns.length
      ? `<thead><tr>${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr></thead>`
      : "";
    const bodyHtml = section.rows.length
      ? section.rows
          .map((row) => `<tr>${columns.map((column) => `<td>${escapeHtml(formatCellText(row[column]))}</td>`).join("")}</tr>`)
          .join("")
      : `<tr><td class="empty">No records</td></tr>`;
    return `<section class="report-section"><h2>${escapeHtml(section.title)}</h2><table>${headerHtml}<tbody>${bodyHtml}</tbody></table></section>`;
  }).join("\n");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(reportTitle)} - ${escapeHtml(generatedLabel)}</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 20px; color: #0f172a; font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #ffffff; }
  .report-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; padding-bottom: 12px; margin-bottom: 18px; border-bottom: 3px solid #4f46e5; }
  .report-header h1 { margin: 0; font-size: 22px; color: #1e1b4b; letter-spacing: -0.02em; }
  .report-header p { margin: 4px 0 0; font-size: 11px; color: #64748b; }
  .report-meta { text-align: right; font-size: 10px; color: #64748b; white-space: nowrap; }
  .report-section { margin-bottom: 16px; break-inside: avoid; }
  .report-section h2 { margin: 0 0 6px; font-size: 12px; color: #312e81; text-transform: uppercase; letter-spacing: 0.05em; }
  table { width: 100%; border-collapse: collapse; font-size: 9px; table-layout: auto; }
  thead { display: table-header-group; }
  th { text-align: left; padding: 6px 7px; background: #4f46e5; color: #ffffff; font-weight: 700; font-size: 8px; text-transform: uppercase; letter-spacing: 0.04em; border: 1px solid #4338ca; }
  td { padding: 5px 7px; border: 1px solid #e2e8f0; vertical-align: top; word-break: break-word; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  td.empty { text-align: center; color: #64748b; padding: 14px; }
  .report-footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 9px; color: #94a3b8; }
  .no-print { text-align: right; margin-bottom: 12px; }
  .no-print button { padding: 7px 14px; border: none; border-radius: 8px; background: #4f46e5; color: #ffffff; font-weight: 700; font-size: 11px; cursor: pointer; }
  @media print { body { padding: 0; } .no-print { display: none; } }
</style>
</head>
<body>
  <div class="no-print"><button type="button" data-print>Print / Save as PDF</button></div>
  <div class="report-header">
    <div>
      <h1>${escapeHtml(reportTitle)}</h1>
      <p>Prize procurement totals and event-by-event award distribution</p>
    </div>
    <div class="report-meta">Generated<br /><strong>${escapeHtml(generatedLabel)}</strong></div>
  </div>
  ${sectionsHtml}
  <div class="report-footer"><span>Mana Community - Sports Analytics</span><span>Generated ${escapeHtml(generatedLabel)}</span></div>
</body>
</html>`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAnalyticsToCsv(data: AnalyticsData, generatedAt = new Date()): void {
  const sections = buildAnalyticsExportSections(data);
  const blob = new Blob([buildAnalyticsCsvContent(sections)], { type: "text/csv;charset=utf-8" });
  triggerBlobDownload(blob, `sports_analytics_${dateStamp(generatedAt)}.csv`);
}

export function exportAllEventsToCsv(events: SportsAnalyticsEventRow[], generatedAt = new Date()): void {
  const rows = events.map((row) => ({
    tournament: row.tournament,
    event: row.name,
    sport: row.sport,
    gender: row.gender,
    status: row.status,
    startDate: row.date,
    endDate: row.dateEnd,
    venue: row.venue,
    registered: row.registered,
    confirmed: row.confirmed,
    pendingRegistrations: row.pending,
  }));
  const blob = new Blob([buildAnalyticsCsvContent([{ title: "All events", rows }])], { type: "text/csv;charset=utf-8" });
  triggerBlobDownload(blob, `sports_all_events_${dateStamp(generatedAt)}.csv`);
}

export function exportAnalyticsSectionToCsv(data: AnalyticsData, title: string, generatedAt = new Date()): void {
  const section = buildAnalyticsExportSections(data).find((item) => item.title === title);
  if (!section) throw new Error(`The ${title} export is not available.`);
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const blob = new Blob([buildAnalyticsCsvContent([section])], { type: "text/csv;charset=utf-8" });
  triggerBlobDownload(blob, `sports_${safeName}_${dateStamp(generatedAt)}.csv`);
}

export function exportAnalyticsToExcel(data: AnalyticsData, generatedAt = new Date()): void {
  const sections = buildAnalyticsExportSections(data);
  const blob = new Blob([buildAnalyticsExcelWorkbook(sections, generatedAt)], { type: "application/vnd.ms-excel;charset=utf-8" });
  triggerBlobDownload(blob, `sports_analytics_${dateStamp(generatedAt)}.xls`);
}

export function exportPrizeProcurementPlanToExcel(data: AnalyticsData, generatedAt = new Date()): void {
  const includedTitles = new Set(["Prize plan summary", "Prize matrix by sport", "Prize distribution", "Tournament prize totals"]);
  const sections = buildAnalyticsExportSections(data).filter((section) => includedTitles.has(section.title));
  const blob = new Blob([buildAnalyticsExcelWorkbook(sections, generatedAt)], { type: "application/vnd.ms-excel;charset=utf-8" });
  triggerBlobDownload(blob, `sports_prize_procurement_plan_${dateStamp(generatedAt)}.xls`);
}

export function exportPrizeProcurementPlanToPdf(data: AnalyticsData, generatedAt = new Date()): void {
  const includedTitles = new Set(["Prize plan summary", "Prize matrix by sport", "Prize distribution", "Tournament prize totals"]);
  const sections = buildAnalyticsExportSections(data).filter((section) => includedTitles.has(section.title));
  const popup = window.open("", "_blank", "width=1200,height=820");
  if (!popup) throw new Error("Please allow popups to export the prize plan PDF.");
  popup.document.open();
  popup.document.write(buildAnalyticsPdfHtml(sections, generatedAt, "Sports Prize Procurement Plan"));
  popup.document.close();
  wirePrintWindow(popup, { autoPrintAfterMs: 350 });
}

export function exportPrizeProcurementPlanToImage(data: AnalyticsData, generatedAt = new Date()): void {
  const rows = buildPrizeMatrixRows(data);
  const summary = buildPrizePlanSummary(data);
  const width = 1600;
  const padding = 48;
  const rowHeight = 42;
  const headerHeight = 168;
  const summaryHeight = 128;
  const tableTop = headerHeight + summaryHeight + 38;
  const height = tableTop + 46 + Math.max(rows.length, 1) * rowHeight + 64;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export is not supported in this browser.");
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, width, height);
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  gradient.addColorStop(0, "#2563eb");
  gradient.addColorStop(1, "#7c3aed");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, headerHeight);
  drawCanvasText(ctx, "SPORTS PRIZE DISTRIBUTION PLAN", padding, 48, "800 30px 'Segoe UI', Arial, sans-serif", "#ffffff");
  drawCanvasText(ctx, `${summary.eventCount} events · ${summary.sportCount} sports · ${summary.totalCups} planned cups`, padding, 92, "600 18px 'Segoe UI', Arial, sans-serif", "#e0e7ff");
  drawCanvasText(ctx, `Generated ${formatReportDate(generatedAt)}`, width - padding, 138, "500 13px 'Segoe UI', Arial, sans-serif", "#ffffff", "right");
  const cards = [["EVENTS", summary.eventCount], ["WINNER CUPS", summary.winnerCups], ["RUNNER-UP CUPS", summary.runnerUpCups], ["TOTAL CUPS", summary.totalCups]] as const;
  const cardGap = 14;
  const cardWidth = (width - padding * 2 - cardGap * 3) / 4;
  cards.forEach(([label, value], index) => {
    const x = padding + index * (cardWidth + cardGap);
    roundedRectPath(ctx, x, headerHeight + 20, cardWidth, 88, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    drawCanvasText(ctx, label, x + 16, headerHeight + 44, "700 12px 'Segoe UI', Arial, sans-serif", "#64748b");
    drawCanvasText(ctx, value, x + 16, headerHeight + 78, "800 26px 'Segoe UI', Arial, sans-serif", "#1e293b");
  });
  const columns = ["SPORT / EVENT", "FORMAT", "EVENTS", "SCHEDULED", "UNSCHEDULED", "WINNER", "RUNNER-UP", "TOTAL CUPS"];
  const widths = [390, 170, 110, 140, 150, 150, 150, 150];
  let x = padding;
  columns.forEach((label, i) => {
    ctx.fillStyle = "#312e81";
    ctx.fillRect(x, tableTop, widths[i], 42);
    drawCanvasText(ctx, label, x + 10, tableTop + 21, "700 11px 'Segoe UI', Arial, sans-serif", "#ffffff", "left", widths[i] - 18);
    x += widths[i];
  });
  rows.forEach((row, index) => {
    const y = tableTop + 42 + index * rowHeight;
    ctx.fillStyle = index % 2 ? "#eef2ff" : "#ffffff";
    ctx.fillRect(padding, y, width - padding * 2, rowHeight);
    const values = [row.sport, row.format, row.events, row.scheduledEvents, row.unscheduledEvents, row.winnerCups, row.runnerUpCups, row.totalCups];
    let cellX = padding;
    values.forEach((value, column) => {
      drawCanvasText(ctx, value, cellX + 10, y + rowHeight / 2, "600 13px 'Segoe UI', Arial, sans-serif", column === 7 ? "#b45309" : "#334155", "left", widths[column] - 18);
      cellX += widths[column];
    });
  });
  canvas.toBlob((blob) => {
    if (!blob) throw new Error("Could not create the prize plan image.");
    triggerBlobDownload(blob, `sports_prize_distribution_${dateStamp(generatedAt)}.png`);
  }, "image/png");
}

export function exportAnalyticsToPdf(data: AnalyticsData, generatedAt = new Date()): void {
  const sections = buildAnalyticsExportSections(data);
  const popup = window.open("", "_blank", "width=1200,height=820");
  if (!popup) {
    throw new Error("Please allow popups to export the PDF report.");
  }
  popup.document.open();
  popup.document.write(buildAnalyticsPdfHtml(sections, generatedAt));
  popup.document.close();
  wirePrintWindow(popup, { autoPrintAfterMs: 350 });
}

const IMAGE_WIDTH = 1600;
const IMAGE_PADDING = 48;
const STAGE_COLORS: Record<string, string> = {
  NOT_STARTED: "#94a3b8",
  GROUP_STAGE: "#0ea5e9",
  ROUND_OF_16: "#06b6d4",
  QUARTER_FINAL: "#6366f1",
  SEMI_FINAL: "#8b5cf6",
  FINAL: "#f59e0b",
  COMPLETED: "#10b981",
  STAGE_UNAVAILABLE: "#fb7185",
};

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
) {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function truncateCanvasText(ctx: CanvasRenderingContext2D, value: unknown, maxWidth: number): string {
  const text = formatCellText(value);
  if (!text || ctx.measureText(text).width <= maxWidth) return text;
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (ctx.measureText(`${text.slice(0, mid)}...`).width <= maxWidth) low = mid;
    else high = mid - 1;
  }
  return `${text.slice(0, Math.max(0, low)).trimEnd()}...`;
}

function drawCanvasText(
  ctx: CanvasRenderingContext2D,
  value: unknown,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = "left",
  maxWidth?: number,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  const text = maxWidth ? truncateCanvasText(ctx, value, maxWidth) : formatCellText(value);
  ctx.fillText(text, x, y);
}

/**
 * Export a clean, self-contained summary snapshot as a PNG image.
 * This uses the Canvas API directly so it works offline without extra dependencies.
 */
export function exportAnalyticsToImage(data: AnalyticsData, generatedAt = new Date()): void {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export is not supported in this browser.");

  const contentWidth = IMAGE_WIDTH - IMAGE_PADDING * 2;
  const generatedLabel = formatReportDate(generatedAt);
  const eventRows = data.tournamentProgress.rows.slice(0, 18);
  const totalEventsInReport = data.tournamentProgress.rows.length;
  const kpiCards = [
    { label: "Total Tournaments", value: data.kpis.totalTournaments, color: "#d97706" },
    { label: "Total Sport Events", value: data.kpis.totalEvents, color: "#4f46e5" },
    { label: "Live Matches", value: data.kpis.liveEvents, color: "#e11d48" },
    { label: "Total Matches", value: data.kpis.totalMatches, color: "#0284c7" },
    { label: "Registered Event Players", value: data.kpis.eventPlayerEntries, color: "#7c3aed" },
    { label: "Registered Tournament Users", value: data.kpis.tournamentRegistrants, color: "#9333ea" },
    { label: "Payment Collected", value: formatReportCurrency(data.kpis.paymentCollectedAmount), color: "#059669" },
    { label: "Match Completion", value: `${data.kpis.matchCompletionRate}%`, color: "#0891b2" },
  ];

  const headerHeight = 104;
  const kpiTop = headerHeight + 28;
  const kpiCardHeight = 82;
  const kpiGap = 12;
  const kpiBottom = kpiTop + kpiCardHeight * 2 + kpiGap;
  const progressTop = kpiBottom + 24;
  const progressCardTop = progressTop + 42;
  const progressCardHeight = 76;
  const progressBottom = progressCardTop + progressCardHeight;
  const stageTop = progressBottom + 24;
  const stageCardTop = stageTop + 38;
  const stageCardHeight = 64;
  const stageBottom = stageCardTop + stageCardHeight;
  const tableTop = stageBottom + 24;
  const tableTitleHeight = 32;
  const tableHeaderHeight = 34;
  const rowHeight = 48;
  const tableRowsHeight = Math.max(1, eventRows.length) * rowHeight;
  const tableBottom = tableTop + tableTitleHeight + tableHeaderHeight + tableRowsHeight;
  const partialNoteHeight = eventRows.length < totalEventsInReport ? 30 : 0;
  const footerTop = tableBottom + partialNoteHeight + 20;
  const totalHeight = footerTop + 38;

  canvas.width = IMAGE_WIDTH;
  canvas.height = totalHeight;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, IMAGE_WIDTH, totalHeight);

  const headerGradient = ctx.createLinearGradient(0, 0, IMAGE_WIDTH, headerHeight);
  headerGradient.addColorStop(0, "#4338ca");
  headerGradient.addColorStop(1, "#7c3aed");
  ctx.fillStyle = headerGradient;
  ctx.fillRect(0, 0, IMAGE_WIDTH, headerHeight);

  drawCanvasText(ctx, "Sports Analytics", IMAGE_PADDING, 38, "800 32px 'Segoe UI', Roboto, Arial, sans-serif", "#ffffff");
  drawCanvasText(
    ctx,
    "Community sports activity, event operations, registrations and fixtures",
    IMAGE_PADDING,
    72,
    "500 14px 'Segoe UI', Roboto, Arial, sans-serif",
    "rgba(255,255,255,0.86)",
  );
  drawCanvasText(
    ctx,
    `Generated ${generatedLabel}`,
    IMAGE_WIDTH - IMAGE_PADDING,
    42,
    "600 13px 'Segoe UI', Roboto, Arial, sans-serif",
    "rgba(255,255,255,0.9)",
    "right",
  );

  const kpiGapBetween = 12;
  const kpiCardWidth = (contentWidth - kpiGapBetween * 3) / 4;
  kpiCards.forEach((card, index) => {
    const column = index % 4;
    const row = Math.floor(index / 4);
    const x = IMAGE_PADDING + column * (kpiCardWidth + kpiGapBetween);
    const y = kpiTop + row * (kpiCardHeight + kpiGap);
    fillRoundedRect(ctx, x, y, kpiCardWidth, kpiCardHeight, 16, "#f8fafc", "#e2e8f0");
    ctx.beginPath();
    ctx.arc(x + kpiCardWidth - 22, y + 24, 5, 0, Math.PI * 2);
    ctx.fillStyle = card.color;
    ctx.fill();
    drawCanvasText(ctx, card.label.toUpperCase(), x + 18, y + 26, "700 11px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", kpiCardWidth - 60);
    drawCanvasText(ctx, card.value, x + 18, y + 55, "800 26px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a", "left", kpiCardWidth - 36);
  });

  drawCanvasText(ctx, "Tournament Progress & Event Tracking", IMAGE_PADDING, progressTop + 16, "800 18px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a");
  const overview = data.tournamentProgress.overview;
  const progressCards = [
    { label: "Not Started", value: overview.notStartedEvents, hint: "Awaiting first match", color: "#64748b" },
    { label: "In Progress", value: overview.inProgressEvents, hint: "Currently active tournaments", color: "#4f46e5" },
    { label: "Stage Progress", value: overview.stageProgressSummary, hint: `${overview.activeStageEvents} events in active stages`, color: "#7c3aed" },
    { label: "Completed", value: overview.completedEvents, hint: "Tournaments finished", color: "#059669" },
  ];
  progressCards.forEach((card, index) => {
    const x = IMAGE_PADDING + index * (kpiCardWidth + kpiGapBetween);
    const y = progressCardTop;
    fillRoundedRect(ctx, x, y, kpiCardWidth, progressCardHeight, 14, "#f8fafc", "#e2e8f0");
    drawCanvasText(ctx, card.label.toUpperCase(), x + 16, y + 22, "700 10px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", kpiCardWidth - 32);
    const isTextValue = typeof card.value === "string";
    drawCanvasText(ctx, card.value, x + 16, y + 45, isTextValue ? "800 15px 'Segoe UI', Roboto, Arial, sans-serif" : "800 24px 'Segoe UI', Roboto, Arial, sans-serif", card.color, "left", kpiCardWidth - 32);
    drawCanvasText(ctx, card.hint, x + 16, y + 63, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#94a3b8", "left", kpiCardWidth - 32);
  });

  drawCanvasText(ctx, "Stage Distribution", IMAGE_PADDING, stageTop + 14, "800 18px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a");
  const stageRows = data.tournamentProgress.stageDistribution;
  const stageCardWidth = (contentWidth - 10 * 7) / 8;
  stageRows.slice(0, 8).forEach((stage, index) => {
    const x = IMAGE_PADDING + index * (stageCardWidth + 10);
    const y = stageCardTop;
    fillRoundedRect(ctx, x, y, stageCardWidth, stageCardHeight, 12, "#f8fafc", "#e2e8f0");
    ctx.beginPath();
    ctx.arc(x + 14, y + 19, 4, 0, Math.PI * 2);
    ctx.fillStyle = STAGE_COLORS[stage.key] || "#94a3b8";
    ctx.fill();
    drawCanvasText(ctx, stage.label.toUpperCase(), x + 24, y + 19, "700 8px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", stageCardWidth - 34);
    drawCanvasText(ctx, stage.count, x + 14, y + 42, "800 20px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a");
    drawCanvasText(ctx, `${stage.percentage}%`, x + stageCardWidth - 14, y + 42, "600 10px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "right");
    fillRoundedRect(ctx, x + 14, y + 54, stageCardWidth - 28, 4, 2, "#e2e8f0");
    const barWidth = Math.max(0, Math.min(1, stage.percentage / 100)) * (stageCardWidth - 28);
    if (barWidth > 0) fillRoundedRect(ctx, x + 14, y + 54, barWidth, 4, 2, STAGE_COLORS[stage.key] || "#94a3b8");
  });

  drawCanvasText(ctx, "Sport-wise Tournament Status", IMAGE_PADDING, tableTop + 16, "800 18px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a");
  const columnWidths = [360, 120, 150, 90, 170, 90, 190, 334];
  const columnHeaders = ["Sport / Event", "Status", "Current stage", "Progress", "First match", "Matches", "Upcoming", "Latest result"];
  const tableHeaderY = tableTop + tableTitleHeight;
  fillRoundedRect(ctx, IMAGE_PADDING, tableHeaderY, contentWidth, tableHeaderHeight, 8, "#f1f5f9");
  let columnX = IMAGE_PADDING;
  columnHeaders.forEach((column, index) => {
    drawCanvasText(ctx, column.toUpperCase(), columnX + 10, tableHeaderY + tableHeaderHeight / 2, "700 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", columnWidths[index] - 20);
    columnX += columnWidths[index];
  });

  const statusColors: Record<string, { bg: string; text: string }> = {
    NOT_STARTED: { bg: "#f1f5f9", text: "#475569" },
    IN_PROGRESS: { bg: "#e0e7ff", text: "#4338ca" },
    COMPLETED: { bg: "#dcfce7", text: "#15803d" },
    CANCELLED: { bg: "#ffe4e6", text: "#be123c" },
    AWAITING_UPDATE: { bg: "#fef3c7", text: "#b45309" },
  };

  const rowsStartY = tableHeaderY + tableHeaderHeight;
  if (!eventRows.length) {
    drawCanvasText(ctx, "No sport events match the current filters.", IMAGE_PADDING + contentWidth / 2, rowsStartY + rowHeight / 2, "500 12px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "center");
  }
  eventRows.forEach((row, index) => {
    const y = rowsStartY + index * rowHeight;
    if (index % 2 === 1) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(IMAGE_PADDING, y, contentWidth, rowHeight);
    }
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(IMAGE_PADDING, y + rowHeight - 1, contentWidth, 1);
    let x = IMAGE_PADDING;
    drawCanvasText(ctx, row.eventName, x + 10, y + 16, "700 11px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a", "left", columnWidths[0] - 20);
    drawCanvasText(ctx, `${row.sport} - ${row.registrationSummary}`, x + 10, y + 32, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", columnWidths[0] - 20);
    x += columnWidths[0];
    const statusTone = statusColors[row.statusGroup] || statusColors.NOT_STARTED;
    ctx.font = "700 10px 'Segoe UI', Roboto, Arial, sans-serif";
    const statusText = truncateCanvasText(ctx, row.eventStatusLabel, columnWidths[1] - 28);
    const statusWidth = Math.min(columnWidths[1] - 16, ctx.measureText(statusText).width + 16);
    fillRoundedRect(ctx, x + 8, y + 14, statusWidth, 20, 10, statusTone.bg);
    drawCanvasText(ctx, statusText, x + 16, y + 24, "700 10px 'Segoe UI', Roboto, Arial, sans-serif", statusTone.text);
    x += columnWidths[1];
    drawCanvasText(ctx, row.currentStageLabel, x + 10, y + 16, "700 11px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a", "left", columnWidths[2] - 20);
    drawCanvasText(ctx, row.stageProgressLabel, x + 10, y + 32, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", columnWidths[2] - 20);
    x += columnWidths[2];
    fillRoundedRect(ctx, x + 8, y + 16, 46, 6, 3, "#e2e8f0");
    const progressWidth = Math.max(0, Math.min(1, row.progressPercent / 100)) * 46;
    if (progressWidth > 0) fillRoundedRect(ctx, x + 8, y + 16, progressWidth, 6, 3, row.eventStatus === "COMPLETED" ? "#10b981" : row.eventStatus === "IN_PROGRESS" ? "#6366f1" : "#94a3b8");
    drawCanvasText(ctx, `${row.progressPercent}%`, x + 8, y + 33, "600 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b");
    x += columnWidths[3];
    drawCanvasText(ctx, row.firstMatchAt ? formatReportShortDate(row.firstMatchAt) : "Awaiting first match", x + 10, y + 24, `600 10px 'Segoe UI', Roboto, Arial, sans-serif`, row.firstMatchAt ? "#475569" : "#d97706", "left", columnWidths[4] - 20);
    x += columnWidths[4];
    drawCanvasText(ctx, `${row.completedMatches}/${row.totalMatches}`, x + 10, y + 16, "700 11px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a");
    drawCanvasText(ctx, `${row.upcomingMatches} upcoming`, x + 10, y + 32, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b");
    x += columnWidths[5];
    if (row.upcomingMatch) {
      drawCanvasText(ctx, `${row.upcomingMatch.homeTeam || "TBD"} vs ${row.upcomingMatch.awayTeam || "TBD"}`, x + 10, y + 16, "600 10px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a", "left", columnWidths[6] - 20);
      drawCanvasText(ctx, formatReportShortDate(row.upcomingMatch.scheduledAt), x + 10, y + 32, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b");
    } else {
      drawCanvasText(ctx, "-", x + 10, y + 24, "500 10px 'Segoe UI', Roboto, Arial, sans-serif", "#94a3b8");
    }
    x += columnWidths[6];
    if (row.latestResult) {
      drawCanvasText(ctx, `${row.latestResult.homeTeam || "TBD"} vs ${row.latestResult.awayTeam || "TBD"}`, x + 10, y + 16, "600 10px 'Segoe UI', Roboto, Arial, sans-serif", "#0f172a", "left", columnWidths[7] - 20);
      drawCanvasText(ctx, `${row.latestResult.score || "-"}${row.latestResult.winner ? ` - ${row.latestResult.winner}` : ""}`, x + 10, y + 32, "500 9px 'Segoe UI', Roboto, Arial, sans-serif", "#64748b", "left", columnWidths[7] - 20);
    } else {
      drawCanvasText(ctx, "-", x + 10, y + 24, "500 10px 'Segoe UI', Roboto, Arial, sans-serif", "#94a3b8");
    }
  });

  if (eventRows.length < totalEventsInReport) {
    drawCanvasText(
      ctx,
      `Showing first ${eventRows.length} of ${totalEventsInReport} events. Export CSV, Excel or PDF for the complete dataset.`,
      IMAGE_PADDING,
      tableBottom + 16,
      "500 11px 'Segoe UI', Roboto, Arial, sans-serif",
      "#64748b",
    );
  }

  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(IMAGE_PADDING, footerTop, contentWidth, 1);
  drawCanvasText(ctx, "Mana Community - Sports Analytics", IMAGE_PADDING, footerTop + 20, "600 11px 'Segoe UI', Roboto, Arial, sans-serif", "#94a3b8");
  drawCanvasText(ctx, generatedLabel, IMAGE_WIDTH - IMAGE_PADDING, footerTop + 20, "500 11px 'Segoe UI', Roboto, Arial, sans-serif", "#94a3b8", "right");

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `sports_analytics_${dateStamp(generatedAt)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportAnalyticsReport(data: AnalyticsData, format: AnalyticsExportFormat, generatedAt = new Date()): void {
  if (format === "csv") exportAnalyticsToCsv(data, generatedAt);
  else if (format === "xls") exportAnalyticsToExcel(data, generatedAt);
  else if (format === "pdf") exportAnalyticsToPdf(data, generatedAt);
  else exportAnalyticsToImage(data, generatedAt);
}
