/**
 * Registration insights for the Sports Analytics dashboard.
 *
 * The dashboard already loads one row per active registration. This module turns
 * those rows into the chart-ready datasets requested by organisers:
 * sport mix, boys/girls/men/women split, daily sign-ups, age groups, status mix
 * and residence-block participation.
 *
 * Everything is pure so the aggregation rules can be unit tested independently
 * of Recharts and the page layout.
 */

export interface RegistrationInsightRow {
  id: number;
  sport?: string | null;
  status?: string | null;
  registeredAt?: string | null;
  flat?: string | null;
  gender?: string | null;
  age?: number | null;
}

export interface InsightSlice {
  name: string;
  value: number;
  color: string;
}

export interface AgeGroupInsight {
  group: string;
  count: number;
  percentage: number;
  color: string;
}

export interface DailyRegistrationPoint {
  /** ISO day key, e.g. 2026-08-12. */
  date: string;
  /** Short axis label, e.g. "12 Aug". */
  label: string;
  /** Weekday label, e.g. "Wed". */
  weekday: string;
  count: number;
  cumulative: number;
  /** Rolling 7-day average of daily sign-ups. */
  average7: number;
}

export interface RegistrationGrowthSummary {
  /** Registration records that have a usable date. */
  total: number;
  /** Records inside the rendered 30-day window. */
  windowTotal: number;
  averagePerDay: number;
  activeDays: number;
  peakDay: DailyRegistrationPoint | null;
  thisWeek: number;
  previousWeek: number;
  weekOverWeekPct: number | null;
}

export interface RegistrationInsights {
  total: number;
  sportRegistrations: InsightSlice[];
  genderSplit: InsightSlice[];
  ageGroups: AgeGroupInsight[];
  statusSplit: InsightSlice[];
  blockParticipation: InsightSlice[];
  daily: DailyRegistrationPoint[];
  growth: RegistrationGrowthSummary;
}

export const DAILY_WINDOW_DAYS = 30;

