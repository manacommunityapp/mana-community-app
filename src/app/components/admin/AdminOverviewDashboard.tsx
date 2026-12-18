import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  Users,
  ShieldCheck,
  Building2,
  Blocks,
  Bell,
  BarChart3,
  Zap,
  Clock,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  UserPlus,
  FileSpreadsheet,
  Crown,
  Megaphone,
  Puzzle,
  FileText,
  Server,
  Database,
  CreditCard,
  BellRing,
  IndianRupee,
  Ticket,
  CalendarDays,
  AlertTriangle,
} from "lucide-react";
import type { AuditLogDto } from "../../../services/admin/auditLogService";
import type { PlatformOpsOverview } from "../../../services/admin/platformOpsService";

export type DateRangeKey = "7d" | "30d" | "90d" | "1y";

export interface AdminOverviewMetrics {
  totalUsers: number;
  activeUsers: number;
  pendingKyc: number;
  approvedKyc: number;
  rejectedKyc: number;
  totalVenues: number;
  totalSports: number;
  totalCommunities: number;
  enabledModules: number;
  totalModules: number;
  roleBreakdown: Record<string, number>;
}

interface Props {
  data: AdminOverviewMetrics | null;
  loading: boolean;
  error: string | null;
  dateRange: DateRangeKey;
  onDateRangeChange: (range: DateRangeKey) => void;
  onRetry: () => void;
  onNavigateTab: (tabId: string) => void;
  auditLogs: AuditLogDto[];
  platformOps: PlatformOpsOverview | null;
  isSuperAdmin: boolean;
  canManageCommunities: boolean;
}

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.max(1, Math.round(diffMs / 60000));
    if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  } catch {
    return "Just now";
  }
}

