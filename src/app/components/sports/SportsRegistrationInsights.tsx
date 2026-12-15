import { useMemo, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CalendarDays,
  LineChart as LineChartIcon,
  Minus,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import type { SportsAnalyticsRegistrationRow } from "../../../services/admin/analyticsService";
import {
  buildRegistrationInsights,
  DAILY_WINDOW_DAYS,
  type InsightSlice,
} from "../../../services/sports/sportsRegistrationInsights";

const TOOLTIP_STYLE = {
  background: "#12132d",
  border: "1px solid rgba(99, 102, 241, 0.3)",
  borderRadius: "14px",
  color: "#e8eaf6",
  boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
  padding: "10px 14px",
};
const TOOLTIP_LABEL = { color: "#e8eaf6", fontWeight: 700, marginBottom: "4px" };
const AXIS_TICK = { fill: "#8b8fc8", fontSize: 11, fontWeight: 500 };

const TONE_GRADIENTS: Record<string, string> = {
  indigo: "from-indigo-500 to-violet-600 shadow-indigo-500/25",
  emerald: "from-emerald-500 to-teal-600 shadow-emerald-500/25",
  violet: "from-violet-500 to-purple-600 shadow-violet-500/25",
  pink: "from-pink-500 to-rose-500 shadow-pink-500/25",
  sky: "from-sky-500 to-blue-600 shadow-sky-500/25",
  amber: "from-amber-500 to-orange-500 shadow-amber-500/25",
  teal: "from-teal-500 to-cyan-600 shadow-teal-500/25",
};

interface InsightCardProps {
  title: string;
  subtitle: string;
  icon: typeof TrendingUp;
  tone: keyof typeof TONE_GRADIENTS;
  badge?: string;
  className?: string;
  children: ReactNode;
}

function InsightCard({ title, subtitle, icon: Icon, tone, badge, className = "", children }: InsightCardProps) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm ${className}`}>
      <header className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md ${TONE_GRADIENTS[tone]}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="m-0 truncate text-xs font-extrabold text-foreground">{title}</h3>
            <p className="m-0 mt-0.5 text-[11px] leading-snug text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {badge && (
          <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[10px] font-bold text-muted-foreground">{badge}</span>
        )}
      </header>
      <div className="p-3 sm:p-4">{children}</div>
    </section>
  );
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
      <BarChart3 className="mb-2 h-6 w-6 text-muted-foreground/40" aria-hidden="true" />
      <p className="m-0 text-[11px] font-semibold text-muted-foreground">{message}</p>
    </div>
  );
}

function StatChip({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "neutral" | "up" | "down" | "flat";
}) {
  const toneClass =
    tone === "up"
      ? "border-emerald-200/70 bg-emerald-50/70 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
      : tone === "down"
        ? "border-rose-200/70 bg-rose-50/70 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        : tone === "flat"
          ? "border-slate-200/70 bg-slate-50/70 text-slate-600 dark:border-slate-600/40 dark:bg-slate-500/10 dark:text-slate-300"
          : "border-border/70 bg-muted/30 text-foreground";
  const Icon = tone === "up" ? ArrowUpRight : tone === "down" ? ArrowDownRight : tone === "flat" ? Minus : null;

  return (
    <div className={`rounded-xl border p-2.5 ${toneClass}`}>
      <p className="m-0 text-[9px] font-extrabold uppercase tracking-wide opacity-75">{label}</p>
      <p className="m-0 mt-1 flex items-center gap-1 text-lg font-extrabold tabular-nums leading-none">
        {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
        {value}
      </p>
      {hint && <p className="m-0 mt-1 text-[10px] font-medium opacity-75">{hint}</p>}
    </div>
  );
}

function LegendChips({ slices, total }: { slices: InsightSlice[]; total: number }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {slices.map((slice) => (
        <span
          key={slice.name}
          className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/30 px-2 py-1 text-[10px] font-semibold text-foreground"
        >
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: slice.color }} aria-hidden="true" />
          {slice.name}
          <span className="font-extrabold tabular-nums">{slice.value}</span>
          {total > 0 && <span className="text-muted-foreground">{Math.round((slice.value / total) * 100)}%</span>}
        </span>
      ))}
    </div>
  );
}

export function SportsRegistrationInsights({ registrations }: { registrations: SportsAnalyticsRegistrationRow[] }) {
  const insights = useMemo(() => buildRegistrationInsights(registrations ?? []), [registrations]);
  const { growth } = insights;
  const genderTotal = insights.genderSplit.reduce((sum, slice) => sum + slice.value, 0);
  const statusTotal = insights.statusSplit.reduce((sum, slice) => sum + slice.value, 0);
  const ageTotal = insights.ageGroups.reduce((sum, group) => sum + group.count, 0);
  const confirmedCount = insights.statusSplit.find((slice) => slice.name === "Confirmed")?.value ?? 0;
  const pendingCount = insights.statusSplit.find((slice) => slice.name === "Pending")?.value ?? 0;
  const confirmedPct = statusTotal ? Math.round((confirmedCount / statusTotal) * 100) : 0;
  const wowTone = growth.weekOverWeekPct == null ? "flat" : growth.weekOverWeekPct > 0 ? "up" : growth.weekOverWeekPct < 0 ? "down" : "flat";
  const wowValue =
    growth.weekOverWeekPct == null ? "—" : `${growth.weekOverWeekPct > 0 ? "+" : ""}${growth.weekOverWeekPct}%`;

  return (
    <section id="registration-insights" className="scroll-mt-4 space-y-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="m-0 flex items-center gap-2 text-sm font-extrabold tracking-tight text-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            Registration intelligence
          </h2>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            Who is registering, when they sign up, and whether promotion is building momentum.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
          <span className="rounded-full bg-indigo-500/10 px-2 py-1 text-indigo-700 dark:text-indigo-300">
            {insights.total} active entries
          </span>
          <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-emerald-700 dark:text-emerald-300">
            {insights.sportRegistrations.length} sports
          </span>
          <span className="rounded-full bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-300">
            Last {DAILY_WINDOW_DAYS} days
          </span>
        </div>
      </div>

      {insights.total === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="m-0 text-xs font-bold text-foreground">No registrations match these filters</p>
          <p className="m-0 mt-1 text-[11px] text-muted-foreground">Registration charts appear once participants sign up for the selected events.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Registration growth — daily sign-ups plus the cumulative curve */}
          <InsightCard
            title="Registration growth"
            subtitle="Daily sign-ups and the cumulative total over the last 30 days"
            icon={TrendingUp}
            tone="indigo"
            badge={`${growth.windowTotal} in range`}
            className="lg:col-span-8"
          >
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatChip label="In range" value={growth.windowTotal} hint={`${growth.activeDays} active days`} />
              <StatChip label="Avg / day" value={growth.averagePerDay} hint="30-day average" />
              <StatChip
                label="Peak day"
                value={growth.peakDay?.count ?? 0}
                hint={growth.peakDay ? `${growth.peakDay.weekday} · ${growth.peakDay.label}` : "No sign-ups yet"}
              />
              <StatChip
                label="Week over week"
                value={wowValue}
                hint={`${growth.thisWeek} this week · ${growth.previousWeek} before`}
                tone={wowTone}
              />
            </div>
            {insights.daily.length ? (
              <ResponsiveContainer width="100%" height={230}>
                <ComposedChart data={insights.daily} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="registrationCumulativeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(99, 102, 241, 0.08)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                  <YAxis yAxisId="daily" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis yAxisId="cumulative" orientation="right" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL}
                    labelFormatter={(label, payload) => {
                      const weekday = (payload?.[0]?.payload as { weekday?: string } | undefined)?.weekday;
                      return weekday ? `${weekday} · ${String(label)}` : String(label);
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", color: "#8b8fc8", paddingTop: "8px" }} />
                  <Bar yAxisId="daily" dataKey="count" name="Daily sign-ups" fill="#818cf8" radius={[3, 3, 0, 0]} barSize={10} isAnimationActive={false} />
                  <Line
                    yAxisId="cumulative"
                    type="monotone"
                    dataKey="cumulative"
                    name="Cumulative registrations"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No registration dates are available for the selected filters." />
            )}
          </InsightCard>

          {/* Registration status donut */}
          <InsightCard
            title="Registration status"
            subtitle="Confirmed, registered and pending entries"
            icon={UserCheck}
            tone="emerald"
            badge={`${statusTotal} entries`}
            className="lg:col-span-4"
          >
            {insights.statusSplit.length ? (
              <>
                <div className="relative">
                  <ResponsiveContainer width="100%" height={186}>
                    <PieChart>
                      <Pie
                        data={insights.statusSplit}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {insights.statusSplit.map((slice) => (
                          <Cell key={slice.name} fill={slice.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL}
                        formatter={(value, name) => [
                          `${value} · ${statusTotal ? Math.round((Number(value) / statusTotal) * 100) : 0}%`,
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold tabular-nums leading-none text-foreground">{statusTotal}</span>
                    <span className="mt-1 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">entries</span>
                  </div>
                </div>
                <LegendChips slices={insights.statusSplit} total={statusTotal} />
                <div className="mt-3 rounded-xl border border-border/60 bg-muted/20 p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-foreground">
                    <span>Confirmed share</span>
                    <span className="tabular-nums">{confirmedPct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                      style={{ width: `${confirmedPct}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="m-0 mt-1.5 text-[10px] text-muted-foreground">
                    {pendingCount} pending · {Math.max(0, statusTotal - confirmedCount - pendingCount)} in other states
                  </p>
                </div>
              </>
            ) : (
              <EmptyChart message="No active registration statuses to chart." />
            )}
          </InsightCard>

          {/* Sport-wise registrations */}
          <InsightCard
            title="Sport-wise registrations"
            subtitle="Which sports are pulling the most entries"
            icon={BarChart3}
            tone="violet"
            badge={`${insights.sportRegistrations.length} sports`}
            className="lg:col-span-7"
          >
            {insights.sportRegistrations.length ? (
              <ResponsiveContainer width="100%" height={Math.max(200, insights.sportRegistrations.length * 34)}>
                <BarChart
                  data={insights.sportRegistrations}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 4, bottom: 4 }}
                  barCategoryGap={8}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(99, 102, 241, 0.08)" horizontal={false} />
                  <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={106} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL} formatter={(value) => `${value} registrations`} />
                  <Bar dataKey="value" name="Registrations" radius={[0, 6, 6, 0]} barSize={16} isAnimationActive={false}>
                    {insights.sportRegistrations.map((slice) => (
                      <Cell key={slice.name} fill={slice.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No sport registrations to chart." />
            )}
          </InsightCard>

          {/* Boys / Girls / Men / Women donut */}
          <InsightCard
            title="Boys, girls, men & women"
            subtitle="Registration split by gender and age"
            icon={Users}
            tone="pink"
            badge={`${genderTotal} participants`}
            className="lg:col-span-5"
          >
            {insights.genderSplit.length ? (
              <>
                <div className="relative">
                  <ResponsiveContainer width="100%" height={186}>
                    <PieChart>
                      <Pie
                        data={insights.genderSplit}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {insights.genderSplit.map((slice) => (
                          <Cell key={slice.name} fill={slice.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelStyle={TOOLTIP_LABEL}
                        formatter={(value, name) => [
                          `${value} · ${genderTotal ? Math.round((Number(value) / genderTotal) * 100) : 0}%`,
                          name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold tabular-nums leading-none text-foreground">{genderTotal}</span>
                    <span className="mt-1 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">profiles</span>
                  </div>
                </div>
                <LegendChips slices={insights.genderSplit} total={genderTotal} />
              </>
            ) : (
              <EmptyChart message="Gender and age details are not available for these registrations." />
            )}
          </InsightCard>

          {/* Daily registrations line */}
          <InsightCard
            title="Daily registrations"
            subtitle="Daily sign-ups with a 7-day moving average"
            icon={LineChartIcon}
            tone="sky"
            badge={`${growth.activeDays} active days`}
            className="lg:col-span-7"
          >
            {insights.daily.length ? (
              <ResponsiveContainer width="100%" height={230}>
                <LineChart data={insights.daily} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(56, 189, 248, 0.12)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={18} />
                  <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={TOOLTIP_LABEL}
                    labelFormatter={(label, payload) => {
                      const weekday = (payload?.[0]?.payload as { weekday?: string } | undefined)?.weekday;
                      return weekday ? `${weekday} · ${String(label)}` : String(label);
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px", color: "#8b8fc8", paddingTop: "8px" }} />
                  <Line type="monotone" dataKey="count" name="Daily sign-ups" stroke="#6366f1" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
                  <Line type="monotone" dataKey="average7" name="7-day average" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No daily registration history is available." />
            )}
          </InsightCard>

          {/* Age-group participation bar */}
          <InsightCard
            title="Age-group participation"
            subtitle="Where each age bracket registers"
            icon={CalendarDays}
            tone="amber"
            badge={`${ageTotal} aged entries`}
            className="lg:col-span-5"
          >
            {ageTotal > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={insights.ageGroups} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(245, 158, 11, 0.12)" vertical={false} />
                    <XAxis dataKey="group" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                    <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      labelStyle={TOOLTIP_LABEL}
                      formatter={(value, name, item) => [
                        `${value} · ${(item?.payload as { percentage?: number } | undefined)?.percentage ?? 0}%`,
                        name,
                      ]}
                    />
                    <Bar dataKey="count" name="Participants" radius={[6, 6, 0, 0]} barSize={38} isAnimationActive={false}>
                      {insights.ageGroups.map((group) => (
                        <Cell key={group.group} fill={group.color} />
                      ))}
                      <LabelList dataKey="count" position="top" fill="#64748b" fontSize={10} fontWeight={700} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {insights.ageGroups.map((group) => (
                    <span key={group.group} className="rounded-full bg-muted/40 px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                      {group.group}: <span className="font-extrabold text-foreground">{group.percentage}%</span>
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <EmptyChart message="Participant ages are not available for these registrations." />
            )}
          </InsightCard>

          {/* Community / block participation */}
          <InsightCard
            title="Community & block participation"
            subtitle="Registration records by residence block"
            icon={Building2}
            tone="teal"
            badge={`${insights.blockParticipation.length} blocks`}
            className="lg:col-span-12"
          >
            {insights.blockParticipation.length ? (
              <ResponsiveContainer width="100%" height={Math.max(200, insights.blockParticipation.length * 30)}>
                <BarChart
                  data={insights.blockParticipation}
                  layout="vertical"
                  margin={{ top: 4, right: 28, left: 4, bottom: 4 }}
                  barCategoryGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(20, 184, 166, 0.12)" horizontal={false} />
                  <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={112} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL} formatter={(value) => `${value} registrations`} />
                  <Bar dataKey="value" name="Registrations" radius={[0, 6, 6, 0]} barSize={14} isAnimationActive={false}>
                    {insights.blockParticipation.map((slice) => (
                      <Cell key={slice.name} fill={slice.color} />
                    ))}
                    <LabelList dataKey="value" position="right" fill="#64748b" fontSize={10} fontWeight={700} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No flat or block details are available for these registrations." />
            )}
          </InsightCard>
        </div>
      )}
    </section>
  );
}
