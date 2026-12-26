import { formatAnalyticsValue, type AnalyticsUnitValue } from "../lib/analyticsFormat";

export interface AnalyticsChartSeriesPoint {
  label: string;
  values: readonly number[];
}

export interface AnalyticsChartData {
  key: string;
  title: string;
  type: "LINE" | "BAR" | "DONUT" | "FUNNEL";
  unit: AnalyticsUnitValue;
  series: readonly string[];
  points: readonly AnalyticsChartSeriesPoint[];
}

export interface AnalyticsChartViewProps {
  chart: AnalyticsChartData;
}

const SERIES_COLORS = [
  "var(--mana-accent, #4f46e5)",
  "var(--mana-success, #10b981)",
  "var(--mana-warning, #f59e0b)",
  "var(--mana-info, #06b6d4)",
  "var(--mana-danger, #dc2626)",
];

const MAX_DONUT_SLICES = SERIES_COLORS.length;

function formatPointLabel(label: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(label);
  if (!match) return label;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3] ?? 1));
  return date.toLocaleDateString("en-IN", match[3] ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" });
}

function ChartLegend({ series }: { series: readonly string[] }) {
  if (series.length <= 1) return null;
  return (
    <ul className="flex flex-wrap gap-3 text-xs text-[var(--muted-foreground)]">
      {series.map((name, index) => (
        <li key={name} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }}
          />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

function DonutChart({ chart }: { chart: AnalyticsChartData }) {
  const slices = chart.points.map((point, index) => ({
    label: formatPointLabel(point.label),
    value: Math.max(0, Number(point.values[0] ?? 0)),
    color: SERIES_COLORS[index % SERIES_COLORS.length],
  }));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  if (total <= 0) {
    return <p className="py-10 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>;
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div role="img" aria-label={chart.title} className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-40 w-40 shrink-0" aria-hidden="true">
        <g transform="rotate(-90 70 70)">
          {slices.map((slice) => {
            const length = (slice.value / total) * circumference;
            const dashOffset = -offset;
            offset += length;
            return (
              <circle
                key={slice.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="22"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </g>
        <text x="70" y="74" textAnchor="middle" className="fill-[var(--foreground)] text-xs font-bold">
          {formatAnalyticsValue(total, chart.unit)}
        </text>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2 text-xs">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
              <span className="truncate text-[var(--foreground)]">{slice.label}</span>
            </span>
            <span className="shrink-0 font-medium text-[var(--muted-foreground)]">
              {formatAnalyticsValue(slice.value, chart.unit)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HorizontalBars({ chart }: { chart: AnalyticsChartData }) {
  const maxValue = Math.max(
    1,
    ...chart.points.flatMap((point) => chart.series.map((_, index) => Math.max(0, Number(point.values[index] ?? 0)))),
  );
  return (
    <div role="img" aria-label={chart.title} className="space-y-3">
      <ChartLegend series={chart.series} />
      <div className="space-y-2.5">
        {chart.points.map((point) => (
          <div key={point.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate font-medium text-[var(--foreground)]">{formatPointLabel(point.label)}</span>
              <span className="shrink-0 text-[var(--muted-foreground)]">
                {chart.series.map((_, index) => formatAnalyticsValue(point.values[index] ?? 0, chart.unit)).join(" · ")}
              </span>
            </div>
            <div className="space-y-1">
              {chart.series.map((seriesName, index) => {
                const raw = Math.max(0, Number(point.values[index] ?? 0));
                const widthPct = Math.max(raw > 0 ? 2 : 0, Math.min(100, (raw / maxValue) * 100));
                return (
                  <div key={seriesName} className="h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length],
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChartSvg({ chart }: { chart: AnalyticsChartData }) {
  const width = 560;
  const height = 220;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 14;
  const padBottom = 30;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const allValues = chart.points.flatMap((point) => chart.series.map((_, index) => Number(point.values[index] ?? 0)));
  const maxValue = Math.max(1, ...allValues);
  const count = chart.points.length;

  const xAt = (index: number) => (count <= 1 ? padLeft + plotWidth / 2 : padLeft + (index / (count - 1)) * plotWidth);
  const yAt = (value: number) => padTop + plotHeight - (Math.max(0, value) / maxValue) * plotHeight;

  const tickValues = [maxValue, maxValue / 2, 0];
  const labelIndexes = count <= 1 ? [0] : count === 2 ? [0, 1] : [0, Math.floor((count - 1) / 2), count - 1];

  return (
    <div role="img" aria-label={chart.title} className="space-y-2">
      <ChartLegend series={chart.series} />
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full" aria-hidden="true">
        {tickValues.map((tick, index) => {
          const y = yAt(tick);
          return (
            <g key={index}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
              <text x={padLeft - 6} y={y + 4} textAnchor="end" className="fill-[var(--muted-foreground)] text-[10px]">
                {formatAnalyticsValue(Math.round(tick * 10) / 10, chart.unit)}
              </text>
            </g>
          );
        })}
        {chart.series.map((seriesName, seriesIndex) => {
          const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
          const pointsAttr = chart.points
            .map((point, index) => `${xAt(index).toFixed(1)},${yAt(Number(point.values[seriesIndex] ?? 0)).toFixed(1)}`)
            .join(" ");
          return count === 1 ? (
            <circle
              key={seriesName}
              cx={xAt(0)}
              cy={yAt(Number(chart.points[0].values[seriesIndex] ?? 0))}
              r="4"
              fill={color}
            />
          ) : (
            <polyline key={seriesName} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={pointsAttr} />
          );
        })}
        {labelIndexes.map((index) => (
          <text
            key={index}
            x={xAt(index)}
            y={height - 8}
            textAnchor={index === 0 ? "start" : index === count - 1 ? "end" : "middle"}
            className="fill-[var(--muted-foreground)] text-[10px]"
          >
            {formatPointLabel(chart.points[index].label)}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Renders an Analytics Hub LINE, BAR, DONUT, or FUNNEL chart without external charting dependencies. */
export function AnalyticsChartView({ chart }: AnalyticsChartViewProps) {
  const hasValues = chart.points.some((point) => point.values.some((value) => value !== 0));
  if (!hasValues) {
    return <p className="py-10 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>;
  }
  const useDonut = chart.type === "DONUT" && chart.points.length <= MAX_DONUT_SLICES;
  if (useDonut) return <DonutChart chart={chart} />;
  if (chart.type === "LINE") return <LineChartSvg chart={chart} />;
  return <HorizontalBars chart={chart} />;
}
