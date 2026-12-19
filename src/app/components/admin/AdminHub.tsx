import { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { useSearchParams, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Users,
  Package,
  Shield,
  ShieldCheck,
  Building2,
  FileSpreadsheet,
  MapPin,
  ClipboardList,
  Dumbbell,
  Clock,
  TrendingUp,
  Activity,
  Server,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Loader2,
  Trophy,
  Crown,
  Search,
  AlertTriangle,
  ToggleLeft,
  Megaphone,
  Mail,
  MailOpen,
  Film,
  UtensilsCrossed,
  Truck,
  CreditCard,
  Pin,
  Calculator,
  Gem,
  Workflow,
  ChevronDown,
  ChevronRight,
  Bell,
  BarChart3,
  HelpCircle,
  Calendar,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { showSuccess, showError } from "../../../utils/ToastUtils";
import { userService } from "../../../services/common/userService";
import { venueService } from "../../../services/bookings/venueService";
import { sportsService } from "../../../services/sports/sportsService";
import { auditLogService, type AuditLogDto } from "../../../services/admin/auditLogService";
import { platformOpsService, type PlatformOpsOverview } from "../../../services/admin/platformOpsService";
import { AdminDashboard } from "./AdminDashboard";
import { AdminBulkUpload } from "./AdminBulkUpload";
import { AdminCommunity } from "./AdminCommunity";
import { AdminDirectory } from "./AdminDirectory";
import { AdminRoleManagement } from "./AdminRoleManagement";
import { AdminAccessManagement } from "./AdminAccessManagement";
import { SmartDashboard } from "../commons/SmartDashboard";
import { PlatformOperationsConsole } from "./PlatformOperationsConsole";
import { AdminSportsMeta } from "./AdminSportsMeta";
import { AdminJewelleryVendors } from "./AdminJewelleryVendors";
import { EmailTemplatesTab } from "./EmailTemplatesTab";
import { NoticeBoard } from "../notices/NoticeBoard";
import { EmailDeliveryLogTab } from "./EmailDeliveryLogTab";
import { PrivacyAdminHub } from "../privacy/admin/PrivacyAdminHub";
import { SuperAdminPaymentSettings } from "./SuperAdminPaymentSettings";
import { CommunityPaymentSettings } from "./CommunityPaymentSettings";
import { PaymentAnalyticsDashboard } from "../payments/PaymentAnalyticsDashboard";
import { PilotKpiDashboard } from "./pilot/PilotKpiDashboard";
import { CommunityMigrationWorkspace } from "./CommunityMigrationWorkspace";
import {
  AdminOverviewDashboard,
  type AdminOverviewMetrics,
  type DateRangeKey,
} from "./AdminOverviewDashboard";
import { communityService } from "../../../services/community/communityService";
import {
  CANONICAL_MODULES,
  resolveCanonicalModuleKey,
  syncModuleCatalog,
  type ModuleCatalogDef,
} from "../../../constants/modules";
import type { UserResponse, CommunityResponse } from "../../../types/api";

const toast = {
  success: (msg: string) => showSuccess(msg),
  error: (msg: string) => showError(msg),
};

// The editor behind it is about 1.5 MB, so it loads only when its tab is opened.
const EmailTemplateBuilder = lazy(() =>
  import("./EmailTemplateBuilder").then((m) => ({ default: m.EmailTemplateBuilder })));

// ── Tab config (Overview + 21 feature tabs preserved) ─────────────────────────
const TAB_ITEMS = [
  { id: "overview",           label: "Overview",            icon: LayoutDashboard },
  { id: "dashboards",         label: "Dashboard Modes",     icon: BarChart3 },
  { id: "users-roles",        label: "Users & Roles",       icon: Users },
  { id: "access-roles",       label: "Access & Roles",      icon: Shield },
  { id: "directory",          label: "Directory",           icon: Shield },
  { id: "kyc",                label: "KYC Review",          icon: ShieldCheck },
  { id: "modules",            label: "Modules",             icon: ToggleLeft },
  { id: "bulk",               label: "Bulk Upload",         icon: FileSpreadsheet },
  { id: "community",          label: "Community",           icon: Building2 },
  { id: "announcements",      label: "Announcements",       icon: Megaphone },
  { id: "email-gallery",      label: "Email Templates",     icon: MailOpen },
  { id: "email-templates",    label: "Email Builder",       icon: Mail },
  { id: "email-logs",         label: "Email Delivery Logs", icon: Clock },
  { id: "sports-meta",        label: "Sports Meta",         icon: Dumbbell },
  { id: "jewellery-vendors",  label: "Jewellery Vendors",   icon: Gem },
  { id: "operations",         label: "Platform Ops",        icon: Server },
  { id: "privacy",            label: "Privacy & Retention", icon: Shield },
  { id: "platform-payments",  label: "Platform Payments",   icon: CreditCard },
  { id: "community-payments", label: "Payment Settings",    icon: CreditCard },
  { id: "payment-analytics",  label: "Payment Analytics",   icon: TrendingUp },
  { id: "pilot-kpis",         label: "Pilot KPIs",          icon: TrendingUp },
  { id: "migrations",         label: "Client Migration",    icon: Workflow },
] as const;

type TabId = (typeof TAB_ITEMS)[number]["id"];

const NAV_GROUPS: { id: string; label: string; tabs: TabId[]; defaultOpen: boolean }[] = [
  { id: "command",   label: "Command Center",       tabs: ["overview", "dashboards"], defaultOpen: true },
  { id: "people",    label: "People & Access",      tabs: ["users-roles", "kyc", "directory", "access-roles", "bulk"], defaultOpen: true },
  { id: "ops",       label: "Community Operations", tabs: ["community", "modules", "announcements"], defaultOpen: true },
  { id: "finance",   label: "Finance & Payments",   tabs: ["platform-payments", "community-payments", "payment-analytics", "pilot-kpis"], defaultOpen: false },
  { id: "platform",  label: "Platform Management",  tabs: ["email-gallery", "email-templates", "email-logs", "sports-meta", "jewellery-vendors", "migrations"], defaultOpen: false },
  { id: "security",  label: "Security & System",    tabs: ["operations", "privacy"], defaultOpen: false },
];

// ── Module visual styling metadata & dynamic catalog builder ─────────────────
const MODULE_STYLE_MAP: Record<string, { icon: any; color: string; bg: string }> = {
  COMMUNITY_FEED:   { icon: Users,           color: "#60a5fa", bg: "rgba(96,165,250,0.12)" },
  COMMUNITY_PINS:   { icon: Pin,             color: "#a78bfa", bg: "rgba(167,139,250,0.12)" },
  MANAKIT_TOOLS:    { icon: Calculator,      color: "#34d399", bg: "rgba(52,211,153,0.12)" },
  SPORTS:           { icon: Trophy,          color: "#34d399", bg: "rgba(52,211,153,0.12)" },
  MARKETPLACE:      { icon: Package,         color: "#818cf8", bg: "rgba(129,140,248,0.12)" },
  JEWELLERY:        { icon: Gem,             color: "#fbbf24", bg: "rgba(251,191,36,0.12)" },
  VISITORS:         { icon: Users,           color: "#a78bfa", bg: "rgba(167,139,250,0.12)" },
  GUARDS:           { icon: Shield,          color: "#38bdf8", bg: "rgba(56,189,248,0.12)" },
  PARKING:          { icon: MapPin,          color: "#2dd4bf", bg: "rgba(45,212,191,0.12)" },
  SAFETY:           { icon: ShieldCheck,     color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
  NOTICES:          { icon: AlertCircle,     color: "#fbbf24", bg: "rgba(251,191,36,0.12)" },
  BOOKINGS:         { icon: Building2,       color: "#38bdf8", bg: "rgba(56,189,248,0.12)" },
  CLUBHOUSE_POS:    { icon: CreditCard,      color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  HELPDESK:         { icon: ClipboardList,   color: "#f472b6", bg: "rgba(244,114,182,0.12)" },
  POLLS:            { icon: Activity,        color: "#fb923c", bg: "rgba(251,146,60,0.12)" },
  GOVERNANCE:       { icon: Shield,          color: "#6366f1", bg: "rgba(99,102,241,0.12)" },
  JOBS:             { icon: Dumbbell,        color: "#4ade80", bg: "rgba(74,222,128,0.12)" },
  EVENTS:           { icon: Clock,           color: "#c084fc", bg: "rgba(192,132,252,0.12)" },
  SOCIAL_CIRCLES:   { icon: Users,           color: "#ec4899", bg: "rgba(236,72,153,0.12)" },
  ENTERTAINMENT:    { icon: Film,            color: "#ec4899", bg: "rgba(236,72,153,0.12)" },
  COMMUNITY_MGMT:   { icon: Package,         color: "#2dd4bf", bg: "rgba(45,212,191,0.12)" },
  IOT_MGMT:         { icon: Server,          color: "#0ea5e9", bg: "rgba(14,165,233,0.12)" },
  BUILDER_HANDOVER: { icon: Building2,       color: "#64748b", bg: "rgba(100,116,139,0.12)" },
  FINANCE_MGMT:     { icon: Building2,       color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  PAYMENTS:         { icon: CreditCard,      color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  PERSONAL_FINANCE: { icon: TrendingUp,      color: "#22c55e", bg: "rgba(34,197,94,0.12)" },
  FOOD_OS:          { icon: UtensilsCrossed, color: "#ea580c", bg: "rgba(234,88,12,0.12)" },
  VENDOR_MANAGEMENT:{ icon: Truck,           color: "#0284c7", bg: "rgba(2,132,199,0.12)" },
  GROUP_BUYING:     { icon: Package,         color: "#10b981", bg: "rgba(16,185,129,0.12)" },
  COMMUNITY_OFFERS: { icon: Megaphone,       color: "#f97316", bg: "rgba(249,115,22,0.12)" },
  SERVICE_PLATFORM: { icon: Server,          color: "#6366f1", bg: "rgba(99,102,241,0.12)" },
  HOME_SERVICES:    { icon: Users,           color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
  EMERGENCY:        { icon: AlertTriangle,   color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
  TRIPS:            { icon: MapPin,          color: "#0ea5e9", bg: "rgba(14,165,233,0.12)" },
  DISCOVER:         { icon: Search,          color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
  MAINTENANCE:      { icon: RefreshCw,       color: "#f97316", bg: "rgba(249,115,22,0.12)" },
  INSURANCE:        { icon: Shield,          color: "#06b6d4", bg: "rgba(6,182,212,0.12)" },
  COMMERCE:         { icon: TrendingUp,      color: "#84cc16", bg: "rgba(132,204,22,0.12)" },
  ACADEMY:          { icon: Crown,           color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  EDUCATION:        { icon: LayoutDashboard, color: "#3b82f6", bg: "rgba(59,130,246,0.12)" },
  HEALTH:           { icon: Activity,        color: "#14b8a6", bg: "rgba(20,184,166,0.12)" },
  CPOS:             { icon: Building2,       color: "#6366f1", bg: "rgba(99,102,241,0.12)" },
  HRM:              { icon: Users,           color: "#ec4899", bg: "rgba(236,72,153,0.12)" },
};

const DEFAULT_MODULE_STYLE = { icon: ToggleLeft, color: "#6366f1", bg: "rgba(99,102,241,0.12)" };

// ADMIN_HUB is intentionally excluded: disabling it would lock all admins out of this panel.
function buildToggleModules(catalog: ModuleCatalogDef[]) {
  return catalog
    .filter((m) => m.key !== "ADMIN_HUB")
    .map((m) => {
      const style = MODULE_STYLE_MAP[m.key] ?? DEFAULT_MODULE_STYLE;
      return {
        key: m.key,
        label: m.label,
        category: m.category,
        icon: style.icon,
        color: style.color,
        bg: style.bg,
      };
    });
}

// ── Modules Tab ──────────────────────────────────────────────────────────────
function ModulesTab({ initialCommunityId }: { initialCommunityId?: number | null }) {
  const { user, refreshUser } = useAuth();
  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(initialCommunityId ?? null);
  const [catalogModules, setCatalogModules] = useState(() => buildToggleModules(CANONICAL_MODULES));
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadModules = async (communityId: number) => {
    try {
      const modules = await communityService.getCommunityModules(communityId);
      if (modules.length === 0) {
        setEnabledModules([]);
      } else {
        const enabledCanonical = Array.from(
          new Set(
            modules
              .filter((m) => m.isEnabled)
              .map((m) => resolveCanonicalModuleKey(m.moduleKey))
              .filter((k) => k && k !== "ADMIN_HUB"),
          ),
        );
        setEnabledModules(enabledCanonical);
      }
    } catch {
      setEnabledModules([]);
    }
  };

  useEffect(() => {
    Promise.allSettled([
      communityService.getCommunities(),
      communityService.getModuleCatalog(),
    ]).then(([communitiesRes, catalogRes]) => {
      if (catalogRes.status === "fulfilled" && Array.isArray(catalogRes.value?.modules)) {
        syncModuleCatalog(catalogRes.value);
        setCatalogModules(buildToggleModules(catalogRes.value.modules));
      }
      if (communitiesRes.status === "fulfilled") {
        const list = communitiesRes.value;
        setCommunities(list);
        const preferred =
          initialCommunityId && list.some((c) => c.id === initialCommunityId)
            ? initialCommunityId
            : list[0]?.id ?? null;
        if (preferred) {
          setSelectedCommunityId(preferred);
          loadModules(preferred);
        }
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [initialCommunityId]);

  const handleCommunityChange = (id: number) => {
    setSelectedCommunityId(id);
    loadModules(id);
  };

  const toggleModule = (key: string) => {
    setEnabledModules((prev) =>
      prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]
    );
  };

  const toggleAll = () => {
    if (enabledModules.length === catalogModules.length) {
      setEnabledModules([]);
    } else {
      setEnabledModules(catalogModules.map((m) => m.key));
    }
  };

  const handleSave = async () => {
    if (!selectedCommunityId) return;
    setSaving(true);
    try {
      const toggles = catalogModules.map((m) => ({
        moduleKey: m.key,
        isEnabled: enabledModules.includes(m.key),
      }));
      await communityService.bulkUpdateModules(selectedCommunityId, toggles);
      await loadModules(selectedCommunityId);
      if (selectedCommunityId === user?.communityId) {
        await refreshUser();
      }
      toast.success("Community modules updated successfully");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update modules");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
      </div>
    );
  }

  const selectedCommunity = communities.find((c) => c.id === selectedCommunityId);

  return (
    <div className="space-y-3.5 animate-fade-in-up text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
        <h3 className="m-0 font-bold text-xs sm:text-sm text-indigo-950 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-indigo-600" />
          Select Community
        </h3>
        <select
          value={selectedCommunityId ?? ""}
          onChange={(e) => handleCommunityChange(Number(e.target.value))}
          className="w-full sm:max-w-xs bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold px-3 py-2 text-indigo-950 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/25 cursor-pointer"
        >
          {communities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {selectedCommunity && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100">
            <h3 className="m-0 font-bold text-xs sm:text-sm text-indigo-950 flex items-center gap-1.5">
              <ToggleLeft className="h-4 w-4 text-indigo-600" />
              Feature Modules for <span className="text-indigo-600">{selectedCommunity.name}</span>
            </h3>
            <button
              onClick={toggleAll}
              className="text-[11px] font-semibold px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 transition-all cursor-pointer text-slate-600 hover:text-indigo-600"
            >
              {enabledModules.length === catalogModules.length ? "Disable All" : "Enable All"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {catalogModules.map((mod) => {
              const isEnabled = enabledModules.includes(mod.key);
              const Icon = mod.icon;
              return (
                <button
                  key={mod.key}
                  onClick={() => toggleModule(mod.key)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all duration-200 cursor-pointer text-left ${
                    isEnabled
                      ? "border-indigo-200 bg-indigo-50/60 shadow-2xs"
                      : "border-slate-200/80 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: isEnabled ? mod.bg : "rgba(100,100,100,0.08)" }}
                  >
                    <Icon className="h-4 w-4" style={{ color: isEnabled ? mod.color : "#888" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`m-0 text-xs font-bold truncate ${isEnabled ? "text-indigo-950" : "text-slate-500"}`}>
                      {mod.label}
                    </p>
                    <p className="m-0 text-[9.5px] text-slate-400 uppercase font-bold tracking-wider">
                      {isEnabled ? "Enabled" : "Disabled"}
                    </p>
                  </div>
                  <div className={`h-5 w-9 rounded-full transition-all duration-200 flex items-center px-0.5 shrink-0 ${
                    isEnabled ? "bg-indigo-600" : "bg-slate-200"
                  }`}>
                    <div className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                      isEnabled ? "translate-x-4" : "translate-x-0"
                    }`} />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-4 mt-4 pt-3 border-t border-slate-100">
            <p className="m-0 text-xs text-slate-500">
              <span className="font-bold text-indigo-950">{enabledModules.length}</span> of {catalogModules.length} modules enabled
            </p>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main AdminHub Component ───────────────────────────────────────────────────
export function AdminHub() {
  const { user, isAdmin, isSuperAdmin, isAnyAdmin, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") as TabId) || "overview";

  const [adminSearch, setAdminSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRangeKey>("30d");
  const [communities, setCommunities] = useState<CommunityResponse[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState<number | null>(
    isSuperAdmin ? null : (user?.communityId ?? null),
  );
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NAV_GROUPS.map((g) => [g.id, g.defaultOpen])),
  );

  const setActiveTab = (tab: string) => {
    const valid = TAB_ITEMS.some((t) => t.id === tab);
    setSearchParams({ tab: valid ? tab : "overview" }, { replace: true });
  };

  // Auto-open group containing activeTab
  useEffect(() => {
    const ownerGroup = NAV_GROUPS.find((g) => g.tabs.includes(activeTab));
    if (ownerGroup) {
      setOpenGroups((prev) => (prev[ownerGroup.id] ? prev : { ...prev, [ownerGroup.id]: true }));
    }
  }, [activeTab]);

  // Overview data & secondary live operational feeds
  const [overviewData, setOverviewData] = useState<AdminOverviewMetrics | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [platformOps, setPlatformOps] = useState<PlatformOpsOverview | null>(null);

  const canManageCommunities = isSuperAdmin || hasPermission("Manage Communities");

  const fetchOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    const scopeCommunityId = isSuperAdmin
      ? selectedCommunityId ?? undefined
      : (user?.communityId ?? undefined);
    const moduleLookupCommunityId = scopeCommunityId ?? user?.communityId ?? undefined;

    try {
      const [
        userStats,
        venues,
        sportsMeta,
        commList,
        catalogRes,
        commModules,
        auditResp,
        opsResp,
      ] = await Promise.all([
        userService.getUserStats(scopeCommunityId).catch(() => null),
        venueService.getVenues(scopeCommunityId ?? null).catch(() => [] as any[]),
        sportsService.getSportsMeta().catch(() => [] as any[]),
        communityService.getCommunities().catch(() => [] as CommunityResponse[]),
        communityService.getModuleCatalog().catch(() => null),
        moduleLookupCommunityId
          ? communityService.getCommunityModules(moduleLookupCommunityId).catch(() => [])
          : Promise.resolve([]),
        isSuperAdmin ? auditLogService.getAuditLogs({ page: 0, size: 5 }).catch(() => null) : Promise.resolve(null),
        isSuperAdmin ? platformOpsService.getOverview().catch(() => null) : Promise.resolve(null),
      ]);

      if (Array.isArray(commList)) {
        setCommunities(commList);
      }

      if (catalogRes && Array.isArray(catalogRes.modules)) {
        syncModuleCatalog(catalogRes);
      }
      const catalogCount = Math.max(
        1,
        (catalogRes?.modules?.filter((m) => m.key !== "ADMIN_HUB").length ??
          CANONICAL_MODULES.filter((m) => m.key !== "ADMIN_HUB").length),
      );
      const enabledCount = Array.isArray(commModules) && commModules.length > 0
        ? new Set(
            commModules
              .filter((m) => m.isEnabled)
              .map((m) => resolveCanonicalModuleKey(m.moduleKey))
              .filter((k) => k && k !== "ADMIN_HUB"),
          ).size
        : 0;

      if (auditResp?.content) {
        setAuditLogs(auditResp.content);
      }
      if (opsResp) {
        setPlatformOps(opsResp);
      }

      if (userStats) {
        setOverviewData({
          totalUsers: userStats.totalUsers ?? 0,
          activeUsers: userStats.activeUsers ?? 0,
          pendingKyc: userStats.pendingKyc ?? 0,
          approvedKyc: userStats.approvedKyc ?? 0,
          rejectedKyc: userStats.rejectedKyc ?? 0,
          totalVenues: Array.isArray(venues) ? venues.length : 0,
          totalSports: Array.isArray(sportsMeta) ? sportsMeta.length : 0,
          totalCommunities: Array.isArray(commList) && commList.length > 0 ? commList.length : 1,
          enabledModules: enabledCount,
          totalModules: catalogCount,
          roleBreakdown: userStats.roleBreakdown ?? {},
        });
      } else {
        const allUsers = await userService.getAllUsers().catch(() => [] as UserResponse[]);
        let usersList: UserResponse[] = [];
        if (Array.isArray(allUsers)) {
          usersList = allUsers;
        } else if (allUsers && typeof allUsers === "object" && Array.isArray((allUsers as any).content)) {
          usersList = (allUsers as any).content;
        }
        if (scopeCommunityId) {
          usersList = usersList.filter((u) => u.communityId === scopeCommunityId);
        }
        const roleBreakdown: Record<string, number> = {};
        usersList.forEach((u) => {
          if (u.role) {
            roleBreakdown[u.role] = (roleBreakdown[u.role] || 0) + 1;
          }
        });
        setOverviewData({
          totalUsers: usersList.length,
          activeUsers: usersList.filter((u) => u.isActive !== false).length,
          pendingKyc: usersList.filter((u) => u.kycStatus === "PENDING").length,
          approvedKyc: usersList.filter(
            (u) => u.kycStatus === "APPROVED" || u.kycStatus === "VERIFIED" || u.kycStatus === "approved",
          ).length,
          rejectedKyc: usersList.filter(
            (u) => u.kycStatus === "REJECTED" || u.kycStatus === "rejected",
          ).length,
          totalVenues: Array.isArray(venues) ? venues.length : 0,
          totalSports: Array.isArray(sportsMeta) ? sportsMeta.length : 0,
          totalCommunities: Array.isArray(commList) && commList.length > 0 ? commList.length : 1,
          enabledModules: enabledCount,
          totalModules: catalogCount,
          roleBreakdown,
        });
      }
    } catch (err: any) {
      setOverviewError(err?.message || "Failed to load overview data");
    } finally {
      setOverviewLoading(false);
    }
  }, [isSuperAdmin, selectedCommunityId, user?.communityId]);

  const firstLoadRef = useRef(true);
  useEffect(() => {
    if (firstLoadRef.current) {
      firstLoadRef.current = false;
      fetchOverview();
      return;
    }
    fetchOverview();
  }, [fetchOverview]);

  if (!isAnyAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs">
          <ShieldCheck className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <p className="text-indigo-950 font-bold m-0">Access Denied</p>
          <p className="text-sm text-slate-500 mt-1">Administrative privileges required.</p>
        </div>
      </div>
    );
  }

  // Filter tabs based on permissions (exact rules retained)
  const visibleTabs = TAB_ITEMS.filter((t) => {
    if (t.id === "kyc") return isSuperAdmin || isAdmin;
    if (t.id === "modules") return isSuperAdmin;
    if (t.id === "community") return canManageCommunities;
    if (t.id === "users-roles" || t.id === "access-roles") return isSuperAdmin || isAdmin || hasPermission("Manage Roles");
    if (t.id === "sports-meta") return isSuperAdmin || isAdmin;
    if (t.id === "jewellery-vendors") return isSuperAdmin || isAdmin;
    if (t.id === "platform-payments") return isSuperAdmin;
    if (t.id === "community-payments") return isAdmin || isSuperAdmin;
    if (t.id === "payment-analytics") return isAdmin || isSuperAdmin;
    if (t.id === "pilot-kpis") return isAdmin || isSuperAdmin;
    if (t.id === "migrations") return isAnyAdmin || hasPermission("Manage Communities");
    return true;
  });

  const pendingKycCount = overviewData?.pendingKyc ?? 0;
  const searchableTabs = visibleTabs.filter((tab) =>
    `${tab.label} ${tab.id.replace(/-/g, " ")}`.toLowerCase().includes(adminSearch.trim().toLowerCase()),
  );
  const activeTabLabel = TAB_ITEMS.find((tab) => tab.id === activeTab)?.label ?? "Overview";

  const scrollToOverviewSection = (elementId: string) => {
    if (activeTab !== "overview") {
      setActiveTab("overview");
      window.setTimeout(() => {
        document.getElementById(elementId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } else {
      document.getElementById(elementId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activeCommunityName =
    selectedCommunityId != null
      ? communities.find((c) => c.id === selectedCommunityId)?.name || "Selected Community"
      : isSuperAdmin
        ? "All Communities"
        : user?.communityName || communities.find((c) => c.id === user?.communityId)?.name || "My Community";

  const effectiveCommunityId = selectedCommunityId ?? (user?.communityId as number);

  const gradientSidebarStyle = { backgroundImage: "linear-gradient(180deg, #1B246E 0%, #222E87 55%, #273493 100%)" };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-left font-sans lg:min-h-[calc(100vh-4rem)] rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
      {/* ─── Categorized Shell: Left Admin Sidebar + Right Control Center Workspace ─── */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Categorized Left Admin Sub-Navigation */}
        <aside
          style={gradientSidebarStyle}
          className="px-3 py-3 text-white lg:w-64 lg:shrink-0 lg:px-3.5 lg:py-4 flex flex-col border-b border-white/10 lg:border-b-0 lg:border-r lg:border-white/10"
        >
          {/* Admin Hub Workspace Badge */}
          <div className="mb-3 flex items-center justify-between rounded-xl bg-white/10 border border-white/15 px-3 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="h-4 w-4 text-indigo-200 shrink-0" />
              <span className="text-xs font-bold tracking-tight text-white truncate">Admin Hub</span>
            </div>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-indigo-100">
              {visibleTabs.length} tools
            </span>
          </div>

          <nav
            aria-label="Admin sections"
            className="flex-1 space-y-2.5 max-h-60 overflow-y-auto pr-0.5 lg:max-h-[calc(100vh-14rem)]"
          >
            {NAV_GROUPS.map((group) => {
              const groupTabs = group.tabs
                .map((id) => visibleTabs.find((tab) => tab.id === id))
                .filter((tab): tab is (typeof TAB_ITEMS)[number] => Boolean(tab));
              if (!groupTabs.length) return null;
              const isOpen = openGroups[group.id] ?? true;

              return (
                <div key={group.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGroups((prev) => ({ ...prev, [group.id]: !isOpen }))
                    }
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-200/75 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>{group.label}</span>
                    {isOpen ? (
                      <ChevronDown className="h-3 w-3 opacity-75" />
                    ) : (
                      <ChevronRight className="h-3 w-3 opacity-75" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-0.5">
                      {groupTabs.map((tab) => {
                        const Icon = tab.icon;
                        const selected = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            aria-current={selected ? "page" : undefined}
                            className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer border ${
                              selected
                                ? "bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white border-white/20 shadow-sm font-bold"
                                : "text-indigo-100/80 border-transparent hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate flex-1">{tab.label}</span>
                            {tab.id === "kyc" && pendingKycCount > 0 && (
                              <span
                                className={`ml-auto rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none ${
                                  selected
                                    ? "bg-white/25 text-white"
                                    : "bg-amber-400/20 text-amber-200 border border-amber-300/30"
                                }`}
                              >
                                {pendingKycCount > 99 ? "99+" : pendingKycCount}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* Command Center section shortcuts matching reference nav */}
                      {group.id === "command" && (
                        <>
                          <button
                            type="button"
                            onClick={() => scrollToOverviewSection("admin-attention-queue")}
                            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-indigo-100/75 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Attention Queue</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollToOverviewSection("admin-activity-center")}
                            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-left text-xs font-medium text-indigo-100/75 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                          >
                            <Activity className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Activity Center</span>
                          </button>
                        </>
                      )}

                      {/* Security & System extra link for Audit & Logs */}
                      {group.id === "security" && isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => navigate("/admin/audit-logs")}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-indigo-100/80 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                        >
                          <Activity className="h-4 w-4 shrink-0" />
                          <span className="truncate flex-1">Audit &amp; Logs</span>
                          <ArrowRight className="h-3.5 w-3.5 opacity-70" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Support Footer Card */}
          <button
            type="button"
            onClick={() => setActiveTab("operations")}
            className="mt-3 hidden lg:flex items-center justify-between gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-2.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-7 w-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <HelpCircle className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white leading-tight">Need Help?</div>
                <div className="text-[10px] text-indigo-200/80 truncate leading-tight">Platform Ops &amp; Status</div>
              </div>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-indigo-200 shrink-0" />
          </button>
        </aside>

        {/* Right Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top White Control Center Header */}
          <header className="bg-white border-b border-slate-200/80 px-4 py-3.5 sm:px-6 space-y-3">
            {/* Row 1: Title + Global Search + Profile */}
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-sm shadow-indigo-500/20">
                  <ShieldCheck className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="m-0 truncate text-xl sm:text-2xl font-extrabold tracking-tight text-indigo-950">
                    Admin Control Center
                  </h1>
                  <p className="m-0 mt-0.5 text-xs sm:text-[13px] text-slate-500 truncate">
                    Manage your community and platform operations from one workspace
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 xl:justify-end">
                {/* Global Admin Tool Search */}
                <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    aria-label="Search admin tools"
                    value={adminSearch}
                    onChange={(event) => {
                      setAdminSearch(event.target.value);
                      setSearchOpen(true);
                    }}
                    onFocus={() => setSearchOpen(true)}
                    onBlur={() => window.setTimeout(() => setSearchOpen(false), 150)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && searchableTabs[0]) {
                        setActiveTab(searchableTabs[0].id);
                        setAdminSearch("");
                        setSearchOpen(false);
                      }
                      if (event.key === "Escape") {
                        setAdminSearch("");
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Search users, tools, modules..."
                    className="h-9.5 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-11 text-xs font-medium text-indigo-950 outline-none transition focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                  />
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-400">
                    ⌘K
                  </kbd>
                  {searchOpen && adminSearch.trim() && (
                    <div className="absolute left-0 right-0 top-11 z-30 max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      {searchableTabs.length ? (
                        searchableTabs.map((tab) => {
                          const Icon = tab.icon;
                          return (
                            <button
                              key={tab.id}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                setActiveTab(tab.id);
                                setAdminSearch("");
                                setSearchOpen(false);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-indigo-950 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                            >
                              <Icon className="h-4 w-4 text-indigo-600" />
                              {tab.label}
                            </button>
                          );
                        })
                      ) : (
                        <p className="px-3 py-2 text-xs text-slate-400 m-0">No matching admin tools</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Admin Identity Chip */}
                <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5">
                  <div className="h-6.5 w-6.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {user?.fullName
                      ? user.fullName
                          .split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "AD"}
                  </div>
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-bold text-indigo-950 truncate max-w-[110px]">
                      {user?.fullName || "Admin"}
                    </div>
                    <div className="text-[9.5px] font-semibold text-slate-500 uppercase tracking-wide">
                      {isSuperAdmin ? "Super Admin" : user?.role?.replace(/_/g, " ") || "Admin"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: Community Scope Selector + Active Tab Crumb + Date Filter + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5">
                {isSuperAdmin && communities.length > 0 ? (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs">
                    <Building2 className="h-3.5 w-3.5 text-indigo-100 shrink-0" />
                    <select
                      aria-label="Filter dashboard by community"
                      value={selectedCommunityId ?? ""}
                      onChange={(e) =>
                        setSelectedCommunityId(e.target.value ? Number(e.target.value) : null)
                      }
                      className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer pr-1 [&>option]:text-indigo-950 [&>option]:bg-white"
                    >
                      <option value="">All Communities ({communities.length})</option>
                      {communities.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs">
                    <Building2 className="h-3.5 w-3.5 text-indigo-100 shrink-0" />
                    <span>{activeCommunityName}</span>
                  </div>
                )}

                <span className="text-xs text-slate-500">
                  <span className="font-bold text-indigo-950">{activeTabLabel}</span>
                  {activeTab !== "overview" && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("overview")}
                      className="ml-2 text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      ← Back to Overview
                    </button>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-950">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  <select
                    aria-label="Analytics date filter"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as DateRangeKey)}
                    className="bg-transparent text-xs font-semibold text-indigo-950 outline-none cursor-pointer"
                  >
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="1y">Last 1 Year</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={fetchOverview}
                  aria-label="Refresh overview"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-950 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${overviewLoading ? "animate-spin text-indigo-600" : ""}`} />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
              </div>
            </div>
          </header>

          {/* Active Tab Workspace */}
          <main className="min-w-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
            {activeTab === "overview" && (
              <AdminOverviewDashboard
                data={overviewData}
                loading={overviewLoading}
                error={overviewError}
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                onRetry={fetchOverview}
                onNavigateTab={setActiveTab}
                auditLogs={auditLogs}
                platformOps={platformOps}
                isSuperAdmin={isSuperAdmin}
                canManageCommunities={canManageCommunities}
              />
            )}
            {activeTab === "dashboards" && <SmartDashboard />}
            {activeTab === "users-roles" && <AdminRoleManagement />}
            {activeTab === "access-roles" && <AdminAccessManagement />}
            {activeTab === "kyc" && <AdminDashboard />}
            {activeTab === "modules" && <ModulesTab initialCommunityId={selectedCommunityId} />}
            {activeTab === "bulk" && <AdminBulkUpload />}
            {activeTab === "community" && <AdminCommunity />}
            {activeTab === "announcements" && <NoticeBoard />}
            {activeTab === "email-gallery" && <EmailTemplatesTab />}
            {activeTab === "email-templates" && (
              <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading the email builder…</div>}>
                <EmailTemplateBuilder />
              </Suspense>
            )}
            {activeTab === "email-logs" && <EmailDeliveryLogTab />}
            {activeTab === "directory" && <AdminDirectory />}
            {activeTab === "sports-meta" && <AdminSportsMeta isTab />}
            {activeTab === "jewellery-vendors" && <AdminJewelleryVendors />}
            {activeTab === "operations" && <PlatformOperationsConsole />}
            {activeTab === "privacy" && <PrivacyAdminHub />}
            {activeTab === "platform-payments" && <SuperAdminPaymentSettings />}
            {activeTab === "community-payments" && <CommunityPaymentSettings />}
            {activeTab === "payment-analytics" && (
              <PaymentAnalyticsDashboard communityId={effectiveCommunityId} />
            )}
            {activeTab === "pilot-kpis" && <PilotKpiDashboard communityId={effectiveCommunityId} />}
            {activeTab === "migrations" && <CommunityMigrationWorkspace />}
          </main>
        </div>
      </div>
    </div>
  );
}
