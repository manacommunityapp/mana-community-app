import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnalyticsChart } from "../../../services/analytics/analyticsHubService";
import { formatValue } from "./analyticsFormat";

const COLORS = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)"];
const AXIS = { fontSize: 12, fill: "var(--muted-foreground)" };
const MAX_SLICES = COLORS.length;

/** Dates become "5 Mar" and months "Mar 2026"; anything else is shown as it is. */
function pointLabel(label: string): string {
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(label);
  if (!match) return label;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3] ?? 1));
  return date.toLocaleDateString("en-IN", match[3] ? { day: "numeric", month: "short" } : { month: "short", year: "numeric" });
}

export default function AnalyticsChartView({ chart }: { chart: AnalyticsChart }) {
  const data = chart.points.map((point) => ({
    label: pointLabel(point.label),
    ...Object.fromEntries(chart.series.map((_, index) => [`s${index}`, point.values[index] ?? 0])),
  }));
  const hasValues = chart.points.some((point) => point.values.some((value) => value !== 0));
  if (!hasValues) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Nothing recorded in this period</p>;
  }

  const format = (value: unknown) => formatValue(Number(value), chart.unit);
  const tooltip = (
    <Tooltip
      formatter={(value, name) => [format(value), name]}
      contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--foreground)" }}
    />
  );
  const legend = chart.series.length > 1 ? <Legend /> : null;
  // More slices than colours cannot be told apart, so those are drawn as bars.
  const donut = chart.type === "DONUT" && data.length <= MAX_SLICES;
  const horizontal = chart.type !== "LINE" && !donut;
  const height = horizontal ? Math.max(160, data.length * (chart.series.length * 16 + 20) + 40) : 260;

  return (
    <div role="img" aria-label={chart.title} style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        {donut ? (
          <PieChart>
            <Pie data={data} dataKey="s0" nameKey="label" innerRadius="55%" outerRadius="80%" isAnimationActive={false}>
              {data.map((point, index) => <Cell key={point.label} fill={COLORS[index]} />)}
            </Pie>
            {tooltip}
            <Legend />
          </PieChart>
        ) : horizontal ? (
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" tick={AXIS} tickFormatter={format} allowDecimals={chart.unit !== "COUNT"} />
            <YAxis type="category" dataKey="label" width={120} tick={AXIS} interval={0} />
            {tooltip}
            {legend}
            {chart.series.map((name, index) => (
              <Bar key={name} dataKey={`s${index}`} name={name} fill={COLORS[index % COLORS.length]} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            ))}
          </BarChart>
        ) : (
          <LineChart data={data} margin={{ left: 8, right: 16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={AXIS} minTickGap={24} />
            <YAxis tick={AXIS} tickFormatter={format} allowDecimals={chart.unit !== "COUNT"} width={70} />
            {tooltip}
            {legend}
            {chart.series.map((name, index) => (
              <Line key={name} dataKey={`s${index}`} name={name} stroke={COLORS[index % COLORS.length]} strokeWidth={2} dot={false} isAnimationActive={false} />
            ))}
          </LineChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
