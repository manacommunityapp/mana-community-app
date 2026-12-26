export type AnalyticsUnitValue = "COUNT" | "CURRENCY" | "PERCENT" | "HOURS" | "MINUTES" | "RATING";

export interface AnalyticsKpiDelta {
  value: number | null;
  previous: number | null;
  unit: AnalyticsUnitValue;
  better: "UP" | "DOWN" | "NEITHER";
}

export interface AnalyticsCsvColumn {
  key: string;
  label: string;
}

export interface AnalyticsCsvTable {
  columns: readonly AnalyticsCsvColumn[];
  rows: readonly Record<string, string | number | null>[];
}

function formatNumber(value: number, digits: number): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: digits });
}

export function formatAnalyticsValue(
  value: number | string | null | undefined,
  unit: AnalyticsUnitValue | null,
): string {
  if (value === null || value === undefined || value === "") return "–";
  if (typeof value === "string" || unit === null) return String(value);
  switch (unit) {
    case "CURRENCY":
      return value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
    case "PERCENT":
      return `${formatNumber(value, 1)}%`;
    case "HOURS":
      return value >= 48 ? `${formatNumber(value / 24, 1)} days` : `${formatNumber(value, 1)} h`;
    case "MINUTES":
      return `${formatNumber(value, 1)} min`;
    case "RATING":
      return `${formatNumber(value, 1)} / 5`;
    default:
      return formatNumber(value, 1);
  }
}

/** How a KPI figure moved against the preceding period, or null when incomparable. */
export function describeAnalyticsChange(
  kpi: AnalyticsKpiDelta,
): { text: string; tone: "good" | "bad" | "neutral" } | null {
  const { value, previous, unit, better } = kpi;
  if (value === null || previous === null) return null;
  const difference = value - previous;
  if (difference === 0) return { text: "No change", tone: "neutral" };
  const sign = difference > 0 ? "+" : "−";
  let size: string;
  if (unit === "PERCENT") size = `${formatNumber(Math.abs(difference), 1)} points`;
  else if (previous === 0) size = formatAnalyticsValue(Math.abs(difference), unit);
  else size = `${formatNumber((Math.abs(difference) / Math.abs(previous)) * 100, 0)}%`;
  const tone = better === "NEITHER" ? "neutral" : (difference > 0) === (better === "UP") ? "good" : "bad";
  return { text: `${sign}${size}`, tone };
}

function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula prefixes while keeping plain negative numbers intact.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function analyticsTableToCsv(table: AnalyticsCsvTable): string {
  const lines = [table.columns.map((column) => csvCell(column.label))];
  for (const row of table.rows) {
    lines.push(table.columns.map((column) => csvCell(row[column.key])));
  }
  return lines.map((line) => line.join(",")).join("\r\n");
}

/** Local calendar date formatted as YYYY-MM-DD for the Analytics Hub API. */
export function isoLocalDate(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The last `days` calendar days, inclusive of `today`. */
export function lastAnalyticsDays(days: number, today = new Date()): { from: string; to: string } {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
  return { from: isoLocalDate(start), to: isoLocalDate(today) };
}
