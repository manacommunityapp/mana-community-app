import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AnalyticsChartView,
  AnalyticsHubIndexView,
  AnalyticsReportPageView,
  analyticsTableToCsv,
  describeAnalyticsChange,
  formatAnalyticsValue,
  lastAnalyticsDays,
  type AnalyticsKpiDelta,
} from "./index";

const kpi = (over: Partial<AnalyticsKpiDelta>): AnalyticsKpiDelta => ({
  value: 12,
  unit: "COUNT",
  previous: 10,
  better: "UP",
  ...over,
});

describe("@manacommunityapp/ui-kit analytics", () => {
  it("formats missing values as a dash and keeps zero as zero", () => {
    expect(formatAnalyticsValue(null, "RATING")).toBe("–");
    expect(formatAnalyticsValue(0, "COUNT")).toBe("0");
    expect(formatAnalyticsValue(1200000, "CURRENCY")).toBe("₹12,00,000");
    expect(formatAnalyticsValue(5.25, "HOURS")).toBe("5.3 h");
    expect(formatAnalyticsValue(72, "HOURS")).toBe("3 days");
    expect(formatAnalyticsValue(94.5, "PERCENT")).toBe("94.5%");
  });

  it("evaluates period-over-period delta using better polarity", () => {
    expect(describeAnalyticsChange(kpi({}))).toEqual({ text: "+20%", tone: "good" });
    expect(describeAnalyticsChange(kpi({ better: "DOWN" }))).toEqual({ text: "+20%", tone: "bad" });
    expect(describeAnalyticsChange(kpi({ better: "NEITHER" }))?.tone).toBe("neutral");
    expect(describeAnalyticsChange(kpi({ unit: "PERCENT", value: 60, previous: 50 }))?.text).toBe("+10 points");
    expect(describeAnalyticsChange(kpi({ value: 4, previous: 0 }))?.text).toBe("+4");
    expect(describeAnalyticsChange(kpi({ previous: null }))).toBeNull();
  });

  it("escapes CSV separators and formula prefixes while keeping negative numbers", () => {
    const csv = analyticsTableToCsv({
      columns: [
        { key: "a", label: "Name" },
        { key: "b", label: "Net" },
      ],
      rows: [
        { a: 'Rao, "B"', b: -5 },
        { a: "=1+1", b: null },
      ],
    });
    expect(csv).toBe('Name,Net\r\n"Rao, ""B""",-5\r\n\'=1+1,');
  });

  it("computes inclusive local date ranges across month boundaries", () => {
    expect(lastAnalyticsDays(7, new Date(2026, 2, 3, 23, 30))).toEqual({
      from: "2026-02-25",
      to: "2026-03-03",
    });
  });

  it("renders LINE, BAR, DONUT, and empty AnalyticsChartView states", () => {
    expect(
      renderToStaticMarkup(
        <AnalyticsChartView
          chart={{
            key: "empty",
            title: "Empty",
            type: "LINE",
            unit: "COUNT",
            series: ["Items"],
            points: [{ label: "2026-03-01", values: [0] }],
          }}
        />,
      ),
    ).toContain("Nothing recorded in this period");

    const lineHtml = renderToStaticMarkup(
      <AnalyticsChartView
        chart={{
          key: "trend",
          title: "Trend",
          type: "LINE",
          unit: "COUNT",
          series: ["Opened", "Resolved"],
          points: [
            { label: "2026-03-01", values: [4, 2] },
            { label: "2026-03-02", values: [7, 5] },
          ],
        }}
      />,
    );
    expect(lineHtml).toContain("<polyline");
    expect(lineHtml).toContain("Opened");
    expect(lineHtml).toContain("1 Mar");

    const donutHtml = renderToStaticMarkup(
      <AnalyticsChartView
        chart={{
          key: "status",
          title: "By status",
          type: "DONUT",
          unit: "COUNT",
          series: ["Tickets"],
          points: [
            { label: "OPEN", values: [3] },
            { label: "CLOSED", values: [7] },
          ],
        }}
      />,
    );
    expect(donutHtml).toContain("<circle");
    expect(donutHtml).toContain("OPEN");

    const manySlicesHtml = renderToStaticMarkup(
      <AnalyticsChartView
        chart={{
          key: "many",
          title: "Many categories",
          type: "DONUT",
          unit: "COUNT",
          series: ["Count"],
          points: ["A", "B", "C", "D", "E", "F"].map((label, idx) => ({ label, values: [idx + 1] })),
        }}
      />,
    );
    expect(manySlicesHtml).not.toContain("<circle");
  });

  it("renders AnalyticsHubIndexView grouped modules and AnalyticsReportPageView report sections", () => {
    const modules = [
      {
        key: "security",
        label: "Gate and visitors",
        group: "Security",
        description: "Visitors, deliveries, domestic help and traffic at each gate",
        scope: "COMMUNITY" as const,
        pages: [{ key: "visitors", label: "Visitors", description: "Entries, exits and refusals" }],
      },
    ];
    const indexHtml = renderToStaticMarkup(
      <AnalyticsHubIndexView modules={modules} onOpenModule={() => {}} />,
    );
    expect(indexHtml).toContain("Security");
    expect(indexHtml).toContain("Gate and visitors");

    const reportHtml = renderToStaticMarkup(
      <AnalyticsReportPageView
        module={modules[0]}
        page={modules[0].pages[0]}
        from="2026-12-01"
        to="2026-12-24"
        maxDate="2026-12-24"
        onSelectPage={() => {}}
        onChangePeriod={() => {}}
        resolveLink={(link) => (link === "/visitors" ? "/visitor-entry" : null)}
        report={{
          module: "security",
          page: "visitors",
          from: "2026-12-01",
          to: "2026-12-24",
          generatedAt: "2026-12-24T10:00:00Z",
          kpis: [
            { key: "entries", label: "Visitors who entered", value: 42, unit: "COUNT", previous: 35, better: "UP", link: "/visitors" },
            { key: "unmapped", label: "Unmapped", value: 1, unit: "COUNT", previous: null, better: "NEITHER", link: "/missing" },
          ],
          attention: [
            { key: "waiting", label: "Visitors waiting for an answer", count: 3, severity: "WARNING", link: "/visitors" },
          ],
          charts: [],
          tables: [
            {
              key: "gates",
              title: "Traffic by gate",
              columns: [{ key: "gate", label: "Gate", unit: null }, { key: "entered", label: "Entered", unit: "COUNT" }],
              rows: [{ gate: "Main Gate", entered: 42 }],
            },
          ],
          notes: ["Only recorded rows are shown."],
        }}
      />,
    );
    expect(reportHtml).toContain("Gate and visitors analytics");
    expect(reportHtml).toContain("href=\"/visitor-entry\"");
    expect(reportHtml).not.toContain("href=\"/missing\"");
    expect(reportHtml).toContain("Visitors waiting for an answer");
    expect(reportHtml).toContain("Main Gate");
    expect(reportHtml).toContain("Only recorded rows are shown.");
  });
});
