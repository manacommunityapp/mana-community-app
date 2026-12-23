import { describe, expect, it } from "vitest";
import type { AnalyticsKpi } from "../../../services/analytics/analyticsHubService";
import { describeChange, formatValue, lastDays, tableToCsv } from "./analyticsFormat";

const kpi = (over: Partial<AnalyticsKpi>): AnalyticsKpi => ({
  key: "k", label: "K", value: 12, unit: "COUNT", previous: 10, better: "UP", link: null, ...over,
});

describe("formatValue", () => {
  it("shows a dash when nothing was measured, and zero as zero", () => {
    expect(formatValue(null, "RATING")).toBe("–");
    expect(formatValue(0, "COUNT")).toBe("0");
  });

  it("formats money, hours and percentages", () => {
    expect(formatValue(1200000, "CURRENCY")).toBe("₹12,00,000");
    expect(formatValue(5.25, "HOURS")).toBe("5.3 h");
    expect(formatValue(72, "HOURS")).toBe("3 days");
    expect(formatValue(94.5, "PERCENT")).toBe("94.5%");
  });
});

describe("describeChange", () => {
  it("judges the direction by what is better for the figure", () => {
    expect(describeChange(kpi({}))).toEqual({ text: "+20%", tone: "good" });
    expect(describeChange(kpi({ better: "DOWN" }))).toEqual({ text: "+20%", tone: "bad" });
    expect(describeChange(kpi({ better: "NEITHER" }))?.tone).toBe("neutral");
  });

  it("compares percentages in points and never divides by zero", () => {
    expect(describeChange(kpi({ unit: "PERCENT", value: 60, previous: 50 }))?.text).toBe("+10 points");
    expect(describeChange(kpi({ value: 4, previous: 0 }))?.text).toBe("+4");
    expect(describeChange(kpi({ previous: null }))).toBeNull();
  });
});

describe("tableToCsv", () => {
  it("quotes separators and defuses formulas but keeps negative numbers", () => {
    const csv = tableToCsv({
      key: "t",
      title: "T",
      columns: [{ key: "a", label: "Name", unit: null }, { key: "b", label: "Net", unit: "CURRENCY" }],
      rows: [{ a: 'Rao, "B"', b: -5 }, { a: "=1+1", b: null }],
    });
    expect(csv).toBe('Name,Net\r\n"Rao, ""B""",-5\r\n\'=1+1,');
  });
});

describe("lastDays", () => {
  it("includes today and crosses months", () => {
    expect(lastDays(7, new Date(2026, 2, 3, 23, 30))).toEqual({ from: "2026-02-25", to: "2026-03-03" });
  });
});
