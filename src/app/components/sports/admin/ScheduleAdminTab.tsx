import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { CalendarIcon, ChevronDown, ChevronRight, Clock, MapPin, RefreshCw, ExternalLink, Download, FileSpreadsheet, FileText, Radio, Layers, Sparkles, X, FastForward, Send, Check, Sliders, Play, CheckCircle2, CalendarClock, Search, Trophy, Users, LayoutGrid, Table2, RotateCcw } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { tournamentService, type ConfigInfo, type EventInfo, type FeedVisibilityLevel } from "../../../../services/sports/tournamentService";
import { sportsService } from "../../../../services/sports/sportsService";
import { venueService } from "../../../../services/bookings/venueService";
import { getEventOperationalPhase, getPhaseMeta } from "../../../../utils/sportsPhaseUtils";
import { computeStageProgression, type StageProgressionSummary } from "../../../../utils/sportsStageUtils";
import { useAuth } from "../../../../contexts/AuthContext";
import type { Venue } from "../../../../types/api";
import { showError, showSuccess, showWarning } from "../../../../utils/ToastUtils";
import { attachContactNumbers } from "../../scheduler/scheduleContacts";
import {
  ScheduleExportModal,
  getMatchStage,
  detectSportName,
  type TournamentStageKey,
} from "./ScheduleExportModal";
import { BatchRescheduleModal } from "./BatchRescheduleModal";
import { BroadcastSettingsModal } from "./BroadcastSettingsModal";
import { MatchScoringRulesModal } from "../MatchScoringRulesModal";

interface MatchRow {
  id: number;
  round: string;
  roundName?: string;
  matchNumber: number;
  teamAName: string;
  teamBName: string;
  homeName?: string;
  awayName?: string;
  teamAFlat?: string;
  teamBFlat?: string;
  teamAPhone?: string;
  teamBPhone?: string;
  homePhone?: string;
  awayPhone?: string;
  homeFlat?: string;
  awayFlat?: string;
  scheduledAt: string;
  status: string;
  scoreTeamA?: string;
  scoreTeamB?: string;
  venueName?: string;
  courtName?: string;
  showInFeed?: boolean | null;
  postToFeed?: boolean | null;
  feedResultPostId?: number | null;
}


const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  DRAFT:     { bg: "bg-slate-100", text: "text-slate-600", label: "Draft" },
  ACTIVE:    { bg: "bg-blue-50",   text: "text-blue-700",  label: "Active" },
  LIVE:      { bg: "bg-green-50",  text: "text-green-700", label: "Live" },
  COMPLETED: { bg: "bg-violet-50", text: "text-violet-700", label: "Completed" },
  CANCELLED: { bg: "bg-red-50",    text: "text-red-600",   label: "Cancelled" },
  SCHEDULED: { bg: "bg-indigo-50", text: "text-indigo-700", label: "Scheduled" },
  PUBLISHED: { bg: "bg-teal-50",   text: "text-teal-700",  label: "Published" },
  BYE:       { bg: "bg-gray-50",   text: "text-gray-500",  label: "Bye" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] || { bg: "bg-gray-100", text: "text-gray-600", label: status };
  return <span className={`${s.bg} ${s.text} px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide`}>{s.label}</span>;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch { return iso; }
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "TBD";
  try {
    return new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
  } catch { return iso; }
}

function ScheduledDateTime({ value }: { value: string | null | undefined }) {
  if (!value) return <span className="font-bold">TBD</span>;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <span className="font-bold">{value}</span>;

  const mobileDate = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  const desktopDate = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

  return (
    <div className="flex min-w-0 items-center gap-1.5 text-slate-600" title={formatDateTime(value)}>
      <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
      <span className="min-w-0 truncate text-[10px] sm:text-xs font-bold">
        <span className="sm:hidden">{mobileDate} · {time}</span>
        <span className="hidden sm:inline">{desktopDate} at {time}</span>
      </span>
    </div>
  );
}

function isRunningConfig(cfg: ConfigInfo): boolean {
  const ph = (cfg.operationalPhase || "").toUpperCase();
  const st = (cfg.status || "").toUpperCase();
  return ph === "RUNNING" || st === "LIVE" || Number(cfg.liveMatches || 0) > 0;
}

export type PublishedMatchViewMode = "CARDS" | "TABLE";
export type PublishedMatchGroupBy = "NONE" | "STAGE" | "DATE" | "VENUE";

export interface PublishedMatchGroup<T = MatchRow> {
  key: string;
  label: string;
  badgeClass: string;
  matches: T[];
}

const PUBLISHED_STAGE_ORDER: Record<string, number> = {
  GROUP: 1,
  ROUND_OF_64: 2,
  ROUND_OF_32: 3,
  ROUND_OF_16: 4,
  QUARTER_FINAL: 5,
  SEMI_FINAL: 6,
  THIRD_PLACE: 7,
  FINAL: 8,
};