const SPORT_PALETTE = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16"];
const BLOCK_PALETTE = ["#6366f1", "#10b981", "#38bdf8", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#f97316", "#a3e635", "#64748b", "#94a3b8"];

const GENDER_COLORS: Record<string, string> = {
  Boys: "#38bdf8",
  Girls: "#f472b6",
  Men: "#6366f1",
  Women: "#a855f7",
  Other: "#94a3b8",
  Unknown: "#cbd5e1",
};

const GENDER_ORDER = ["Boys", "Girls", "Men", "Women", "Other", "Unknown"] as const;
type GenderBucket = (typeof GENDER_ORDER)[number];

const STATUS_META: Record<string, { name: string; color: string }> = {
  CONFIRMED: { name: "Confirmed", color: "#10b981" },
  REGISTERED: { name: "Registered", color: "#6366f1" },
  PENDING: { name: "Pending", color: "#f59e0b" },
  WAITLISTED: { name: "Waitlisted", color: "#a855f7" },
  OTHER: { name: "Other", color: "#94a3b8" },
};
const STATUS_ORDER = ["CONFIRMED", "REGISTERED", "PENDING", "WAITLISTED", "OTHER"] as const;

/** The API has used several spellings for the same registration lifecycle state. */
const STATUS_ALIASES: Record<string, (typeof STATUS_ORDER)[number]> = {
  APPROVED: "CONFIRMED",
  ACCEPTED: "CONFIRMED",
  VERIFIED: "CONFIRMED",
  ACTIVE: "REGISTERED",
  ENROLLED: "REGISTERED",
  REQUESTED: "PENDING",
  AWAITING: "PENDING",
  WAITING: "WAITLISTED",
  WAITLIST: "WAITLISTED",
};

const AGE_GROUPS = [
  { group: "0–12", min: 0, max: 12, color: "#38bdf8" },
  { group: "13–18", min: 13, max: 18, color: "#818cf8" },
  { group: "19–44", min: 19, max: 44, color: "#34d399" },
  { group: "45+", min: 45, max: Number.POSITIVE_INFINITY, color: "#fbbf24" },
];

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const normalizeLabel = (value?: string | null) => {
  const trimmed = String(value ?? "").trim();
  return trimmed && trimmed !== "—" ? trimmed : "Other";
};

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Ages arrive as numbers, numeric strings or null; only real non-negative numbers count. */
const parseAge = (value?: number | null): number | null => {
  if (value == null) return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
};

const pad2 = (value: number) => String(value).padStart(2, "0");
const dayKey = (date: Date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function parseRegistrationDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Best-effort residence block from a flat label ("A-101", "Tower B 204", "101"). */
export function deriveResidenceBlock(flat?: string | null): string {
  const value = String(flat ?? "").trim();
  if (!value || value === "—") return "Unspecified";

  const tower = value.match(/tower\s*([a-z0-9]+)/i);
  if (tower) return `Tower ${tower[1].toUpperCase()}`;

  const blockWord = value.match(/block\s*([a-z0-9]+)/i);
  if (blockWord) return `Block ${blockWord[1].toUpperCase()}`;

  // "A-101", "A/101", "A 101" and "A101" all belong to block A.
  const blockLetter = value.match(/^([a-z]{1,2})[\s\-/]*\d/i);
  if (blockLetter) return `Block ${blockLetter[1].toUpperCase()}`;

  // A bare flat number does not encode a wing in the current data model.
  if (/^\d+[\s\-/]?[a-z]?$/i.test(value)) return "No block";

  return value.length <= 10 ? value.toUpperCase() : "Other";
}

function classifyGender(raw?: string | null, age?: number | null): GenderBucket {
  const gender = String(raw ?? "").trim().toUpperCase();
  if (!gender) return "Unknown";

  // Adults often register themselves without an age, so a missing age falls back
  // to the adult bucket instead of incorrectly labelling them as children.
  const numericAge = parseAge(age);
  const youth = numericAge != null && numericAge < 18;

  if (/FEMALE|WOMAN|WOMEN|GIRL/.test(gender)) return youth ? "Girls" : "Women";
  if (/MALE|^MAN$|^MEN$|BOY/.test(gender)) return youth ? "Boys" : "Men";
  if (/MIXED|OTHER|ALL/.test(gender)) return "Other";
  return "Unknown";
}

function classifyStatus(raw?: string | null): (typeof STATUS_ORDER)[number] {
  const status = String(raw ?? "").trim().toUpperCase();
  if (status in STATUS_META) return status as (typeof STATUS_ORDER)[number];
  return STATUS_ALIASES[status] ?? "OTHER";
}

function buildSportRegistrations(rows: RegistrationInsightRow[]): InsightSlice[] {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const sport = normalizeLabel(row.sport);
    counts.set(sport, (counts.get(sport) ?? 0) + 1);
  });

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const visible = sorted.slice(0, 8);
  const remainder = sorted.slice(8).reduce((sum, [, value]) => sum + value, 0);
  const slices = visible.map(([name, value], index) => ({ name, value, color: SPORT_PALETTE[index % SPORT_PALETTE.length] }));
  if (remainder > 0) slices.push({ name: "Other sports", value: remainder, color: "#94a3b8" });
  return slices;
}

function buildGenderSplit(rows: RegistrationInsightRow[]): InsightSlice[] {
  const counts = new Map<GenderBucket, number>();
  rows.forEach((row) => {
    const bucket = classifyGender(row.gender, row.age);
    counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  });
  return GENDER_ORDER.filter((bucket) => (counts.get(bucket) ?? 0) > 0).map((bucket) => ({
    name: bucket,
    value: counts.get(bucket) ?? 0,
    color: GENDER_COLORS[bucket],
  }));
}

function buildAgeGroups(rows: RegistrationInsightRow[]): AgeGroupInsight[] {
  const counts = AGE_GROUPS.map(() => 0);
  let total = 0;
  rows.forEach((row) => {
    const age = parseAge(row.age);
    if (age == null) return;
    const index = AGE_GROUPS.findIndex((group) => age >= group.min && age <= group.max);
    if (index < 0) return;
    counts[index] += 1;
    total += 1;
  });
  return AGE_GROUPS.map((group, index) => ({
    group: group.group,
    count: counts[index],
    percentage: total ? Math.round((counts[index] / total) * 100) : 0,
    color: group.color,
  }));
}

function buildStatusSplit(rows: RegistrationInsightRow[]): InsightSlice[] {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const key = classifyStatus(row.status);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return STATUS_ORDER.filter((key) => (counts.get(key) ?? 0) > 0).map((key) => ({
    name: STATUS_META[key].name,
    value: counts.get(key) ?? 0,
    color: STATUS_META[key].color,
  }));
}

