import type { ReactNode } from "react";
import {
  analyticsTableToCsv,
  describeAnalyticsChange,
  formatAnalyticsValue,
  isoLocalDate,
  lastAnalyticsDays,
  type AnalyticsUnitValue,
} from "../lib/analyticsFormat";
import { cn } from "../lib/cn";
import { AnalyticsChartView, type AnalyticsChartData } from "./AnalyticsChartView";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardContent } from "./Card";
import { EmptyState } from "./EmptyState";
import { NotificationBanner } from "./NotificationBanner";
import { PageHeader } from "./PageHeader";
import { Spinner } from "./Spinner";
import { StatCard } from "./StatCard";

export interface AnalyticsModulePageSummary {
  key: string;
  label: string;
  description: string;
}

export interface AnalyticsModuleSummary {
  key: string;
  label: string;
  group: string;
  description: string;
  scope: "COMMUNITY" | "PLATFORM" | "WORKSPACE" | "PERSONAL";
  pages: readonly AnalyticsModulePageSummary[];
}

export interface AnalyticsReportKpi {
  key: string;
  label: string;
  value: number | null;
  unit: AnalyticsUnitValue;
  previous: number | null;
  better: "UP" | "DOWN" | "NEITHER";
  link: string | null;
}

export interface AnalyticsReportAttention {
  key: string;
  label: string;
  count: number;
  severity: "INFO" | "WARNING" | "CRITICAL";
  link: string | null;
}

export interface AnalyticsReportTableColumn {
  key: string;
  label: string;
  unit: AnalyticsUnitValue | null;
}

export interface AnalyticsReportTable {
  key: string;
  title: string;
  columns: readonly AnalyticsReportTableColumn[];
  rows: readonly Record<string, string | number | null>[];
}

export interface AnalyticsReportData {
  module: string;
  page: string;
  from: string;
  to: string;
  generatedAt: string;
  kpis: readonly AnalyticsReportKpi[];
  attention: readonly AnalyticsReportAttention[];
  charts: readonly AnalyticsChartData[];
  tables: readonly AnalyticsReportTable[];
  notes: readonly string[];
}

export interface AnalyticsHubIndexViewProps {
  title?: string;
  description?: string;
  modules: readonly AnalyticsModuleSummary[] | null | undefined;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  onRetry?: () => void;
  onOpenModule: (moduleKey: string) => void;
}

export interface AnalyticsReportViewProps {
  report: AnalyticsReportData;
  resolveLink?: (link: string | null) => string | null;
  renderLink?: (to: string, children: ReactNode, className?: string) => ReactNode;
}

export interface AnalyticsReportPageViewProps {
  module: AnalyticsModuleSummary;
  page: AnalyticsModulePageSummary;
  from: string;
  to: string;
  maxDate?: string;
  report: AnalyticsReportData | null | undefined;
  loading?: boolean;
  fetching?: boolean;
  error?: string;
  onBack?: () => void;
  onSelectPage: (pageKey: string) => void;
  onChangePeriod: (range: { from: string; to: string }) => void;
  onRefresh?: () => void;
  resolveLink?: (backendLink: string | null) => string | null;
  onNavigateLink?: (href: string) => void;
}

const PERIOD_PRESETS = [7, 30, 90, 365] as const;

const defaultRenderLink = (to: string, children: ReactNode, className?: string) => (
  <a href={to} className={className}>
    {children}
  </a>
);

function BarChartIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-[var(--primary)]" aria-hidden="true">
      <path d="M3 16.5a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 1 1.5 0v4.5a.75.75 0 0 1-.75.75ZM10 16.5a.75.75 0 0 1-.75-.75V4.25a.75.75 0 0 1 1.5 0v11.5a.75.75 0 0 1-.75.75ZM17 16.5a.75.75 0 0 1-.75-.75v-7.5a.75.75 0 0 1 1.5 0v7.5a.75.75 0 0 1-.75.75Z" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/** Lists all Analytics Hub modules available to the signed-in user, grouped by section. */