const PUBLISHED_STAGE_META: Record<string, { label: string; badgeClass: string }> = {
  GROUP: { label: "Group Stage", badgeClass: "bg-slate-100 text-slate-700 border-slate-200" },
  ROUND_OF_64: { label: "Round of 64", badgeClass: "bg-sky-50 text-sky-700 border-sky-200" },
  ROUND_OF_32: { label: "Round of 32", badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  ROUND_OF_16: { label: "Pre-Quarter Finals", badgeClass: "bg-teal-50 text-teal-700 border-teal-200" },
  QUARTER_FINAL: { label: "Quarter Finals", badgeClass: "bg-blue-50 text-blue-700 border-blue-200" },
  SEMI_FINAL: { label: "Semi Finals", badgeClass: "bg-purple-50 text-purple-700 border-purple-200" },
  THIRD_PLACE: { label: "Third Place", badgeClass: "bg-orange-50 text-orange-700 border-orange-200" },
  FINAL: { label: "Grand Final", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
};

/** Resolves a display sport label for a tournament configuration. */
export function resolveConfigSport(cfg: Pick<ConfigInfo, "sportName" | "tournamentName" | "eventName">): string {
  return cfg.sportName?.trim() || detectSportName(cfg.tournamentName) || detectSportName(cfg.eventName) || "";
}

/** Extracts sorted unique sports and tournament formats across all published schedule configs. */
export function extractScheduleSportsAndFormats(configs: ConfigInfo[]): { sports: string[]; formats: string[] } {
  const sportsSet = new Set<string>();
  const formatsSet = new Set<string>();
  for (const cfg of configs) {
    const sport = resolveConfigSport(cfg);
    if (sport) sportsSet.add(sport);
    const fmt = cfg.tournamentType?.trim();
    if (fmt) formatsSet.add(fmt);
  }
  return {
    sports: Array.from(sportsSet).sort((a, b) => a.localeCompare(b)),
    formats: Array.from(formatsSet).sort((a, b) => a.localeCompare(b)),
  };
}

/** Groups match rows by stage, calendar date, venue, or returns a single flat group. */
export function groupPublishedMatches<T extends { scheduledAt?: string | null; venueName?: string | null; courtName?: string | null; round?: string | null; roundName?: string | null; matchNumber?: number | null }>(
  rows: T[],
  groupBy: PublishedMatchGroupBy
): PublishedMatchGroup<T>[] {
  if (rows.length === 0) return [];
  if (groupBy === "NONE") {
    return [
      {
        key: "ALL",
        label: "All Fixtures",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        matches: rows,
      },
    ];
  }

  const buckets = new Map<string, PublishedMatchGroup<T> & { sortOrder: number }>();

  for (const row of rows) {
    let key = "OTHER";
    let label = "Other";
    let badgeClass = "bg-slate-100 text-slate-700 border-slate-200";
    let sortOrder = 9999;

    if (groupBy === "STAGE") {
      const stageKey = getMatchStage(row);
      const meta = PUBLISHED_STAGE_META[stageKey];
      key = stageKey;
      label = meta?.label || stageKey.replace(/_/g, " ");
      badgeClass = meta?.badgeClass || badgeClass;
      sortOrder = PUBLISHED_STAGE_ORDER[stageKey] ?? 50;
    } else if (groupBy === "DATE") {
      const dt = row.scheduledAt ? new Date(row.scheduledAt) : null;
      if (dt && !Number.isNaN(dt.getTime())) {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const d = String(dt.getDate()).padStart(2, "0");
        key = `${y}-${m}-${d}`;
        label = dt.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
        badgeClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
        sortOrder = new Date(y, dt.getMonth(), dt.getDate()).getTime();
      } else {
        key = "TBD_DATE";
        label = "Date TBD";
        badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
        sortOrder = Number.MAX_SAFE_INTEGER;
      }
    } else if (groupBy === "VENUE") {
      const venue = row.venueName?.trim();
      if (venue) {
        key = venue.toLowerCase();
        label = venue;
        badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
        sortOrder = 0;
      } else {
        key = "TBD_VENUE";
        label = "Venue TBD";
        badgeClass = "bg-slate-100 text-slate-600 border-slate-200";
        sortOrder = 1;
      }
    }

    const existing = buckets.get(key);
    if (existing) {
      existing.matches.push(row);
    } else {
      buckets.set(key, { key, label, badgeClass, matches: [row], sortOrder });
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => (a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.label.localeCompare(b.label)))
    .map(({ sortOrder: _sortOrder, ...group }) => group);
}

export interface ScheduleAdminTabProps {
  activeEvents?: any[];
  onRefreshEvents?: () => void;
  onOpenScheduleBuilder?: (opts?: { eventId?: number; configId?: number }) => void;
}

export function ScheduleAdminTab({ activeEvents: propActiveEvents, onRefreshEvents, onOpenScheduleBuilder }: ScheduleAdminTabProps = {}) {
  const { user } = useAuth();
  const [configs, setConfigs] = useState<ConfigInfo[]>([]);
  const [schedulerEvents, setSchedulerEvents] = useState<EventInfo[]>([]);
  const [schedulePhaseFilter, setSchedulePhaseFilter] = useState<string>("ALL");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [formatFilter, setFormatFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<PublishedMatchViewMode>("CARDS");
  const [groupBy, setGroupBy] = useState<PublishedMatchGroupBy>("STAGE");
  const [searchQuery, setSearchQuery] = useState("");
  const autoExpandedDoneRef = useRef(false);
  const [showAwaitingModal, setShowAwaitingModal] = useState(false);
  const [awaitingModalSearch, setAwaitingModalSearch] = useState("");
  const [showRunningStagesModal, setShowRunningStagesModal] = useState(false);
  const [runningModalSearch, setRunningModalSearch] = useState("");
  const prefetchedStageConfigIdsRef = useRef<Set<number>>(new Set());
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [matches, setMatches] = useState<Record<number, MatchRow[]>>({});
  const [loadingMatches, setLoadingMatches] = useState<number | null>(null);
  const [stageFilters, setStageFilters] = useState<Record<number, TournamentStageKey>>({});
  const [venues, setVenues] = useState<Venue[]>([]);
  const [reschedulingMatch, setReschedulingMatch] = useState<{ match: MatchRow; configId: number } | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleVenueId, setRescheduleVenueId] = useState<string>("");
  const [rescheduleCourtId, setRescheduleCourtId] = useState<string>("");
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);
  const [rulesModalMatch, setRulesModalMatch] = useState<{ id: number; name: string; sport?: string } | null>(null);
  const [exportModalState, setExportModalState] = useState<{
    isOpen: boolean;
    tournamentName: string;
    matches: MatchRow[];
    defaultStage?: TournamentStageKey;
    sportName?: string;
    defaultFormat?: 'csv' | 'excel' | 'pdf';
  } | null>(null);
  const [batchRescheduleModalState, setBatchRescheduleModalState] = useState<{
    isOpen: boolean;
    configId: number;
    tournamentName: string;
    matches: MatchRow[];
    selectedMatchIds?: number[];
  } | null>(null);
  const [selectedMatches, setSelectedMatches] = useState<Record<number, number[]>>({});
  const [broadcastModalState, setBroadcastModalState] = useState<{
    isOpen: boolean;
    id: number;
    level: FeedVisibilityLevel;
    title: string;
  } | null>(null);
  const [publishingMatchId, setPublishingMatchId] = useState<number | null>(null);

  const toggleSelectMatch = (configId: number, matchId: number) => {
    setSelectedMatches(prev => {
      const current = prev[configId] || [];
      const next = current.includes(matchId)
        ? current.filter(id => id !== matchId)
        : [...current, matchId];
      return { ...prev, [configId]: next };
    });
  };

  const toggleSelectAll = (configId: number, matchIds: number[]) => {
    setSelectedMatches(prev => {
      const current = prev[configId] || [];
      const allSelected = matchIds.length > 0 && matchIds.every(id => current.includes(id));
      return {
        ...prev,
        [configId]: allSelected
          ? current.filter(id => !matchIds.includes(id))
          : Array.from(new Set([...current, ...matchIds]))
      };
    });
  };

  const clearSelection = (configId: number) => {
    setSelectedMatches(prev => ({ ...prev, [configId]: [] }));
  };

  useEffect(() => {
    venueService.getVenues(user?.communityId ?? null).then(setVenues).catch(() => {});
  }, [user?.communityId]);

  const openRescheduleModal = (m: MatchRow, cfgId: number) => {
    setReschedulingMatch({ match: m, configId: cfgId });
    let initialDate = "";
    let initialTime = "09:00 AM";
    if (m.scheduledAt) {
      try {
        const dt = new Date(m.scheduledAt);
        if (!isNaN(dt.getTime())) {
          initialDate = dt.toISOString().split("T")[0];
          initialTime = dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
        }
      } catch {
        // fallback
      }
    }
    setRescheduleDate(initialDate);
    setRescheduleTime(initialTime);

    const matchedVenue = venues.find(v => v.name?.toLowerCase() === m.venueName?.toLowerCase());
    setRescheduleVenueId(matchedVenue ? String(matchedVenue.id) : "");
    if (matchedVenue && m.courtName) {
      const matchedCourt = matchedVenue.courts?.find(c => c.name?.toLowerCase() === m.courtName?.toLowerCase());
      setRescheduleCourtId(matchedCourt ? String(matchedCourt.id) : "");
    } else {
      setRescheduleCourtId("");
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!reschedulingMatch) return;
    if (!rescheduleDate) {
      showError("Please pick a scheduled date");
      return;
    }
    setIsSubmittingReschedule(true);
    try {
      let hours = 9;
      let minutes = 0;
      const t = (rescheduleTime || "").trim().toUpperCase();
      const match12 = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
      if (match12) {
        hours = parseInt(match12[1], 10);
        minutes = parseInt(match12[2], 10);
        const meridiem = match12[3];
        if (meridiem === "PM" && hours < 12) hours += 12;
        if (meridiem === "AM" && hours === 12) hours = 0;
      } else {
        const match24 = t.match(/^(\d{1,2}):(\d{2})$/);
        if (match24) {
          hours = parseInt(match24[1], 10);
          minutes = parseInt(match24[2], 10);
        }
      }
      const hh = String(hours).padStart(2, "0");
      const mm = String(minutes).padStart(2, "0");
      const scheduledAtIso = `${rescheduleDate}T${hh}:${mm}:00`;

      const venueObj = venues.find(v => String(v.id) === rescheduleVenueId);
      const courtObj = venueObj?.courts?.find(c => String(c.id) === rescheduleCourtId);

      await tournamentService.rescheduleMatch(reschedulingMatch.match.id, {
        scheduledAt: scheduledAtIso,
        venue: rescheduleVenueId || undefined,
        court: rescheduleCourtId || undefined,
      });

      setMatches(prev => ({
        ...prev,
        [reschedulingMatch.configId]: (prev[reschedulingMatch.configId] || []).map(row => {
          if (row.id === reschedulingMatch.match.id) {
            return {
              ...row,
              scheduledAt: scheduledAtIso,
              venueName: venueObj ? venueObj.name : row.venueName,
              courtName: courtObj ? courtObj.name : (rescheduleCourtId ? row.courtName : undefined),
            };
          }
          return row;
        })
      }));

      showSuccess(`Match #${reschedulingMatch.match.matchNumber || ''} rescheduled to ${rescheduleDate}`);
      setReschedulingMatch(null);
    } catch (err: any) {
      showError(err?.message || "Failed to reschedule match on server");
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgData, evData] = await Promise.all([
        tournamentService.getConfigs(),
        tournamentService.getEventsForDropdown().catch(() => [] as EventInfo[]),
      ]);
      setConfigs(cfgData);
      setSchedulerEvents(evData);
    } catch (e: any) {
      showError("Failed to load tournament configs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchConfigs(); }, [fetchConfigs]);

  // Prefetch match rows for active/running tournaments so current stages (Group Stage, R64/R32/R16, QF, SF, Final) are immediately visible
  useEffect(() => {
    const candidates = configs.filter((cfg) => {
      if (matches[cfg.id] || prefetchedStageConfigIdsRef.current.has(cfg.id)) return false;
      const totalM = Number(cfg.totalMatches || 0);
      if (totalM === 0) return false;
      return isRunningConfig(cfg) || Number(cfg.completedMatches || 0) > 0;
    });
    if (candidates.length === 0) return;

    let cancelled = false;
    candidates.forEach((c) => prefetchedStageConfigIdsRef.current.add(c.id));

    void Promise.allSettled(
      candidates.map((c) =>
        tournamentService.getMatchesByConfigId(c.id).then((rows) => ({ id: c.id, rows }))
      )
    ).then((results) => {
      if (cancelled) return;
      const fetched: Record<number, MatchRow[]> = {};
      results.forEach((res) => {
        if (res.status === "fulfilled") {
          fetched[res.value.id] = res.value.rows;
        }
      });
      if (Object.keys(fetched).length > 0) {
        setMatches((prev) => ({ ...prev, ...fetched }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [configs, matches]);

  const stageProgressionByConfigId = useMemo(() => {
    const map: Record<number, StageProgressionSummary> = {};
    for (const cfg of configs) {
      const cfgMatches = matches[cfg.id];
      if (cfgMatches && cfgMatches.length > 0) {
        map[cfg.id] = computeStageProgression(cfgMatches, { includeDrafts: true });
      }
    }
    return map;
  }, [configs, matches]);

  const runningConfigs = useMemo(() => configs.filter(isRunningConfig), [configs]);

  const unscheduledEvents = useMemo(() => {
    const source = (propActiveEvents && propActiveEvents.length > 0) ? propActiveEvents : schedulerEvents;
    const configuredEventIds = new Set(configs.filter(c => Number(c.totalMatches || 0) > 0).map(c => Number(c.eventId)));
    return (source || []).filter((ev: any) => {
      if (!ev || !ev.id) return false;
      const phase = getEventOperationalPhase(ev);
      if (phase === "COMPLETED" || phase === "CANCELLED") return false;
      const totalM = Number(ev.scheduleSummary?.totalMatches ?? ev.totalMatches ?? 0);
      if (totalM > 0 || configuredEventIds.has(Number(ev.id))) return false;
      return phase === "NEEDS_SCHEDULE" || phase === "REGISTRATION_OPEN" || phase === "NOT_STARTED" || phase === "NEEDS_AUCTION";
    }).sort((a: any, b: any) => getPhaseMeta(getEventOperationalPhase(a)).urgencyOrder - getPhaseMeta(getEventOperationalPhase(b)).urgencyOrder);
  }, [propActiveEvents, schedulerEvents, configs]);

  const filteredAwaitingEvents = useMemo(() => {
    const q = awaitingModalSearch.trim().toLowerCase();
    if (!q) return unscheduledEvents;
    return unscheduledEvents.filter((ev: any) => {
      const haystack = [
        ev.name,
        ev.tournamentName,
        ev.sport?.name || ev.sportName,
        ev.venueName,
        ev.categoryName,
        getPhaseMeta(getEventOperationalPhase(ev)).shortLabel,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [unscheduledEvents, awaitingModalSearch]);

  const filteredRunningConfigs = useMemo(() => {
    const q = runningModalSearch.trim().toLowerCase();
    if (!q) return runningConfigs;
    return runningConfigs.filter((cfg) => {
      const prog = stageProgressionByConfigId[cfg.id];
      const stageLabels = (prog?.stages || []).map((s) => `${s.label} ${s.shortLabel}`).join(" ");
      const haystack = [
        cfg.tournamentName,
        cfg.eventName,
        cfg.sportName,
        cfg.tournamentType?.replace(/_/g, " "),
        prog?.currentStage?.label,
        stageLabels,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [runningConfigs, runningModalSearch, stageProgressionByConfigId]);

  const handleQuickPublishConfig = async (cfg: ConfigInfo) => {
    setActionBusyId(`pub-${cfg.id}`);
    try {
      await tournamentService.updateMatchesStatus(cfg.id, "PUBLISHED");
      showSuccess(`Schedule published for "${cfg.tournamentName}"`);
      await fetchConfigs();
      onRefreshEvents?.();
    } catch (e: any) {
      showError(e?.message || "Failed to publish schedule");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleQuickStartEvent = async (cfg: ConfigInfo) => {
    if (!cfg.eventId) return;
    setActionBusyId(`start-${cfg.id}`);
    try {
      await sportsService.updateEventStatus(cfg.eventId, "LIVE");
      showSuccess(`"${cfg.tournamentName}" is now LIVE!`);
      await fetchConfigs();
      onRefreshEvents?.();
    } catch (e: any) {
      showError(e?.message || "Failed to start event");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleQuickCompleteEvent = async (cfg: ConfigInfo) => {
    if (!cfg.eventId) return;
    setActionBusyId(`comp-${cfg.id}`);
    try {
      await sportsService.updateEventStatus(cfg.eventId, "COMPLETED");
      showSuccess(`"${cfg.tournamentName}" marked Completed`);
      await fetchConfigs();
      onRefreshEvents?.();
    } catch (e: any) {
      showError(e?.message || "Failed to complete event");
    } finally {
      setActionBusyId(null);
    }
  };

  const schedulePhaseStats = useMemo(() => {
    let draft = 0;
    let scheduled = 0;
    let running = 0;
    let completed = 0;

    for (const cfg of configs) {
      const ph = (cfg.operationalPhase || "").toUpperCase();
      const st = (cfg.status || "").toUpperCase();
      if (ph === "SCHEDULE_DRAFT" || st === "DRAFT") draft += 1;
      if (ph === "SCHEDULED" || (st === "ACTIVE" && Number(cfg.liveMatches || 0) === 0)) scheduled += 1;
      if (isRunningConfig(cfg)) running += 1;
      if (ph === "COMPLETED" || st === "COMPLETED") completed += 1;
    }

    return {
      total: configs.length,
      draft,
      scheduled,
      running,
      completed,
      awaiting: unscheduledEvents.length,
    };
  }, [configs, unscheduledEvents.length]);

  const sportAndFormatOptions = useMemo(() => extractScheduleSportsAndFormats(configs), [configs]);

  const hasActiveScheduleFilters =
    schedulePhaseFilter !== "ALL" ||
    sportFilter !== "ALL" ||
    formatFilter !== "ALL" ||
    searchQuery.trim() !== "";

  const resetScheduleFilters = () => {
    setSchedulePhaseFilter("ALL");
    setSportFilter("ALL");
    setFormatFilter("ALL");
    setSearchQuery("");
  };

  const filteredConfigs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return configs.filter((cfg) => {
      if (schedulePhaseFilter !== "ALL") {
        const ph = (cfg.operationalPhase || "").toUpperCase();
        const st = (cfg.status || "").toUpperCase();
        if (schedulePhaseFilter === "DRAFT" && !(ph === "SCHEDULE_DRAFT" || st === "DRAFT")) return false;
        if (schedulePhaseFilter === "SCHEDULED" && !(ph === "SCHEDULED" || (st === "ACTIVE" && Number(cfg.liveMatches || 0) === 0))) return false;
        if (schedulePhaseFilter === "RUNNING" && !isRunningConfig(cfg)) return false;
        if (schedulePhaseFilter === "COMPLETED" && !(ph === "COMPLETED" || st === "COMPLETED")) return false;
      }
      if (sportFilter !== "ALL" && resolveConfigSport(cfg) !== sportFilter) {
        return false;
      }
      if (formatFilter !== "ALL" && (cfg.tournamentType?.trim() || "") !== formatFilter) {
        return false;
      }
      if (query) {
        const haystack = [
          cfg.tournamentName,
          cfg.eventName,
          resolveConfigSport(cfg),
          cfg.tournamentType?.replace(/_/g, " "),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [configs, schedulePhaseFilter, sportFilter, formatFilter, searchQuery]);

  // Saved matches have no phone numbers, so they are joined in from the registrations before exporting.
  const openExportModal = async (
    cfg: ConfigInfo,
    cfgMatches: MatchRow[],
    defaultStage: TournamentStageKey,
    defaultFormat?: 'csv' | 'excel' | 'pdf'
  ) => {
    let exportMatches = cfgMatches;
    if (cfg.eventId) {
      try {
        const registrations = await sportsService.getEventRegistrations(cfg.eventId);
        const event = schedulerEvents.find(ev => ev.id === cfg.eventId);
        exportMatches = attachContactNumbers(cfgMatches, registrations, event);
      } catch {
        showWarning("Could not load player contact numbers. They will be blank in this export.");
      }
    }
    setExportModalState({
      isOpen: true,
      tournamentName: cfg.tournamentName || 'Tournament',
      matches: exportMatches,
      defaultStage,
      sportName: cfg.sportName || detectSportName(cfg.tournamentName) || detectSportName(cfg.eventName) || 'Tournament',
      defaultFormat,
    });
  };

  const loadMatchesForConfig = useCallback(async (configId: number) => {
    setLoadingMatches(configId);
    try {
      const data = await tournamentService.getMatchesByConfigId(configId);
      setMatches(prev => ({ ...prev, [configId]: data }));
    } catch {
      showError("Failed to load matches");
    } finally {
      setLoadingMatches(null);
    }
  }, []);

  // Automatically open the first running/populated tournament so fixtures are immediately visible.
  useEffect(() => {
    if (loading || configs.length === 0 || autoExpandedDoneRef.current) return;
    autoExpandedDoneRef.current = true;
    const target =
      configs.find((c) => isRunningConfig(c) && Number(c.totalMatches || 0) > 0) ||
      configs.find((c) => Number(c.totalMatches || 0) > 0) ||
      configs[0];
    if (!target) return;
    setExpandedId(target.id);
    if (!matches[target.id]) {
      void loadMatchesForConfig(target.id);
    }
  }, [loading, configs, matches, loadMatchesForConfig]);

  const toggleExpand = async (configId: number) => {
    if (expandedId === configId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(configId);
    if (!matches[configId]) {
      await loadMatchesForConfig(configId);
    }
  };

  const handleToggleMatchFeedVisibility = async (cfgId: number, m: MatchRow, displayNum: number) => {
    try {
      const next = m.showInFeed === true ? false : true;
      await tournamentService.setFeedSettings("match", m.id, { showInFeed: next });
      setMatches(prev => ({
        ...prev,
        [cfgId]: (prev[cfgId] || []).map(row => row.id === m.id ? { ...row, showInFeed: next } : row),
      }));
      toast.success(`Match #${m.matchNumber || displayNum} live scoreboard set to ${next ? "ON" : "OFF"}`);
    } catch {
      showError("Failed to update match live setting");
    }
  };

  const handlePublishMatchToFeed = async (cfgId: number, m: MatchRow, displayNum: number) => {
    setPublishingMatchId(m.id);
    try {
      const res = await tournamentService.publishMatchResultToFeed(m.id);
      if (res.postId) {
        setMatches(prev => ({
          ...prev,
          [cfgId]: (prev[cfgId] || []).map(row => row.id === m.id ? { ...row, feedResultPostId: res.postId, postToFeed: true } : row),
        }));
        toast.success(`Match #${m.matchNumber || displayNum} result posted to Community Feed!`);
      } else {
        toast.info(res.message || "Match result post handled");
      }
    } catch (err: any) {
      showError(err?.message || "Failed to publish result to feed");
    } finally {
      setPublishingMatchId(null);
    }
  };

  const getStageBadgeClass = (stage: TournamentStageKey): string =>
    stage === "FINAL" ? "bg-amber-50 text-amber-700 border-amber-200" :
    stage === "SEMI_FINAL" ? "bg-purple-50 text-purple-700 border-purple-200" :
    stage === "QUARTER_FINAL" ? "bg-blue-50 text-blue-700 border-blue-200" :
    stage === "ROUND_OF_16" ? "bg-teal-50 text-teal-700 border-teal-200" :
    stage === "ROUND_OF_32" ? "bg-cyan-50 text-cyan-700 border-cyan-200" :
    stage === "ROUND_OF_64" ? "bg-sky-50 text-sky-700 border-sky-200" :
    "bg-slate-50 text-slate-600 border-slate-200";

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="w-5 h-5 animate-spin text-indigo-400" />
        <span className="text-[10px] ml-2 text-slate-500">Loading schedules…</span>
      </div>
    );
  }

  if (configs.length === 0 && unscheduledEvents.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-sm text-center max-w-xl mx-auto my-8 space-y-4">
        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto border border-indigo-100">
          <CalendarIcon className="w-7 h-7" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">No Tournament Schedules Yet</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
          Create a tournament configuration and generate match fixtures from the Sports Schedule Builder.
        </p>
        <Link
          to="/sports/schedule?tab=setup"
          onClick={(e) => {
            if (onOpenScheduleBuilder) {
              e.preventDefault();
              onOpenScheduleBuilder();
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold rounded-xl shadow-sm transition-all hover:shadow-md cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Open Schedule Builder
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSchedulePhaseFilter("ALL")}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-200 p-3.5 shadow-2xs flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Schedules</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">{schedulePhaseStats.total}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </button>
        <button
          type="button"
          onClick={() => {
            if (runningConfigs.length > 0) {
              setShowRunningStagesModal(true);
            } else {
              setSchedulePhaseFilter("RUNNING");
            }
          }}
          className="text-left bg-white rounded-2xl border border-emerald-200/70 hover:border-emerald-300 p-3.5 shadow-2xs flex items-center justify-between gap-3 transition-colors cursor-pointer"
          title={runningConfigs.length > 0 ? "View running events and active tournament stages" : "Filter running schedules"}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700/80 flex items-center gap-1.5">
              <span>Live / Running</span>
              {runningConfigs.length > 0 && <span className="text-[9px] font-bold text-emerald-600 underline">Stages</span>}
            </div>
            <div className="text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5">{schedulePhaseStats.running}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </div>
        </button>
        <button
          type="button"
          onClick={() => setSchedulePhaseFilter("COMPLETED")}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-violet-200 p-3.5 shadow-2xs flex items-center justify-between gap-3 transition-colors cursor-pointer"
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Completed</div>
            <div className="text-xl font-extrabold text-violet-700 tabular-nums mt-0.5">{schedulePhaseStats.completed}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
        </button>
        <button
          type="button"
          onClick={() => {
            if (unscheduledEvents.length > 0) setShowAwaitingModal(true);
          }}
          className={`text-left bg-white rounded-2xl border border-amber-200/80 p-3.5 shadow-2xs flex items-center justify-between gap-3 transition-colors ${
            unscheduledEvents.length > 0 ? "hover:border-amber-300 cursor-pointer" : "cursor-default"
          }`}
          title={unscheduledEvents.length > 0 ? "Open Events Awaiting Schedule popup" : undefined}
        >
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700/80 flex items-center gap-1.5">
              <span>Awaiting Schedule</span>
              {unscheduledEvents.length > 0 && <span className="text-[9px] font-bold text-amber-700 underline">View</span>}
            </div>
            <div className="text-xl font-extrabold text-amber-800 tabular-nums mt-0.5">{schedulePhaseStats.awaiting}</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
            <CalendarClock className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Compact Operations Queue Row: Events Awaiting Schedule (Modal Trigger) + Events Running (Stage Tracker) */}
      {(unscheduledEvents.length > 0 || runningConfigs.length > 0) && (
        <div className={`grid grid-cols-1 gap-3 ${unscheduledEvents.length > 0 && runningConfigs.length > 0 ? "xl:grid-cols-2" : ""}`}>
          {unscheduledEvents.length > 0 && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setShowAwaitingModal(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setShowAwaitingModal(true);
                }
              }}
              className="bg-gradient-to-br from-amber-50/90 via-amber-50/60 to-orange-50/60 border border-amber-200/90 hover:border-amber-300 rounded-2xl p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4 text-amber-700" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-extrabold text-amber-950 m-0 flex items-center gap-2">
                      <span>Events Awaiting Schedule</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-200/90 text-amber-950 text-[10px] font-bold tabular-nums">
                        {unscheduledEvents.length}
                      </span>
                    </h4>
                    <p className="text-[11px] text-amber-800/90 font-medium m-0 mt-0.5">
                      No fixtures generated yet — click to view all {unscheduledEvents.length} event{unscheduledEvents.length === 1 ? "" : "s"} &amp; schedule rounds
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowAwaitingModal(true);
                  }}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold rounded-xl shrink-0 inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" /> View &amp; Schedule ({unscheduledEvents.length})
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {unscheduledEvents.slice(0, 3).map((ev: any) => (
                  <span
                    key={ev.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 border border-amber-200/80 text-[11px] font-semibold text-slate-800 max-w-[200px] truncate"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="truncate">{ev.name}</span>
                  </span>
                ))}
                {unscheduledEvents.length > 3 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-100/80 border border-amber-200 text-[11px] font-bold text-amber-900">
                    +{unscheduledEvents.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}

          {runningConfigs.length > 0 && (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setShowRunningStagesModal(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setShowRunningStagesModal(true);
                }
              }}
              className="bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-indigo-50/50 border border-emerald-200/90 hover:border-emerald-300 rounded-2xl p-4 text-left shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4 text-emerald-700 animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-extrabold text-emerald-950 m-0 flex items-center gap-2">
                      <span>Events Running — Active Stages</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-200/90 text-emerald-950 text-[10px] font-bold tabular-nums">
                        {runningConfigs.length}
                      </span>
                    </h4>
                    <p className="text-[11px] text-emerald-800/90 font-medium m-0 mt-0.5">
                      Live stage status across Group Stage, Round of 64/32/16, Quarter-Finals, Semi-Finals &amp; Final
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowRunningStagesModal(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-xl shrink-0 inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" /> View Stage Details
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {runningConfigs.slice(0, 3).map((cfg) => {
                  const prog = stageProgressionByConfigId[cfg.id];
                  const stage = prog?.currentStage;
                  return (
                    <span
                      key={cfg.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 border border-emerald-200/80 text-[11px] font-semibold text-slate-800 max-w-[260px]"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="truncate">{cfg.tournamentName || cfg.eventName}</span>
                      {stage ? (
                        <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold border shrink-0 ${stage.badgeClass}`}>
                          {stage.label}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-500 shrink-0">
                          Running
                        </span>
                      )}
                    </span>
                  );
                })}
                {runningConfigs.length > 3 && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-100/80 border border-emerald-200 text-[11px] font-bold text-emerald-900">
                    +{runningConfigs.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter Tabs + Sport/Format Combinations + Search + Builder Actions Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-3.5 shadow-2xs space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: "ALL", label: "All", count: schedulePhaseStats.total },
              { key: "DRAFT", label: "Draft Fixtures", count: schedulePhaseStats.draft },
              { key: "SCHEDULED", label: "Scheduled Ready", count: schedulePhaseStats.scheduled },
              { key: "RUNNING", label: "Running / Live", count: schedulePhaseStats.running },
              { key: "COMPLETED", label: "Completed", count: schedulePhaseStats.completed },
            ].map((tab) => {
              const active = schedulePhaseFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSchedulePhaseFilter(tab.key)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50/70 text-slate-600 border-slate-200 hover:bg-indigo-50/60 hover:text-indigo-700"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                    active ? "bg-indigo-500/80 text-white" : "bg-white text-slate-500 border border-slate-200/80"
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tournament or sport..."
                aria-label="Search published schedules"
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 focus:bg-white transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear schedule search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <Link
              to="/sports/schedule?tab=setup"
              onClick={(e) => {
                if (onOpenScheduleBuilder) {
                  e.preventDefault();
                  onOpenScheduleBuilder();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Schedule Builder
            </Link>
            <button
              type="button"
              onClick={fetchConfigs}
              title="Refresh schedules"
              aria-label="Refresh schedules"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(sportAndFormatOptions.sports.length > 0 || sportAndFormatOptions.formats.length > 0 || hasActiveScheduleFilters) && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {sportAndFormatOptions.sports.length > 0 && (
                <>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-0.5">Sport</span>
                  <button
                    type="button"
                    onClick={() => setSportFilter("ALL")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      sportFilter === "ALL"
                        ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    All Sports
                  </button>
                  {sportAndFormatOptions.sports.map((sport) => {
                    const active = sportFilter === sport;
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() => setSportFilter(active ? "ALL" : sport)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          active
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                            : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700"
                        }`}
                      >
                        {sport}
                      </button>
                    );
                  })}
                </>
              )}

              {sportAndFormatOptions.formats.length > 1 && (
                <>
                  <span className="hidden sm:inline-block h-4 w-px bg-slate-200 mx-1" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-0.5">Format</span>
                  <button
                    type="button"
                    onClick={() => setFormatFilter("ALL")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      formatFilter === "ALL"
                        ? "bg-slate-900 text-white border-slate-900 shadow-2xs"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    All Formats
                  </button>
                  {sportAndFormatOptions.formats.map((fmt) => {
                    const active = formatFilter === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setFormatFilter(active ? "ALL" : fmt)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer capitalize ${
                          active
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                            : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700"
                        }`}
                      >
                        {fmt.replace(/_/g, " ").toLowerCase()}
                      </button>
                    );
                  })}
                </>
              )}
            </div>

            {hasActiveScheduleFilters && (
              <button
                type="button"
                onClick={resetScheduleFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {filteredConfigs.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-800">No matching tournament schedules</div>
            <p className="text-[11px] text-slate-500 mt-1 m-0">
              Try clearing your search or switching the phase filter.
            </p>
          </div>
          <button
            type="button"
            onClick={resetScheduleFilters}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {filteredConfigs.map(cfg => {
        const isExpanded = expandedId === cfg.id;
        const cfgMatches = matches[cfg.id] || [];
        const isLoadingThis = loadingMatches === cfg.id;
        const phaseMeta = cfg.operationalPhase ? getPhaseMeta(cfg.operationalPhase) : null;
        const totalM = Number(cfg.totalMatches ?? cfgMatches.length ?? 0);
        const draftM = Number(cfg.draftMatches ?? 0);
        const schedM = Number(cfg.scheduledMatches ?? 0);
        const liveM = Number(cfg.liveMatches ?? 0);
        const compM = Number(cfg.completedMatches ?? 0);
        const completionPct = totalM > 0 ? Math.min(100, Math.round((compM / totalM) * 100)) : 0;
        const isDraftOnly = cfg.status === "DRAFT" || (totalM > 0 && draftM > 0 && schedM === 0 && liveM === 0);
        const isReadyToStart = !isDraftOnly && cfg.operationalPhase === "SCHEDULED" && Boolean(cfg.eventId);
        const isRunning = cfg.operationalPhase === "RUNNING" || cfg.status === "LIVE" || liveM > 0;

        return (
          <div
            key={cfg.id}
            className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition-all ${
              isExpanded ? "border-indigo-200 ring-1 ring-indigo-100 shadow-sm" : "border-slate-200/80 hover:border-slate-300"
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center gap-3 p-4 hover:bg-slate-50/50 transition-colors">
              <button
                type="button"
                className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer bg-transparent border-none p-0"
                onClick={() => toggleExpand(cfg.id)}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                  isExpanded ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-400"
                }`}>
                  {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900 truncate">{cfg.tournamentName}</span>
                    <StatusBadge status={cfg.status} />
                    {phaseMeta && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${phaseMeta.badgeClass}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${phaseMeta.dotClass}`} />
                        {phaseMeta.shortLabel}
                      </span>
                    )}
                    {stageProgressionByConfigId[cfg.id]?.currentStage && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border inline-flex items-center gap-1 ${stageProgressionByConfigId[cfg.id].currentStage!.badgeClass}`}
                        title={stageProgressionByConfigId[cfg.id].headline}
                      >
                        <Layers className="w-2.5 h-2.5" />
                        Stage: {stageProgressionByConfigId[cfg.id].currentStage!.label}
                      </span>
                    )}
                    {cfg.sportName && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                        {cfg.sportName}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-600">{cfg.tournamentType?.replace(/_/g, " ")}</span>
                    <span>·</span>
                    <span>{cfg.totalTeams} teams</span>
                    {cfg.numberOfGroups && cfg.numberOfGroups > 0 && (
                      <>
                        <span>·</span>
                        <span>{cfg.numberOfGroups} groups</span>
                      </>
                    )}
                    <span>·</span>
                    <span>{formatDate(cfg.startDate)} – {formatDate(cfg.endDate)}</span>
                    {totalM > 0 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                          <span>
                            {compM}/{totalM} done{liveM > 0 ? ` · ${liveM} live` : schedM > 0 ? ` · ${schedM} scheduled` : draftM > 0 ? ` · ${draftM} draft` : ""}
                          </span>
                          <span className="hidden sm:inline-flex w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <span
                              className={`h-full rounded-full ${liveM > 0 ? "bg-emerald-500" : "bg-indigo-500"}`}
                              style={{ width: `${completionPct}%` }}
                            />
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </button>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-10 md:pl-0">
                {isDraftOnly && totalM > 0 && (
                  <button
                    type="button"
                    disabled={actionBusyId === `pub-${cfg.id}`}
                    onClick={() => handleQuickPublishConfig(cfg)}
                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" /> Publish
                  </button>
                )}
                {isReadyToStart && (
                  <button
                    type="button"
                    disabled={actionBusyId === `start-${cfg.id}`}
                    onClick={() => handleQuickStartEvent(cfg)}
                    className="px-2.5 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3 h-3 fill-white" /> Start Event
                  </button>
                )}
                {isRunning && cfg.eventId && (
                  <button
                    type="button"
                    disabled={actionBusyId === `comp-${cfg.id}`}
                    onClick={() => handleQuickCompleteEvent(cfg)}
                    className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Complete
                  </button>
                )}
                <Link
                  to={cfg.eventId ? `/sports/schedule?configId=${cfg.id}&eventId=${cfg.eventId}&tab=setup` : `/sports/schedule?configId=${cfg.id}&tab=setup`}
                  onClick={(e) => {
                    if (onOpenScheduleBuilder) {
                      e.preventDefault();
                      onOpenScheduleBuilder({ configId: cfg.id, eventId: cfg.eventId ?? undefined });
                    }
                  }}
                  className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 bg-slate-100 hover:bg-indigo-50 rounded-lg border border-slate-200 transition-colors"
                >
                  Edit
                </Link>
              </div>
            </div>

            {isExpanded && (
              <div className="border-t border-slate-100 bg-slate-50/40">
                {isLoadingThis ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                    <span className="ml-2 text-xs text-slate-500">Loading matches…</span>
                  </div>
                ) : cfgMatches.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    No matches generated yet.
                    <Link
                      to={cfg.eventId ? `/sports/schedule?configId=${cfg.id}&eventId=${cfg.eventId}&tab=setup` : `/sports/schedule?configId=${cfg.id}&tab=setup`}
                      onClick={(e) => {
                        if (onOpenScheduleBuilder) {
                          e.preventDefault();
                          onOpenScheduleBuilder({ configId: cfg.id, eventId: cfg.eventId ?? undefined });
                        }
                      }}
                      className="text-indigo-600 font-semibold ml-1.5 hover:underline"
                    >
                      Generate fixtures →
                    </Link>
                  </div>
                ) : (() => {
                  const activeStage = stageFilters[cfg.id] || 'ALL';

                  // BYE matches are strictly forbidden in playoff stages (only valid in group stage)
                  const validCfgMatches = cfgMatches.filter(m => {
                    const s = getMatchStage(m);
                    if (s !== 'GROUP') {
                      const team1 = m.teamAName || m.homeName;
                      const team2 = m.teamBName || m.awayName;
                      if (team1 === 'BYE' || team2 === 'BYE' || m.status === 'AUTO_ADVANCED') return false;
                    }
                    return true;
                  });

                  const stageCounts: Record<TournamentStageKey, number> = {
                    ALL: validCfgMatches.length,
                    GROUP: 0,
                    ROUND_OF_64: 0,
                    ROUND_OF_32: 0,
                    ROUND_OF_16: 0,
                    QUARTER_FINAL: 0,
                    SEMI_FINAL: 0,
                    FINAL: 0,
                    THIRD_PLACE: 0,
                  };

                  validCfgMatches.forEach(m => {
                    const s = getMatchStage(m);
                    stageCounts[s] = (stageCounts[s] || 0) + 1;
                  });

                  const stagePills: { key: TournamentStageKey; label: string; count: number }[] = [
                    { key: 'ALL', label: 'All Stages', count: stageCounts.ALL },
                    ...(stageCounts.GROUP > 0 ? [{ key: 'GROUP' as const, label: 'Group Stages', count: stageCounts.GROUP }] : []),
                    ...(stageCounts.ROUND_OF_64 > 0 ? [{ key: 'ROUND_OF_64' as const, label: 'Round of 64', count: stageCounts.ROUND_OF_64 }] : []),
                    ...(stageCounts.ROUND_OF_32 > 0 ? [{ key: 'ROUND_OF_32' as const, label: 'Round of 32', count: stageCounts.ROUND_OF_32 }] : []),
                    ...(stageCounts.ROUND_OF_16 > 0 ? [{ key: 'ROUND_OF_16' as const, label: 'Round of 16', count: stageCounts.ROUND_OF_16 }] : []),
                    ...(stageCounts.QUARTER_FINAL > 0 ? [{ key: 'QUARTER_FINAL' as const, label: 'Quarter-Finals', count: stageCounts.QUARTER_FINAL }] : []),
                    ...(stageCounts.SEMI_FINAL > 0 ? [{ key: 'SEMI_FINAL' as const, label: 'Semi-Finals', count: stageCounts.SEMI_FINAL }] : []),
                    ...(stageCounts.FINAL > 0 || stageCounts.THIRD_PLACE > 0
                      ? [{ key: 'FINAL' as const, label: 'Finals', count: stageCounts.FINAL + stageCounts.THIRD_PLACE }]
                      : []),
                  ];

                  const displayedMatches = (activeStage === 'ALL'
                    ? validCfgMatches
                    : validCfgMatches.filter(m => {
                        const s = getMatchStage(m);
                        if (activeStage === 'FINAL') return s === 'FINAL' || s === 'THIRD_PLACE';
                        return s === activeStage;
                      }))
                    .sort((a, b) => {
                      const timestampA = Date.parse(a.scheduledAt || '');
                      const timestampB = Date.parse(b.scheduledAt || '');
                      const safeTimestampA = Number.isNaN(timestampA) ? Number.MAX_SAFE_INTEGER : timestampA;
                      const safeTimestampB = Number.isNaN(timestampB) ? Number.MAX_SAFE_INTEGER : timestampB;
                      return safeTimestampA - safeTimestampB || (Number(a.matchNumber) || 0) - (Number(b.matchNumber) || 0);
                    });

                  const selectedList = selectedMatches[cfg.id] || [];
                  const uncompletedDisplayed = displayedMatches.filter(m => m.status !== 'COMPLETED');
                  const isAllSelected = uncompletedDisplayed.length > 0 && uncompletedDisplayed.every(m => selectedList.includes(m.id));

                  const handleExportQuick = (format: 'csv' | 'excel' | 'pdf') => {
                    void openExportModal(cfg, cfgMatches, activeStage, format);
                  };

                  const matchGroups = groupPublishedMatches(displayedMatches, groupBy);

                  return (
                    <div className="overflow-x-auto">
                      {/* Sub-header with Stage Pills, View/Group Combination Controls, and Export actions */}
                      <div className="px-4 py-3 bg-slate-100/70 border-b border-slate-200/70 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {/* Stage Filter Pills */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-indigo-500" /> Stages:
                            </span>
                            {stagePills.map(p => {
                              const isSelected = activeStage === p.key;
                              return (
                                <button
                                  key={p.key}
                                  type="button"
                                  onClick={() => setStageFilters(prev => ({ ...prev, [cfg.id]: p.key }))}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 border ${
                                    isSelected
                                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-100"
                                      : "bg-white text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/60 border-slate-200"
                                  }`}
                                >
                                  <span>{p.label}</span>
                                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                    isSelected ? "bg-indigo-500/80 text-white" : "bg-slate-100 text-slate-500"
                                  }`}>
                                    {p.count}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* View Mode & Grouping Combination Switchers */}
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs" role="group" aria-label="Group fixtures by">
                              <span className="px-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Group</span>
                              {(
                                [
                                  { key: "STAGE", label: "Stage" },
                                  { key: "DATE", label: "Date" },
                                  { key: "VENUE", label: "Venue" },
                                  { key: "NONE", label: "Flat" },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => setGroupBy(opt.key)}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                    groupBy === opt.key
                                      ? "bg-indigo-600 text-white shadow-2xs"
                                      : "text-slate-600 hover:text-indigo-700 hover:bg-slate-50"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <div className="hidden md:inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs" role="group" aria-label="Fixture view layout">
                              <button
                                type="button"
                                onClick={() => setViewMode("CARDS")}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                                  viewMode === "CARDS"
                                    ? "bg-slate-900 text-white shadow-2xs"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                }`}
                              >
                                <LayoutGrid className="w-3 h-3" /> Cards
                              </button>
                              <button
                                type="button"
                                onClick={() => setViewMode("TABLE")}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                                  viewMode === "TABLE"
                                    ? "bg-slate-900 text-white shadow-2xs"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                                }`}
                              >
                                <Table2 className="w-3 h-3" /> Table
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Export, Select-All & Broadcast Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                          <div className="flex items-center gap-2">
                            {uncompletedDisplayed.length > 0 && (
                              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer hover:border-indigo-300">
                                <input
                                  type="checkbox"
                                  checked={isAllSelected}
                                  onChange={() => toggleSelectAll(cfg.id, uncompletedDisplayed.map(m => m.id))}
                                  className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                                />
                                <span>{isAllSelected ? "Deselect uncompleted" : `Select all uncompleted (${uncompletedDisplayed.length})`}</span>
                              </label>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Advanced Stage-wise Export Modal Trigger */}
                            <button
                              type="button"
                              onClick={() => void openExportModal(cfg, cfgMatches, activeStage)}
                              className="px-2.5 py-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                              title="Open stage-wise export modal with options for CSV, Excel, PDF & separate files"
                            >
                              <Download className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Export Stage / All</span>
                              <Sparkles className="w-3 h-3 text-amber-500" />
                            </button>

                            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleExportQuick('csv')}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors flex items-center gap-1 cursor-pointer border-r border-slate-200"
                                title={`Download active stage (${displayedMatches.length} matches) as CSV`}
                              >
                                <Download className="w-3 h-3" /> CSV
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExportQuick('excel')}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-green-700 hover:bg-green-50 transition-colors flex items-center gap-1 cursor-pointer border-r border-slate-200"
                                title={`Download active stage (${displayedMatches.length} matches) as Excel (.xls)`}
                              >
                                <FileSpreadsheet className="w-3 h-3" /> Excel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExportQuick('pdf')}
                                className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors flex items-center gap-1 cursor-pointer"
                                title={`Print active stage (${displayedMatches.length} matches) as PDF`}
                              >
                                <FileText className="w-3 h-3" /> PDF
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setBroadcastModalState({
                                isOpen: true,
                                id: cfg.eventId || cfg.id,
                                level: cfg.eventId ? "event" : "tournament",
                                title: cfg.tournamentName || cfg.eventName || "Tournament Broadcast Settings",
                              })}
                              className="px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900 bg-white hover:bg-indigo-50 rounded-lg border border-indigo-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                              title="Configure Live Now strip scoreboard and Community Feed result posting policy"
                            >
                              <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                              <span>Broadcast Policy</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setBatchRescheduleModalState({
                                isOpen: true,
                                configId: cfg.id,
                                tournamentName: cfg.tournamentName || 'Tournament',
                                matches: cfgMatches,
                              })}
                              className="px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                              title="Delay remaining matches (e.g. for rain delays) or postpone to a new date"
                            >
                              <FastForward className="w-3.5 h-3.5 text-amber-600" />
                              <span>Rain Delay / Shift</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Multi-Select Floating Action Banner */}
                      {selectedList.length > 0 && (
                        <div className="px-4 py-2 bg-gradient-to-r from-amber-500/20 via-amber-400/25 to-indigo-500/20 border-b border-amber-300 flex flex-wrap items-center justify-between gap-2 animate-in fade-in">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-amber-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                              {selectedList.length}
                            </div>
                            <span className="text-xs font-bold text-amber-950">
                              {selectedList.length} match{selectedList.length !== 1 ? 'es' : ''} selected
                            </span>
                            <span className="text-[11px] text-amber-800 hidden sm:inline">
                              (selective multi-reschedule)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setBatchRescheduleModalState({
                                isOpen: true,
                                configId: cfg.id,
                                tournamentName: cfg.tournamentName || 'Tournament',
                                matches: cfgMatches,
                                selectedMatchIds: selectedList,
                              })}
                              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg shadow-xs flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                            >
                              <FastForward className="w-3.5 h-3.5" />
                              <span>Reschedule Selected ({selectedList.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => clearSelection(cfg.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-white/70 rounded-lg transition cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Matches Grouped Cards Grid (Default) & Compact Table */}
                      {displayedMatches.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No matches in this stage.
                          <button
                            type="button"
                            onClick={() => setStageFilters(prev => ({ ...prev, [cfg.id]: 'ALL' }))}
                            className="text-indigo-600 font-medium ml-1.5 hover:underline cursor-pointer"
                          >
                            Show all stages ({cfgMatches.length}) →
                          </button>
                        </div>
                      ) : (
                        <>
                          {/* Clean Responsive Match Cards (always on mobile, default on desktop when viewMode === 'CARDS') */}
                          <div className={viewMode === "CARDS" ? "p-3 sm:p-4 space-y-4 bg-slate-50/40" : "block md:hidden p-2.5 space-y-3 bg-slate-50/40"}>
                            {matchGroups.map((group) => (
                              <div key={group.key} className="space-y-2.5">
                                {groupBy !== "NONE" && (
                                  <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-2">
                                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${group.badgeClass}`}>
                                        {group.label}
                                      </span>
                                      <span className="text-[11px] font-semibold text-slate-400">
                                        {group.matches.length} fixture{group.matches.length !== 1 ? "s" : ""}
                                      </span>
                                    </div>
                                  </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                  {group.matches.map((m, i) => {
                                    const flatA = m.teamAFlat || m.homeFlat;
                                    const flatB = m.teamBFlat || m.awayFlat;
                                    const stage = getMatchStage(m);
                                    const stageBadge = getStageBadgeClass(stage);
                                    const displayNum = m.matchNumber || i + 1;
                                    const isSelected = selectedList.includes(m.id);

                                    return (
                                      <div
                                        key={m.id}
                                        className={`rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 shadow-2xs hover:shadow-sm ${
                                          isSelected
                                            ? "bg-amber-50/70 border-amber-300"
                                            : "bg-white border-slate-200/80 hover:border-indigo-200"
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            {m.status !== "COMPLETED" && (
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleSelectMatch(cfg.id, m.id)}
                                                className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer shrink-0"
                                                title="Select for multi-reschedule"
                                              />
                                            )}
                                            <span className="font-mono text-[10px] text-slate-400 font-bold shrink-0">#{displayNum}</span>
                                            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border truncate ${stageBadge}`}>
                                              {(m.round || m.roundName || "").replace(/_/g, " ") || stage.replace(/_/g, " ")}
                                            </span>
                                          </div>
                                          <div className="shrink-0">
                                            {m.status === "SCHEDULED" ? (
                                              <ScheduledDateTime value={m.scheduledAt} />
                                            ) : (
                                              <StatusBadge status={m.status} />
                                            )}
                                          </div>
                                        </div>

                                        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-100 space-y-1.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                              <span className="text-xs font-extrabold text-slate-900 block truncate">{m.teamAName || "TBD"}</span>
                                              {flatA && <span className="text-[10px] text-slate-500 block truncate">🏠 {flatA}</span>}
                                            </div>
                                            {m.scoreTeamA != null && m.scoreTeamA !== "" && (
                                              <span className="font-mono text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                                                {m.scoreTeamA}
                                              </span>
                                            )}
                                          </div>
                                          <div className="w-full h-px bg-slate-200/70" />
                                          <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                              <span className="text-xs font-extrabold text-slate-900 block truncate">{m.teamBName || "TBD"}</span>
                                              {flatB && <span className="text-[10px] text-slate-500 block truncate">🏠 {flatB}</span>}
                                            </div>
                                            {m.scoreTeamB != null && m.scoreTeamB !== "" && (
                                              <span className="font-mono text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
                                                {m.scoreTeamB}
                                              </span>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                          <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                            {m.status !== "SCHEDULED" && (
                                              <span className="inline-flex items-center gap-1 font-medium text-slate-600 truncate">
                                                <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                                                {formatDateTime(m.scheduledAt)}
                                              </span>
                                            )}
                                            {m.venueName && (
                                              <span className="inline-flex items-center gap-1 truncate">
                                                <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                                <span className="truncate">{m.venueName}{m.courtName ? ` · ${m.courtName}` : ""}</span>
                                              </span>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                                          {m.status !== "COMPLETED" && (
                                            <button
                                              type="button"
                                              onClick={() => setRulesModalMatch({ id: m.id, name: `Match #${displayNum}: ${m.teamAName || 'TBD'} vs ${m.teamBName || 'TBD'}`, sport: resolveConfigSport(cfg) || cfg.sportName })}
                                              className="px-2 py-1 rounded-lg text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                              title="Configure match scoring rules"
                                            >
                                              <Sliders className="w-2.5 h-2.5" />
                                              <span>Rules</span>
                                            </button>
                                          )}
                                          {m.status !== "COMPLETED" && (
                                            <button
                                              type="button"
                                              onClick={() => openRescheduleModal(m, cfg.id)}
                                              className="px-2 py-1 rounded-lg text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 inline-flex items-center gap-1 transition-colors cursor-pointer"
                                              title="Reschedule match"
                                            >
                                              <CalendarIcon className="w-2.5 h-2.5" />
                                              <span>Reschedule</span>
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => void handleToggleMatchFeedVisibility(cfg.id, m, displayNum)}
                                            className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                                              m.showInFeed === true
                                                ? "bg-red-50 text-red-600 border-red-200"
                                                : m.showInFeed === false
                                                ? "bg-slate-100 text-slate-400 border-slate-200"
                                                : "bg-indigo-50/70 text-indigo-600 border-indigo-200"
                                            }`}
                                            title="Toggle live scoreboard on feed"
                                          >
                                            <Radio className="w-2.5 h-2.5" />
                                            <span>Live: {m.showInFeed === true ? "ON" : m.showInFeed === false ? "OFF" : "Auto"}</span>
                                          </button>

                                          {m.feedResultPostId ? (
                                            <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                              <Check className="w-2.5 h-2.5 text-emerald-600" /> Posted
                                            </span>
                                          ) : m.status === "COMPLETED" ? (
                                            <button
                                              type="button"
                                              disabled={publishingMatchId === m.id}
                                              onClick={() => void handlePublishMatchToFeed(cfg.id, m, displayNum)}
                                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                                              title="Publish official result to community feed"
                                            >
                                              <Send className="w-2.5 h-2.5" />
                                              <span>{publishingMatchId === m.id ? "Posting..." : "Post to Feed"}</span>
                                            </button>
                                          ) : null}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Desktop View: Compact Grouped Table (when switched to TABLE mode) */}
                          {viewMode === "TABLE" && (
                            <div className="hidden md:block overflow-x-auto">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="bg-slate-50/95 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200/80">
                                    <th className="px-3 py-2.5 text-center w-8">
                                      <input
                                        type="checkbox"
                                        checked={isAllSelected}
                                        onChange={() => toggleSelectAll(cfg.id, uncompletedDisplayed.map(m => m.id))}
                                        className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                                        title={isAllSelected ? "Deselect all uncompleted" : "Select all uncompleted matches"}
                                      />
                                    </th>
                                    <th className="px-4 py-2.5 text-left font-semibold">#</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Stage / Round</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Match Details</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Schedule (Date &amp; Time)</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Venue &amp; Court</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Score</th>
                                    <th className="px-4 py-2.5 text-left font-semibold" title="Real-time scoreboard on feed">Live Strip</th>
                                    <th className="px-4 py-2.5 text-left font-semibold" title="Official result post on feed stream">Feed Post</th>
                                    <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                                    <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {matchGroups.flatMap((group) => {
                                    const headerRow = groupBy !== "NONE" ? (
                                      <tr key={`grp-${group.key}`} className="bg-slate-100/80 border-b border-slate-200/80">
                                        <td colSpan={11} className="px-4 py-1.5">
                                          <div className="flex items-center gap-2">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${group.badgeClass}`}>
                                              {group.label}
                                            </span>
                                            <span className="text-[10px] font-semibold text-slate-500">
                                              {group.matches.length} fixture{group.matches.length !== 1 ? "s" : ""}
                                            </span>
                                          </div>
                                        </td>
                                      </tr>
                                    ) : null;

                                    const dataRows = group.matches.map((m, i) => {
                                      const flatA = m.teamAFlat || m.homeFlat;
                                      const flatB = m.teamBFlat || m.awayFlat;
                                      const stage = getMatchStage(m);
                                      const stageBadge = getStageBadgeClass(stage);
                                      const displayNum = m.matchNumber || i + 1;

                                      return (
                                        <tr key={m.id} className={`border-b border-slate-100 transition-colors hover:bg-indigo-50/25 ${selectedList.includes(m.id) ? "bg-amber-50/70" : i % 2 === 0 ? "bg-white" : "bg-slate-50/30"}`}>
                                          <td className="px-3 py-2.5 text-center">
                                            {m.status !== "COMPLETED" ? (
                                              <input
                                                type="checkbox"
                                                checked={selectedList.includes(m.id)}
                                                onChange={() => toggleSelectMatch(cfg.id, m.id)}
                                                className="rounded text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer"
                                                title="Select for multi-reschedule"
                                              />
                                            ) : (
                                              <span className="text-slate-300 text-[10px]">—</span>
                                            )}
                                          </td>
                                          <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">{displayNum}</td>
                                          <td className="px-4 py-2.5">
                                            <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold border ${stageBadge}`}>
                                              {(m.round || m.roundName || "").replace(/_/g, " ")}
                                            </span>
                                          </td>
                                          <td className="px-4 py-2.5">
                                            <div className="inline-block">
                                              <span className="font-semibold text-slate-800">{m.teamAName || "TBD"}</span>
                                              {flatA && (
                                                <span className="block text-[10px] text-slate-500 font-medium">
                                                  🏠 Flat: <span className="text-slate-700 font-semibold">{flatA}</span>
                                                </span>
                                              )}
                                            </div>
                                            <span className="mx-2 text-slate-300 font-semibold align-middle">vs</span>
                                            <div className="inline-block">
                                              <span className="font-semibold text-slate-800">{m.teamBName || "TBD"}</span>
                                              {flatB && (
                                                <span className="block text-[10px] text-slate-500 font-medium">
                                                  🏠 Flat: <span className="text-slate-700 font-semibold">{flatB}</span>
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                                            <Clock className="w-3 h-3 inline-block mr-1 -mt-0.5 text-indigo-500" />
                                            <span className="font-medium">{formatDateTime(m.scheduledAt)}</span>
                                          </td>
                                          <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                                            {m.venueName ? (
                                              <>
                                                <MapPin className="w-3 h-3 inline-block mr-1 -mt-0.5 text-rose-500" />
                                                <span className="font-medium">{m.venueName}</span>
                                                {m.courtName ? <span className="text-slate-400"> · {m.courtName}</span> : ""}
                                              </>
                                            ) : (
                                              <span className="text-slate-400">—</span>
                                            )}
                                          </td>
                                          <td className="px-4 py-2.5 font-mono text-slate-700">
                                            {m.status === "COMPLETED" && m.scoreTeamA != null ? `${m.scoreTeamA} – ${m.scoreTeamB}` : "—"}
                                          </td>
                                          <td className="px-4 py-2.5">
                                            <button
                                              type="button"
                                              onClick={() => void handleToggleMatchFeedVisibility(cfg.id, m, displayNum)}
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 border transition-colors cursor-pointer ${
                                                m.showInFeed === true
                                                  ? "bg-red-50 text-red-600 border-red-200"
                                                  : m.showInFeed === false
                                                  ? "bg-slate-100 text-slate-400 border-slate-200"
                                                  : "bg-indigo-50/70 text-indigo-600 border-indigo-200"
                                              }`}
                                              title={m.showInFeed === true ? "Explicitly ON (click to turn OFF)" : m.showInFeed === false ? "Explicitly OFF (click to turn ON)" : "Inherits from Event"}
                                            >
                                              <Radio className="w-2.5 h-2.5" />
                                              <span>{m.showInFeed === true ? "ON" : m.showInFeed === false ? "OFF" : "Auto"}</span>
                                            </button>
                                          </td>
                                          <td className="px-4 py-2.5">
                                            {m.feedResultPostId ? (
                                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Result has been published to Community Feed">
                                                <Check className="w-2.5 h-2.5" /> Posted
                                              </span>
                                            ) : m.status === "COMPLETED" ? (
                                              <button
                                                type="button"
                                                disabled={publishingMatchId === m.id}
                                                onClick={() => void handlePublishMatchToFeed(cfg.id, m, displayNum)}
                                                className="px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
                                                title="Post official result to Community Feed"
                                              >
                                                <Send className="w-2.5 h-2.5" />
                                                <span>{publishingMatchId === m.id ? "Posting..." : "Post to Feed"}</span>
                                              </button>
                                            ) : (
                                              <span className="text-[10px] text-slate-400 font-medium">Stage Policy</span>
                                            )}
                                          </td>
                                          <td className="px-4 py-2.5">
                                            <StatusBadge status={m.status} />
                                          </td>
                                          <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                                            {m.status !== "COMPLETED" && (
                                              <button
                                                type="button"
                                                onClick={() => setRulesModalMatch({ id: m.id, name: `Match #${displayNum}: ${m.teamAName || 'TBD'} vs ${m.teamBName || 'TBD'}`, sport: resolveConfigSport(cfg) || cfg.sportName })}
                                                className="px-2 py-1 rounded-md text-[10px] font-bold text-slate-700 hover:text-indigo-800 bg-slate-100 hover:bg-indigo-50 border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                                title="Configure match scoring rules"
                                              >
                                                <Sliders className="w-3 h-3" /> Rules
                                              </button>
                                            )}
                                            {m.status !== "COMPLETED" && (
                                              <button
                                                type="button"
                                                onClick={() => openRescheduleModal(m, cfg.id)}
                                                className="px-2 py-1 rounded-md text-[10px] font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                                title="Reschedule date, time, venue or court"
                                              >
                                                <CalendarIcon className="w-3 h-3" /> Reschedule
                                              </button>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    });

                                    return headerRow ? [headerRow, ...dataRows] : dataRows;
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </>
                      )}

                      <div className="px-4 py-2 text-xs text-slate-500 bg-slate-50/50 flex items-center justify-between border-t border-slate-100">
                        <span className="text-[11px] text-slate-400">
                          Showing {displayedMatches.length} of {cfgMatches.length} fixtures {activeStage !== 'ALL' && `(${activeStage.replace(/_/g, ' ')})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => void openExportModal(cfg, cfgMatches, activeStage)}
                          className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Stage-Wise Export Options →
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        );
      })}

      {/* Stage-wise Export Modal */}
      {exportModalState && (
        <ScheduleExportModal
          isOpen={exportModalState.isOpen}
          onClose={() => setExportModalState(null)}
          tournamentName={exportModalState.tournamentName}
          matches={exportModalState.matches}
          defaultStage={exportModalState.defaultStage || 'ALL'}
          sportName={exportModalState.sportName}
          defaultFormat={exportModalState.defaultFormat}
        />
      )}

      {/* Reschedule Match Modal */}
      {reschedulingMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <CalendarIcon className="w-4 h-4 text-indigo-200" />
                </div>
                <div>
                  <h3 className="text-sm font-bold leading-tight">Reschedule Match</h3>
                  <p className="text-[11px] text-indigo-200">
                    Match #{reschedulingMatch.match.matchNumber} · {reschedulingMatch.match.round?.replace(/_/g, " ") || "Fixture"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSubmittingReschedule}
                onClick={() => setReschedulingMatch(null)}
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Match matchup */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span className="truncate">{reschedulingMatch.match.teamAName || "TBD"}</span>
                  <span className="text-[10px] font-black text-indigo-500 uppercase px-2 py-0.5 rounded bg-indigo-50 shrink-0 mx-2">VS</span>
                  <span className="truncate text-right">{reschedulingMatch.match.teamBName || "TBD"}</span>
                </div>
              </div>

              {/* Form fields */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scheduled Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-800 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scheduled Time <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 09:30 AM or 14:00"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full text-xs font-semibold text-slate-800 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none transition"
                />
                <p className="text-[10px] text-slate-400 mt-1">Accepts 12-hour (e.g. 10:00 AM) or 24-hour (14:30) format</p>
              </div>

              {venues.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Venue</label>
                  <select
                    value={rescheduleVenueId}
                    onChange={(e) => {
                      setRescheduleVenueId(e.target.value);
                      setRescheduleCourtId("");
                    }}
                    className="w-full text-xs font-semibold text-slate-800 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none transition cursor-pointer"
                  >
                    <option value="">-- Keep Current / No Venue --</option>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {(() => {
                const selectedV = venues.find(v => String(v.id) === rescheduleVenueId);
                if (!selectedV || !selectedV.courts || selectedV.courts.length === 0) return null;
                return (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Court</label>
                    <select
                      value={rescheduleCourtId}
                      onChange={(e) => setRescheduleCourtId(e.target.value)}
                      className="w-full text-xs font-semibold text-slate-800 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:border-indigo-500 outline-none transition cursor-pointer"
                    >
                      <option value="">-- Any / Unassigned Court --</option>
                      {selectedV.courts.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmittingReschedule}
                  onClick={() => setReschedulingMatch(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReschedule || !rescheduleDate}
                  onClick={handleRescheduleSubmit}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReschedule ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <span>Save New Schedule</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Reschedule / Rain Delay Modal */}
      {broadcastModalState && (
        <BroadcastSettingsModal
          isOpen={broadcastModalState.isOpen}
          onClose={() => setBroadcastModalState(null)}
          targetId={broadcastModalState.id}
          targetType={broadcastModalState.level}
          targetTitle={broadcastModalState.title}
          onUpdated={() => {
            fetchConfigs();
          }}
        />
      )}

      {batchRescheduleModalState && (
        <BatchRescheduleModal
          isOpen={batchRescheduleModalState.isOpen}
          onClose={() => setBatchRescheduleModalState(null)}
          configId={batchRescheduleModalState.configId}
          tournamentName={batchRescheduleModalState.tournamentName}
          matches={batchRescheduleModalState.matches}
          selectedMatchIds={batchRescheduleModalState.selectedMatchIds}
          onSuccess={(updatedMatches) => {
            clearSelection(batchRescheduleModalState.configId);
            if (updatedMatches && updatedMatches.length > 0) {
              const map = new Map<number, any>(updatedMatches.map(m => [m.id, m]));
              setMatches(prev => ({
                ...prev,
                [batchRescheduleModalState.configId]: (prev[batchRescheduleModalState.configId] || []).map(row => {
                  const updated = map.get(row.id);
                  if (updated) {
                    return {
                      ...row,
                      scheduledAt: updated.scheduledAt,
                      venueName: updated.venueName || row.venueName,
                      courtName: updated.courtName || row.courtName,
                    };
                  }
                  return row;
                })
              }));
            } else {
              tournamentService.getMatchesByConfigId(batchRescheduleModalState.configId).then(data => {
                setMatches(prev => ({ ...prev, [batchRescheduleModalState.configId]: data }));
              }).catch(() => {});
            }
          }}
        />
      )}

      {rulesModalMatch && (
        <MatchScoringRulesModal
          isOpen={!!rulesModalMatch}
          onClose={() => setRulesModalMatch(null)}
          matchId={rulesModalMatch.id}
          sportType={rulesModalMatch.sport}
          matchName={rulesModalMatch.name}
          onSaved={() => {
            if (expandedId) {
              tournamentService.getMatchesByConfigId(expandedId).then(data => {
                setMatches(prev => ({ ...prev, [expandedId]: data }));
              }).catch(() => {});
            }
          }}
        />
      )}

      {/* Events Awaiting Schedule Modal Popup */}
      {showAwaitingModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowAwaitingModal(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Events Awaiting Schedule"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-amber-200/80 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <header className="px-5 py-4 bg-gradient-to-r from-amber-50 via-orange-50/70 to-white border-b border-amber-200/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                  <CalendarClock className="w-5 h-5 text-amber-700" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-amber-950 m-0 flex items-center gap-2">
                    <span>Events Awaiting Schedule</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-200/90 text-amber-950 text-[11px] font-bold tabular-nums">
                      {unscheduledEvents.length}
                    </span>
                  </h3>
                  <p className="text-xs text-amber-800/90 m-0 mt-0.5">
                    No fixtures generated yet — click Schedule to configure rounds, courts, and publish matches
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAwaitingModal(false)}
                aria-label="Close Events Awaiting Schedule modal"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-amber-100/70 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={awaitingModalSearch}
                  onChange={(e) => setAwaitingModalSearch(e.target.value)}
                  placeholder="Search event, sport, tournament, venue..."
                  className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-400"
                />
                {awaitingModalSearch && (
                  <button
                    type="button"
                    onClick={() => setAwaitingModalSearch("")}
                    aria-label="Clear awaiting events search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Showing {filteredAwaitingEvents.length} of {unscheduledEvents.length} event{unscheduledEvents.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50/40">
              {filteredAwaitingEvents.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No awaiting events match &ldquo;{awaitingModalSearch}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredAwaitingEvents.map((ev: any) => {
                    const ph = getEventOperationalPhase(ev);
                    const meta = getPhaseMeta(ph);
                    const sportLabel = ev.sport?.name || ev.sportName;
                    const formatLabel = Array.isArray(ev.formats) && ev.formats.length > 0
                      ? ev.formats.join(", ")
                      : Array.isArray(ev.format) && ev.format.length > 0
                      ? ev.format.join(", ")
                      : typeof ev.format === "string"
                      ? ev.format
                      : "";
                    return (
                      <div
                        key={ev.id}
                        className="bg-white border border-amber-200/80 hover:border-amber-300 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-2xs transition-all"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-sm font-extrabold text-slate-900 m-0 leading-snug">{ev.name}</h4>
                              {ev.tournamentName && (
                                <p className="text-[11px] text-slate-500 font-medium m-0 mt-0.5 truncate">
                                  {ev.tournamentName}
                                </p>
                              )}
                            </div>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1 shrink-0 ${meta.badgeClass}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.shortLabel}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                            {sportLabel && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                                {sportLabel}
                              </span>
                            )}
                            {ev.categoryName && (
                              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
                                {ev.categoryName}
                              </span>
                            )}
                            {ev.gender && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-medium">
                                {ev.gender}
                              </span>
                            )}
                            {formatLabel && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-medium">
                                {formatLabel}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-1">
                            {(ev.eventDateStart || ev.eventDateEnd) && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarIcon className="w-3 h-3 text-slate-400" />
                                {formatDate(ev.eventDateStart)}{ev.eventDateEnd ? ` – ${formatDate(ev.eventDateEnd)}` : ""}
                              </span>
                            )}
                            {ev.venueName && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-rose-500" />
                                {ev.venueName}
                              </span>
                            )}
                            {Number(ev.totalTeams || 0) > 0 && (
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                                <Users className="w-3 h-3 text-indigo-500" />
                                {ev.totalTeams} teams
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-medium text-amber-800">
                            Ready for round &amp; court setup
                          </span>
                          <Link
                            to={`/sports/schedule?eventId=${ev.id}&tab=setup`}
                            onClick={(e) => {
                              setShowAwaitingModal(false);
                              if (onOpenScheduleBuilder) {
                                e.preventDefault();
                                onOpenScheduleBuilder({ eventId: Number(ev.id) });
                              }
                            }}
                            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shrink-0 inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                          >
                            <CalendarClock className="w-3.5 h-3.5" /> Schedule
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Running Events & Stage Progression Modal Popup */}
      {showRunningStagesModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowRunningStagesModal(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Running Events and Active Stages"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-emerald-200/80 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <header className="px-5 py-4 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-white border-b border-emerald-200/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5 text-emerald-700 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-emerald-950 m-0 flex items-center gap-2">
                    <span>Events Running — Stage Breakdown</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-200/90 text-emerald-950 text-[11px] font-bold tabular-nums">
                      {runningConfigs.length}
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-800/90 m-0 mt-0.5">
                    Track which stage each live event is in (Group Stage, Round of 64/32/16, Quarter-Finals, Semi-Finals, Final)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRunningStagesModal(false)}
                aria-label="Close Running Events Stages modal"
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-emerald-100/70 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={runningModalSearch}
                  onChange={(e) => setRunningModalSearch(e.target.value)}
                  placeholder="Search running event, sport, or stage..."
                  className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400"
                />
                {runningModalSearch && (
                  <button
                    type="button"
                    onClick={() => setRunningModalSearch("")}
                    aria-label="Clear running events search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Showing {filteredRunningConfigs.length} of {runningConfigs.length} running event{runningConfigs.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3 bg-slate-50/40">
              {filteredRunningConfigs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  {runningConfigs.length === 0
                    ? "No events are currently running."
                    : `No running events match "${runningModalSearch}".`}
                </div>
              ) : (
                filteredRunningConfigs.map((cfg) => {
                  const prog = stageProgressionByConfigId[cfg.id];
                  const currentStage = prog?.currentStage || null;
                  const stages = prog?.stages || [];
                  const totalM = Number(cfg.totalMatches ?? matches[cfg.id]?.length ?? 0);
                  const compM = Number(cfg.completedMatches ?? 0);
                  const liveM = Number(cfg.liveMatches ?? 0);

                  return (
                    <div
                      key={cfg.id}
                      className="bg-white rounded-2xl border border-emerald-200/80 p-4 space-y-3 shadow-2xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-extrabold text-slate-900 m-0">
                              {cfg.tournamentName || cfg.eventName}
                            </h4>
                            {currentStage && (
                              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border inline-flex items-center gap-1 ${currentStage.badgeClass}`}>
                                <Layers className="w-3 h-3" />
                                Current Stage: {currentStage.label}
                              </span>
                            )}
                            {cfg.sportName && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                                {cfg.sportName}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
                            <span>{cfg.tournamentType?.replace(/_/g, " ")}</span>
                            <span>·</span>
                            <span>{cfg.totalTeams} teams</span>
                            <span>·</span>
                            <span>{formatDate(cfg.startDate)} – {formatDate(cfg.endDate)}</span>
                            {totalM > 0 && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-slate-700">
                                  {compM}/{totalM} done{liveM > 0 ? ` · ${liveM} live` : ""}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setShowRunningStagesModal(false);
                              setSchedulePhaseFilter("RUNNING");
                              setExpandedId(cfg.id);
                              if (currentStage) {
                                setStageFilters((prev) => ({ ...prev, [cfg.id]: currentStage.key }));
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Layers className="w-3.5 h-3.5" /> Inspect Fixtures
                          </button>
                          <Link
                            to={cfg.eventId ? `/sports/schedule?configId=${cfg.id}&eventId=${cfg.eventId}&tab=setup` : `/sports/schedule?configId=${cfg.id}&tab=setup`}
                            onClick={(e) => {
                              setShowRunningStagesModal(false);
                              if (onOpenScheduleBuilder) {
                                e.preventDefault();
                                onOpenScheduleBuilder({ configId: cfg.id, eventId: cfg.eventId ?? undefined });
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 text-xs font-semibold transition-colors"
                          >
                            Edit
                          </Link>
                        </div>
                      </div>

                      {stages.length > 0 ? (
                        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                            Stages:
                          </span>
                          {stages.map((st) => {
                            const isCurrent = currentStage?.key === st.key;
                            return (
                              <button
                                key={st.key}
                                type="button"
                                onClick={() => {
                                  setShowRunningStagesModal(false);
                                  setSchedulePhaseFilter("RUNNING");
                                  setExpandedId(cfg.id);
                                  setStageFilters((prev) => ({ ...prev, [cfg.id]: st.key }));
                                }}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                  isCurrent
                                    ? `${st.activePillClass} shadow-xs`
                                    : st.status === "COMPLETED"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                                }`}
                                title={`Open ${st.label} matches (${st.completedMatches}/${st.totalMatches} completed)`}
                              >
                                {st.status === "LIVE" && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                                )}
                                {st.status === "COMPLETED" && (
                                  <Check className="w-3 h-3" />
                                )}
                                <span>{st.label}</span>
                                <span className="text-[10px] opacity-80 tabular-nums">
                                  ({st.completedMatches}/{st.totalMatches})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5">
                          <RefreshCw className="w-3 h-3 animate-spin text-emerald-500" />
                          <span>Loading stage progression…</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