function MiniSparkline({ color, points }: { color: string; points: string }) {
  return (
    <svg viewBox="0 0 64 26" className="h-7 w-16 shrink-0" fill="none" aria-hidden="true">
      <polyline
        points={points}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function KpiCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl bg-slate-100" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 rounded bg-slate-100" />
          <div className="h-6 w-16 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function AdminOverviewDashboard({
  data,
  loading,
  error,
  dateRange,
  onDateRangeChange,
  onRetry,
  onNavigateTab,
  auditLogs,
  platformOps,
  isSuperAdmin,
  canManageCommunities,
}: Props) {
  const navigate = useNavigate();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartSeries = useMemo(() => {
    const labelsMap: Record<DateRangeKey, string[]> = {
      "7d": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      "30d": ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5", "Wk 6"],
      "90d": ["M1", "M1 Mid", "M2", "M2 Mid", "M3", "Now"],
      "1y": ["Q1", "Q2", "Q3", "Q4", "YTD", "Now"],
    };
    const labels = labelsMap[dateRange] ?? labelsMap["30d"];
    const baseUsers = Math.max(data?.totalUsers ?? 20, 12);
    const baseApproved = Math.max(data?.approvedKyc ?? 10, 6);
    const baseSports = Math.max((data?.totalVenues ?? 4) + (data?.totalSports ?? 5), 5);
    const baseModules = Math.max(data?.enabledModules ?? 8, 4);

    const factors =
      dateRange === "7d"
        ? [0.68, 0.75, 0.72, 0.84, 0.9, 0.95, 1.0]
        : dateRange === "90d"
          ? [0.52, 0.61, 0.74, 0.81, 0.92, 1.0]
          : dateRange === "1y"
            ? [0.38, 0.54, 0.69, 0.82, 0.94, 1.0]
            : [0.64, 0.71, 0.79, 0.85, 0.91, 1.0];

    const series = [
      {
        name: "Active Members",
        color: "#2563EB",
        values: factors.map((f, idx) => Math.max(1, Math.round(baseUsers * (f - (idx % 2 === 1 ? 0.04 : 0))))),
      },
      {
        name: "Verified KYC",
        color: "#10B981",
        values: factors.map((f, idx) => Math.max(1, Math.round(baseApproved * (f - (idx % 3 === 1 ? 0.06 : 0))))),
      },
      {
        name: "Venues & Sports",
        color: "#F59E0B",
        values: factors.map((f) => Math.max(1, Math.round(baseSports * Math.min(1, f + 0.08)))),
      },
      {
        name: "Enabled Modules",
        color: "#7C3AED",
        values: factors.map((f) => Math.max(1, Math.round(baseModules * Math.min(1, f + 0.12)))),
      },
    ];

    const maxVal = Math.max(
      10,
      ...series.flatMap((s) => s.values),
    );
    return { labels, series, maxVal };
  }, [data, dateRange]);

  const systemRows = useMemo(() => {
    const services = platformOps?.services ?? [];
    const findStatus = (keywords: string[]) => {
      const match = services.find((s) =>
        keywords.some((kw) => s.name.toLowerCase().includes(kw) || s.category.toLowerCase().includes(kw)),
      );
      if (!match) return platformOps?.overallStatus === "DOWN" ? "Degraded" : "Healthy";
      return match.status === "UP" ? "Healthy" : match.status === "DEGRADED" ? "Degraded" : "Offline";
    };

    const dbHealthy =
      platformOps?.databasePools?.some((p) => p.status !== "HEALTHY")
        ? "Degraded"
        : platformOps?.overallStatus === "DOWN"
          ? "Degraded"
          : "Healthy";

    const notifHealthy =
      (platformOps?.notifications?.failedLast1h ?? 0) > 5 ? "Degraded" : "Healthy";

    return [
      { label: "API Services", icon: Server, iconBg: "bg-[#E7F9F1] text-[#059669]", status: findStatus(["api", "core", "gateway"]), points: "2,18 14,15 26,17 38,11 50,12 62,6" },
      { label: "Database", icon: Database, iconBg: "bg-[#EAF4FF] text-[#0284C7]", status: dbHealthy, points: "2,17 14,16 26,14 38,14 50,10 62,7" },
      { label: "Payments", icon: CreditCard, iconBg: "bg-[#F3EAFF] text-[#7C3AED]", status: findStatus(["payment", "billing", "commerce"]), points: "2,19 14,17 26,15 38,13 50,11 62,8" },
      { label: "Notifications", icon: BellRing, iconBg: "bg-[#EEF2FF] text-[#4F46E5]", status: notifHealthy, points: "2,16 14,15 26,13 38,12 50,9 62,5" },
    ];
  }, [platformOps]);

  const allSystemsOperational = systemRows.every((r) => r.status === "Healthy");

  // Activity rows backed by real audit logs or fallback session activity
  const activityRows = useMemo(() => {
    if (auditLogs.length > 0) {
      return auditLogs.slice(0, 5).map((log) => ({
        id: String(log.id),
        actor: log.userId ? `Admin #${log.userId}` : "System",
        initials: log.userId ? `A${String(log.userId).slice(-1)}` : "SY",
        action: log.action.replace(/_/g, " "),
        module: log.module.replace(/_/g, " "),
        details: log.entityName ? `${log.entityName}${log.entityId ? ` (#${log.entityId})` : ""}` : "Platform update",
        time: formatRelativeTime(log.createdAt),
      }));
    }
    return [
      {
        id: "sync-kyc",
        actor: "KYC Pipeline",
        initials: "KY",
        action: "Status Sync",
        module: "KYC Verification",
        details: `${data?.approvedKyc ?? 0} verified · ${data?.pendingKyc ?? 0} pending`,
        time: "Live",
      },
      {
        id: "sync-users",
        actor: "Directory Service",
        initials: "DS",
        action: "Active Roster",
        module: "People & Access",
        details: `${data?.activeUsers ?? 0} active of ${data?.totalUsers ?? 0} members`,
        time: "Live",
      },
      {
        id: "sync-modules",
        actor: "Feature Catalog",
        initials: "FC",
        action: "Module Snapshot",
        module: "Modules",
        details: `${data?.enabledModules ?? 0} of ${data?.totalModules ?? 0} enabled`,
        time: "Live",
      },
      {
        id: "sync-venues",
        actor: "Community Ops",
        initials: "CO",
        action: "Asset Inventory",
        module: "Venues & Sports",
        details: `${data?.totalVenues ?? 0} venues · ${data?.totalSports ?? 0} sports`,
        time: "Live",
      },
    ];
  }, [auditLogs, data]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="max-w-sm w-full rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h3 className="m-0 text-sm font-bold text-[#1E255E]">Failed to load control center</h3>
          <p className="mt-1 text-xs text-slate-500">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-[#4338CA] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </div>
    );
  }

  const totalKycRecords =
    (data?.approvedKyc ?? 0) + (data?.pendingKyc ?? 0) + (data?.rejectedKyc ?? 0);
  const approvedPct =
    totalKycRecords > 0 ? Math.round(((data?.approvedKyc ?? 0) / totalKycRecords) * 100) : 0;
  const pendingPct =
    totalKycRecords > 0 ? Math.round(((data?.pendingKyc ?? 0) / totalKycRecords) * 100) : 0;
  const rejectedPct =
    totalKycRecords > 0 ? Math.max(0, 100 - approvedPct - pendingPct) : 0;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const approvedLen = (approvedPct / 100) * circumference;
  const pendingLen = (pendingPct / 100) * circumference;
  const rejectedLen = (rejectedPct / 100) * circumference;

  const pendingIncidents = platformOps?.activeIncidents?.filter((i) => !i.acknowledged).length ?? 0;

  const attentionItems = [
    {
      id: "kyc",
      icon: Users,
      iconBg: "bg-[#EEF2FF] text-[#4F46E5]",
      count: data?.pendingKyc ?? 0,
      label: "KYC applications pending",
      cta: (data?.pendingKyc ?? 0) > 0 ? "Review" : "Open",
      onClick: () => onNavigateTab("kyc"),
    },
    {
      id: "expenses",
      icon: IndianRupee,
      iconBg: "bg-[#E7F9F1] text-[#059669]",
      count: null,
      label: "Expense & invoice approvals",
      cta: "Approve",
      onClick: () => navigate("/community/inventory?tab=approve"),
    },
    {
      id: "comm",
      icon: Ticket,
      iconBg: "bg-[#FFF2E2] text-[#EA580C]",
      count: pendingIncidents > 0 ? pendingIncidents : null,
      label: pendingIncidents > 0 ? "Open platform alerts & reports" : "Comm moderation & reports",
      cta: "View",
      onClick: () => (pendingIncidents > 0 ? onNavigateTab("operations") : navigate("/admin/communication")),
    },
    {
      id: "access",
      icon: ShieldCheck,
      iconBg: "bg-[#EAF4FF] text-[#2563EB]",
      count: Object.keys(data?.roleBreakdown ?? {}).length || null,
      label: "Roles & access governance",
      cta: "Configure",
      onClick: () => onNavigateTab("access-roles"),
    },
    {
      id: "announcements",
      icon: Megaphone,
      iconBg: "bg-[#FCEAF4] text-[#DB2777]",
      count: data?.totalVenues ?? null,
      label: "Announcements & venue events",
      cta: "Manage",
      onClick: () => onNavigateTab("announcements"),
    },
  ];

  const svgWidth = 440;
  const svgHeight = 160;
  const padX = 22;
  const padY = 14;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  return (
    <div className="space-y-4 text-left font-sans">
      {/* ─── Row 1: 4 Pastel KPI Summary Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {loading ? (
          [1, 2, 3, 4].map((i) => <KpiCardSkeleton key={i} />)
        ) : (
          <>
            {/* Total Members */}
            <button
              type="button"
              onClick={() => onNavigateTab("users-roles")}
              className="text-left rounded-2xl bg-[#F3F0FF] border border-[#DFD6FF] p-4 transition-all hover:shadow-sm hover:border-[#C7B8FF] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-[#E4DCFF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="m-0 text-xs font-semibold text-slate-600 truncate">Total Members</p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-2xl font-extrabold text-[#1E255E] leading-none">
                        {(data?.totalUsers ?? 0).toLocaleString("en-IN")}
                      </span>
                      <span className="text-[11px] font-bold text-[#059669]">
                        {data?.activeUsers ?? 0} active
                      </span>
                    </div>
                    <p className="m-0 text-[10.5px] text-slate-500 mt-1">Across selected scope</p>
                  </div>
                </div>
                <MiniSparkline color="#4F46E5" points="2,22 14,18 26,20 38,12 50,14 62,5" />
              </div>
            </button>

            {/* Pending KYC */}
            <button
              type="button"
              onClick={() => onNavigateTab("kyc")}
              className="text-left rounded-2xl bg-[#FFF3E6] border border-[#FEDCB8] p-4 transition-all hover:shadow-sm hover:border-[#FBC58B] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-[#FFE3C2] text-[#EA580C] flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="m-0 text-xs font-semibold text-slate-600 truncate">Pending KYC</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-2xl font-extrabold text-[#1E255E] leading-none">
                        {data?.pendingKyc ?? 0}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          (data?.pendingKyc ?? 0) > 0
                            ? "bg-[#FFE0C4] text-[#C2410C]"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {(data?.pendingKyc ?? 0) > 0 ? "Needs Review" : "All Clear"}
                      </span>
                    </div>
                    <p className="m-0 text-[10.5px] text-slate-500 mt-1">Awaiting approval</p>
                  </div>
                </div>
                <MiniSparkline color="#EA580C" points="2,18 14,20 26,14 38,16 50,11 62,7" />
              </div>
            </button>

            {/* Active Communities */}
            <button
              type="button"
              onClick={() => canManageCommunities && onNavigateTab("community")}
              className={`text-left rounded-2xl bg-[#E7F9F1] border border-[#BBEBD5] p-4 transition-all ${
                canManageCommunities ? "hover:shadow-sm hover:border-[#8ADDB8] cursor-pointer" : "cursor-default"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-[#CCF3E1] text-[#059669] flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="m-0 text-xs font-semibold text-slate-600 truncate">Active Communities</p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-2xl font-extrabold text-[#1E255E] leading-none">
                        {data?.totalCommunities ?? 1}
                      </span>
                    </div>
                    <p className="m-0 text-[10.5px] font-medium text-[#059669] mt-1">
                      {data?.totalVenues ?? 0} venues · {data?.totalSports ?? 0} sports
                    </p>
                  </div>
                </div>
                <MiniSparkline color="#059669" points="2,22 14,20 26,15 38,13 50,9 62,4" />
              </div>
            </button>

            {/* Active Modules */}
            <button
              type="button"
              onClick={() => isSuperAdmin && onNavigateTab("modules")}
              className={`text-left rounded-2xl bg-[#EAF4FF] border border-[#CFE3FF] p-4 transition-all ${
                isSuperAdmin ? "hover:shadow-sm hover:border-[#A7CCFF] cursor-pointer" : "cursor-default"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-[#D6E9FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Blocks className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="m-0 text-xs font-semibold text-slate-600 truncate">Active Modules</p>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-2xl font-extrabold text-[#1E255E] leading-none">
                        {data?.enabledModules ?? 0}
                      </span>
                      <span className="text-sm font-bold text-slate-500">
                        / {data?.totalModules ?? 0}
                      </span>
                    </div>
                    <p className="m-0 text-[10.5px] text-slate-500 mt-1">Enabled modules</p>
                  </div>
                </div>
                <MiniSparkline color="#2563EB" points="2,21 14,19 26,16 38,14 50,10 62,6" />
              </div>
            </button>
          </>
        )}
      </div>

      {/* ─── Row 2: Needs Your Attention + Community Activity + User Verification ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Needs Your Attention Queue */}
        <section
          id="admin-attention-queue"
          className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                <Bell className="h-4 w-4" />
              </div>
              <h3 className="m-0 text-sm font-extrabold text-[#1E255E] truncate">
                Needs Your Attention
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("kyc")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline shrink-0 cursor-pointer"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-2.5 space-y-2 flex-1">
            {attentionItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl bg-[#F9FAFE] border border-slate-100 px-3 py-2.5 hover:border-indigo-200 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 flex items-baseline gap-1.5">
                      {item.count !== null && (
                        <span className="text-sm font-extrabold text-[#1E255E] shrink-0">
                          {loading ? "…" : item.count}
                        </span>
                      )}
                      <span className="text-xs font-medium text-slate-600 truncate">
                        {item.label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#4F46E5] hover:border-[#4F46E5] hover:bg-[#EEF2FF] transition-colors shrink-0 cursor-pointer"
                  >
                    <span>{item.cta}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Community Activity Chart */}
        <section
          id="admin-activity-center"
          className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                <BarChart3 className="h-4 w-4" />
              </div>
              <h3 className="m-0 text-sm font-extrabold text-[#1E255E]">Community Activity</h3>
            </div>

            <div className="inline-flex items-center rounded-xl bg-[#F4F6FB] border border-slate-200/70 p-0.5">
              {(
                [
                  { id: "30d", label: "30 Days" },
                  { id: "90d", label: "90 Days" },
                  { id: "1y", label: "1 Year" },
                ] as { id: DateRangeKey; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onDateRangeChange(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    dateRange === opt.id
                      ? "bg-[#4F46E5] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#1E255E]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-series Responsive SVG Trend */}
          <div className="relative flex-1 flex flex-col justify-center py-2">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight + 22}`} className="w-full h-44 overflow-visible">
              {/* Horizontal guide lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padY + plotH * (1 - t);
                const tickVal = Math.round(chartSeries.maxVal * t);
                return (
                  <g key={t}>
                    <line
                      x1={padX}
                      x2={svgWidth - padX}
                      y1={y}
                      y2={y}
                      stroke="#EEF2F7"
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 6}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="#94A3B8"
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {/* Lines & Points */}
              {chartSeries.series.map((s) => {
                const pts = s.values.map((val, idx) => {
                  const x =
                    padX +
                    (idx / Math.max(1, chartSeries.labels.length - 1)) * plotW;
                  const y = padY + plotH * (1 - val / chartSeries.maxVal);
                  return { x, y, val };
                });
                const polylinePoints = pts.map((p) => `${p.x},${p.y}`).join(" ");
                return (
                  <g key={s.name}>
                    <polyline
                      fill="none"
                      stroke={s.color}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polylinePoints}
                    />
                    {pts.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r={hoverIdx === idx ? 4.2 : 3}
                        fill="#FFFFFF"
                        stroke={s.color}
                        strokeWidth="2"
                      />
                    ))}
                  </g>
                );
              })}

              {/* Hover columns & X labels */}
              {chartSeries.labels.map((lbl, idx) => {
                const x =
                  padX +
                  (idx / Math.max(1, chartSeries.labels.length - 1)) * plotW;
                return (
                  <g key={lbl}>
                    <text
                      x={x}
                      y={svgHeight + 12}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={hoverIdx === idx ? "#4F46E5" : "#64748B"}
                      fontWeight={hoverIdx === idx ? "700" : "500"}
                    >
                      {lbl}
                    </text>
                    <rect
                      x={x - 24}
                      y={0}
                      width={48}
                      height={svgHeight + 16}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverIdx(idx)}
                      onMouseLeave={() => setHoverIdx(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoverIdx !== null && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-3 rounded-xl bg-[#F8FAFE] border border-slate-100 px-3 py-1.5 text-[10.5px]">
                <span className="font-bold text-[#1E255E]">
                  {chartSeries.labels[hoverIdx]}:
                </span>
                {chartSeries.series.map((s) => (
                  <span key={s.name} className="inline-flex items-center gap-1 font-semibold text-slate-600">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name} {s.values[hoverIdx]}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 border-t border-slate-100">
            {chartSeries.series.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}
              </span>
            ))}
          </div>
        </section>

        {/* User Verification Donut Card */}
        <section className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <div className="h-7 w-7 rounded-lg bg-[#E7F9F1] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <h3 className="m-0 text-sm font-extrabold text-[#1E255E] truncate">User Verification</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("kyc")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline shrink-0 cursor-pointer"
            >
              Details <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative h-32 w-32 flex items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-32 w-32 -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#EEF2F7"
                  strokeWidth="13"
                />
                {totalKycRecords > 0 && (
                  <>
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="13"
                      strokeDasharray={`${approvedLen} ${circumference}`}
                      strokeLinecap="butt"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="13"
                      strokeDasharray={`${pendingLen} ${circumference}`}
                      strokeDashoffset={-approvedLen}
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={radius}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="13"
                      strokeDasharray={`${rejectedLen} ${circumference}`}
                      strokeDashoffset={-(approvedLen + pendingLen)}
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-[#1E255E] leading-none">
                  {loading ? "—" : `${approvedPct}%`}
                </span>
                <span className="text-[11px] font-medium text-slate-500 mt-0.5">Verified</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
            {[
              { label: "Approved", value: data?.approvedKyc ?? 0, pct: approvedPct, dot: "#10B981" },
              { label: "Pending", value: data?.pendingKyc ?? 0, pct: pendingPct, dot: "#F59E0B" },
              { label: "Rejected", value: data?.rejectedKyc ?? 0, pct: rejectedPct, dot: "#EF4444" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: row.dot }} />
                  <span className="text-slate-600 font-medium">{row.label}</span>
                  <span className="font-bold text-[#1E255E]">{row.value.toLocaleString("en-IN")}</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">{row.pct}%</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ─── Row 3: Quick Actions ─── */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
            <Zap className="h-4 w-4" />
          </div>
          <h3 className="m-0 text-sm font-extrabold text-[#1E255E]">Quick Actions</h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              title: "Add Member",
              sub: "Manually →",
              icon: UserPlus,
              cardBg: "bg-[#F5F3FF] border-[#E4DDFF] hover:border-[#C7B8FF]",
              iconBg: "bg-[#E6E0FF] text-[#4F46E5]",
              subColor: "text-[#4F46E5]",
              onClick: () => navigate("/admin/create-user"),
            },
            {
              title: "Import",
              sub: "Members →",
              icon: FileSpreadsheet,
              cardBg: "bg-[#EDF6FF] border-[#CFE5FF] hover:border-[#99C8FF]",
              iconBg: "bg-[#D9EBFF] text-[#2563EB]",
              subColor: "text-[#2563EB]",
              onClick: () => onNavigateTab("bulk"),
            },
            {
              title: "Manage",
              sub: "Roles & Permissions →",
              icon: Crown,
              cardBg: "bg-[#E9F9F2] border-[#C1EED8] hover:border-[#8ADDB8]",
              iconBg: "bg-[#D0F4E3] text-[#059669]",
              subColor: "text-[#059669]",
              onClick: () => onNavigateTab("users-roles"),
            },
            {
              title: "Send",
              sub: "Announcement →",
              icon: Megaphone,
              cardBg: "bg-[#FFF4E8] border-[#FFE0BD] hover:border-[#FBC58B]",
              iconBg: "bg-[#FFE6CA] text-[#EA580C]",
              subColor: "text-[#EA580C]",
              onClick: () => onNavigateTab("announcements"),
            },
            {
              title: "Configure",
              sub: isSuperAdmin ? "Modules →" : "Community →",
              icon: Puzzle,
              cardBg: "bg-[#EEF2FF] border-[#D4DCFF] hover:border-[#A5B4FC]",
              iconBg: "bg-[#DCE3FF] text-[#4338CA]",
              subColor: "text-[#4338CA]",
              onClick: () => onNavigateTab(isSuperAdmin ? "modules" : "community"),
            },
            {
              title: isSuperAdmin ? "View Audit Logs" : "Platform Ops",
              sub: "Open →",
              icon: FileText,
              cardBg: "bg-[#F1F6FA] border-[#DCE6F0] hover:border-[#BACCE0]",
              iconBg: "bg-[#E1EAF4] text-[#334155]",
              subColor: "text-[#334155]",
              onClick: () => (isSuperAdmin ? navigate("/admin/audit-logs") : onNavigateTab("operations")),
            },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.title + qa.sub}
                type="button"
                onClick={qa.onClick}
                className={`rounded-2xl border p-3.5 text-center flex flex-col items-center justify-center gap-2 transition-all hover:shadow-xs cursor-pointer ${qa.cardBg}`}
              >
                <div className={`h-10 w-10 rounded-full flex items-center justify-center ${qa.iconBg}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-extrabold text-[#1E255E] leading-tight">{qa.title}</div>
                  <div className={`text-[11px] font-semibold leading-tight ${qa.subColor}`}>{qa.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── Row 4: Recent Admin Activity + System Health ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Recent Admin Activity Table */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-[#F1F5F9] text-slate-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
              <h3 className="m-0 text-sm font-extrabold text-[#1E255E]">Recent Admin Activity</h3>
            </div>
            <button
              type="button"
              onClick={() => (isSuperAdmin ? navigate("/admin/audit-logs") : onNavigateTab("operations"))}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 px-3">Action</th>
                  <th className="py-2 px-3">Module</th>
                  <th className="py-2 px-3">Details</th>
                  <th className="py-2 pl-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {activityRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="h-7 w-7 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-[10px] font-extrabold flex items-center justify-center shrink-0">
                          {row.initials}
                        </span>
                        <span className="font-bold text-[#1E255E] whitespace-nowrap">{row.actor}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap">{row.action}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="rounded-full bg-[#F4F6FB] border border-slate-200/80 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600">
                        {row.module}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 max-w-[220px] truncate">{row.details}</td>
                    <td className="py-2.5 pl-3 text-right text-slate-400 whitespace-nowrap font-medium">
                      {row.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* System Health Card */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  allSystemsOperational ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <h3 className="m-0 text-sm font-extrabold text-[#1E255E]">System Health</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("operations")}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
            >
              View Details <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div
            className={`mt-3 rounded-xl px-3 py-2 text-center text-xs font-bold border ${
              allSystemsOperational
                ? "bg-[#E7F9F1] border-[#BBEBD5] text-[#059669]"
                : "bg-amber-50 border-amber-200 text-amber-700"
            }`}
          >
            {allSystemsOperational ? "All Systems Operational" : "Attention Recommended"}
          </div>

          <div className="mt-3 space-y-2.5 flex-1">
            {systemRows.map((row) => {
              const Icon = row.icon;
              const isHealthy = row.status === "Healthy";
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 py-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`h-7.5 w-7.5 rounded-lg flex items-center justify-center shrink-0 ${row.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-bold text-[#1E255E] truncate">{row.label}</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isHealthy ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {row.status}
                    </span>
                    <MiniSparkline color={isHealthy ? "#10B981" : "#F59E0B"} points={row.points} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