export function AnalyticsHubIndexView({
  title = "Analytics",
  description = "Figures for each part of your community",
  modules,
  loading = false,
  error = "",
  emptyMessage = "There are no analytics for your role in this community.",
  onRetry,
  onOpenModule,
}: AnalyticsHubIndexViewProps) {
  const groups = new Map<string, AnalyticsModuleSummary[]>();
  for (const module of modules ?? []) {
    groups.set(module.group, [...(groups.get(module.group) ?? []), module]);
  }

  return (
    <div className="space-y-6 text-left">
      <PageHeader title={title} description={description} />
      {loading ? (
        <div className="grid min-h-48 place-items-center">
          <Spinner label="Loading analytics" />
        </div>
      ) : error ? (
        <NotificationBanner variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
              </Button>
            ) : null}
          </div>
        </NotificationBanner>
      ) : !modules || modules.length === 0 ? (
        <EmptyState title="No analytics available" description={emptyMessage} />
      ) : (
        Array.from(groups.entries()).map(([group, groupModules]) => (
          <section key={group} className="space-y-2.5">
            <h2 className="text-sm font-bold text-[var(--foreground)]">{group}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groupModules.map((module) => (
                <button
                  key={module.key}
                  type="button"
                  onClick={() => onOpenModule(module.key)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-left shadow-sm transition-colors hover:border-[var(--primary)]"
                >
                  <div className="flex items-center gap-2 font-bold text-[var(--foreground)]">
                    <BarChartIcon />
                    <span>{module.label}</span>
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted-foreground)]">{module.description}</p>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                    {module.pages.map((page) => page.label).join(" · ")}
                  </p>
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/** Renders a single Analytics Hub module page with page tabs, date controls, KPIs, alerts, charts, and CSV tables. */
export function AnalyticsReportPageView({
  module,
  page,
  from,
  to,
  maxDate = isoLocalDate(new Date()),
  report,
  loading = false,
  fetching = false,
  error = "",
  onBack,
  onSelectPage,
  onChangePeriod,
  onRefresh,
  resolveLink = (link) => link,
  onNavigateLink,
}: AnalyticsReportPageViewProps) {
  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="All analytics"
              className="rounded-lg p-2 text-[var(--foreground)] hover:bg-[var(--muted)]"
            >
              <ChevronLeftIcon />
            </button>
          ) : null}
          <div>
            <h1 className="font-heading text-xl font-bold text-[var(--foreground)]">{module.label} analytics</h1>
            <p className="text-sm text-[var(--muted-foreground)]">{page.description}</p>
          </div>
        </div>
        {onRefresh ? (
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={fetching}>
            {fetching ? "Refreshing…" : "Refresh"}
          </Button>
        ) : null}
      </div>

      <nav aria-label={`${module.label} pages`} className="flex gap-2 overflow-x-auto pb-1">
        {module.pages.map((candidate) => {
          const active = candidate.key === page.key;
          return (
            <button
              key={candidate.key}
              type="button"
              onClick={() => onSelectPage(candidate.key)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
              )}
            >
              {candidate.label}
            </button>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {PERIOD_PRESETS.map((days) => {
          const period = lastAnalyticsDays(days);
          const chosen = period.from === from && period.to === to;
          return (
            <button
              key={days}
              type="button"
              aria-pressed={chosen}
              onClick={() => onChangePeriod(period)}
              className={cn(
                "rounded-lg border border-[var(--border)] px-3 py-1.5 font-medium transition-colors",
                chosen
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]",
              )}
            >
              {days === 365 ? "1 year" : `${days} days`}
            </button>
          );
        })}
        <label className="flex items-center gap-2 text-[var(--foreground)]">
          <span>From</span>
          <input
            type="date"
            value={from}
            max={to}
            onChange={(event) => event.target.value && onChangePeriod({ from: event.target.value, to })}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]"
          />
        </label>
        <label className="flex items-center gap-2 text-[var(--foreground)]">
          <span>To</span>
          <input
            type="date"
            value={to}
            min={from}
            max={maxDate}
            onChange={(event) => event.target.value && onChangePeriod({ from, to: event.target.value })}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-sm text-[var(--foreground)]"
          />
        </label>
      </div>

      {from > to ? (
        <NotificationBanner variant="error">The first day is after the last day.</NotificationBanner>
      ) : loading ? (
        <div className="grid min-h-48 place-items-center">
          <Spinner label="Loading figures" />
        </div>
      ) : error ? (
        <NotificationBanner variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            {onRefresh ? (
              <Button variant="outline" size="sm" onClick={onRefresh}>
                Try again
              </Button>
            ) : null}
          </div>
        </NotificationBanner>
      ) : report ? (
        <AnalyticsReportView
          report={report}
          resolveLink={resolveLink}
          renderLink={(toHref, children, className) => (
            <a
              href={toHref}
              className={className}
              onClick={(event) => {
                if (onNavigateLink) {
                  event.preventDefault();
                  onNavigateLink(toHref);
                }
              }}
            >
              {children}
            </a>
          )}
        />
      ) : null}
    </div>
  );
}

function ReportTableCard({ report, table }: { report: AnalyticsReportData; table: AnalyticsReportTable }) {
  const download = () => {
    const csv = analyticsTableToCsv(table);
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${report.module}-${table.key}-${report.from}-to-${report.to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--foreground)]">{table.title}</h2>
          {table.rows.length > 0 ? (
            <Button size="sm" variant="outline" onClick={download}>
              Export CSV
            </Button>
          ) : null}
        </div>
        {table.rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">Nothing recorded in this period</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  {table.columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={`p-2 font-medium text-[var(--muted-foreground)] ${column.unit ? "text-right" : "text-left"}`}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[var(--border)] last:border-0">
                    {table.columns.map((column) => (
                      <td key={column.key} className={`p-2 ${column.unit ? "text-right" : "text-left"}`}>
                        {formatAnalyticsValue(row[column.key], column.unit)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Shared Analytics Hub report renderer (KPIs, attention items, charts, CSV-exportable tables, and notes). */
export function AnalyticsReportView({
  report,
  resolveLink = (link) => link,
  renderLink = defaultRenderLink,
}: AnalyticsReportViewProps) {
  return (
    <div className="space-y-6">
      {report.kpis.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {report.kpis.map((kpi) => {
            const change = describeAnalyticsChange(kpi);
            const target = resolveLink(kpi.link);
            const trendDirection = change?.tone === "good" ? "up" : change?.tone === "bad" ? "down" : "flat";
            const card = (
              <StatCard
                key={kpi.key}
                label={kpi.label}
                value={formatAnalyticsValue(kpi.value, kpi.unit)}
                trend={change ? { direction: trendDirection, label: `${change.text} vs prior` } : undefined}
                className={target ? "transition-colors hover:border-[var(--mana-border-hover)]" : undefined}
              />
            );
            return target ? (
              <div key={kpi.key}>{renderLink(target, card, "block")}</div>
            ) : (
              card
            );
          })}
        </div>
      ) : null}

      {report.attention.length > 0 ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Needs attention</h2>
            <ul className="space-y-2">
              {report.attention.map((item) => {
                const target = resolveLink(item.link);
                const variant = item.severity === "CRITICAL" ? "danger" : item.severity === "WARNING" ? "warning" : "info";
                return (
                  <li key={item.key} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant={variant}>{formatAnalyticsValue(item.count, "COUNT")}</Badge>
                      <span>{item.label}</span>
                    </div>
                    {target ? renderLink(target, "Open", "text-sm font-medium text-[var(--primary)] hover:underline") : null}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {report.charts.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {report.charts.map((chart) => (
            <Card key={chart.key}>
              <CardContent className="space-y-3 p-5">
                <h2 className="text-sm font-semibold text-[var(--foreground)]">{chart.title}</h2>
                <AnalyticsChartView chart={chart} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {report.tables.map((table) => <ReportTableCard key={table.key} report={report} table={table} />)}

      <div className="space-y-1 text-xs text-[var(--muted-foreground)]">
        {report.notes.map((note) => <p key={note}>{note}</p>)}
        <p>Updated {new Date(report.generatedAt).toLocaleString("en-IN")}</p>
      </div>
    </div>
  );
}
