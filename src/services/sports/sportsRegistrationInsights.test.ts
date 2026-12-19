import { describe, expect, it } from "vitest";
import {
  buildRegistrationInsights,
  DAILY_WINDOW_DAYS,
  deriveResidenceBlock,
  parseRegistrationDate,
  type RegistrationInsightRow,
} from "./sportsRegistrationInsights";

const row = (overrides: Partial<RegistrationInsightRow> = {}): RegistrationInsightRow => ({
  id: 1,
  sport: "Cricket",
  status: "CONFIRMED",
  registeredAt: "2026-08-12T10:00:00",
  flat: "A-101",
  gender: "MALE",
  age: 30,
  ...overrides,
});

describe("deriveResidenceBlock", () => {
  it("reads tower, block and wing prefixes from flat labels", () => {
    expect(deriveResidenceBlock("Tower B 204")).toBe("Tower B");
    expect(deriveResidenceBlock("Block C-12")).toBe("Block C");
    expect(deriveResidenceBlock("A-101")).toBe("Block A");
    expect(deriveResidenceBlock("B/204")).toBe("Block B");
    expect(deriveResidenceBlock("a 12")).toBe("Block A");
  });

  it("flags bare flat numbers and missing values", () => {
    expect(deriveResidenceBlock("101")).toBe("No block");
    expect(deriveResidenceBlock("")).toBe("Unspecified");
    expect(deriveResidenceBlock("—")).toBe("Unspecified");
    expect(deriveResidenceBlock(null)).toBe("Unspecified");
  });
});

describe("parseRegistrationDate", () => {
  it("returns null for unusable values", () => {
    expect(parseRegistrationDate(null)).toBeNull();
    expect(parseRegistrationDate("")).toBeNull();
    expect(parseRegistrationDate("not-a-date")).toBeNull();
  });

  it("parses ISO timestamps", () => {
    expect(parseRegistrationDate("2026-08-12T10:00:00")?.getFullYear()).toBe(2026);
  });
});