function buildBlockParticipation(rows: RegistrationInsightRow[]): InsightSlice[] {
  const counts = new Map<string, number>();
  rows.forEach((row) => {
    const block = deriveResidenceBlock(row.flat);
    counts.set(block, (counts.get(block) ?? 0) + 1);
  });
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const visible = sorted.slice(0, 10);
  const remainder = sorted.slice(10).reduce((sum, [, value]) => sum + value, 0);
  const slices = visible.map(([name, value], index) => ({ name, value, color: BLOCK_PALETTE[index % BLOCK_PALETTE.length] }));
  if (remainder > 0) slices.push({ name: "Other blocks", value: remainder, color: "#94a3b8" });
  return slices;
}

function buildDailySeries(rows: RegistrationInsightRow[]): { daily: DailyRegistrationPoint[]; growth: RegistrationGrowthSummary } {
  const dates = rows
    .map((row) => parseRegistrationDate(row.registeredAt))
    .filter((date): date is Date => date != null)
    .map(startOfDay)
    .sort((a, b) => a.getTime() - b.getTime());

  const emptyGrowth: RegistrationGrowthSummary = {
    total: 0,
    windowTotal: 0,
    averagePerDay: 0,
    activeDays: 0,
    peakDay: null,
    thisWeek: 0,
    previousWeek: 0,
    weekOverWeekPct: null,
  };
  if (!dates.length) return { daily: [], growth: emptyGrowth };

  const countsByDay = new Map<string, number>();
  dates.forEach((date) => {
    const key = dayKey(date);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  });

  const latest = dates[dates.length - 1];
  const windowStart = new Date(latest);
  windowStart.setDate(windowStart.getDate() - (DAILY_WINDOW_DAYS - 1));

  // Cumulative growth starts from the total registered before the window so the
  // line keeps its real meaning instead of restarting at zero every 30 days.
  let cumulative = dates.filter((date) => date.getTime() < windowStart.getTime()).length;
  const recentCounts: number[] = [];
  const daily: DailyRegistrationPoint[] = [];

  for (let index = 0; index < DAILY_WINDOW_DAYS; index += 1) {
    const date = new Date(windowStart);
    date.setDate(windowStart.getDate() + index);
    const key = dayKey(date);
    const count = countsByDay.get(key) ?? 0;
    cumulative += count;
    recentCounts.push(count);
    if (recentCounts.length > 7) recentCounts.shift();
    const average7 = recentCounts.reduce((sum, value) => sum + value, 0) / recentCounts.length;

    daily.push({
      date: key,
      label: `${pad2(date.getDate())} ${MONTHS_SHORT[date.getMonth()]}`,
      weekday: WEEKDAYS_SHORT[date.getDay()],
      count,
      cumulative,
      average7: round1(average7),
    });
  }

  const windowTotal = daily.reduce((sum, point) => sum + point.count, 0);
  const peakDay = daily.reduce<DailyRegistrationPoint | null>(
    (best, point) => (best == null || point.count >= best.count ? point : best),
    null,
  );
  const thisWeek = daily.slice(-7).reduce((sum, point) => sum + point.count, 0);
  const previousWeek = daily.slice(-14, -7).reduce((sum, point) => sum + point.count, 0);

  return {
    daily,
    growth: {
      total: dates.length,
      windowTotal,
      averagePerDay: round1(windowTotal / DAILY_WINDOW_DAYS),
      activeDays: daily.filter((point) => point.count > 0).length,
      peakDay: peakDay && peakDay.count > 0 ? peakDay : null,
      thisWeek,
      previousWeek,
      weekOverWeekPct: previousWeek > 0 ? Math.round(((thisWeek - previousWeek) / previousWeek) * 100) : null,
    },
  };
}

export function buildRegistrationInsights(rows: RegistrationInsightRow[] = []): RegistrationInsights {
  const safeRows = Array.isArray(rows) ? rows : [];
  const { daily, growth } = buildDailySeries(safeRows);
  return {
    total: safeRows.length,
    sportRegistrations: buildSportRegistrations(safeRows),
    genderSplit: buildGenderSplit(safeRows),
    ageGroups: buildAgeGroups(safeRows),
    statusSplit: buildStatusSplit(safeRows),
    blockParticipation: buildBlockParticipation(safeRows),
    daily,
    growth,
  };
}
