import type { AnalyticsKpi, AnalyticsTable, AnalyticsUnit } from "../../../services/analytics/analyticsHubService";

const number = (value: number, digits: number) =>
  value.toLocaleString("en-IN", { maximumFractionDigits: digits });

export function formatValue(value: number | string | null | undefined, unit: AnalyticsUnit | null): string {
  if (value === null || value === undefined || value === "") return "–";
  if (typeof value === "string" || unit === null) return String(value);
  switch (unit) {
    case "CURRENCY":
      return value.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
    case "PERCENT":
      return `${number(value, 1)}%`;
    case "HOURS":
      return value >= 48 ? `${number(value / 24, 1)} days` : `${number(value, 1)} h`;
    case "MINUTES":
      return `${number(value, 1)} min`;
    case "RATING":
      return `${number(value, 1)} / 5`;
    default:
      return number(value, 1);
  }
}

/** How a figure moved against the period before, or null when the two cannot be compared. */
export function describeChange(kpi: AnalyticsKpi): { text: string; tone: "good" | "bad" | "neutral" } | null {
  const { value, previous, unit, better } = kpi;
  if (value === null || previous === null) return null;
  const difference = value - previous;
  if (difference === 0) return { text: "No change", tone: "neutral" };
  const sign = difference > 0 ? "+" : "−";
  let size: string;
  if (unit === "PERCENT") size = `${number(Math.abs(difference), 1)} points`;
  else if (previous === 0) size = formatValue(Math.abs(difference), unit);
  else size = `${number((Math.abs(difference) / Math.abs(previous)) * 100, 0)}%`;
  const tone = better === "NEITHER" ? "neutral" : (difference > 0) === (better === "UP") ? "good" : "bad";
  return { text: `${sign}${size}`, tone };
}

function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  // A spreadsheet runs text that starts like this as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function tableToCsv(table: AnalyticsTable): string {
  const lines = [table.columns.map((column) => csvCell(column.label))];
  for (const row of table.rows) lines.push(table.columns.map((column) => csvCell(row[column.key])));
  return lines.map((line) => line.join(",")).join("\r\n");
}

/** The local calendar date, as the API expects it. */
export function isoDate(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The last `days` days, today included. */
export function lastDays(days: number, today = new Date()): { from: string; to: string } {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
  return { from: isoDate(start), to: isoDate(today) };
}