describe("buildRegistrationInsights", () => {
  it("returns empty, chart-safe output with no registrations", () => {
    const insights = buildRegistrationInsights([]);
    expect(insights.total).toBe(0);
    expect(insights.sportRegistrations).toEqual([]);
    expect(insights.genderSplit).toEqual([]);
    expect(insights.statusSplit).toEqual([]);
    expect(insights.blockParticipation).toEqual([]);
    expect(insights.daily).toEqual([]);
    expect(insights.growth.peakDay).toBeNull();
    expect(insights.growth.weekOverWeekPct).toBeNull();
  });

  it("tolerates a missing payload", () => {
    expect(buildRegistrationInsights(undefined as unknown as RegistrationInsightRow[]).total).toBe(0);
  });

  it("counts registrations per sport, not events, and folds the tail into Other sports", () => {
    const rows = [
      row({ id: 1, sport: "Cricket" }),
      row({ id: 2, sport: "Cricket" }),
      row({ id: 3, sport: "Badminton" }),
      row({ id: 4, sport: "Football" }),
      row({ id: 5, sport: "Kabaddi" }),
      row({ id: 6, sport: "Chess" }),
      row({ id: 7, sport: "Carrom" }),
      row({ id: 8, sport: "Athletics" }),
      row({ id: 9, sport: "Swimming" }),
      row({ id: 10, sport: "Tennis" }),
      row({ id: 11, sport: "Hockey" }),
    ];
    const sportSlices = buildRegistrationInsights(rows).sportRegistrations;
    expect(sportSlices[0]).toMatchObject({ name: "Cricket", value: 2 });
    expect(sportSlices).toHaveLength(9);
    expect(sportSlices.at(-1)).toMatchObject({ name: "Other sports", value: 2 });
    expect(sportSlices.reduce((sum, slice) => sum + slice.value, 0)).toBe(rows.length);
  });

  it("splits boys, girls, men and women using gender plus age", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, gender: "MALE", age: 10 }),
      row({ id: 2, gender: "MALE", age: 34 }),
      row({ id: 3, gender: "FEMALE", age: 9 }),
      row({ id: 4, gender: "FEMALE", age: 28 }),
      row({ id: 5, gender: "FEMALE", age: 41 }),
      row({ id: 6, gender: "MALE", age: null }),
      row({ id: 7, gender: "MIXED", age: 20 }),
    ]);
    expect(insights.genderSplit.map(({ name, value }) => ({ name, value }))).toEqual([
      { name: "Boys", value: 1 },
      { name: "Girls", value: 1 },
      { name: "Men", value: 2 },
      { name: "Women", value: 2 },
      { name: "Other", value: 1 },
    ]);
  });

  it("buckets ages and ignores rows without a numeric age", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, age: 8 }),
      row({ id: 2, age: 15 }),
      row({ id: 3, age: 30 }),
      row({ id: 4, age: 52 }),
      row({ id: 5, age: null }),
    ]);
    expect(insights.ageGroups.map((group) => [group.group, group.count])).toEqual([
      ["0–12", 1],
      ["13–18", 1],
      ["19–44", 1],
      ["45+", 1],
    ]);
    expect(insights.ageGroups.map((group) => group.percentage)).toEqual([25, 25, 25, 25]);
  });

  it("normalises status labels into the four dashboard buckets", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, status: "CONFIRMED" }),
      row({ id: 2, status: "registered" }),
      row({ id: 3, status: "PENDING" }),
      row({ id: 4, status: "PENDING" }),
      row({ id: 5, status: "WITHDRAWN" }),
      row({ id: 6, status: "APPROVED" }),
      row({ id: 7, status: "waitlist" }),
    ]);
    expect(insights.statusSplit.map(({ name, value }) => ({ name, value }))).toEqual([
      { name: "Confirmed", value: 2 },
      { name: "Registered", value: 1 },
      { name: "Pending", value: 2 },
      { name: "Waitlisted", value: 1 },
      { name: "Other", value: 1 },
    ]);
  });

  it("ranks block participation and keeps the total intact", () => {
    const rows = [
      row({ id: 1, flat: "A-101" }),
      row({ id: 2, flat: "A-102" }),
      row({ id: 3, flat: "B-201" }),
      row({ id: 4, flat: "C-301" }),
    ];
    const blocks = buildRegistrationInsights(rows).blockParticipation;
    expect(blocks[0]).toMatchObject({ name: "Block A", value: 2 });
    expect(blocks.reduce((sum, slice) => sum + slice.value, 0)).toBe(rows.length);
  });

  it("builds a fixed daily window ending on the latest registration date", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, registeredAt: "2026-08-10T09:00:00" }),
      row({ id: 2, registeredAt: "2026-08-10T18:00:00" }),
      row({ id: 3, registeredAt: "2026-08-12T09:00:00" }),
    ]);
    expect(insights.daily).toHaveLength(DAILY_WINDOW_DAYS);
    const last = insights.daily.at(-1);
    expect(last).toMatchObject({ date: "2026-08-12", count: 1, cumulative: 3, weekday: "Wed" });
    const sameDay = insights.daily.find((point) => point.date === "2026-08-10");
    expect(sameDay?.count).toBe(2);
  });

  it("keeps cumulative totals across the window boundary", () => {
    const insights = buildRegistrationInsights([
      // Older than the 30-day window that ends on 2026-08-31.
      row({ id: 1, registeredAt: "2026-06-01T09:00:00" }),
      row({ id: 2, registeredAt: "2026-06-02T09:00:00" }),
      row({ id: 3, registeredAt: "2026-05-01T09:00:00" }),
      row({ id: 4, registeredAt: "2026-08-31T09:00:00" }),
    ]);
    expect(DAILY_WINDOW_DAYS).toBe(30);
    expect(insights.daily[0].date).toBe("2026-08-02");
    expect(insights.daily[0].cumulative).toBe(3);
    expect(insights.daily.at(-1)?.cumulative).toBe(4);
    expect(insights.growth.total).toBe(4);
    expect(insights.growth.windowTotal).toBe(1);
  });

  it("reports peaks, averages and week-over-week momentum", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, registeredAt: "2026-08-14T09:00:00" }),
      row({ id: 2, registeredAt: "2026-08-20T09:00:00" }),
      row({ id: 3, registeredAt: "2026-08-24T09:00:00" }),
      row({ id: 4, registeredAt: "2026-08-24T12:00:00" }),
      row({ id: 5, registeredAt: "2026-08-24T19:00:00" }),
      row({ id: 6, registeredAt: "2026-08-25T09:00:00" }),
      row({ id: 7, registeredAt: "2026-08-26T09:00:00" }),
    ]);
    expect(insights.growth.peakDay).toMatchObject({ date: "2026-08-24", count: 3, weekday: "Mon" });
    expect(insights.growth.activeDays).toBe(5);
    expect(insights.growth.windowTotal).toBe(7);
    expect(insights.growth.thisWeek).toBe(6);
    expect(insights.growth.previousWeek).toBe(1);
    expect(insights.growth.weekOverWeekPct).toBe(500);
    expect(insights.growth.averagePerDay).toBe(0.2);
  });

  it("prefers the most recent day when daily peaks tie", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, registeredAt: "2026-09-01T09:00:00" }),
      row({ id: 2, registeredAt: "2026-09-01T10:00:00" }),
      row({ id: 3, registeredAt: "2026-09-03T09:00:00" }),
      row({ id: 4, registeredAt: "2026-09-03T10:00:00" }),
    ]);
    expect(insights.growth.peakDay).toMatchObject({ date: "2026-09-03", count: 2 });
  });

  it("skips rows with unparseable dates instead of dropping the whole series", () => {
    const insights = buildRegistrationInsights([
      row({ id: 1, registeredAt: "2026-08-12T09:00:00" }),
      row({ id: 2, registeredAt: "garbage" }),
      row({ id: 3, registeredAt: null }),
    ]);
    expect(insights.growth.total).toBe(1);
    expect(insights.total).toBe(3);
    expect(insights.daily.at(-1)?.count).toBe(1);
  });
});
