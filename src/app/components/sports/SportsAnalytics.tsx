import {
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  ResponsiveContainer,
} from "recharts";
import {
  Trophy,
  Users,
  TrendingUp,
  Target,
  Activity,
  AlertCircle,
  RefreshCw,
  Calendar,
  Clock,
  Filter,
  Download,
  Search,
  Flame,
  Zap,
  UserCheck,
  IndianRupee,
  X,
  MapPin,
  ShieldAlert,
  Info,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileSpreadsheet,
  FileDown,
  FileImage,
} from "lucide-react";
import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { useAuth } from "../../../contexts/AuthContext";
import { analyticsService } from "../../../services/admin/analyticsService";
import type { AnalyticsData, SportsAnalyticsRegistrationRow } from "../../../services/admin/analyticsService";
import {
  fetchRegistrationPage,
  type AnalyticsRegistrationRow as PagedAnalyticsRegistrationRow,
} from "../../../services/admin/sportsAnalyticsPaging";
import { buildPrizeDistributionRows, buildPrizeMatrixRows, buildPrizePlanSummary, buildTournamentPrizeTotals, exportAllEventsToCsv, exportAnalyticsReport, exportAnalyticsSectionToCsv, exportPrizeProcurementPlanToExcel, exportPrizeProcurementPlanToPdf, exportPrizeProcurementPlanToImage, type AnalyticsExportFormat } from "../../../services/sports/sportsAnalyticsExport";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { CricketAnalyticsSection } from "./CricketAnalyticsCharts";
import { SportsTeamFormationSection } from "./SportsTeamFormationSection";
import { SportsRegistrationInsights } from "./SportsRegistrationInsights";
import { SportsEventReadinessSection } from "./SportsEventReadinessSection";
import { SportsSchedulingAnalyticsSection } from "./SportsSchedulingAnalyticsSection";
import { SportsTournamentProgressSection } from "./SportsTournamentProgressSection";
import { formatFlatLabel } from "../../../utils/sportsValidationUtils";
import { PaymentStatusBadge } from "../payments/PaymentStatusBadge";
import { SportsChartTooltip } from "./SportsChartTooltip";

// ── Tooltip styles (shared across all charts) ────────────────────────────────
const AXIS_TICK = { fill: "#8b8fc8", fontSize: 11, fontWeight: 500 };
const formatINR = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount || 0);
const normalizeAnalyticsFilterValue = (value: unknown) => String(value ?? "").trim().toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
const formatAnalyticsFilterLabel = (value: string) => value.toLowerCase().replace(/\b\w/g, character => character.toUpperCase());

// ── Shared table pagination (analytics inventories) ───────────────────────────
const TABLE_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function getVisiblePageItems(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  if (currentPage <= 3) {
    [2, 3, 4].forEach((page) => pages.add(page));
  } else if (currentPage >= totalPages - 2) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((page) => pages.add(page));
  }
  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) items.push("ellipsis");
    items.push(page);
    previous = page;
  }
  return items;
}

/**
 * Searchable text is cached per row object so typing in the inventory search box
 * does not re-serialise every row on each keystroke.
 */
const searchTextCache = new WeakMap<object, string>();
function toSearchString(value: unknown): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(toSearchString).join(" ");
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).map(toSearchString).join(" ");
  return String(value);
}
function getSearchableText(value: unknown): string {
  if (!value || typeof value !== "object") return String(value ?? "").toLowerCase();
  const cached = searchTextCache.get(value as object);
  if (cached !== undefined) return cached;
  const text = toSearchString(value).toLowerCase().replace(/\s+/g, " ").trim();
  searchTextCache.set(value as object, text);
  return text;
}

function TablePagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  itemLabel,
  ariaLabel,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  itemLabel: string;
  ariaLabel: string;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const rangeStart = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, total);
  const visiblePageItems = getVisiblePageItems(safePage, totalPages);
  return (
    <div className="flex flex-col gap-2.5 border-t border-border/60 bg-muted/20 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
        <span aria-live="polite">
          Showing <strong className="font-bold tabular-nums text-foreground">{rangeStart}-{rangeEnd}</strong> of{" "}
          <strong className="font-bold tabular-nums text-foreground">{total}</strong> {itemLabel}
        </span>
        <label className="flex items-center gap-1.5">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label={`${ariaLabel} rows per page`}
            className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {TABLE_PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      <nav aria-label={ariaLabel} className="flex flex-wrap items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        {visiblePageItems.map((item, index) => item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-[11px] font-bold text-muted-foreground">...</span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-label={`Page ${item}`}
            aria-current={safePage === item ? "page" : undefined}
            className={`h-7 min-w-7 rounded-lg border px-2 text-[11px] font-bold tabular-nums transition-colors ${safePage === item ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-primary"}`}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}

function InventoryTable({
  title,
  headers,
  rows,
  pageSize,
  onPageSizeChange,
}: {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  pageSize: number;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  return (
    <section data-inventory-table={title} className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/20 px-3 py-2.5">
        <h4 className="m-0 text-xs font-bold text-foreground">{title}</h4>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">{rows.length} shown</span>
      </div>
      {rows.length ? <>
        <div className="max-h-72 overflow-auto">
          <table className="w-full min-w-max text-left text-[11px]">
            <thead className="sticky top-0 z-[1] bg-muted/80 text-[10px] uppercase tracking-wide text-muted-foreground"><tr>{headers.map((header) => <th key={header} className="px-3 py-2 font-bold">{header}</th>)}</tr></thead>
            <tbody className="divide-y divide-border/40">{pageRows.map((row, rowIndex) => <tr key={`${title}-${rowIndex}`} className="hover:bg-muted/20">{row.map((cell, cellIndex) => <td key={cellIndex} className="max-w-64 truncate px-3 py-2 text-foreground" title={String(cell)}>{cell || "—"}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <TablePagination
          total={rows.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(next) => { onPageSizeChange(next); setPage(1); }}
          itemLabel="rows"
          ariaLabel={`${title} pagination`}
        />
      </> : <p className="m-0 px-3 py-6 text-center text-xs text-muted-foreground">No {title.toLowerCase()} match the current filters.</p>}
    </section>
  );
}

// Maps one server-paginated registration row onto the snapshot row shape so both
// data sources can feed the same Registered players table.
function toPlayerRow(row: PagedAnalyticsRegistrationRow): SportsAnalyticsRegistrationRow {
  return {
    id: row.id,
    participant: row.participantName?.trim() || "-",
    relation: row.relation?.trim() || "-",
    event: row.eventName?.trim() || "-",
    tournament: row.tournament?.trim() || "-",
    sport: row.sport?.trim() || "-",
    category: row.categoryName?.trim() || row.role?.trim() || "-",
    status: row.status || "UNKNOWN",
    flat: row.flatNumber?.trim() || "-",
    registeredAt: row.registeredAt || "-",
    eventId: row.eventId,
    partnerStatus: row.partnerConfirmationStatus,
    partnerName: null,
    gender: row.gender,
    age: row.age,
    verifiedAt: row.verifiedAt,
    userId: row.userId,
    familyMemberId: row.familyMemberId,
  };
}

// ── Skeleton components for loading state ───────────────────────────────────
function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`bg-card border border-border/70 rounded-2xl p-5 shadow-sm animate-pulse ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="h-9 w-9 rounded-xl bg-muted" />
        <div className="h-5 w-16 rounded-full bg-muted" />
      </div>
      <div className="h-7 w-24 rounded bg-muted mb-2" />
      <div className="h-4 w-32 rounded bg-muted" />
    </div>
  );
}

function SkeletonChart({ className = "", height = 240 }: { className?: string; height?: number }) {
  return (
    <div className={`bg-card border border-border/70 rounded-2xl p-5 shadow-sm animate-pulse ${className}`}>
      <div className="h-5 w-44 rounded bg-muted mb-4" />
      <div className="rounded-xl bg-muted" style={{ height }} />
    </div>
  );
}

export function SportsAnalytics() {
  const { isAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const canAccess = isAdmin || isSuperAdmin || isSportsAdmin;
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [prizeSourceData, setPrizeSourceData] = useState<AnalyticsData | null>(null);
  const [prizeTournament, setPrizeTournament] = useState("ALL");
  const [prizeSport, setPrizeSport] = useState("ALL");
  const [prizeGender, setPrizeGender] = useState("ALL");
  const [prizeFormat, setPrizeFormat] = useState("ALL");
  const [prizeEventId, setPrizeEventId] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [timeRange, setTimeRange] = useState<"ALL" | "THIS_YEAR" | "LAST_30_DAYS">("ALL");
  const [selectedSport, setSelectedSport] = useState<string>("ALL");
  const [selectedTournament, setSelectedTournament] = useState<string>("ALL");
  const [selectedGender, setSelectedGender] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<string>("ALL");
  const [selectedEventId, setSelectedEventId] = useState<string>("ALL");
  const [selectedYear, setSelectedYear] = useState<string>("ALL");
  const [standingsTab, setStandingsTab] = useState<string>("");
  const [leaderboardTab, setLeaderboardTab] = useState<string>("Cricket");
  const [activeSectionTab, setActiveSectionTab] = useState<
    "ALL" | "CHARTS" | "REGISTRATIONS" | "SCHEDULING" | "STANDINGS" | "CRICKET" | "INVENTORY"
  >("ALL");
  const [trendSeriesMode, setTrendSeriesMode] = useState<"BOTH" | "PLAYERS" | "EVENTS">("BOTH");
  const [monthlyBarStacked, setMonthlyBarStacked] = useState(false);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryFocus, setInventoryFocus] = useState<"all" | "tournaments" | "events" | "capacity" | "matches" | "open-events">("all");
  const [registrationStatusFilter, setRegistrationStatusFilter] = useState<"ALL" | "CONFIRMED" | "PENDING">("ALL");
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [paymentSearch, setPaymentSearch] = useState("");
  const [playerPage, setPlayerPage] = useState(1);
  const [playerPageSize, setPlayerPageSize] = useState<number>(TABLE_PAGE_SIZE_OPTIONS[0]);
  const [inventoryPageSize, setInventoryPageSize] = useState<number>(TABLE_PAGE_SIZE_OPTIONS[0]);
  // Server-paginated Registered players page; null means "fall back to the snapshot rows".
  const [serverPlayers, setServerPlayers] = useState<{ rows: SportsAnalyticsRegistrationRow[]; total: number } | null>(null);
  const [serverPlayersLoading, setServerPlayersLoading] = useState(false);

  // Prize exports have their own unfiltered source so dashboard filters cannot
  // silently change the procurement plan.
  useEffect(() => {
    if (!canAccess) return;
    let active = true;
    analyticsService.getAnalyticsData().then((result) => { if (active) setPrizeSourceData(result); }).catch((err) => {
      console.warn("Prize scope data could not be loaded:", err);
    });
    return () => { active = false; };
  }, [canAccess]);

  const fetchData = useCallback(async (isManualRefresh = false) => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const result = await analyticsService.getAnalyticsData({
        timeRange,
        sport: selectedSport,
        tournamentId: selectedTournament,
        gender: selectedGender,
        format: selectedFormat,
        eventId: selectedEventId,
        year: selectedYear,
        forceRefresh: isManualRefresh,
      });
      setData(result);

      // Set default standings tab
      const standingsKeys = Object.keys(result.standings);
      setStandingsTab((current) => standingsKeys.includes(current) ? current : standingsKeys[0] || "");
      const leaderKeys = Object.keys(result.sportLeaders);
      setLeaderboardTab((current) => leaderKeys.includes(current) ? current : leaderKeys[0] || "");
    } catch (err: any) {
      console.error("Failed to load analytics:", err);
      setError(err?.message || "Failed to load analytics data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange, selectedSport, selectedTournament, selectedGender, selectedFormat, selectedEventId, selectedYear, canAccess]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Server-side pagination for the Registered players table. It mirrors the dashboard
  // filters so only the visible page is transferred; any failure (offline, older
  // backend) leaves `serverPlayers` null and the table falls back to snapshot rows.
  const snapshotReady = Boolean(data);
  const canUseServerPlayers = selectedGender === "ALL" && selectedFormat === "ALL";
  useEffect(() => {
    if (!snapshotReady || !canUseServerPlayers) {
      setServerPlayers(null);
      setServerPlayersLoading(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setServerPlayersLoading(true);
      const eventId = selectedEventId === "ALL" ? undefined : Number(selectedEventId);
      const tournamentId = selectedTournament === "ALL" ? undefined : Number(selectedTournament);
      const year = selectedYear === "ALL" ? undefined : Number(selectedYear);
      fetchRegistrationPage({
        page: playerPage,
        size: playerPageSize,
        eventId: Number.isFinite(eventId) ? eventId : undefined,
        tournamentId: Number.isFinite(tournamentId) ? tournamentId : undefined,
        sport: selectedSport,
        status: registrationStatusFilter === "CONFIRMED"
          ? ["REGISTERED", "CONFIRMED"]
          : registrationStatusFilter === "PENDING" ? "PENDING" : undefined,
        search: inventorySearch,
        sortBy: "registeredAt",
        sortDirection: "desc",
        year: Number.isFinite(year) ? year : undefined,
        timeRange,
      })
        .then((page) => {
          if (cancelled) return;
          setServerPlayers({ rows: page.content.map(toPlayerRow), total: page.meta.totalElements });
        })
        .catch(() => {
          if (!cancelled) setServerPlayers(null);
        })
        .finally(() => {
          if (!cancelled) setServerPlayersLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [snapshotReady, canUseServerPlayers, playerPage, playerPageSize, selectedEventId, selectedTournament, selectedYear, selectedSport, timeRange, registrationStatusFilter, inventorySearch]);

  // Any dashboard-scope change starts the players table at page one.
  useEffect(() => {
    setPlayerPage(1);
  }, [timeRange, selectedSport, selectedTournament, selectedYear, selectedEventId, registrationStatusFilter]);

  useEffect(() => {
    if (!showFiltersModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowFiltersModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showFiltersModal]);

  // Filtering is memoised and reuses the per-row search text cache, so typing in
  // the inventory search box does not re-scan every field of every row.
  const searchQuery = inventorySearch.trim().toLowerCase();
  const searchFiltered = useMemo(() => {
    if (!data) return null;
    const matches = (row: unknown) => !searchQuery || getSearchableText(row).includes(searchQuery);
    return {
      tournaments: data.tournamentInventory.filter(matches),
      events: data.eventInventory.filter(matches),
      registrations: data.registrationInventory.filter(matches),
      matches: data.matchInventory.filter(matches),
      teams: data.teamInventory.filter(matches),
    };
  }, [data, searchQuery]);

  const registeredPlayerRows = useMemo(() => {
    const registrations = searchFiltered?.registrations ?? [];
    return registrations
      .filter((row) => registrationStatusFilter === "ALL" || (registrationStatusFilter === "PENDING" ? row.status.toUpperCase() === "PENDING" : ["REGISTERED", "CONFIRMED"].includes(row.status.toUpperCase())))
      .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
  }, [searchFiltered, registrationStatusFilter]);

  const visiblePaymentRows = useMemo(() => {
    const query = paymentSearch.trim().toLowerCase();
    const payments = data?.paymentInventory ?? [];
    return payments
      .filter((payment) => !query || `${payment.playerName} ${payment.flatNumber} ${payment.tournament} ${payment.paymentMode} ${payment.transactionRef}`.toLowerCase().includes(query))
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }, [data, paymentSearch]);

  const prizeBaseEvents = prizeSourceData?.eventInventory ?? [];
  const prizeTournamentOptions = [...new Map(prizeBaseEvents.map((event) => [String(event.tournamentId ?? event.tournament), { id: String(event.tournamentId ?? event.tournament), name: event.tournament }])).values()];
  const prizeTournamentEvents = prizeBaseEvents.filter((event) => prizeTournament === "ALL" || String(event.tournamentId ?? event.tournament) === prizeTournament);
  const prizeSportOptions = [...new Set(prizeTournamentEvents.map((event) => event.sport).filter(Boolean))].sort();
  const prizeSportEvents = prizeTournamentEvents.filter((event) => prizeSport === "ALL" || event.sport === prizeSport);
  const prizeGenderOptions = [...new Set(prizeSportEvents.map((event) => event.gender).filter(Boolean))].sort();
  const prizeGenderEvents = prizeSportEvents.filter((event) => prizeGender === "ALL" || event.gender === prizeGender);
  const prizeFormatOptions = [...new Set(prizeGenderEvents.flatMap((event) => event.formats || []).filter(Boolean))].sort();
  const prizeFormatEvents = prizeGenderEvents.filter((event) => prizeFormat === "ALL" || (event.formats || []).includes(prizeFormat));
  const prizeEventOptions = prizeFormatEvents;
  const prizeScopeEvents = prizeEventOptions.filter((event) => prizeEventId === "ALL" || String(event.id) === prizeEventId);
  const prizeEventIds = new Set(prizeScopeEvents.map((event) => event.id));
  const prizeScopeData = prizeSourceData ? {
    ...prizeSourceData,
    eventInventory: prizeScopeEvents,
    eventOptions: prizeSourceData.eventOptions.filter((event) => prizeEventIds.has(event.id)),
    matchInventory: prizeSourceData.matchInventory.filter((row) => row.eventId != null && prizeEventIds.has(Number(row.eventId))),
    teamInventory: prizeSourceData.teamInventory.filter((row) => row.eventId != null && prizeEventIds.has(Number(row.eventId))),
  } : null;
  const prizeDistributionRows = prizeScopeData ? buildPrizeDistributionRows(prizeScopeData) : [];
  const prizeMatrixRows = prizeScopeData ? buildPrizeMatrixRows(prizeScopeData) : [];
  const prizePlanSummary = prizeScopeData ? buildPrizePlanSummary(prizeScopeData) : {
    eventCount: 0, sportCount: 0, scheduledEventCount: 0, unscheduledEventCount: 0, scheduledCups: 0, unscheduledCups: 0,
    winnerCups: 0, runnerUpCups: 0, singlesAndDoublesCups: 0, teamTrophies: 0, teamPlayerCups: 0, totalCups: 0, estimatedTeamEvents: 0,
  };
  const tournamentPrizeTotals = prizeScopeData ? buildTournamentPrizeTotals(prizeScopeData) : [];

  // Export all current filtered dashboard datasets in the selected report format.
  const handleExport = (format: AnalyticsExportFormat) => {
    if (!data) return;
    try {
      exportAnalyticsReport(data, format);
      const successMessages: Record<AnalyticsExportFormat, string> = {
        csv: "CSV report exported successfully",
        xls: "Excel report exported successfully",
        pdf: "PDF report opened for printing",
        image: "PNG image exported successfully",
      };
      toast.success(successMessages[format]);
    } catch (err: any) {
      toast.error(err?.message || "Failed to export analytics");
    }
  };

  const handleExportAllEvents = () => {
    if (!data) return;
    try {
      exportAllEventsToCsv(data.eventInventory);
      toast.success(`Exported ${data.eventInventory.length} filtered events with their statuses`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to export all events");
    }
  };

  const handleExportPrizePlan = () => {
    if (!prizeScopeData) { toast.error("Prize plan filters are still loading"); return; }
    try {
      exportPrizeProcurementPlanToExcel(prizeScopeData);
      toast.success(`Exported prize plan for ${prizeScopeEvents.length} filtered events`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to export the prize procurement plan");
    }
  };

  const handleExportPrizePdf = () => {
    if (!prizeScopeData) { toast.error("Prize plan filters are still loading"); return; }
    try { exportPrizeProcurementPlanToPdf(prizeScopeData); toast.success("Prize plan PDF opened for printing"); }
    catch (err: any) { toast.error(err?.message || "Failed to export the prize plan PDF"); }
  };

  const handleExportPrizeImage = () => {
    if (!prizeScopeData) { toast.error("Prize plan filters are still loading"); return; }
    try { exportPrizeProcurementPlanToImage(prizeScopeData); toast.success("Prize plan image exported"); }
    catch (err: any) { toast.error(err?.message || "Failed to export the prize plan image"); }
  };

  const handleExportFilteredSection = (title: string) => {
    if (!data) return;
    try {
      const exportData = title === "Prize distribution" || title === "Tournament prize totals" ? prizeScopeData : data;
      if (!exportData) { toast.error("Prize plan filters are still loading"); return; }
      exportAnalyticsSectionToCsv(exportData, title);
      const section = data.matchInventory;
      const count = title === "Prize distribution"
        ? prizeDistributionRows.length
        : title === "Tournament prize totals"
          ? tournamentPrizeTotals.length
        : title === "Pending matches"
        ? section.filter((match) => !match.isCompleted && !["LIVE", "IN_PROGRESS", "CANCELLED", "CANCELED", "WALKOVER", "WALK_OVER", "FORFEIT", "BYE"].includes(String(match.status || "").trim().toUpperCase())).length
        : title === "Unscheduled matches"
          ? section.filter((match) => !match.isCompleted && (!String(match.scheduledAt || "").trim() || /unscheduled|not scheduled/i.test(match.status || ""))).length
          : section.filter((match) => match.isFinal && match.isCompleted && match.winner && match.winner.toLowerCase() !== "draw").length;
      toast.success(title === "Prize distribution" ? `Exported prize plans for ${count} filtered events` : title === "Tournament prize totals" ? `Exported prize totals for ${count} filtered tournaments` : `Exported ${count} filtered ${title.toLowerCase()}`);
    } catch (err: any) {
      toast.error(err?.message || `Failed to export ${title.toLowerCase()}`);
    }
  };

  // ── Access check ─────────────────────────────────────────────────────────

  if (!canAccess) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200 rounded-2xl shadow-sm max-w-lg mx-auto mt-12 animate-in fade-in duration-300">
        <div className="p-4 bg-rose-50 text-rose-600 rounded-full border border-rose-100 mb-4">
          <ShieldAlert className="w-10 h-10 text-rose-600" />
        </div>
        <h3 className="text-base font-bold text-slate-800">Access Restricted</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
          Sports Analytics is only accessible to Administrators and Sports Administrators.
        </p>
      </div>
    );
  }

  // ── Loading state ────────────────────────────────────────────────────────
  if (loading && !data) {
    return (
      <div className="space-y-6 pb-12 animate-fade-in">
        <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-8 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <SkeletonChart className="lg:col-span-8" height={280} />
          <SkeletonChart className="lg:col-span-4" height={280} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SkeletonChart height={220} />
          <SkeletonChart height={220} />
          <SkeletonChart height={220} />
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────
  if (error && !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
        <div className="bg-card border border-border rounded-3xl p-8 shadow-xl text-center max-w-md">
          <div className="h-16 w-16 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3 className="text-xs font-bold text-foreground mb-2">Failed to Load Analytics</h3>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">{error}</p>
          <button
            onClick={() => fetchData(true)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-md hover:bg-primary/90 transition-all cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const {
    kpis,
    monthlyEvents,
    sportShare,
    participationTrend,
    venueUtilization,
    sportLeaders,
    standings,
    sportNames,
    sportColorMap,
    eventInventory,
    eventOptions,
    paymentInventory,
    registrationInventory,
    matchInventory,
    teamFormation,
    eventReadiness,
    schedulingAnalytics,
    tournamentProgress,
    tournamentProgressSources,
    dataWarnings,
  } = data;

  const tournamentScopedEvents = eventOptions.filter((event) => selectedTournament === "ALL" || String(event.tournamentId ?? "") === selectedTournament);
  const availableSports = [...new Set(tournamentScopedEvents.map((event) => event.sport).filter((sport) => sport && sport !== "—"))].sort((a, b) => a.localeCompare(b));
  const sportScopedEvents = tournamentScopedEvents.filter((event) => selectedSport === "ALL" || normalizeAnalyticsFilterValue(event.sport) === normalizeAnalyticsFilterValue(selectedSport));
  const availableGenders = [...new Set(sportScopedEvents.map((event) => event.gender).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const genderScopedEvents = sportScopedEvents.filter((event) => selectedGender === "ALL" || normalizeAnalyticsFilterValue(event.gender) === normalizeAnalyticsFilterValue(selectedGender));
  const availableFormats = [...new Set(genderScopedEvents.flatMap((event) => event.formats))].sort((a, b) => a.localeCompare(b));
  const formatScopedEvents = genderScopedEvents.filter((event) => selectedFormat === "ALL" || event.formats.includes(normalizeAnalyticsFilterValue(selectedFormat)));
  const availableEvents = formatScopedEvents;
  const paymentScopeUnavailable = selectedGender !== "ALL" || selectedFormat !== "ALL" || selectedEventId !== "ALL";
  const hasActiveFilters = selectedTournament !== "ALL" || selectedSport !== "ALL" || selectedGender !== "ALL" || selectedFormat !== "ALL" || selectedEventId !== "ALL" || timeRange !== "ALL" || selectedYear !== "ALL";

  const resetFilters = () => {
    setSelectedTournament("ALL");
    setSelectedSport("ALL");
    setSelectedGender("ALL");
    setSelectedFormat("ALL");
    setSelectedEventId("ALL");
    setTimeRange("ALL");
    setSelectedYear("ALL");
  };

  const standingsKeys = Object.keys(standings);
  const currentStandings = standingsTab && standings[standingsTab] ? standings[standingsTab] : [];
  const leaderSportKeys = Object.keys(sportLeaders);
  const currentSportLeaders = leaderboardTab && sportLeaders[leaderboardTab] ? sportLeaders[leaderboardTab] : [];
  const visibleTournaments = searchFiltered?.tournaments ?? [];
  const visibleEvents = searchFiltered?.events ?? [];
  const visibleMatches = searchFiltered?.matches ?? [];
  const completedMatchResults = matchInventory
    .filter((match) => match.isCompleted && match.score !== "—")
    .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt));
  const tournamentWinners = matchInventory
    .filter((match) => match.isFinal && match.isCompleted && match.winner && match.winner.toLowerCase() !== "draw")
    .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt));
  const visibleTeams = searchFiltered?.teams ?? [];
  const pendingRegistrationCount = registrationInventory.filter((row) => row.status.toUpperCase() === "PENDING").length;
  const playerRowCount = serverPlayers ? serverPlayers.total : registeredPlayerRows.length;
  const playerTotalPages = Math.max(1, Math.ceil(playerRowCount / playerPageSize));
  const playerSafePage = Math.min(playerPage, playerTotalPages);
  const pagedPlayerRows = serverPlayers
    ? serverPlayers.rows
    : registeredPlayerRows.slice((playerSafePage - 1) * playerPageSize, playerSafePage * playerPageSize);
  const jumpToInventory = (focus: typeof inventoryFocus) => {
    setActiveSectionTab("ALL");
    setInventoryFocus(focus);
    setInventorySearch("");
    setPlayerPage(1);
    window.setTimeout(() => document.getElementById("sports-operations-inventory")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };
  const jumpToPlayers = (status: typeof registrationStatusFilter = "ALL") => {
    setActiveSectionTab("ALL");
    setInventoryFocus("all");
    setRegistrationStatusFilter(status);
    setInventorySearch("");
    setPlayerPage(1);
    window.setTimeout(() => document.getElementById("registered-players")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  const showSection = (section: Exclude<typeof activeSectionTab, "ALL">) =>
    activeSectionTab === "ALL" || activeSectionTab === section;

  return (
    <div className="space-y-6 pb-14 animate-fade-in text-left">
      {/* ── 1. Hero Header & Analytics Controls ────────────────────────────── */}
      <section className="overflow-hidden rounded-2xl border border-indigo-200/70 bg-card shadow-sm">
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white shadow-sm backdrop-blur-xs">
                <Activity className="h-5 w-5 text-indigo-200" />
              </div>
              <div className="min-w-0">
                <h1 style={{ margin: 0 }} className="flex flex-wrap items-center gap-2 text-base font-extrabold tracking-tight text-white sm:text-xl">
                  Sports Analytics
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${loading ? "border-amber-300/30 bg-amber-500/20 text-amber-200" : "border-emerald-300/30 bg-emerald-500/20 text-emerald-200"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${loading ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
                    {loading ? "Updating" : "Live data"}
                  </span>
                </h1>
                <div className="mt-1 flex items-center gap-1.5">
                  <p className="m-0 text-xs leading-tight text-indigo-100/85">
                    Community sports activity, registration intelligence, scheduling readiness, and interactive match charts
                  </p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label="About Sports Analytics"
                        title="About Sports Analytics"
                        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-indigo-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <Info className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="z-[80] w-72 rounded-xl p-3 text-xs shadow-xl">
                      <p className="m-0 text-xs font-bold text-foreground">About Sports Analytics</p>
                      <p className="m-0 mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        Community sports activity, event operations, registrations and fixtures. Use the filters to narrow tournaments, events or time ranges, then export the current view as PDF, Excel, CSV or a PNG snapshot.
                      </p>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {loading && data && <span role="status" className="text-xs text-indigo-200">Updating results…</span>}
              <button
                type="button"
                onClick={() => setShowFiltersModal(true)}
                aria-haspopup="dialog"
                title="Choose a tournament first, then narrow by sport, gender, format and event."
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
              >
                <Filter className="h-3.5 w-3.5 text-indigo-200" />
                Filter results
                {hasActiveFilters && <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-slate-950">Active</span>}
              </button>
              <button
                type="button"
                onClick={() => fetchData(true)}
                disabled={refreshing || loading}
                aria-label="Refresh analytics data"
                title="Refresh analytics data"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white/20 disabled:cursor-wait disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-amber-300" : ""}`} />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={!data}
                    aria-label="Export analytics report"
                    title="Export the current analytics view"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-slate-900 shadow-sm transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-indigo-600" /> Export
                    <ChevronDown className="h-3 w-3 text-slate-500" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="z-[80] w-52 rounded-xl p-1.5 shadow-xl">
                  <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Export filtered data
                  </DropdownMenuLabel>
                  <p className="m-0 px-2 pb-1.5 text-[10px] leading-relaxed text-muted-foreground">Uses the current tournament, sport, gender, format, event, and date filters. With no filters, exports all available results.</p>
                  <DropdownMenuItem onSelect={() => setShowFiltersModal(true)} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Filter className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    <span>Choose export filters</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleExportAllEvents} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileDown className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    <span>Events and statuses</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExportFilteredSection("Unscheduled matches")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>Unscheduled matches</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExportFilteredSection("Pending matches")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Clock className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                    <span>Pending matches</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExportFilteredSection("Winners and runners-up")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Trophy className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Winners &amp; runners-up</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExportFilteredSection("Prize distribution")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>Prize distribution by event</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExportFilteredSection("Tournament prize totals")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <Trophy className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                    <span>Tournament prize totals</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleExportPrizePdf} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold"><FileText className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" /><span>Prize distribution plan · PDF</span></DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleExportPrizeImage} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold"><FileImage className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" /><span>Prize distribution summary · PNG</span></DropdownMenuItem>
                  <DropdownMenuItem onSelect={handleExportPrizePlan} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Full trophy procurement matrix</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">Excel</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => handleExport("pdf")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileText className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                    <span>PDF document</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">Print view</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExport("xls")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Excel workbook</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">XLS</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExport("csv")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileDown className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                    <span>CSV spreadsheet</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">CSV</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => handleExport("image")} className="cursor-pointer gap-2 px-2 py-2 text-xs font-semibold">
                    <FileImage className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                    <span>Image snapshot</span>
                    <span className="ml-auto text-[10px] font-medium text-muted-foreground">PNG</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Sub-Toolbar: Interactive Section Views + Time Range + Year */}
        <div className="flex flex-col gap-3 border-t border-border/70 bg-card px-4 py-3 lg:flex-row lg:items-center lg:justify-between sm:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5" role="tablist" aria-label="Analytics sections">
            {[
              { id: "ALL" as const, label: "All Views" },
              { id: "CHARTS" as const, label: "Charts & Trends" },
              { id: "REGISTRATIONS" as const, label: "Registrations" },
              { id: "SCHEDULING" as const, label: "Scheduling & Progress" },
              { id: "STANDINGS" as const, label: "Standings & Winners" },
              ...(selectedSport === "Cricket" || selectedSport === "ALL" ? [{ id: "CRICKET" as const, label: "Cricket Insights" }] : []),
              { id: "INVENTORY" as const, label: "Inventory" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeSectionTab === tab.id}
                onClick={() => setActiveSectionTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                  activeSectionTab === tab.id
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-muted/40 text-muted-foreground border-border/70 hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center rounded-xl border border-border/70 bg-muted/50 p-0.5">
              {[{ key: "ALL", label: "All time" }, { key: "THIS_YEAR", label: `${new Date().getFullYear()}` }, { key: "LAST_30_DAYS", label: "Past 30 days" }].map((t) => (
                <button key={t.key} type="button" aria-pressed={timeRange === t.key} onClick={() => setTimeRange(t.key as "ALL" | "THIS_YEAR" | "LAST_30_DAYS")} className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ${timeRange === t.key ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="sports-analytics-year">Year</label>
            <select id="sports-analytics-year" value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)} aria-label="Filter analytics by year" className="h-8 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15">
              <option value="ALL">All years</option>{data.availableYears.map((year) => <option key={year} value={String(year)}>{year}</option>)}
            </select>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="h-8 rounded-xl px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 cursor-pointer">
                Reset filters
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 bg-muted/20 px-4 py-2.5 sm:px-6">
          {selectedTournament !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Tournament: {data.tournamentOptions.find((tournament) => String(tournament.id) === selectedTournament)?.name || selectedTournament}</span>}
          {selectedSport !== "ALL" && <button type="button" onClick={() => setSelectedSport("ALL")} className="rounded-full bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1 cursor-pointer">Sport: {selectedSport} <X className="h-2.5 w-2.5" /></button>}
          {selectedGender !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Gender: {formatAnalyticsFilterLabel(selectedGender)}</span>}
          {selectedFormat !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Format: {formatAnalyticsFilterLabel(selectedFormat)}</span>}
          {selectedEventId !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Event: {eventOptions.find((event) => String(event.id) === selectedEventId)?.name || selectedEventId}</span>}
          {timeRange !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Range: {timeRange === "THIS_YEAR" ? new Date().getFullYear() : timeRange === "LAST_30_DAYS" ? "Past 30 days" : "All time"}</span>}
          {selectedYear !== "ALL" && <span className="rounded-full bg-card border border-border px-2.5 py-1 text-[10px] font-semibold text-foreground">Year: {selectedYear}</span>}
        </div>}
      </section>

      {error && data && <div role="alert" className="flex flex-col gap-2 rounded-xl border border-rose-300/60 bg-rose-500/5 px-3.5 py-3 text-xs text-rose-900 dark:text-rose-100 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 flex items-start gap-2"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />Could not refresh analytics. Showing the last successfully loaded results. {error}</p>
        <button type="button" onClick={() => fetchData(true)} disabled={refreshing} className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-500/10 dark:text-rose-100 disabled:opacity-50">Try again</button>
      </div>}

      {dataWarnings.length > 0 && <div role="status" className="space-y-1 rounded-xl border border-amber-300/60 bg-amber-500/5 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-100">
        {dataWarnings.map((warning) => <p key={warning} className="m-0 flex items-start gap-2"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{warning}</p>)}
      </div>}

      {/* ── 2. Executive KPI Cards Grid ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8 gap-3">
        {/* Total Tournaments */}
        <button type="button" onClick={() => jumpToInventory("tournaments")} aria-label={`View ${kpis.totalTournaments} tournament records`} aria-pressed={inventoryFocus === "tournaments"} className={`w-full cursor-pointer rounded-2xl border bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${inventoryFocus === "tournaments" ? "border-primary ring-2 ring-primary/15" : "border-border/80"}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Trophy className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              Filtered
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.totalTournaments}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Total Tournaments</p>
        </button>

        {/* Total Events */}
        <button type="button" onClick={() => jumpToInventory("events")} aria-label={`View ${kpis.totalEvents} sports events`} aria-pressed={inventoryFocus === "events"} className={`w-full cursor-pointer rounded-2xl border bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${inventoryFocus === "events" ? "border-primary ring-2 ring-primary/15" : "border-border/80"}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
              <Target className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              {kpis.liveEvents} Live
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.totalEvents}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Total Sport Events</p>
        </button>

        {/* Pending registrations */}
        <button type="button" onClick={() => jumpToPlayers("PENDING")} aria-label={`View ${pendingRegistrationCount} pending player registrations`} className="w-full cursor-pointer rounded-2xl border border-amber-200/80 bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <AlertCircle className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400">
              {pendingRegistrationCount ? "Attention" : "Reviewed"}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{pendingRegistrationCount}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Pending Approvals</p>
        </button>

        {/* Capacity Fill Rate */}
        <button type="button" onClick={() => jumpToInventory("capacity")} aria-label="View events with capacity data" aria-pressed={inventoryFocus === "capacity"} className={`w-full cursor-pointer rounded-2xl border bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${inventoryFocus === "capacity" ? "border-primary ring-2 ring-primary/15" : "border-border/80"}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
              Slots
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.capacityTracked ? `${kpis.capacityFillRate}%` : "—"}</p>
          <div className="w-full bg-muted rounded-full h-1.5 mt-1.5 overflow-hidden">
            <div className="bg-sky-500 h-full rounded-full transition-all duration-500" style={{ width: `${kpis.capacityTracked ? kpis.capacityFillRate : 0}%` }} />
          </div>
          <p className="text-xs font-semibold text-muted-foreground mt-1">Slot Fill Rate</p>
        </button>

        {/* Registered Tournament Users */}
        <button type="button" onClick={() => jumpToInventory("tournaments")} aria-label={`View ${kpis.tournamentRegistrants} registered tournament users`} aria-pressed={inventoryFocus === "tournaments"} className={`w-full cursor-pointer rounded-2xl border bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${inventoryFocus === "tournaments" ? "border-primary ring-2 ring-primary/15" : "border-border/80"}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <Trophy className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400">
              Unique
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.tournamentRegistrants}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Tournament Users</p>
        </button>

        {/* Registered Event Players */}
        <button type="button" onClick={() => jumpToPlayers()} aria-label={`View ${kpis.eventPlayerEntries} registered player entries across sports events`} className="w-full cursor-pointer rounded-2xl border border-border/80 bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-fuchsia-500/10 text-fuchsia-500 flex items-center justify-center">
              <UserCheck className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400">
              Entries
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.eventPlayerEntries}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Event Entries</p>
        </button>

        {/* Collected Payments */}
        <button type="button" onClick={() => setShowPaymentDetails(true)} aria-label={paymentScopeUnavailable ? "Tournament payment totals are unavailable for event-level filters" : `View ${formatINR(kpis.paymentCollectedAmount)} collected in tournament payments`} aria-haspopup="dialog" className="w-full cursor-pointer rounded-2xl border border-emerald-200/80 bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              {paymentScopeUnavailable ? "Tournament-only" : `${kpis.paidTournamentPlayers} paid`}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{paymentScopeUnavailable ? "—" : formatINR(kpis.paymentCollectedAmount)}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">{paymentScopeUnavailable ? "By tournament only" : "Payment Collected →"}</p>
        </button>

        {/* Open Registrations */}
        <button type="button" onClick={() => jumpToInventory("open-events")} aria-label={`View ${kpis.openRegistrations} events open for registration`} aria-pressed={inventoryFocus === "open-events"} className={`w-full cursor-pointer rounded-2xl border bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${inventoryFocus === "open-events" ? "border-primary ring-2 ring-primary/15" : "border-border/80"}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="h-8 w-8 rounded-xl bg-pink-500/10 text-pink-500 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-pink-500/10 text-pink-600 dark:text-pink-400">
              Joinable
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold tabular-nums text-foreground">{kpis.openRegistrations}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5">Open Registrations</p>
        </button>
      </div>

      {/* Tournament Progress & Event Tracking */}
      {showSection("SCHEDULING") && (
        <SportsTournamentProgressSection
          analytics={tournamentProgress}
          sources={tournamentProgressSources}
        />
      )}

      {/* Registration intelligence: growth, sport mix, demographics and residence reach */}
      {showSection("REGISTRATIONS") && (
        <SportsRegistrationInsights registrations={registrationInventory} />
      )}

      {/* Team formation targets, registration gaps and partner matching */}
      {showSection("SCHEDULING") && (
        <SportsTeamFormationSection
          analytics={teamFormation}
          onSelectEvent={(eventId) => setSelectedEventId(String(eventId))}
        />
      )}

      {showSection("REGISTRATIONS") && <section id="registered-players" className="scroll-mt-4 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m-0 text-sm font-extrabold text-foreground">Registered players</h3>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{playerRowCount} {serverPlayers ? "matching" : "shown"} · {registrationInventory.length} total{serverPlayersLoading ? " · loading…" : ""}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Participants registered for events in the selected sport and date range.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative block w-full sm:w-48">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={inventorySearch} onChange={(event) => { setInventorySearch(event.target.value); setPlayerPage(1); }} placeholder="Search players or events" aria-label="Search registered players and sports records" className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-2.5 text-[11px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15" />
            </label>
            <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="Filter registrations by status">
              {[{ value: "ALL", label: "All" }, { value: "CONFIRMED", label: "Registered" }, { value: "PENDING", label: "Pending" }].map((option) => (
                <button key={option.value} type="button" onClick={() => { setRegistrationStatusFilter(option.value as typeof registrationStatusFilter); setPlayerPage(1); }} className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition ${registrationStatusFilter === option.value ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                  {option.label}{option.value === "CONFIRMED" ? ` (${registrationInventory.filter((row) => ["REGISTERED", "CONFIRMED"].includes(row.status.toUpperCase())).length})` : option.value === "PENDING" ? ` (${registrationInventory.filter((row) => row.status.toUpperCase() === "PENDING").length})` : ""}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => { setInventoryFocus("all"); document.getElementById("sports-operations-inventory")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="rounded-lg border border-border px-3 py-2 text-[11px] font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground">
              Full inventory
            </button>
          </div>
        </div>
        {playerRowCount ? <>
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="sticky top-0 z-[1] bg-muted/80 text-[10px] uppercase tracking-wide text-muted-foreground"><tr>
                {["Player", "Event", "Tournament / category", "Flat", "Status", "Registered"].map((heading) => <th key={heading} className="px-4 py-2.5 font-bold">{heading}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-border/40">
                {pagedPlayerRows.map((row) => <tr key={row.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3"><p className="m-0 font-bold text-foreground">{row.participant}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{row.relation}</p></td>
                  <td className="px-4 py-3"><p className="m-0 font-semibold text-foreground">{row.event}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{row.sport}</p></td>
                  <td className="px-4 py-3"><p className="m-0 text-foreground">{row.tournament}</p><p className="mt-0.5 text-[10px] text-muted-foreground">Role / category: {row.category}</p></td>
                  <td className="px-4 py-3 text-foreground">{row.flat}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${row.status.toUpperCase() === "PENDING" ? "bg-amber-500/10 text-amber-700" : "bg-emerald-500/10 text-emerald-700"}`}>{row.status}</span></td>
                  <td className="px-4 py-3 text-muted-foreground">{row.registeredAt}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          <TablePagination
            total={playerRowCount}
            page={playerSafePage}
            pageSize={playerPageSize}
            onPageChange={setPlayerPage}
            onPageSizeChange={(next) => { setPlayerPageSize(next); setPlayerPage(1); }}
            itemLabel="players"
            ariaLabel="Registered players pagination"
          />
        </> : <div className="px-4 py-10 text-center text-xs text-muted-foreground">No registrations match this status and the selected filters.</div>}
      </section>}

      {/* Complete filtered sports inventory for admin operations */}
      {showSection("INVENTORY") && <section id="sports-operations-inventory" className="scroll-mt-4 space-y-3 rounded-2xl border border-border/80 bg-muted/10 p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2"><h3 className="m-0 text-sm font-extrabold text-foreground">Sports operations inventory</h3>{inventoryFocus !== "all" && <button type="button" onClick={() => setInventoryFocus("all")} className="text-[10px] font-bold text-primary hover:underline">Show all</button>}</div>
            <p className="mt-1 text-xs text-muted-foreground">Tournaments, fixtures, registrations, squads and venues under the selected filters.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {(inventoryFocus === "all" || inventoryFocus === "tournaments") && <InventoryTable key={`tournaments|${inventorySearch}|${inventoryFocus}`} pageSize={inventoryPageSize} onPageSizeChange={setInventoryPageSize} title="Tournaments" headers={["Tournament", "Status", "Dates", "Events", "Registered users", "Event entries", "Sports"]} rows={visibleTournaments.map((row) => [row.name, row.status, `${row.startDate || "—"} – ${row.endDate || "—"}`, row.eventCount, row.registeredUsers, row.registrations, row.sports.join(", ")])} />}
          {(inventoryFocus === "all" || inventoryFocus === "events" || inventoryFocus === "capacity" || inventoryFocus === "open-events") && <InventoryTable key={`events|${inventorySearch}|${inventoryFocus}`} pageSize={inventoryPageSize} onPageSizeChange={setInventoryPageSize} title={inventoryFocus === "open-events" ? "Events open for registration" : inventoryFocus === "capacity" ? "Events with configured capacity" : "Events"} headers={["Event", "Sport", "Gender", "Format", "Tournament", "Date", "Venue", "Status", "Registered / Capacity", "Confirmed", "Pending"]} rows={visibleEvents.filter((row) => inventoryFocus === "capacity" ? Number(row.capacity) > 0 : inventoryFocus === "open-events" ? ["OPEN", "REGISTRATION_OPEN"].includes(row.status.toUpperCase()) : true).map((row) => [row.name, row.sport, row.gender, row.formats.join(", "), row.tournament, row.date, row.venue, row.status, `${row.registered} / ${row.capacity ?? "—"}`, row.confirmed, row.pending])} />}
          {(inventoryFocus === "all" || inventoryFocus === "matches") && <InventoryTable key={`matches|${inventorySearch}|${inventoryFocus}`} pageSize={inventoryPageSize} onPageSizeChange={setInventoryPageSize} title="Match schedule and results" headers={["Tournament", "Event", "Stage", "Fixture", "Score", "Winner", "Scheduled", "Venue", "Status"]} rows={visibleMatches.map((row) => [row.tournament, row.event, row.stage, `${row.homeTeam} vs ${row.awayTeam}`, row.score, row.winner || "—", row.scheduledAt, row.venue, row.status])} />}
          {inventoryFocus === "all" && <InventoryTable key={`teams|${inventorySearch}|${inventoryFocus}`} pageSize={inventoryPageSize} onPageSizeChange={setInventoryPageSize} title="Teams and squads" headers={["Team", "Tournament / auction", "Event", "Sport", "Captain", "Players"]} rows={visibleTeams.map((row) => [row.team, row.tournament, row.event, row.sport, row.captain, row.players.length ? row.players.join(", ") : `${row.playerCount} players`])} />}
        </div>
      </section>}

      {/* Completed match outcomes and winners recorded from final fixtures */}
      {showSection("STANDINGS") && <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-background to-amber-50/40 p-3 shadow-sm sm:p-5">
        <header className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/80 bg-card/90 p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20"><Trophy className="h-5 w-5" /></div>
            <div className="min-w-0">
              <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.16em] text-indigo-600">Competition wrap-up</p>
              <h3 className="m-0 mt-0.5 text-base font-extrabold tracking-tight text-foreground sm:text-lg">Results &amp; Winners</h3>
              <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">Final scores and confirmed champions for the current filters.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-3 py-2">
              <p className="m-0 text-[9px] font-bold uppercase tracking-wide text-emerald-700">Scored matches</p>
              <p className="m-0 mt-0.5 text-sm font-extrabold tabular-nums text-emerald-800">{completedMatchResults.length}</p>
            </div>
            <div className="rounded-xl border border-amber-200/70 bg-amber-50/80 px-3 py-2">
              <p className="m-0 text-[9px] font-bold uppercase tracking-wide text-amber-700">Final winners</p>
              <p className="m-0 mt-0.5 text-sm font-extrabold tabular-nums text-amber-800">{tournamentWinners.length}</p>
            </div>
            <button type="button" onClick={() => jumpToInventory("matches")} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-[11px] font-bold text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50">
              All {matchInventory.length} matches <span aria-hidden="true">→</span>
            </button>
          </div>
        </header>

        <section className="mb-4 overflow-hidden rounded-2xl border border-indigo-200/80 bg-card shadow-sm">
          <div className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50/90 to-white px-4 py-3">
            <p className="m-0 text-[10px] font-extrabold uppercase tracking-[0.14em] text-indigo-700">Analytics scope</p>
            <h4 className="m-0 mt-1 text-sm font-extrabold text-foreground">Filter results</h4>
            <p className="m-0 mt-1 text-[11px] text-muted-foreground">Choose a tournament first, then narrow by sport, gender, format and event. These filters apply to prize exports only.</p>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="grid gap-1 text-[10px] font-bold text-muted-foreground">Tournament<select value={prizeTournament} onChange={(event) => { setPrizeTournament(event.target.value); setPrizeSport("ALL"); setPrizeGender("ALL"); setPrizeFormat("ALL"); setPrizeEventId("ALL"); }} className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground" aria-label="Prize filter tournament"><option value="ALL">All tournaments</option>{prizeTournamentOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="grid gap-1 text-[10px] font-bold text-muted-foreground">Sport<select value={prizeSport} onChange={(event) => { setPrizeSport(event.target.value); setPrizeGender("ALL"); setPrizeFormat("ALL"); setPrizeEventId("ALL"); }} className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground" aria-label="Prize filter sport"><option value="ALL">All sports</option>{prizeSportOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="grid gap-1 text-[10px] font-bold text-muted-foreground">Gender<select value={prizeGender} onChange={(event) => { setPrizeGender(event.target.value); setPrizeFormat("ALL"); setPrizeEventId("ALL"); }} className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground" aria-label="Prize filter gender"><option value="ALL">All genders</option>{prizeGenderOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="grid gap-1 text-[10px] font-bold text-muted-foreground">Format<select value={prizeFormat} onChange={(event) => { setPrizeFormat(event.target.value); setPrizeEventId("ALL"); }} className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground" aria-label="Prize filter format"><option value="ALL">All formats</option>{prizeFormatOptions.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="grid gap-1 text-[10px] font-bold text-muted-foreground">Sports event<select value={prizeEventId} onChange={(event) => setPrizeEventId(event.target.value)} className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground" aria-label="Prize filter event"><option value="ALL">All events</option>{prizeEventOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 bg-muted/10 px-4 py-2.5"><span className="text-[10px] font-semibold text-muted-foreground">{prizeSourceData ? `${prizeScopeEvents.length} matching events` : "Loading prize events…"} · prize exports use these filters</span><button type="button" onClick={() => { setPrizeTournament("ALL"); setPrizeSport("ALL"); setPrizeGender("ALL"); setPrizeFormat("ALL"); setPrizeEventId("ALL"); }} className="rounded-lg border border-border bg-background px-3 py-1.5 text-[10px] font-bold text-foreground hover:bg-muted">Reset filters</button></div>
        </section>

        <section className="mb-4 overflow-hidden rounded-2xl border border-amber-200/80 bg-card shadow-sm">
          <div className="flex flex-col gap-3 border-b border-amber-100 bg-gradient-to-r from-amber-50/80 to-white px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div>
              <h4 className="m-0 text-xs font-extrabold text-foreground">All sports events &amp; prize procurement matrix</h4>
              <p className="m-0 mt-1 text-[10px] text-muted-foreground">Filtered event count, schedule coverage, award split, and team roster estimates.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-amber-800">{prizePlanSummary.eventCount} events · {prizePlanSummary.sportCount} sports · {tournamentPrizeTotals.length} tournaments</span>
              <span className="rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-amber-800">{prizePlanSummary.totalCups} total · {prizePlanSummary.scheduledCups} confirmed + {prizePlanSummary.unscheduledCups} unscheduled</span>
              <button type="button" onClick={handleExportPrizePlan} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-amber-700">
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" /> Export full matrix
              </button>
              <button type="button" onClick={handleExportPrizePdf} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-rose-700 transition hover:bg-rose-50"><FileText className="h-3.5 w-3.5" aria-hidden="true" /> PDF</button>
              <button type="button" onClick={handleExportPrizeImage} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-violet-700 transition hover:bg-violet-50"><FileImage className="h-3.5 w-3.5" aria-hidden="true" /> PNG</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-border/50 bg-muted/10 p-3 sm:grid-cols-4 xl:grid-cols-8 sm:px-4">
            {[
              ["Scheduled events", prizePlanSummary.scheduledEventCount],
              ["Unscheduled events", prizePlanSummary.unscheduledEventCount],
              ["Confirmed cups", prizePlanSummary.scheduledCups],
              ["Unscheduled adds", `+${prizePlanSummary.unscheduledCups}`],
              ["Winner cups", prizePlanSummary.winnerCups],
              ["Runner-up cups", prizePlanSummary.runnerUpCups],
              ["Team trophies", prizePlanSummary.teamTrophies],
              ["Team player cups", prizePlanSummary.teamPlayerCups],
            ].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-border/70 bg-card px-2.5 py-2">
              <p className="m-0 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
              <p className="m-0 mt-1 text-sm font-extrabold tabular-nums text-foreground">{value}</p>
            </div>)}
          </div>
          <p className="m-0 border-b border-border/50 px-3.5 py-2 text-[10px] text-muted-foreground sm:px-4">Formula: singles 2 cups; doubles 4 cups; team sports 2 team trophies + 1 player cup per winner and runner-up player. Estimated players per team are rounded to the nearest whole player; incomplete totals are excluded from the grand total.</p>
          {tournamentPrizeTotals.length > 0 && <div className="border-b border-border/50 px-3.5 py-2.5 sm:px-4">
            <p className="m-0 mb-1.5 text-[9px] font-extrabold uppercase tracking-wide text-muted-foreground">Tournament totals</p>
            <div className="flex flex-wrap gap-1.5">
              {tournamentPrizeTotals.map((row) => <span key={row.tournament} className="rounded-lg border border-border bg-muted/20 px-2.5 py-1 text-[10px] text-foreground"><strong>{row.tournament}</strong> · {row.sportsEvents} events · {row.plannedCups} planned cups{row.eventsNeedingRoster ? ` · ${row.eventsNeedingRoster} roster needed` : ""}</span>)}
            </div>
          </div>}
          {prizeMatrixRows.length > 0 && <div className="border-b border-border/50">
            <div className="px-3.5 pb-2 pt-3 sm:px-4"><h5 className="m-0 text-[11px] font-extrabold text-foreground">Complete breakdown across all {prizePlanSummary.eventCount} events</h5><p className="m-0 mt-0.5 text-[9px] text-muted-foreground">{prizePlanSummary.scheduledEventCount} scheduled/completed · {prizePlanSummary.unscheduledEventCount} unscheduled</p></div>
            <div className="max-h-80 overflow-auto">
              <table className="w-full min-w-[980px] text-left text-[10px]">
                <thead className="sticky top-0 z-[1] bg-muted/70 text-[9px] uppercase tracking-wide text-muted-foreground"><tr>
                  <th className="px-3 py-2 font-bold">Sport</th><th className="px-3 py-2 font-bold">Format</th><th className="px-3 py-2 text-right font-bold">Events</th><th className="px-3 py-2 text-right font-bold">Scheduled</th><th className="px-3 py-2 text-right font-bold">Unscheduled</th><th className="px-3 py-2 font-bold">Categories / included events</th><th className="px-3 py-2 text-right font-bold">Winner cups</th><th className="px-3 py-2 text-right font-bold">Runner-up cups</th><th className="px-3 py-2 text-right font-bold">Total cups</th>
                </tr></thead>
                <tbody className="divide-y divide-border/40">{prizeMatrixRows.map((row) => <tr key={`${row.sport}-${row.format}`} className="hover:bg-muted/20">
                  <td className="px-3 py-2 font-bold text-foreground">{row.sport}</td><td className="px-3 py-2 text-foreground">{row.format}</td><td className="px-3 py-2 text-right tabular-nums">{row.events}</td><td className="px-3 py-2 text-right tabular-nums">{row.scheduledEvents}</td><td className="px-3 py-2 text-right tabular-nums">{row.unscheduledEvents}</td><td className="max-w-[32rem] whitespace-normal px-3 py-2 text-muted-foreground">{row.categoriesAndEvents}</td><td className="px-3 py-2 text-right tabular-nums">{row.winnerCups}</td><td className="px-3 py-2 text-right tabular-nums">{row.runnerUpCups}</td><td className="px-3 py-2 text-right font-extrabold tabular-nums text-amber-700">{row.totalCups}</td>
                </tr>)}</tbody>
                <tfoot className="border-t-2 border-amber-300 bg-amber-50 font-extrabold text-foreground"><tr>
                  <td className="px-3 py-2">Grand total</td><td className="px-3 py-2">All</td><td className="px-3 py-2 text-right">{prizePlanSummary.eventCount}</td><td className="px-3 py-2 text-right">{prizePlanSummary.scheduledEventCount}</td><td className="px-3 py-2 text-right">{prizePlanSummary.unscheduledEventCount}</td><td className="px-3 py-2">{prizePlanSummary.sportCount} sports</td><td className="px-3 py-2 text-right">{prizePlanSummary.winnerCups}</td><td className="px-3 py-2 text-right">{prizePlanSummary.runnerUpCups}</td><td className="px-3 py-2 text-right text-amber-800">{prizePlanSummary.totalCups}</td>
                </tr></tfoot>
              </table>
            </div>
          </div>}
          {prizeDistributionRows.length > 0 && <div className="px-3.5 pb-2 pt-3 sm:px-4"><h5 className="m-0 text-[11px] font-extrabold text-foreground">Event-by-event award detail</h5></div>}
          {prizeDistributionRows.length ? <div className="max-h-72 overflow-auto">
            <table className="w-full min-w-[1050px] text-left text-[10px]">
              <thead className="sticky top-0 z-[1] bg-muted/70 text-[9px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-bold">Tournament / event</th>
                  <th className="px-3 py-2 font-bold">Sport / format</th>
                  <th className="px-3 py-2 font-bold">Schedule</th>
                  <th className="px-3 py-2 font-bold">Event status</th>
                  <th className="px-3 py-2 font-bold">Winner</th>
                  <th className="px-3 py-2 font-bold">Runner-up</th>
                  <th className="px-3 py-2 text-right font-bold">Winner team cups</th>
                  <th className="px-3 py-2 text-right font-bold">Runner-up team cups</th>
                  <th className="px-3 py-2 text-right font-bold">Winner player cups</th>
                  <th className="px-3 py-2 text-right font-bold">Runner-up player cups</th>
                  <th className="px-3 py-2 text-right font-bold">Total</th>
                  <th className="px-3 py-2 font-bold">Planning status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {prizeDistributionRows.map((row) => <tr key={`${row.tournament}-${row.event}`} className="hover:bg-muted/20">
                  <td className="px-3 py-2"><p className="m-0 font-bold text-foreground">{row.event}</p><p className="m-0 mt-0.5 text-[9px] text-muted-foreground">{row.tournament}</p></td>
                  <td className="px-3 py-2 text-foreground">{row.sport} · {row.format}</td>
                  <td className="px-3 py-2 text-muted-foreground">{row.scheduleStatus}</td>
                  <td className="px-3 py-2 text-muted-foreground">{row.eventStatus}</td>
                  <td className="px-3 py-2 text-foreground">{row.winner}</td>
                  <td className="px-3 py-2 text-foreground">{row.runnerUp}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.winnerTeamTrophies}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.runnerUpTeamTrophies}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.winnerPlayerCups}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.runnerUpPlayerCups}</td>
                  <td className="px-3 py-2 text-right font-extrabold tabular-nums text-foreground">{row.totalCups}</td>
                  <td className="px-3 py-2 text-muted-foreground">{row.estimateStatus}</td>
                </tr>)}
              </tbody>
            </table>
          </div> : <p className="m-0 px-4 py-8 text-center text-xs text-muted-foreground">No events match the current filters.</p>}
        </section>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-card shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-3.5 py-3 sm:px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Activity className="h-4 w-4" /></div>
                <div><h4 className="m-0 text-xs font-extrabold text-foreground">Latest results</h4><p className="m-0 mt-0.5 text-[10px] text-muted-foreground">Recent completed matches</p></div>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-700">{completedMatchResults.length} results</span>
            </div>
            {completedMatchResults.length ? <div className="max-h-[25rem] space-y-2 overflow-auto bg-slate-50/50 p-2.5 sm:p-3">
              {completedMatchResults.slice(0, 8).map((match) => <article key={match.id} className="rounded-xl border border-slate-200/80 bg-white p-3 transition hover:border-indigo-200 hover:shadow-sm">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                  <p className="m-0 max-w-full truncate text-[10px] font-bold text-slate-600">{match.tournament} <span className="font-normal text-slate-400">/</span> {match.event}</p>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">{match.stage}</span>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
                  <p className="m-0 truncate text-[11px] font-bold text-slate-800">{match.homeTeam}</p>
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-extrabold tabular-nums tracking-wide text-white shadow-sm">{match.score}</span>
                  <p className="m-0 truncate text-right text-[11px] font-bold text-slate-800">{match.awayTeam}</p>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[9px] text-slate-500">
                  <span className="truncate">{match.scheduledAt}{match.venue !== "—" ? ` · ${match.venue}` : ""}</span>
                  {match.winner && <span className={`shrink-0 font-bold ${match.winner === "Draw" ? "text-slate-500" : "text-emerald-700"}`}>{match.winner === "Draw" ? "Match drawn" : `Winner · ${match.winner}`}</span>}
                </div>
              </article>)}
            </div> : <div className="m-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-9 text-center">
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm"><Activity className="h-4 w-4" /></div>
              <p className="m-0 text-xs font-bold text-slate-600">No results recorded yet</p><p className="m-0 mt-1 text-[10px] text-slate-500">Completed match scores will appear here.</p>
            </div>}
          </section>

          <section className="overflow-hidden rounded-2xl border border-amber-200/80 bg-card shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-amber-100 bg-gradient-to-r from-amber-50 to-white px-3.5 py-3 sm:px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700"><Trophy className="h-4 w-4" /></div>
                <div><h4 className="m-0 text-xs font-extrabold text-foreground">Tournament winners</h4><p className="m-0 mt-0.5 text-[10px] text-muted-foreground">Champions from completed finals</p></div>
              </div>
              <span className="rounded-full border border-amber-200 bg-white px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-700">{tournamentWinners.length} champions</span>
            </div>
            {tournamentWinners.length ? <div className="max-h-[25rem] space-y-2 overflow-auto bg-amber-50/30 p-2.5 sm:p-3">
              {tournamentWinners.map((match) => {
                const runnerUp = match.winner === match.homeTeam ? match.awayTeam : match.winner === match.awayTeam ? match.homeTeam : "—";
                return <article key={match.id} className="relative overflow-hidden rounded-xl border border-amber-200/80 bg-gradient-to-br from-white via-white to-amber-50 p-3 shadow-sm">
                  <Trophy className="pointer-events-none absolute -right-1 -top-1 h-16 w-16 rotate-12 text-amber-500/[0.08]" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="m-0 truncate text-[11px] font-extrabold text-slate-800">{match.tournament}</p><p className="m-0 mt-0.5 truncate text-[10px] text-slate-500">{match.event} · {match.sport}</p></div>
                      <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-1 text-[9px] font-bold text-amber-800">{match.scheduledAt}</span>
                    </div>
                    <div className="mt-3 rounded-lg border border-amber-100 bg-white/80 p-2.5">
                      <p className="m-0 text-[9px] font-extrabold uppercase tracking-[0.12em] text-amber-700">Champion</p>
                      <p className="m-0 mt-0.5 truncate text-sm font-extrabold tracking-tight text-slate-900">{match.winner}</p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-amber-100 pt-2">
                        {runnerUp !== "—" ? <span className="truncate text-[10px] text-slate-500">Runner-up <strong className="font-bold text-slate-700">{runnerUp}</strong></span> : <span className="text-[10px] text-slate-500">Final result recorded</span>}
                        <span className="rounded-md bg-slate-900 px-2 py-1 text-[10px] font-extrabold tabular-nums text-white">{match.score}</span>
                      </div>
                    </div>
                  </div>
                </article>;
              })}
            </div> : <div className="m-3 rounded-xl border border-dashed border-amber-200 bg-amber-50/40 px-4 py-9 text-center">
              <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-amber-500 shadow-sm"><Trophy className="h-4 w-4" /></div>
              <p className="m-0 text-xs font-bold text-slate-600">No champions recorded yet</p><p className="m-0 mt-1 text-[10px] text-slate-500">Winners appear after a final is completed and its result is saved.</p>
            </div>}
          </section>
        </div>
      </section>}

      {/* ── 3. Performance & event coverage ─────────────────────────────────── */}
      {showSection("CHARTS") && <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Participation & Athlete Inflow Area Chart */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm lg:col-span-7">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Flame className="h-4 w-4 text-orange-500" />
                Registrations and event activity
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Registration records and event dates by month</p>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/50 p-0.5 self-start sm:self-auto" role="group" aria-label="Trend series visibility">
              {[
                { key: "BOTH" as const, label: "Both" },
                { key: "PLAYERS" as const, label: "Athletes" },
                { key: "EVENTS" as const, label: "Events" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setTrendSeriesMode(m.key)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                    trendSeriesMode === m.key
                      ? "bg-card text-indigo-600 shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {participationTrend.length ? (
            <ResponsiveContainer width="100%" height={248}>
              <AreaChart data={participationTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPlayers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99, 102, 241, 0.08)" vertical={false} />
                <XAxis dataKey="month" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<SportsChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#8b8fc8", paddingTop: "10px" }} />
                {(trendSeriesMode === "BOTH" || trendSeriesMode === "PLAYERS") && (
                  <Area type="monotone" dataKey="players" name="Athletes enrolled" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPlayers)" />
                )}
                {(trendSeriesMode === "BOTH" || trendSeriesMode === "EVENTS") && (
                  <Area type="monotone" dataKey="events" name="Events hosted" stroke="#38bdf8" strokeWidth={2} fillOpacity={1} fill="url(#colorEvents)" />
                )}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">No registration dates or events are available in this range.</div>
          )}
        </div>

        {/* Event coverage by sport — Interactive Donut + Clickable Sport Filter Breakdown */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm lg:col-span-5">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Target className="h-4 w-4 text-indigo-500" />
                Event coverage by sport
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Click any sport slice or bar to filter the dashboard.</p>
            </div>
            <span className="shrink-0 rounded-full bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
              {eventInventory.length} events
            </span>
          </div>
          {sportShare.length ? (
            <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
              <div className="relative mx-auto h-[168px] w-[168px]">
                <ResponsiveContainer width="100%" height={168}>
                  <PieChart>
                    <Pie
                      data={sportShare}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="count"
                      nameKey="name"
                      stroke="none"
                      isAnimationActive={false}
                      onClick={(entry: any) => {
                        const clickedName = entry?.name;
                        if (!clickedName) return;
                        setSelectedSport((prev) => (prev === clickedName ? "ALL" : clickedName));
                      }}
                      className="cursor-pointer outline-none"
                    >
                      {sportShare.map((sport) => (
                        <Cell key={sport.name} fill={sport.color} opacity={selectedSport === "ALL" || selectedSport === sport.name ? 1 : 0.35} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <SportsChartTooltip
                          formatter={(value, name, item) => [
                            `${value} events · ${(item?.payload as { value?: number } | undefined)?.value ?? 0}%`,
                            name,
                          ]}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-extrabold tabular-nums leading-none text-foreground">{eventInventory.length}</span>
                  <span className="mt-1 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">events</span>
                </div>
              </div>
              <div className="space-y-2.5">
                {sportShare.map((sport) => {
                  const isActiveSport = selectedSport === sport.name;
                  return (
                    <button
                      key={sport.name}
                      type="button"
                      onClick={() => setSelectedSport((prev) => (prev === sport.name ? "ALL" : sport.name))}
                      className={`w-full text-left rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                        isActiveSport ? "bg-indigo-500/10 ring-1 ring-indigo-500/30" : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground truncate">
                          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: sport.color }} aria-hidden="true" />
                          {sport.name}
                        </span>
                        <span className="text-muted-foreground tabular-nums shrink-0">{sport.count} · {sport.value}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${sport.value}%`, backgroundColor: sport.color }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">No events match these filters.</div>
          )}
        </div>

        {/* Monthly Events Bar Chart */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm lg:col-span-12">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Calendar className="h-4 w-4 text-primary" />
                Monthly events breakdown by sport
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">Distribution of events scheduled each month across all sports</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border border-border/60 bg-muted/50 p-0.5" role="group" aria-label="Bar chart stacking mode">
                <button
                  type="button"
                  onClick={() => setMonthlyBarStacked(false)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                    !monthlyBarStacked ? "bg-card text-indigo-600 shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Grouped
                </button>
                <button
                  type="button"
                  onClick={() => setMonthlyBarStacked(true)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold transition-all cursor-pointer ${
                    monthlyBarStacked ? "bg-card text-indigo-600 shadow-2xs" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Stacked
                </button>
              </div>
              <span className="w-fit rounded-lg bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                {monthlyEvents.length} months · top {Math.min(sportNames.length, 5)} sports
              </span>
            </div>
          </div>

          {monthlyEvents.some((row) => sportNames.some((sport) => Number(row[sport]) > 0)) ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={monthlyEvents} barSize={monthlyBarStacked ? 24 : 14} barGap={4} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99, 102, 241, 0.08)" vertical={false} />
                <XAxis dataKey="month" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<SportsChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "12px", color: "#8b8fc8", paddingTop: "8px" }} />
                {sportNames.slice(0, 5).map((name) => (
                  <Bar
                    key={name}
                    dataKey={name}
                    stackId={monthlyBarStacked ? "sports" : undefined}
                    fill={sportColorMap[name] || "#6366f1"}
                    radius={monthlyBarStacked ? [2, 2, 2, 2] : [4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-48 items-center justify-center text-xs text-muted-foreground">No dated sports events are available in this range.</div>
          )}
        </div>
      </div>}

      {/* ── 4. Dynamic Sport Leaders & Top Performers ──────────────────────── */}
      {showSection("REGISTRATIONS") && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sport-Specific Performance Leaders (Orange/Purple Caps, Golden Boot) */}
        <div className="lg:col-span-12 bg-card border border-border/80 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Most Registered Participants by Sport
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ranked by actual registration records within the selected filters.
              </p>
            </div>

            {/* Sport Tab Switcher */}
            <div className="flex items-center rounded-xl bg-muted/60 p-1 border border-border/60 overflow-x-auto">
              {leaderSportKeys.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setLeaderboardTab(s)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    leaderboardTab === s
                      ? "bg-card text-primary shadow-sm font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Leaders List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentSportLeaders.map((lead) => (
              <div
                key={`${lead.sport}-${lead.name}-${lead.category}`}
                className="p-3.5 rounded-xl border border-border/60 bg-muted/20 hover:border-primary/40 transition-all flex items-center gap-3"
              >
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${lead.color} text-white font-black text-sm flex items-center justify-center shadow-sm shrink-0`}>
                  {lead.avatar}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-foreground truncate">{lead.name}</p>
                    <span className="text-[10px] font-black text-amber-500">#{lead.rank}</span>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium truncate mt-0.5">{lead.category}</p>
                  <div className="flex items-center justify-between mt-1 pt-1 border-t border-border/40 text-xs">
                    <span className="font-bold text-primary">{lead.metricValue} {lead.metricLabel}</span>
                    {lead.subMetric && <span className="text-[10px] text-muted-foreground font-semibold">{lead.subMetric}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {currentSportLeaders.length === 0 && <div className="mt-3 rounded-xl border border-dashed border-border px-4 py-7 text-center text-xs text-muted-foreground">No participant registrations are available for this sport and time range.</div>}
        </div>
      </div>}

      {/* ── 5. Standings & Venue Utilization ───────────────────────────────── */}
      {showSection("STANDINGS") && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* League Standings with Team Form */}
        <div className="lg:col-span-8 bg-card border border-border/80 rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-primary" />
                Tournament Standings & Team Form
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Points calculated from completed saved match scores and configured rules
              </p>
            </div>

            {/* Standings Tab Filter */}
            {standingsKeys.length > 0 && (
              <div className="flex rounded-xl p-1 bg-muted/60 border border-border/60 overflow-x-auto max-w-[280px]">
                {standingsKeys.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStandingsTab(tab)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      standingsTab === tab
                        ? "bg-card text-primary shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.length > 18 ? tab.slice(0, 16) + "…" : tab}
                  </button>
                ))}
              </div>
            )}
          </div>

          {currentStandings.length > 0 ? (
            <div className="max-h-[26rem] overflow-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 z-[1] bg-card">
                  <tr className="border-b border-border/60 text-muted-foreground font-bold">
                    <th className="pb-2.5 pl-2">#</th>
                    <th className="pb-2.5">Team Name</th>
                    <th className="pb-2.5 text-center">W</th>
                    <th className="pb-2.5 text-center">L</th>
                    <th className="pb-2.5 text-center">D</th>
                    <th className="pb-2.5 text-center font-bold text-foreground">Pts</th>
                    <th className="pb-2.5 text-center">PCT</th>
                    <th className="pb-2.5 text-right pr-2">Form (Last 5)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30 font-medium">
                  {currentStandings.map((row, i) => (
                    <tr
                      key={row.team}
                      className={`hover:bg-muted/30 transition-colors ${
                        i === 0 ? "bg-primary/5 font-bold" : ""
                      }`}
                    >
                      <td className="py-2.5 pl-2 font-bold text-primary">{row.rank}</td>
                      <td className="py-2.5 font-semibold text-foreground flex items-center gap-1.5">
                        {row.team}
                        {i === 0 && <Trophy className="w-3.5 h-3.5 text-amber-500 inline" />}
                      </td>
                      <td className="py-2.5 text-center text-emerald-600 font-bold">{row.w}</td>
                      <td className="py-2.5 text-center text-destructive font-bold">{row.l}</td>
                      <td className="py-2.5 text-center text-muted-foreground font-bold">{row.d}</td>
                      <td className="py-2.5 text-center font-black text-foreground">{row.pts}</td>
                      <td className="py-2.5 text-center text-muted-foreground">{row.pct.toFixed(3)}</td>
                      <td className="py-2.5 text-right pr-2">
                        <div className="flex items-center justify-end gap-1">
                          {(row.form || []).map((f, fi) => (
                            <span
                              key={fi}
                              className={`w-4 h-4 rounded text-[10px] font-black flex items-center justify-center text-white ${ f === "W" ? "bg-emerald-500" : f === "L" ? "bg-rose-500" : "bg-amber-500" }`}
                            >
                              {f}
                            </span>
                          ))}
                          {(!row.form || row.form.length === 0) && <span className="text-[10px] text-muted-foreground">—</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center rounded-xl border border-dashed border-border/60">
              <Trophy className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No completed group-stage scores are available for these filters.</p>
            </div>
          )}
        </div>

        {/* Venue & Arena Utilization */}
        <div className="lg:col-span-4 bg-card border border-border/80 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-xs font-bold text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-500" />
                Venue & Court Utilization
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Most utilized sports arenas and grounds
              </p>
            </div>
          </div>

          {venueUtilization.length ? <div className="mt-4 max-h-[26rem] space-y-3.5 overflow-y-auto pr-1">
            {venueUtilization.map((v) => (
              <div key={v.name} className="p-3 rounded-xl bg-muted/20 border border-border/50">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-foreground truncate">{v.name}</span>
                  <span className="font-bold text-primary">{v.eventsCount} Events</span>
                </div>
                {v.city && <p className="text-xs text-muted-foreground mb-1.5">{v.city}</p>}
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${v.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div> : <div className="mt-4 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">No venue details are recorded for the selected events.</div>}
        </div>
      </div>}

      {/* Event Readiness Monitor */}
      {showSection("SCHEDULING") && (
        <SportsEventReadinessSection
          analytics={eventReadiness}
          onSelectEvent={(eventId) => setSelectedEventId(String(eventId))}
        />
      )}

      {/* Tournament Scheduling Analytics */}
      {showSection("SCHEDULING") && (
        <SportsSchedulingAnalyticsSection analytics={schedulingAnalytics} />
      )}

      {/* Cricket Analytics — visible when Cricket sport is selected or always */}
      {showSection("CRICKET") && (selectedSport === "Cricket" || selectedSport === "ALL") && (
        <div className="mt-6">
          <CricketAnalyticsSection />
        </div>
      )}

      {showFiltersModal && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm" onClick={() => setShowFiltersModal(false)}>
        <section role="dialog" aria-modal="true" aria-labelledby="sports-filters-dialog-title" onClick={(event) => event.stopPropagation()} className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <header className="flex items-start justify-between gap-4 border-b border-border/70 px-4 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-indigo-500">
                <Filter className="h-4 w-4" />
                <p className="m-0 text-[10px] font-bold uppercase tracking-[0.14em]">Analytics scope</p>
              </div>
              <h2 id="sports-filters-dialog-title" className="mt-1 text-lg font-extrabold text-foreground">Filter results</h2>
              <p className="mt-1 text-xs text-muted-foreground">Choose a tournament first, then narrow by sport, gender, format and event.</p>
            </div>
            <button type="button" onClick={() => setShowFiltersModal(false)} aria-label="Close filters" className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Cascading analytics filters: Tournament → Sports → Gender → Format → Sports Event */}
              <label className="min-w-0 text-[10px] font-semibold text-muted-foreground">Tournament
                <span className="relative mt-1 block">
                  <select value={selectedTournament} onChange={(event) => { setSelectedTournament(event.target.value); setSelectedSport("ALL"); setSelectedGender("ALL"); setSelectedFormat("ALL"); setSelectedEventId("ALL"); }} aria-label="Filter analytics by tournament" className="h-10 w-full appearance-none rounded-xl border border-border bg-background px-3 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                    <option value="ALL">All Tournaments</option>
                    {data.tournamentOptions.map((tournament) => <option key={tournament.id} value={String(tournament.id)}>{tournament.name}</option>)}
                  </select><Trophy className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
              <label className="min-w-0 text-[10px] font-semibold text-muted-foreground">Sport
                <span className="relative mt-1 block">
                  <select value={selectedSport} onChange={(event) => { setSelectedSport(event.target.value); setSelectedGender("ALL"); setSelectedFormat("ALL"); setSelectedEventId("ALL"); }} aria-label="Filter analytics by sport" className="h-10 w-full appearance-none rounded-xl border border-border bg-background px-3 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                    <option value="ALL">All Sports</option>{availableSports.map((sport) => <option key={sport} value={sport}>{sport}</option>)}
                  </select><Filter className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
              <label className="min-w-0 text-[10px] font-semibold text-muted-foreground">Gender
                <span className="relative mt-1 block">
                  <select value={selectedGender} onChange={(event) => { setSelectedGender(event.target.value); setSelectedFormat("ALL"); setSelectedEventId("ALL"); }} aria-label="Filter analytics by gender" className="h-10 w-full appearance-none rounded-xl border border-border bg-background px-3 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                    <option value="ALL">All Genders</option>{availableGenders.map((gender) => <option key={gender} value={gender}>{formatAnalyticsFilterLabel(gender)}</option>)}
                  </select><Users className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
              <label className="min-w-0 text-[10px] font-semibold text-muted-foreground">Format
                <span className="relative mt-1 block">
                  <select value={selectedFormat} onChange={(event) => { setSelectedFormat(event.target.value); setSelectedEventId("ALL"); }} aria-label="Filter analytics by format" className="h-10 w-full appearance-none rounded-xl border border-border bg-background px-3 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                    <option value="ALL">All Formats</option>{availableFormats.map((format) => <option key={format} value={format}>{formatAnalyticsFilterLabel(format)}</option>)}
                  </select><Filter className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
              <label className="min-w-0 text-[10px] font-semibold text-muted-foreground sm:col-span-2">Sports event
                <span className="relative mt-1 block">
                  <select value={selectedEventId} onChange={(event) => setSelectedEventId(event.target.value)} aria-label="Filter analytics by sports event" className="h-10 w-full appearance-none rounded-xl border border-border bg-background px-3 pr-9 text-xs font-semibold text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">
                    <option value="ALL">All Sports Events</option>{availableEvents.map((event) => <option key={event.id} value={String(event.id)}>{event.name}</option>)}
                  </select><Calendar className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                </span>
              </label>
            </div>
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-4 py-3 sm:px-6">
            <button type="button" onClick={resetFilters} disabled={!hasActiveFilters} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40">Reset filters</button>
            <button type="button" onClick={() => setShowFiltersModal(false)} className="inline-flex h-9 items-center justify-center rounded-xl bg-gradient-to-r from-primary to-indigo-600 px-4 text-xs font-bold text-white shadow-md shadow-primary/20 transition-opacity hover:opacity-95">Apply filters</button>
          </footer>
        </section>
      </div>}

      {showPaymentDetails && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm" onClick={() => setShowPaymentDetails(false)}>
        <section role="dialog" aria-modal="true" aria-labelledby="sports-payment-dialog-title" onClick={(event) => event.stopPropagation()} className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <header className="flex items-start justify-between gap-4 border-b border-border/70 px-4 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2 text-emerald-600">
                <IndianRupee className="h-4 w-4" />
                <p className="m-0 text-[10px] font-bold uppercase tracking-[0.14em]">Tournament finance</p>
              </div>
              <h2 id="sports-payment-dialog-title" className="mt-1 text-lg font-extrabold text-foreground">Collected payments</h2>
              <p className="mt-1 text-xs text-muted-foreground">Server-confirmed PAID records count as collected. Waived entries and browser-local rows are shown separately and excluded from the total.</p>
            </div>
            <button type="button" onClick={() => setShowPaymentDetails(false)} aria-label="Close payment details" className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </header>
          <div className="grid grid-cols-2 gap-2 border-b border-border/60 bg-muted/20 p-3 sm:grid-cols-3 sm:px-6">
            <div className="rounded-xl border border-emerald-200/70 bg-emerald-500/5 p-3">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Collected</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">{paymentScopeUnavailable ? "—" : formatINR(kpis.paymentCollectedAmount)}</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-card p-3">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Paid players</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">{paymentScopeUnavailable ? "—" : kpis.paidTournamentPlayers}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-border/70 bg-card p-3 sm:col-span-1">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Waived</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">{paymentScopeUnavailable ? "—" : kpis.waivedTournamentPlayers}</p>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="m-0 text-xs font-semibold text-muted-foreground">{paymentScopeUnavailable ? "Payment records are tournament-scoped and cannot be filtered by gender, format, or event." : `${paymentInventory.length} payment record${paymentInventory.length === 1 ? "" : "s"} · current dashboard filters`}</p>
            <label className="relative block w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={paymentSearch} onChange={(event) => setPaymentSearch(event.target.value)} placeholder="Search player, tournament, reference" aria-label="Search payment details" className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15" />
            </label>
          </div>
          {paymentScopeUnavailable ? <div className="px-5 py-12 text-center text-xs text-muted-foreground">Choose All Genders, All Formats, and All Sports Events to view tournament-level payment totals.</div> : visiblePaymentRows.length ? <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="sticky top-0 z-[1] bg-muted/90 text-[10px] uppercase tracking-wide text-muted-foreground"><tr>
                {["Player", "Tournament", "Mode / reference", "Paid date", "Amount", "Status"].map((heading) => <th key={heading} className="px-4 py-3 font-bold">{heading}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-border/50">
                {visiblePaymentRows.map((payment) => <tr key={`${payment.tournamentId}-${payment.playerKey}`} className="hover:bg-muted/20">
                  <td className="px-4 py-3"><p className="m-0 font-bold text-foreground">{payment.playerName}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{payment.flatNumber ? formatFlatLabel(payment.flatNumber) : "No flat recorded"}</p></td>
                  <td className="px-4 py-3 font-medium text-foreground">{payment.tournament}</td>
                  <td className="px-4 py-3"><p className="m-0 font-semibold text-foreground">{payment.paymentMode}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{payment.transactionRef || "No reference"}</p></td>
                  <td className="px-4 py-3 text-muted-foreground">{payment.paidAt && !Number.isNaN(Date.parse(payment.paidAt)) ? new Date(payment.paidAt).toLocaleString() : "—"}</td>
                  <td className="px-4 py-3 font-bold text-foreground">{payment.source !== "SERVER" ? `Unverified · ${formatINR(payment.amount)}` : payment.paymentStatus === "PAID" ? formatINR(payment.amount) : `Waived · ${formatINR(payment.amount)}`}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-1.5"><PaymentStatusBadge status={payment.paymentStatus} />{payment.source !== "SERVER" && <span title="Includes a browser-local payment record" className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-600">Local</span>}</div></td>
                </tr>)}
              </tbody>
            </table>
          </div> : <div className="px-5 py-12 text-center text-xs text-muted-foreground">No tournament payment records match the current filters.</div>}
        </section>
      </div>}
    </div>
  );
}
