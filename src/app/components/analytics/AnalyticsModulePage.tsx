import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronLeft, Download, Loader2, RefreshCw } from "lucide-react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { useAuth } from "../../../contexts/AuthContext";
import { analyticsHubService, type AnalyticsKpi, type AnalyticsReport, type AnalyticsTable } from "../../../services/analytics/analyticsHubService";
import AnalyticsChartView from "./AnalyticsCharts";
import { describeChange, formatValue, isoDate, lastDays, tableToCsv } from "./analyticsFormat";
import { useAnalyticsModules } from "./AnalyticsHub";

const PERIODS = [7, 30, 90, 365];
const TONES = { good: "text-emerald-600", bad: "text-red-500", neutral: "text-muted-foreground" };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Any page of any module: the server sends the figures and this draws them. */
export default function AnalyticsModulePage() {
  const { module: moduleKey = "", page: pageKey } = useParams();
  const [search, setSearch] = useSearchParams();
  const { user } = useAuth();
  const modules = useAnalyticsModules();
  const module = modules.data?.find((candidate) => candidate.key === moduleKey);
  const page = module?.pages.find((candidate) => candidate.key === pageKey);

  const standard = lastDays(30);
  const from = ISO_DATE.test(search.get("from") ?? "") ? search.get("from")! : standard.from;
  const to = ISO_DATE.test(search.get("to") ?? "") ? search.get("to")! : standard.to;
  const setPeriod = (period: { from: string; to: string }) => setSearch(period, { replace: true });

  const report = useQuery({
    queryKey: ["analytics-hub", user?.userId, user?.communityId, moduleKey, pageKey, from, to],
    queryFn: () => analyticsHubService.report(moduleKey, pageKey!, from, to),
    enabled: Boolean(page) && from <= to,
    staleTime: 60_000,
    retry: false,
  });

  if (modules.isPending) return <Loading />;
  if (modules.isError) return <Message text="Analytics could not be loaded." onRetry={() => modules.refetch()} />;
  if (!module) return <Message text="These analytics are not available for your role in this community." />;
  if (!page) return <Navigate to={{ pathname: `/analytics/${module.key}/${module.pages[0].key}`, search: search.toString() }} replace />;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 text-left">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link to="/analytics" aria-label="All analytics" className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">{module.label} analytics</h1>
            <p className="text-sm text-muted-foreground">{page.description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => report.refetch()}
          disabled={report.isFetching}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={report.isFetching ? "w-4 h-4 animate-spin" : "w-4 h-4"} />
          Refresh
        </button>
      </div>

      <nav aria-label={`${module.label} pages`} className="flex gap-2 overflow-x-auto">
        {module.pages.map((candidate) => (
          <Link
            key={candidate.key}
            to={{ pathname: `/analytics/${module.key}/${candidate.key}`, search: search.toString() }}
            aria-current={candidate.key === page.key ? "page" : undefined}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${candidate.key === page.key ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
          >
            {candidate.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-2 flex-wrap text-sm">
        {PERIODS.map((days) => {
          const period = lastDays(days);
          const chosen = period.from === from && period.to === to;
          return (
            <button
              key={days}
              type="button"
              aria-pressed={chosen}
              onClick={() => setPeriod(period)}
              className={`px-3 py-1.5 rounded-lg border border-border font-medium ${chosen ? "bg-primary text-primary-foreground" : ""}`}
            >
              {days === 365 ? "1 year" : `${days} days`}
            </button>
          );
        })}
        <label className="flex items-center gap-2">
          From
          <input type="date" value={from} max={to} onChange={(event) => event.target.value && setPeriod({ from: event.target.value, to })} className="bg-card rounded-lg border border-border px-2 py-1" />
        </label>
        <label className="flex items-center gap-2">
          To
          <input type="date" value={to} min={from} max={isoDate(new Date())} onChange={(event) => event.target.value && setPeriod({ from, to: event.target.value })} className="bg-card rounded-lg border border-border px-2 py-1" />
        </label>
      </div>

      {from > to ? (
        <Message text="The first day is after the last day." />
      ) : report.isPending ? (
        <Loading />
      ) : report.isError ? (
        <Message text={report.error.message || "These figures could not be loaded."} onRetry={() => report.refetch()} />
      ) : (
        <ReportView report={report.data} />
      )}
    </div>
  );
}

export function ReportView({ report }: { report: AnalyticsReport }) {
  return (
    <>
      {report.kpis.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {report.kpis.map((kpi) => <KpiCard key={kpi.key} kpi={kpi} />)}
        </div>
      )}
      {report.attention.length > 0 && (
        <section className="bg-card rounded-xl border border-border p-4 space-y-2">
          <h2 className="text-sm font-bold">Needs attention</h2>
          <ul className="space-y-2">
            {report.attention.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-sm">
                <AlertTriangle className={item.severity === "CRITICAL" ? "w-4 h-4 text-red-500" : "w-4 h-4 text-orange-500"} />
                <span className="font-bold">{formatValue(item.count, "COUNT")}</span>
                <span>{item.label}</span>
                {item.link && <Link to={item.link} className="text-sm font-medium text-primary" aria-label={`Open: ${item.label}`}>Open</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {report.charts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {report.charts.map((chart) => (
            <section key={chart.key} className="bg-card rounded-xl border border-border p-4 space-y-2">
              <h2 className="text-sm font-bold">{chart.title}</h2>
              <AnalyticsChartView chart={chart} />
            </section>
          ))}
        </div>
      )}
      {report.tables.map((table) => <TableView key={table.key} table={table} report={report} />)}
      <div className="space-y-2 text-xs text-muted-foreground">
        {report.notes.map((note) => <p key={note}>{note}</p>)}
        <p>Updated {new Date(report.generatedAt).toLocaleString("en-IN")}</p>
      </div>
    </>
  );
}

function KpiCard({ kpi }: { kpi: AnalyticsKpi }) {
  const change = describeChange(kpi);
  const body = (
    <>
      <div className="text-xs text-muted-foreground">{kpi.label}</div>
      <div className="text-2xl font-bold">{formatValue(kpi.value, kpi.unit)}</div>
      {change && <div className={`text-xs font-medium ${TONES[change.tone]}`}>{change.text} on the period before</div>}
    </>
  );
  const box = "bg-card rounded-xl border border-border p-4 space-y-2";
  return kpi.link ? <Link to={kpi.link} className={box}>{body}</Link> : <div className={box}>{body}</div>;
}

function TableView({ table, report }: { table: AnalyticsTable; report: AnalyticsReport }) {
  const download = () => {
    // The mark at the start tells Excel the file is UTF-8.
    const url = URL.createObjectURL(new Blob(["\uFEFF", tableToCsv(table)], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${report.module}-${table.key}-${report.from}-to-${report.to}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="bg-card rounded-xl border border-border p-4 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">{table.title}</h2>
        {table.rows.length > 0 && (
          <button type="button" onClick={download} className="flex items-center gap-2 text-sm font-medium text-primary">
            <Download className="w-4 h-4" />CSV
          </button>
        )}
      </div>
      {table.rows.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Nothing recorded in this period</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {table.columns.map((column) => (
                  <th key={column.key} scope="col" className={`p-2 font-medium ${column.unit ? "text-right" : "text-left"}`}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index} className="border-b border-border">
                  {table.columns.map((column) => (
                    <td key={column.key} className={`p-2 ${column.unit ? "text-right" : "text-left"}`}>{formatValue(row[column.key], column.unit)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Loading() {
  return <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
}

function Message({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-2 text-center" role="alert">
      <p className="text-sm text-muted-foreground">{text}</p>
      {onRetry && <button type="button" onClick={onRetry} className="text-sm font-medium text-primary">Try again</button>}
    </div>
  );
}
