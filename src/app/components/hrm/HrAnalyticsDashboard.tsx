import { useEffect, useState } from "react";
import { Users, UserCheck, TrendingDown, Clock, Building2, RefreshCw } from "lucide-react";
import { hrmService } from "../../../services/hrm/hrmService";
import { HrLoadProblem } from "./HrLoadProblem";
import type { HrAnalyticsDashboard, HrTrendPoint, HrWorkforceMetrics } from "../../../types/hrm";

interface Props {
  orgId: number;
}

const TENURE_BANDS: Record<string, string> = {
  less_than_1_year: "Under 1 year",
  "1_to_3_years": "1–3 years",
  "3_to_5_years": "3–5 years",
  "5_to_10_years": "5–10 years",
  over_10_years: "Over 10 years",
};

function KpiCard({ label, value, icon: Icon, sub }: { label: string; value: string | number; icon: React.ElementType; sub?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-2">
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function BarChart({ data, color = "#6366f1" }: { data: HrTrendPoint[]; color?: string }) {
  if (!data.length) return <p className="text-sm text-muted-foreground">No data</p>;
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1 h-24">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center flex-1 gap-1">
          <div
            className="w-full rounded-t"
            style={{ height: `${(d.value / max) * 80}px`, backgroundColor: color, minHeight: d.value > 0 ? "4px" : "0" }}
          />
          <span className="text-[10px] text-muted-foreground leading-none truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function HrAnalyticsDashboardPage({ orgId }: Props) {
  const [dashboard, setDashboard] = useState<HrAnalyticsDashboard | null>(null);
  const [headcountTrend, setHeadcountTrend] = useState<HrTrendPoint[]>([]);
  const [attritionTrend, setAttritionTrend] = useState<HrTrendPoint[]>([]);
  const [workforce, setWorkforce] = useState<HrWorkforceMetrics | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!orgId) return;
    setLoading(true);
    Promise.allSettled([
      hrmService.getHrAnalyticsDashboard(orgId),
      hrmService.getHeadcountTrend(orgId, 12),
      hrmService.getAttritionTrend(orgId, 12),
      hrmService.getWorkforceMetrics(orgId),
    ]).then(([d, hc, at, wf]) => {
      setDashboard(d.status === "fulfilled" ? d.value : null);
      setHeadcountTrend(hc.status === "fulfilled" ? hc.value : []);
      setAttritionTrend(at.status === "fulfilled" ? at.value : []);
      setWorkforce(wf.status === "fulfilled" ? wf.value : null);
      setLoadError(d.status === "rejected" ? d.reason : null);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [orgId]);

  if (!orgId) return <p className="text-muted-foreground">Select an organisation to view analytics.</p>;

  // Counted from the monthly figures: the server's totals do not include them.
  const exitsThisMonth = attritionTrend.at(-1)?.value;
  const headcount = headcountTrend.at(-1)?.value;
  const exitRate = exitsThisMonth === undefined || headcount === undefined || headcount + exitsThisMonth === 0
    ? null : (exitsThisMonth / (headcount + exitsThisMonth)) * 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">HR Analytics</h2>
          <p className="text-sm text-muted-foreground">Workforce insights and trends</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-sm hover:bg-accent">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4 h-24 animate-pulse" />
          ))}
        </div>
      ) : dashboard ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard label="Total Employees" value={dashboard.totalEmployees} icon={Users} />
          <KpiCard label="Active" value={dashboard.activeEmployees} icon={UserCheck} />
          <KpiCard label="Average Tenure" value={`${Math.round(dashboard.avgTenureMonths)} months`} icon={Clock} />
          <KpiCard label="Exits This Month" value={exitsThisMonth ?? "—"} icon={TrendingDown} sub={exitRate === null ? undefined : `${exitRate.toFixed(1)}% of staff`} />
        </div>
      ) : (
        <HrLoadProblem error={loadError} allowed="employees" onRetry={load} />
      )}

      {dashboard && <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">Headcount Trend (12 months)</h3>
          <BarChart data={headcountTrend} color="#6366f1" />
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="text-sm font-semibold">Attrition Trend (12 months)</h3>
          <BarChart data={attritionTrend} color="#f43f5e" />
        </div>
      </div>}

      {dashboard && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Building2 className="h-4 w-4" /> Department Breakdown</h3>
            <div className="space-y-2">
              {dashboard.departmentBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                dashboard.departmentBreakdown.map((d, i) => {
                  const max = Math.max(...dashboard.departmentBreakdown.map(x => x.count), 1);
                  return (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-28 text-xs text-muted-foreground truncate">{d.department}</span>
                      <div className="flex-1 bg-muted rounded h-2">
                        <div className="bg-primary h-2 rounded" style={{ width: `${(d.count / max) * 100}%` }} />
                      </div>
                      <span className="text-xs font-medium w-6 text-right">{d.count}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Clock className="h-4 w-4" /> Time With the Organisation</h3>
            <div className="space-y-2">
              {!workforce || workforce.totalActive === 0 ? (
                <p className="text-sm text-muted-foreground">No data</p>
              ) : (
                Object.entries(TENURE_BANDS).map(([band, label]) => {
                  const count = workforce.tenureBands[band] ?? 0;
                  return (
                    <div key={band} className="flex items-center gap-2">
                      <span className="w-28 text-xs text-muted-foreground">{label}</span>
                      <div className="flex-1 bg-muted rounded h-2">
                        <div className="bg-primary h-2 rounded" style={{ width: `${(count / workforce.totalActive) * 100}%` }} />
                      </div>
                      <span className="text-xs font-medium w-6 text-right">{count}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
