import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Check,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutGrid,
  List,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Printer,
  Radio,
  Search,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import {
  tournamentService,
  type ConfigInfo,
  type EventInfo,
  type FeedVisibilityLevel,
  type TournamentDropdownItem,
  type TournamentTypeInfo,
} from "../../../services/sports/tournamentService";
import { BroadcastSettingsModal } from "../sports/admin/BroadcastSettingsModal";
import { sportsService } from "../../../services/sports/sportsService";
import type { SportsEvent, Venue } from "../../../types/api";
import { venueService } from "../../../services/bookings/venueService";
import { exportScheduleToCSV, exportScheduleToExcel, exportScheduleToPDF, isTeamBasedSchedule } from "../../../utils/sportsExportUtils";
import { getSportColor, getSportIcon, isTeamSport } from "../sports/utils/sportsConstants";
import { detectSportName, prepareExportableMatches } from "../sports/admin/ScheduleExportModal";
import { normalizeSportCode } from "../sports/utils/setScoringHelpers";
import { reconstructKnockoutByes } from "./playoffSchedule";
import { attachContactNumbers } from "./scheduleContacts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { isPlaceholderOrTbd } from "../../../utils/sportsValidationUtils";
import {
  buildConfigCascadingFilterData,
  enrichSportsEvents,
  formatScheduleFilterLabel,
  getEventFormatValues,
  getEventGenderValue,
} from "../../../utils/sportsScheduleFilterUtils";
import { ScheduleCascadingFilterBar } from "../sports/ScheduleCascadingFilterBar";
import { ConfigDetailDrawer } from "./ConfigDetailDrawer";
import { ConfigWizardModal } from "./ConfigWizardModal";

export type ConfigStatusFilter = "ALL" | "DRAFT" | "PUBLISHED" | "LIVE";

export interface TournamentSchedulerProps {
  onEditSchedule?: (config: ConfigInfo) => void;
  onOpenSetup?: () => void;
}

export function filterConfigsByStatusAndQuery(
  configs: ConfigInfo[],
  statusFilter: ConfigStatusFilter,
  query: string
): ConfigInfo[] {
  const normalizedQuery = query.trim().toLowerCase();
  return configs.filter((cfg) => {
    const status = (cfg.status || "DRAFT").toUpperCase();
    const isLive = status === "LIVE" || (status !== "DRAFT" && Number(cfg.liveMatches || 0) > 0);
    if (statusFilter === "DRAFT" && status !== "DRAFT") return false;
    if (statusFilter === "PUBLISHED" && ((status !== "PUBLISHED" && status !== "ACTIVE") || isLive)) return false;
    if (statusFilter === "LIVE" && !isLive) return false;

    if (!normalizedQuery) return true;
    const haystack = [
      cfg.tournamentName,
      cfg.eventName,
      cfg.sportName,
      cfg.tournamentType,
      cfg.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

const STATUS_STYLE: Record<string, { badge: string; dot: string; label: string }> = {
  DRAFT: { badge: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-400", label: "Draft" },
  ACTIVE: { badge: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", label: "Active" },
  PUBLISHED: { badge: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", label: "Published" },
  LIVE: { badge: "bg-rose-50 text-rose-700 border-rose-200", dot: "bg-rose-500 animate-pulse", label: "Live" },
  COMPLETED: { badge: "bg-sky-50 text-sky-700 border-sky-200", dot: "bg-sky-500", label: "Completed" },
};

export function TournamentScheduler({ onEditSchedule, onOpenSetup }: TournamentSchedulerProps = {}) {
  const { token, user } = useAuth() as any;

  const handleEditSchedule = (config: ConfigInfo) => {
    if (onEditSchedule) {
      onEditSchedule(config);
    } else {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "setup");
      url.searchParams.set("configId", String(config.id));
      if (config.eventId) {
        url.searchParams.set("eventId", String(config.eventId));
      }
      window.location.href = url.toString();
    }
  };

  const [types, setTypes] = useState<TournamentTypeInfo[]>([]);
  const [tournaments, setTournaments] = useState<TournamentDropdownItem[]>([]);
  const [events, setEvents] = useState<EventInfo[]>([]);
  const [communityEvents, setCommunityEvents] = useState<SportsEvent[]>([]);
  const [configs, setConfigs] = useState<ConfigInfo[]>([]);

  // Cascading & quick view filters
  const [selectedFilterTournamentId, setSelectedFilterTournamentId] = useState<number | null>(null);
  const [selectedFilterSport, setSelectedFilterSport] = useState<string>("All");
  const [selectedFilterGender, setSelectedFilterGender] = useState<string>("All");
  const [selectedFilterFormat, setSelectedFilterFormat] = useState<string>("All");
  const [selectedFilterEventId, setSelectedFilterEventId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<ConfigStatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);

  // Modals & Drawers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingConfig, setViewingConfig] = useState<ConfigInfo | null>(null);
  const [viewMatches, setViewMatches] = useState<any[]>([]);
  const [viewPlayers, setViewPlayers] = useState<any[]>([]);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState("");
  const [showByesInBracket, setShowByesInBracket] = useState(true);
  const [contactDownloadId, setContactDownloadId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" | "info" } | null>(null);
  const [actionConfig, setActionConfig] = useState<{ config: ConfigInfo; type: "delete" | "publish" } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [broadcastModalState, setBroadcastModalState] = useState<{
    isOpen: boolean;
    id: number;
    level: FeedVisibilityLevel;
    title: string;
  } | null>(null);
  const [configuredBroadcastTargets, setConfiguredBroadcastTargets] = useState<Set<string>>(() => new Set());

  // Form State
  const [fTournamentId, setFTournamentId] = useState("");
  const [fName, setFName] = useState("");
  const [fEvent, setFEvent] = useState("");
  const [fType, setFType] = useState("");
  const [fTeams, setFTeams] = useState("8");
  const [fStartDate, setFStartDate] = useState("");
  const [fEndDate, setFEndDate] = useState("");
  const [fGroups, setFGroups] = useState("2");
  const [fAdvancing, setFAdvancing] = useState("2");
  const [fSwissRounds, setFSwissRounds] = useState("3");
  const [fDuration, setFDuration] = useState("90");
  const [fBreak, setFBreak] = useState("30");
  const [fVenueId, setFVenueId] = useState<number | null>(null);
  const [fPtsWin, setFPtsWin] = useState("2");
  const [fPtsDraw, setFPtsDraw] = useState("1");
  const [fPtsLoss, setFPtsLoss] = useState("0");
  const [fThirdPlace, setFThirdPlace] = useState(true);
  const [fSeeding, setFSeeding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [venueList, setVenueList] = useState<Venue[]>([]);

  // Scoring & Format Configuration State
  const [fSportName, setFSportName] = useState("");
  const [fOversPerInnings, setFOversPerInnings] = useState("20");
  const [fMaxOversPerBowler, setFMaxOversPerBowler] = useState("4");
  const [fPeriodsCount, setFPeriodsCount] = useState("3");
  const [fPeriodsToWin, setFPeriodsToWin] = useState("2");
  const [fPointsToWinPeriod, setFPointsToWinPeriod] = useState("21");
  const [fMustWinByTwo, setFMustWinByTwo] = useState(true);
  const [fPeriodDurationMinutes, setFPeriodDurationMinutes] = useState("45");
  const [fHasOvertime, setFHasOvertime] = useState(false);
  const [fHasPenaltyShootout, setFHasPenaltyShootout] = useState(false);
  const [fTargetScore, setFTargetScore] = useState("");

  const getBroadcastTarget = (config: ConfigInfo) => {
    const level: FeedVisibilityLevel = config.eventId ? "event" : "tournament";
    const id = Number(config.eventId || config.tournamentId || config.id);
    return { id, level, key: `${level}:${id}` };
  };

  const openBroadcastSettings = (config: ConfigInfo) => {
    const target = getBroadcastTarget(config);
    setBroadcastModalState({
      isOpen: true,
      id: target.id,
      level: target.level,
      title: config.tournamentName || "Tournament Broadcast Settings",
    });
  };

  useEffect(() => {
    loadData();
  }, [token]);

  useEffect(() => {
    let active = true;
    const targets = Array.from(
      new Map(
        configs
          .filter((config) => config.status !== "DRAFT")
          .map((config) => {
            const target = getBroadcastTarget(config);
            return [target.key, target] as const;
          })
      ).values()
    );

    if (targets.length === 0) {
      setConfiguredBroadcastTargets(new Set());
      return () => {
        active = false;
      };
    }

    Promise.all(
      targets.map(async (target) => {
        try {
          const settings = await tournamentService.getFeedVisibility(target.level, target.id);
          return settings.explicit === true ? target.key : null;
        } catch {
          return null;
        }
      })
    ).then((results) => {
      if (active) setConfiguredBroadcastTargets(new Set(results.filter((key): key is string => key !== null)));
    });

    return () => {
      active = false;
    };
  }, [configs]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resTypes, resTournaments, resEvents, resConfigs, resCommunityEvents] = await Promise.all([
        tournamentService.getTournamentTypes(),
        tournamentService.getTournamentsForDropdown(),
        tournamentService.getEventsForDropdown(),
        tournamentService.getConfigs(),
        user?.communityId
          ? sportsService.getCommunityEvents(user.communityId).catch(() => [] as SportsEvent[])
          : Promise.resolve([] as SportsEvent[]),
      ]);
      setTypes(resTypes);
      setTournaments(resTournaments);
      setEvents(resEvents);
      setConfigs(resConfigs);
      setCommunityEvents(resCommunityEvents);
    } catch (e) {
      console.error("Failed to load tournament data", e);
    }
    try {
      const v = await venueService.getVenues(user?.communityId);
      setVenueList(v);
    } catch (e) {
      console.error("Failed to load venues", e);
    }
    setLoading(false);
  };

  const enrichedEvents = useMemo(
    () => enrichSportsEvents(tournaments, events, communityEvents, configs),
    [tournaments, events, communityEvents, configs]
  );

  const {
    tournamentOptions: filterTournamentOptions,
    sportOptions: filterSportOptions,
    genderOptions: filterGenderOptions,
    formatOptions: filterFormatOptions,
    eventOptions: filterEventOptions,
    filteredConfigs,
  } = useMemo(
    () =>
      buildConfigCascadingFilterData({
        tournaments,
        events: enrichedEvents,
        configs,
        selectedTournamentId: selectedFilterTournamentId,
        selectedSport: selectedFilterSport,
        selectedGender: selectedFilterGender,
        selectedFormat: selectedFilterFormat,
        selectedSportsEventId: selectedFilterEventId,
      }),
    [
      tournaments,
      enrichedEvents,
      configs,
      selectedFilterTournamentId,
      selectedFilterSport,
      selectedFilterGender,
      selectedFilterFormat,
      selectedFilterEventId,
    ]
  );

  const displayedConfigs = useMemo(
    () => filterConfigsByStatusAndQuery(filteredConfigs, statusFilter, searchQuery),
    [filteredConfigs, statusFilter, searchQuery]
  );

  const statusCounts = useMemo(() => {
    let draft = 0;
    let published = 0;
    let live = 0;
    for (const c of filteredConfigs) {
      const st = (c.status || "DRAFT").toUpperCase();
      const isLive = st === "LIVE" || (st !== "DRAFT" && Number(c.liveMatches || 0) > 0);
      if (st === "DRAFT") draft++;
      else if (isLive) live++;
      else if (st === "PUBLISHED" || st === "ACTIVE") published++;
    }
    return { all: filteredConfigs.length, draft, published, live };
  }, [filteredConfigs]);

  const hasActiveConfigFilters =
    selectedFilterTournamentId !== null ||
    selectedFilterEventId !== null ||
    selectedFilterSport !== "All" ||
    selectedFilterGender !== "All" ||
    selectedFilterFormat !== "All";

  const hasAnyFilter = hasActiveConfigFilters || statusFilter !== "ALL" || Boolean(searchQuery.trim());

  const handleFilterTournamentChange = (rawId: string) => {
    const nextId = rawId ? Number(rawId) : null;
    setSelectedFilterTournamentId(nextId);
    setSelectedFilterSport("All");
    setSelectedFilterGender("All");
    setSelectedFilterFormat("All");
    setSelectedFilterEventId(null);
  };

  const handleFilterSportChange = (nextSport: string) => {
    setSelectedFilterSport(nextSport || "All");
    setSelectedFilterGender("All");
    setSelectedFilterFormat("All");
    setSelectedFilterEventId(null);
  };

  const handleFilterGenderChange = (nextGender: string) => {
    setSelectedFilterGender(nextGender || "All");
    setSelectedFilterFormat("All");
    setSelectedFilterEventId(null);
  };

  const handleFilterFormatChange = (nextFormat: string) => {
    setSelectedFilterFormat(nextFormat || "All");
    setSelectedFilterEventId(null);
  };

  const handleFilterEventChange = (rawEventId: string) => {
    const nextEventId = rawEventId ? Number(rawEventId) : null;
    setSelectedFilterEventId(nextEventId);
    if (nextEventId === null) return;
    const matched = enrichedEvents.find((ev) => Number(ev.id) === nextEventId);
    if (matched) {
      if (matched.tournamentId != null && selectedFilterTournamentId === null) {
        setSelectedFilterTournamentId(Number(matched.tournamentId));
      }
      if (matched.sportName) setSelectedFilterSport(matched.sportName);
      const evGender = getEventGenderValue(matched);
      if (evGender) setSelectedFilterGender(evGender);
      const evFormats = getEventFormatValues(matched);
      if (evFormats.length === 1) setSelectedFilterFormat(evFormats[0]);
    }
  };

  const resetConfigFilters = () => {
    setSelectedFilterTournamentId(null);
    setSelectedFilterSport("All");
    setSelectedFilterGender("All");
    setSelectedFilterFormat("All");
    setSelectedFilterEventId(null);
    setStatusFilter("ALL");
    setSearchQuery("");
  };

  const showToast = (msg: string, type: "success" | "error" | "info" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleConfirmAction = async () => {
    if (!actionConfig) return;
    setActionLoading(true);
    try {
      if (actionConfig.type === "delete") {
        await tournamentService.deleteConfig(actionConfig.config.id);
        showToast("Draft tournament configuration deleted successfully!");
      } else {
        await tournamentService.publishTournamentConfig(actionConfig.config.id);
        showToast("Tournament schedule published! Fixtures are now visible to players.");
      }
      setActionConfig(null);
      loadData();
    } catch (e: any) {
      showToast(`${actionConfig.type === "delete" ? "Delete" : "Publish"} failed: ${e?.message || e}`, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const tournamentOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const t of tournaments) {
      if (t && t.id) map.set(t.id.toString(), { id: t.id.toString(), name: t.name });
    }
    for (const e of events) {
      if (e.tournamentId) {
        const tid = e.tournamentId.toString();
        if (!map.has(tid)) map.set(tid, { id: tid, name: e.tournamentName || `Tournament #${tid}` });
      }
    }
    return Array.from(map.values());
  }, [tournaments, events]);

  const hasStandaloneEvents = useMemo(
    () => events.some((e) => !e.tournamentId && !e.tournamentName),
    [events]
  );

  const filteredEvents = useMemo(() => {
    if (!fTournamentId) return [];
    if (fTournamentId === "standalone") {
      return events.filter((e) => !e.tournamentId && !e.tournamentName);
    }
    return events.filter((e) => {
      if (e.tournamentId && e.tournamentId.toString() === fTournamentId) return true;
      const t = tournamentOptions.find((opt) => opt.id === fTournamentId);
      if (t && e.tournamentName && e.tournamentName.trim().toLowerCase() === t.name.trim().toLowerCase()) {
        return true;
      }
      return false;
    });
  }, [fTournamentId, events, tournamentOptions]);

  const resetForm = () => {
    setEditingId(null);
    setFTournamentId("");
    setFName("");
    setFEvent("");
    setFType("");
    setFTeams("8");
    setFStartDate("");
    setFEndDate("");
    setFGroups("2");
    setFAdvancing("2");
    setFSwissRounds("3");
    setFDuration("90");
    setFBreak("30");
    setFVenueId(null);
    setFPtsWin("2");
    setFPtsDraw("1");
    setFPtsLoss("0");
    setFThirdPlace(true);
    setFSeeding(false);
    setFSportName("");
    setFOversPerInnings("20");
    setFMaxOversPerBowler("4");
    setFPeriodsCount("3");
    setFPeriodsToWin("2");
    setFPointsToWinPeriod("21");
    setFMustWinByTwo(true);
    setFPeriodDurationMinutes("45");
    setFHasOvertime(false);
    setFHasPenaltyShootout(false);
    setFTargetScore("");
  };

  const handleTournamentChange = (tId: string) => {
    setFTournamentId(tId);
    setFEvent("");
    if (!tId) {
      setFName("");
      return;
    }
    const t = tournamentOptions.find((opt) => opt.id === tId);
    if (t) setFName(t.name);
    else if (tId === "standalone") setFName("");
  };

  const handleEventChange = (selectedEventId: string) => {
    setFEvent(selectedEventId);
    const matchedEvent = events.find((ev) => ev.id.toString() === selectedEventId);
    if (matchedEvent) {
      const tourney = tournamentOptions.find((opt) => opt.id === fTournamentId);
      setFName(tourney && tourney.name ? `${tourney.name} — ${matchedEvent.name}` : matchedEvent.name);
      if (matchedEvent.totalTeams !== undefined && matchedEvent.totalTeams > 0) setFTeams(matchedEvent.totalTeams.toString());
      if (matchedEvent.eventDateStart) setFStartDate(matchedEvent.eventDateStart);
      if (matchedEvent.eventDateEnd) setFEndDate(matchedEvent.eventDateEnd);
      if (matchedEvent.venueId) setFVenueId(matchedEvent.venueId);
      if (matchedEvent.sportName) {
        setFSportName(matchedEvent.sportName);
        tournamentService
          .getDefaultScoringConfig(normalizeSportCode(matchedEvent.sportName))
          .then((cfg) => {
            if (!cfg) return;
            if (cfg.oversPerInnings) setFOversPerInnings(cfg.oversPerInnings.toString());
            if (cfg.maxOversPerBowler) setFMaxOversPerBowler(cfg.maxOversPerBowler.toString());
            if (cfg.periodsCount) setFPeriodsCount(cfg.periodsCount.toString());
            if (cfg.periodsToWin) setFPeriodsToWin(cfg.periodsToWin.toString());
            if (cfg.pointsToWinPeriod) setFPointsToWinPeriod(cfg.pointsToWinPeriod.toString());
            if (cfg.mustWinByTwo !== undefined) setFMustWinByTwo(cfg.mustWinByTwo);
            if (cfg.periodDurationMinutes) setFPeriodDurationMinutes(cfg.periodDurationMinutes.toString());
            if (cfg.hasOvertime !== undefined) setFHasOvertime(cfg.hasOvertime);
            if (cfg.hasPenaltyShootout !== undefined) setFHasPenaltyShootout(cfg.hasPenaltyShootout);
            if (cfg.targetScore) setFTargetScore(cfg.targetScore.toString());
          })
          .catch(() => {});
      }
    }
  };

  const openModal = (config?: ConfigInfo) => {
    if (config) {
      setEditingId(config.id);
      setFName(config.tournamentName || "");
      const evId = config.eventId ? config.eventId.toString() : "";
      setFEvent(evId);
      if (config.eventId) {
        const ev = events.find((e) => e.id === config.eventId);
        if (ev) {
          if (ev.tournamentId) setFTournamentId(ev.tournamentId.toString());
          else if (ev.tournamentName) {
            const t = tournamentOptions.find((opt) => opt.name.trim().toLowerCase() === ev.tournamentName?.trim().toLowerCase());
            setFTournamentId(t ? t.id : "standalone");
          } else setFTournamentId("standalone");
          if (ev.sportName) setFSportName(ev.sportName);
        } else setFTournamentId("");
      } else setFTournamentId("");

      setFType(config.tournamentType || "");
      setFTeams(config.totalTeams ? config.totalTeams.toString() : "8");
      setFStartDate(config.startDate || "");
      setFEndDate(config.endDate || "");
      setFGroups(config.numberOfGroups ? config.numberOfGroups.toString() : "2");
      setFAdvancing(config.teamsAdvancingPerGroup ? config.teamsAdvancingPerGroup.toString() : "2");
      setFSwissRounds(config.swissRounds ? config.swissRounds.toString() : "3");
      setFDuration(config.matchDurationMinutes ? config.matchDurationMinutes.toString() : "90");
      setFBreak(config.breakBetweenMatchesMinutes ? config.breakBetweenMatchesMinutes.toString() : "30");
      setFVenueId(config.venueId ?? null);
      setFPtsWin(config.pointsForWin !== undefined ? config.pointsForWin.toString() : "2");
      setFPtsDraw(config.pointsForDraw !== undefined ? config.pointsForDraw.toString() : "1");
      setFPtsLoss(config.pointsForLoss !== undefined ? config.pointsForLoss.toString() : "0");
      setFThirdPlace(config.thirdPlaceMatch !== false);
      setFSeeding(config.hasSeeding === true);
      if (config.sportName) setFSportName(config.sportName);

      tournamentService
        .getScoringConfig(config.id)
        .then((cfg) => {
          if (!cfg) return;
          if (cfg.sportType) setFSportName(cfg.sportType);
          if (cfg.oversPerInnings) setFOversPerInnings(cfg.oversPerInnings.toString());
          if (cfg.maxOversPerBowler) setFMaxOversPerBowler(cfg.maxOversPerBowler.toString());
          if (cfg.periodsCount) setFPeriodsCount(cfg.periodsCount.toString());
          if (cfg.periodsToWin) setFPeriodsToWin(cfg.periodsToWin.toString());
          if (cfg.pointsToWinPeriod) setFPointsToWinPeriod(cfg.pointsToWinPeriod.toString());
          if (cfg.mustWinByTwo !== undefined) setFMustWinByTwo(cfg.mustWinByTwo);
          if (cfg.periodDurationMinutes) setFPeriodDurationMinutes(cfg.periodDurationMinutes.toString());
          if (cfg.hasOvertime !== undefined) setFHasOvertime(cfg.hasOvertime);
          if (cfg.hasPenaltyShootout !== undefined) setFHasPenaltyShootout(cfg.hasPenaltyShootout);
          if (cfg.targetScore) setFTargetScore(cfg.targetScore.toString());
        })
        .catch(() => {});
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!fName.trim()) {
      showToast("Tournament name is required", "error");
      return;
    }
    if (!fType) {
      showToast("Select a tournament type", "error");
      return;
    }

    const eventId = fEvent || null;
    let sportId = 1;
    let communityId = 1;
    if (eventId) {
      const ev = events.find((e) => e.id.toString() === eventId);
      if (ev) {
        sportId = ev.sportId;
        communityId = ev.communityId;
      }
    }

    const body = {
      tournamentName: fName.trim(),
      sportId,
      communityId,
      eventId: eventId ? Number(eventId) : null,
      tournamentType: fType,
      totalTeams: Number(fTeams) || 8,
      teamIds: [],
      numberOfGroups: fType === "GROUP_KNOCKOUT" ? Number(fGroups) : null,
      teamsAdvancingPerGroup: fType === "GROUP_KNOCKOUT" ? Number(fAdvancing) : null,
      swissRounds: fType === "SWISS" ? Number(fSwissRounds) : null,
      thirdPlaceMatch: fThirdPlace,
      hasSeeding: fSeeding,
      startDate: fStartDate || null,
      endDate: fEndDate || null,
      matchDurationMinutes: Number(fDuration) || 90,
      breakBetweenMatchesMinutes: Number(fBreak) || 30,
      venueId: fVenueId,
      pointsForWin: Number(fPtsWin),
      pointsForDraw: Number(fPtsDraw),
      pointsForLoss: Number(fPtsLoss),
    };

    setSaving(true);
    try {
      let savedConfigId = editingId;
      if (editingId) {
        const res = await tournamentService.updateConfig(editingId, body);
        savedConfigId = res?.id || editingId;
      } else {
        const res = await tournamentService.createConfig(body);
        savedConfigId = res?.id;
      }

      if (savedConfigId) {
        try {
          await tournamentService.saveScoringConfig(
            {
              configId: savedConfigId,
              sportType: normalizeSportCode(fSportName || "DEFAULT"),
              periodsCount: Number(fPeriodsCount) || 2,
              pointsToWinPeriod: fPointsToWinPeriod ? Number(fPointsToWinPeriod) : undefined,
              mustWinByTwo: fMustWinByTwo,
              periodsToWin: fPeriodsToWin ? Number(fPeriodsToWin) : undefined,
              periodDurationMinutes: fPeriodDurationMinutes ? Number(fPeriodDurationMinutes) : undefined,
              hasOvertime: fHasOvertime,
              hasPenaltyShootout: fHasPenaltyShootout,
              oversPerInnings: fOversPerInnings ? Number(fOversPerInnings) : undefined,
              maxOversPerBowler: fMaxOversPerBowler ? Number(fMaxOversPerBowler) : undefined,
              ballsPerOver: 6,
              targetScore: fTargetScore ? Number(fTargetScore) : undefined,
            },
            Boolean(editingId)
          );
        } catch (scErr) {
          console.warn("Could not save scoring rules config", scErr);
        }
      }

      showToast(editingId ? "Configuration updated!" : "Configuration saved!");
      setIsModalOpen(false);
      loadData();
    } catch (e: any) {
      showToast("Save failed: " + e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const formatType = (t: string) => {
    const key = String(t || "").toUpperCase();
    const map: Record<string, string> = {
      KNOCKOUT: "Knockout",
      KNOCKOUT_SINGLE: "Knockout",
      GROUP_KNOCKOUT: "Group + KO",
      GROUP_PLAYOFF: "Group + KO",
      ROUND_ROBIN: "Round Robin",
      DOUBLE_ELIMINATION: "Double Elim",
      SWISS: "Swiss",
      SUPER_LEAGUE: "Super League",
    };
    return map[key] || key.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase()) || t;
  };

  const getConfigCategory = (config: ConfigInfo) => {
    const event = events.find((item) => item.id === config.eventId);
    const rawFormats = event?.formats || event?.format;
    const formats = Array.isArray(rawFormats) ? rawFormats : rawFormats ? [rawFormats] : [];
    const categoryValues = formats.length ? formats : [event?.name, config.eventName, config.tournamentName];
    const categorySources = categoryValues.filter(Boolean).map((value) => String(value).toUpperCase().replace(/[_-]+/g, " "));
    const labels = new Set<string>();

    for (const value of categorySources) {
      if (/\bMIXED\b/.test(value)) labels.add("Mixed Doubles");
      else if (/\bDOUBLES?\b/.test(value)) labels.add("Doubles");
      else if (/\bSINGLES?\b/.test(value)) labels.add("Singles");
      else if (/\bTEAM\b/.test(value)) labels.add("Team");
    }
    return labels.size ? Array.from(labels).join(" / ") : "";
  };

  const resolveConfigSport = (config: ConfigInfo) => {
    const matchedEvent = events.find((item) => item.id === config.eventId);
    return (
      config.sportName ||
      matchedEvent?.sportName ||
      detectSportName(config.tournamentName) ||
      detectSportName(config.eventName) ||
      "Sports"
    );
  };

  const openScheduleDetails = async (config: ConfigInfo) => {
    setViewingConfig(config);
    setViewMatches([]);
    setViewPlayers([]);
    setViewError("");
    setShowByesInBracket(typeof (config as any).showByesInBracket === "boolean" ? (config as any).showByesInBracket : true);
    setViewLoading(true);
    const [matchesResult, playersResult] = await Promise.allSettled([
      tournamentService.getSavedMatchesByConfigId(config.id),
      config.eventId ? sportsService.getEventRegistrations(config.eventId) : Promise.resolve([]),
    ]);
    const resolvedSport = resolveConfigSport(config);
    if (matchesResult.status === "fulfilled") {
      const enrichedMatches = (matchesResult.value || []).map((m: any) => ({
        ...m,
        sport: m.sport || m.sportName || resolvedSport,
        sportName: m.sportName || m.sport || resolvedSport,
        tournamentName: m.tournamentName || config.tournamentName,
      }));
      setViewMatches(reconstructKnockoutByes(enrichedMatches, config));
    } else {
      setViewError("Could not load the saved match schedule.");
    }
    if (playersResult.status === "fulfilled") {
      setViewPlayers(playersResult.value.filter((player: any) => player.status === "CONFIRMED" || player.status === "REGISTERED"));
    } else {
      setViewError((current) =>
        current ? `${current} Player registrations could not be loaded.` : "Player registrations could not be loaded."
      );
    }
    setViewLoading(false);
  };

  const downloadScheduleWithContacts = async (config: ConfigInfo, format: "pdf" | "csv" | "excel") => {
    if (!config.eventId) {
      showToast("This configuration has no event, so there are no player contacts to include.", "error");
      return;
    }
    const pdfWindow = format === "pdf" ? window.open("", "_blank", "width=900,height=700") : null;
    if (format === "pdf" && !pdfWindow) {
      showToast("Allow pop-ups for this site to open the PDF.", "error");
      return;
    }
    if (pdfWindow) pdfWindow.document.body.textContent = "Preparing schedule…";
    setContactDownloadId(config.id);
    try {
      const [savedMatches, registrations] = await Promise.all([
        tournamentService.getSavedMatchesByConfigId(config.id, true),
        sportsService.getEventRegistrations(config.eventId),
      ]);
      if (!savedMatches?.length) {
        pdfWindow?.close();
        showToast("No matches saved for this schedule yet.", "error");
        return;
      }
      const event = events.find((item) => item.id === config.eventId);
      const resolvedSport = config.sportName || event?.sportName || detectSportName(config.tournamentName) || detectSportName(config.eventName) || "Tournament";
      const matches = reconstructKnockoutByes(
        savedMatches.map((m: any) => ({ ...m, sport: m.sport || m.sportName || resolvedSport })),
        config
      );
      const exportData = prepareExportableMatches(attachContactNumbers(matches, registrations, event), "ALL", resolvedSport);
      const isTeam = isTeamBasedSchedule(matches, config.tournamentName || event?.name || config.eventName, isTeamSport(resolvedSport));
      const name = config.tournamentName || "Tournament";
      if (format === "pdf") exportScheduleToPDF(exportData, `${name} - Schedule With Contacts`, "Community Sports", isTeam, true, pdfWindow);
      else if (format === "csv") exportScheduleToCSV(exportData, `${name}_Schedule_With_Contacts`, isTeam, true);
      else exportScheduleToExcel(exportData, `${name}_Schedule_With_Contacts`, isTeam, true);

      const withoutNumber = new Set<string>();
      exportData
        .filter((m) => !m.isBye)
        .forEach((m) => {
          if (!m.team1Phone && !isPlaceholderOrTbd(m.team1)) withoutNumber.add(m.team1);
          if (!m.team2Phone && !isPlaceholderOrTbd(m.team2)) withoutNumber.add(m.team2);
        });
      const done = format === "pdf" ? "PDF view opened" : "Schedule downloaded";
      showToast(
        withoutNumber.size
          ? `${done}. No contact number found for ${withoutNumber.size} participant${withoutNumber.size === 1 ? "" : "s"}.`
          : `${done} with contact numbers`,
        withoutNumber.size ? "info" : "success"
      );
    } catch {
      pdfWindow?.close();
      showToast("Could not download the schedule with contact numbers.", "error");
    } finally {
      setContactDownloadId(null);
    }
  };

  const renderBroadcastButton = (config: ConfigInfo, compact = false) => {
    const isConfigured = configuredBroadcastTargets.has(getBroadcastTarget(config).key);
    return (
      <button
        type="button"
        onClick={() => openBroadcastSettings(config)}
        aria-label={`${isConfigured ? "Edit" : "Configure"} broadcast & feed settings for ${config.tournamentName}`}
        title={isConfigured ? "Broadcast & feed settings are configured. Click to edit." : "Configure Live Now strip and Feed Result Posting Policy"}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 ${compact ? "py-1.5" : "py-1.5"} text-xs font-bold transition cursor-pointer ${
          isConfigured
            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
        }`}
      >
        {isConfigured ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <Radio className={`h-3.5 w-3.5 ${config.showInFeed !== false ? "text-rose-500 animate-pulse" : "text-slate-400"}`} />
        )}
        <span>{isConfigured ? "Configured" : "Broadcast"}</span>
      </button>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 pb-24 text-left">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-xs font-bold shadow-xl ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : toast.type === "info"
                ? "bg-indigo-600 text-white"
                : "bg-rose-600 text-white"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Command Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/85 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                Tournament configurations
              </h2>
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 ring-1 ring-indigo-200/70">
                {hasAnyFilter ? `${displayedConfigs.length} of ${configs.length}` : configs.length}
              </span>
            </div>
            <p className="m-0 mt-0.5 text-xs text-slate-500">
              Preview schedules in a side drawer, launch Setup Schedule, or create rules in 3 quick steps.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Cards vs Table Switcher */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5" role="group" aria-label="View layout">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === "cards" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === "table" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
          </div>

          {onOpenSetup && (
            <button
              type="button"
              onClick={onOpenSetup}
              aria-label="Open schedule setup"
              title="Open schedule setup to generate or edit fixtures"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Setup Schedule</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openModal()}
            aria-label="New configuration"
            title="New configuration"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Config</span>
          </button>
        </div>
      </div>

      {/* Quick Status Chips + Search + Cascading Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-sm sm:p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL" as const, label: "All", count: statusCounts.all },
                { id: "DRAFT" as const, label: "Drafts", count: statusCounts.draft },
                { id: "PUBLISHED" as const, label: "Published", count: statusCounts.published },
                { id: "LIVE" as const, label: "Live", count: statusCounts.live },
              ] as const
            ).map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      active ? "bg-white/20 text-white" : "bg-white text-slate-600"
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Toggle Advanced Filters */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tournament, sport, event…"
                aria-label="Search configurations"
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
                showAdvancedFilters || hasActiveConfigFilters
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
              {hasActiveConfigFilters && <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />}
            </button>
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="border-t border-slate-100 pt-3">
            <ScheduleCascadingFilterBar
              idPrefix="config"
              tournamentValue={selectedFilterTournamentId !== null ? String(selectedFilterTournamentId) : ""}
              tournamentOptions={filterTournamentOptions.map((option) => ({
                key: String(option.id),
                value: String(option.id),
                label: option.name,
                badge: option.sports[0] || undefined,
                subtitle: `${option.eventCount} event${option.eventCount === 1 ? "" : "s"} · ${option.configCount} config${
                  option.configCount === 1 ? "" : "s"
                }`,
                searchValue: option.searchValue,
              }))}
              onTournamentChange={handleFilterTournamentChange}
              sportValue={selectedFilterSport !== "All" ? selectedFilterSport : ""}
              sportOptions={filterSportOptions.map((sport) => ({
                key: sport,
                value: sport,
                label: sport,
                searchValue: sport,
              }))}
              onSportChange={handleFilterSportChange}
              genderValue={selectedFilterGender !== "All" ? selectedFilterGender : ""}
              genderOptions={filterGenderOptions.map((gender) => ({
                key: gender,
                value: gender,
                label: formatScheduleFilterLabel(gender),
                searchValue: gender,
              }))}
              onGenderChange={handleFilterGenderChange}
              formatValue={selectedFilterFormat !== "All" ? selectedFilterFormat : ""}
              formatOptions={filterFormatOptions.map((format) => ({
                key: format,
                value: format,
                label: formatScheduleFilterLabel(format),
                searchValue: format,
              }))}
              onFormatChange={handleFilterFormatChange}
              eventValue={selectedFilterEventId !== null ? String(selectedFilterEventId) : ""}
              eventOptions={filterEventOptions.map((item) => ({
                key: String(item.event.id),
                value: String(item.event.id),
                label: item.event.name,
                badge: item.event.sportName || undefined,
                subtitle: item.detail,
                searchValue: item.searchValue,
              }))}
              onEventChange={handleFilterEventChange}
              hasActiveFilters={hasAnyFilter}
              onResetAll={resetConfigFilters}
              allTournamentsSubtitle="Show configurations from all tournaments"
              allSportsSubtitle="Show configurations across all sports"
            />
          </div>
        )}
      </div>

      {/* Content Area: Loading / Empty / Cards Grid / Table */}
      {loading ? (
        <div className="flex min-h-60 items-center justify-center rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        </div>
      ) : configs.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-12 text-center shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <Trophy className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-800">No tournament configurations yet</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Create a configuration to set the format, dates and match rules for a tournament.
          </p>
          <button
            type="button"
            onClick={() => openModal()}
            className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create configuration
          </button>
        </div>
      ) : displayedConfigs.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-5 py-12 text-center shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <Trophy className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-800">No configurations match the selected filters</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Try clearing a status pill, search query, or cascading filter.
          </p>
          <button
            type="button"
            onClick={resetConfigFilters}
            className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {displayedConfigs.map((c) => {
            const sport = resolveConfigSport(c);
            const SportIcon = getSportIcon(sport);
            const sportColor = getSportColor(sport);
            const category = getConfigCategory(c);
            const statusUpper = (c.status || "DRAFT").toUpperCase();
            const statusMeta = STATUS_STYLE[statusUpper] || {
              badge: "bg-sky-50 text-sky-700 border-sky-200",
              dot: "bg-sky-500",
              label: statusUpper,
            };
            const isSelected = viewingConfig?.id === c.id;

            return (
              <article
                key={c.id}
                className={`group flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isSelected
                    ? "border-indigo-500 ring-2 ring-indigo-500/20"
                    : "border-slate-200/85 hover:border-indigo-200"
                }`}
              >
                <div>
                  {/* Card Top: Sport Icon + Title + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                        style={{
                          backgroundColor: sportColor.bg,
                          borderColor: `${sportColor.color}28`,
                          color: sportColor.color,
                        }}
                      >
                        <SportIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: sportColor.color }}>
                            {sport}
                          </span>
                          {category && (
                            <span className="rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.2 text-[10px] font-bold text-indigo-700">
                              {category}
                            </span>
                          )}
                        </div>
                        <h3 className="m-0 mt-0.5 line-clamp-1 text-sm font-extrabold text-slate-900" title={c.tournamentName}>
                          {c.tournamentName}
                        </h3>
                        <p className="m-0 mt-0.5 truncate text-xs font-medium text-slate-500" title={c.eventName || ""}>
                          {c.eventName || formatType(c.tournamentType)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusMeta.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Card Middle: 3-Tile Stats Strip */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/85 p-2.5">
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Format</span>
                      <span className="mt-0.5 block truncate text-xs font-bold text-slate-800">{formatType(c.tournamentType)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Teams</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-slate-800">
                        <Users className="h-3 w-3 text-indigo-500" />
                        {c.totalTeams || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Start Date</span>
                      <span className="mt-0.5 block truncate text-xs font-bold text-slate-800">{c.startDate || "TBD"}</span>
                    </div>
                  </div>

                  {/* Rules Summary Line */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {c.matchDurationMinutes ? `${c.matchDurationMinutes}m match` : "Duration TBD"}
                    </span>
                    <span>·</span>
                    <span>
                      Pts {c.pointsForWin ?? 2}/{c.pointsForDraw ?? 1}/{c.pointsForLoss ?? 0}
                    </span>
                    {c.hasSeeding && (
                      <>
                        <span>·</span>
                        <span className="text-indigo-600 font-semibold">Seeded</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void openScheduleDetails(c)}
                      aria-label={`View ${c.tournamentName} schedule details`}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditSchedule(c)}
                      aria-label={`Edit ${c.tournamentName} complete schedule`}
                      title="Open Setup Schedule to edit fixtures & rules"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700 transition hover:border-purple-300 hover:bg-purple-100 cursor-pointer"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Edit Schedule</span>
                    </button>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 ml-auto">
                    {c.status === "DRAFT" ? (
                      <button
                        type="button"
                        onClick={() => setActionConfig({ config: c, type: "publish" })}
                        aria-label={`Publish ${c.tournamentName} schedule`}
                        title="Publish schedule to players"
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Publish</span>
                      </button>
                    ) : (
                      renderBroadcastButton(c, true)
                    )}

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`More actions for ${c.tournamentName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 border-slate-200 bg-white">
                        <DropdownMenuItem onSelect={() => openModal(c)} className="cursor-pointer text-xs font-semibold text-slate-700">
                          <Pencil className="h-3.5 w-3.5 text-indigo-600" /> Edit Config Settings
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          disabled={contactDownloadId !== null}
                          onSelect={() => void downloadScheduleWithContacts(c, "pdf")}
                          className="cursor-pointer text-xs font-semibold text-slate-700"
                        >
                          <Printer className="h-3.5 w-3.5 text-sky-600" /> Contacts Schedule (PDF)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={contactDownloadId !== null}
                          onSelect={() => void downloadScheduleWithContacts(c, "csv")}
                          className="cursor-pointer text-xs font-semibold text-slate-700"
                        >
                          <FileText className="h-3.5 w-3.5 text-sky-600" /> Contacts Schedule (CSV)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={contactDownloadId !== null}
                          onSelect={() => void downloadScheduleWithContacts(c, "excel")}
                          className="cursor-pointer text-xs font-semibold text-slate-700"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600" /> Contacts Schedule (Excel)
                        </DropdownMenuItem>
                        {c.status === "DRAFT" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onSelect={() => setActionConfig({ config: c, type: "delete" })}
                              className="cursor-pointer text-xs font-semibold text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete Draft
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Compact Table View */
        <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90">
                  <th className="px-3.5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Tournament &amp; Event</th>
                  <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Format &amp; Teams</th>
                  <th className="hidden xl:table-cell px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Start Date</th>
                  <th className="px-3 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-3.5 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedConfigs.map((c) => {
                  const sport = resolveConfigSport(c);
                  const SportIcon = getSportIcon(sport);
                  const sportColor = getSportColor(sport);
                  const category = getConfigCategory(c);
                  const statusUpper = (c.status || "DRAFT").toUpperCase();
                  const statusMeta = STATUS_STYLE[statusUpper] || {
                    badge: "bg-sky-50 text-sky-700 border-sky-200",
                    dot: "bg-sky-500",
                    label: statusUpper,
                  };
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-indigo-50/35">
                      <td className="max-w-[240px] px-3.5 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                            style={{ backgroundColor: sportColor.bg, borderColor: `${sportColor.color}28`, color: sportColor.color }}
                          >
                            <SportIcon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-slate-900 sm:text-sm" title={c.tournamentName}>{c.tournamentName}</div>
                            <div className="flex items-center gap-1.5 min-w-0 text-[10px] font-bold uppercase tracking-wider">
                              <span style={{ color: sportColor.color }}>{sport}</span>
                              {category && (
                                <span className="rounded-full bg-indigo-50 px-1.5 py-0.2 text-[9px] font-bold text-indigo-700 normal-case">
                                  {category}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-700">
                        <div className="font-bold text-slate-800">{formatType(c.tournamentType)}</div>
                        <div className="text-[11px] text-slate-500">{c.totalTeams || "—"} teams · {c.startDate || "TBD"}</div>
                      </td>
                      <td className="hidden xl:table-cell whitespace-nowrap px-3 py-3 text-xs text-slate-600">{c.startDate || "—"}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusMeta.badge}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openScheduleDetails(c)}
                            aria-label={`View ${c.tournamentName} schedule details`}
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditSchedule(c)}
                            aria-label={`Edit ${c.tournamentName} complete schedule`}
                            className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-bold text-purple-700 transition hover:bg-purple-100 cursor-pointer"
                          >
                            <Calendar className="h-3.5 w-3.5" /> Schedule
                          </button>
                          {c.status === "DRAFT" ? (
                            <button
                              type="button"
                              onClick={() => setActionConfig({ config: c, type: "publish" })}
                              aria-label={`Publish ${c.tournamentName} schedule`}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer"
                            >
                              <Globe className="h-3.5 w-3.5" /> Publish
                            </button>
                          ) : (
                            renderBroadcastButton(c)
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={`More actions for ${c.tournamentName}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-[11.5rem] border-slate-200 bg-white">
                              <DropdownMenuItem onSelect={() => openModal(c)} className="cursor-pointer text-xs font-semibold text-slate-700">
                                <Pencil className="h-3.5 w-3.5 text-indigo-600" /> Edit Config Settings
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onSelect={() => void downloadScheduleWithContacts(c, "pdf")} className="cursor-pointer text-xs font-semibold text-slate-700">
                                <Printer className="h-3.5 w-3.5 text-sky-600" /> Contacts PDF
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => void downloadScheduleWithContacts(c, "csv")} className="cursor-pointer text-xs font-semibold text-slate-700">
                                <FileText className="h-3.5 w-3.5 text-sky-600" /> Contacts CSV
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => void downloadScheduleWithContacts(c, "excel")} className="cursor-pointer text-xs font-semibold text-slate-700">
                                <FileSpreadsheet className="h-3.5 w-3.5 text-sky-600" /> Contacts Excel
                              </DropdownMenuItem>
                              {c.status === "DRAFT" && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onSelect={() => setActionConfig({ config: c, type: "delete" })}
                                    className="cursor-pointer text-xs font-semibold text-rose-600 focus:bg-rose-50 focus:text-rose-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete Draft
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-Over Detail Drawer */}
      {viewingConfig && (
        <ConfigDetailDrawer
          config={viewingConfig}
          events={events}
          venues={venueList}
          matches={viewMatches}
          players={viewPlayers}
          loading={viewLoading}
          error={viewError}
          showByesInBracket={showByesInBracket}
          onToggleShowByes={setShowByesInBracket}
          onClose={() => setViewingConfig(null)}
          onEditConfig={(cfg) => openModal(cfg)}
          onEditSchedule={(cfg) => handleEditSchedule(cfg)}
          onDownloadContacts={(cfg, fmt) => void downloadScheduleWithContacts(cfg, fmt)}
          contactDownloading={contactDownloadId === viewingConfig.id}
          formatType={formatType}
          getConfigCategory={getConfigCategory}
          onToast={showToast}
        />
      )}

      {/* 3-Step Configuration Wizard Modal */}
      {isModalOpen && (
        <ConfigWizardModal
          isOpen={isModalOpen}
          editingId={editingId}
          saving={saving}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSave}
          tournamentOptions={tournamentOptions}
          hasStandaloneEvents={hasStandaloneEvents}
          filteredEvents={filteredEvents}
          types={types}
          venueList={venueList}
          fTournamentId={fTournamentId}
          onTournamentChange={handleTournamentChange}
          fEvent={fEvent}
          onEventChange={handleEventChange}
          fName={fName}
          setFName={setFName}
          fType={fType}
          setFType={setFType}
          fTeams={fTeams}
          setFTeams={setFTeams}
          fStartDate={fStartDate}
          setFStartDate={setFStartDate}
          fEndDate={fEndDate}
          setFEndDate={setFEndDate}
          fGroups={fGroups}
          setFGroups={setFGroups}
          fAdvancing={fAdvancing}
          setFAdvancing={setFAdvancing}
          fSwissRounds={fSwissRounds}
          setFSwissRounds={setFSwissRounds}
          fDuration={fDuration}
          setFDuration={setFDuration}
          fBreak={fBreak}
          setFBreak={setFBreak}
          fVenueId={fVenueId}
          setFVenueId={setFVenueId}
          fPtsWin={fPtsWin}
          setFPtsWin={setFPtsWin}
          fPtsDraw={fPtsDraw}
          setFPtsDraw={setFPtsDraw}
          fPtsLoss={fPtsLoss}
          setFPtsLoss={setFPtsLoss}
          fThirdPlace={fThirdPlace}
          setFThirdPlace={setFThirdPlace}
          fSeeding={fSeeding}
          setFSeeding={setFSeeding}
          fSportName={fSportName}
          fOversPerInnings={fOversPerInnings}
          setFOversPerInnings={setFOversPerInnings}
          fMaxOversPerBowler={fMaxOversPerBowler}
          setFMaxOversPerBowler={setFMaxOversPerBowler}
          fPeriodsCount={fPeriodsCount}
          setFPeriodsCount={setFPeriodsCount}
          setFPeriodsToWin={setFPeriodsToWin}
          fPointsToWinPeriod={fPointsToWinPeriod}
          setFPointsToWinPeriod={setFPointsToWinPeriod}
          fMustWinByTwo={fMustWinByTwo}
          setFMustWinByTwo={setFMustWinByTwo}
          fPeriodDurationMinutes={fPeriodDurationMinutes}
          setFPeriodDurationMinutes={setFPeriodDurationMinutes}
          fHasOvertime={fHasOvertime}
          setFHasOvertime={setFHasOvertime}
          fHasPenaltyShootout={fHasPenaltyShootout}
          setFHasPenaltyShootout={setFHasPenaltyShootout}
          fTargetScore={fTargetScore}
          setFTargetScore={setFTargetScore}
        />
      )}

      {broadcastModalState && (
        <BroadcastSettingsModal
          isOpen={broadcastModalState.isOpen}
          onClose={() => setBroadcastModalState(null)}
          targetId={broadcastModalState.id}
          targetType={broadcastModalState.level}
          targetTitle={broadcastModalState.title}
          onUpdated={() => loadData()}
        />
      )}

      {actionConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setActionConfig(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  actionConfig.type === "delete" ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600"
                }`}
              >
                {actionConfig.type === "delete" ? <Trash2 className="h-5 w-5" /> : <Globe className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-slate-900">
                  {actionConfig.type === "delete" ? "Delete Draft Configuration" : "Publish Tournament Schedule"}
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">{actionConfig.config.tournamentName}</p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              {actionConfig.type === "delete"
                ? `Are you sure you want to delete draft tournament "${actionConfig.config.tournamentName}"? All draft match fixtures associated with this configuration will be permanently removed. This action cannot be undone.`
                : `Publish schedule for "${actionConfig.config.tournamentName}"? Match fixtures will become immediately visible to all players and residents on the community schedule and dashboard.`}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActionConfig(null)}
                disabled={actionLoading}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={actionLoading}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50 cursor-pointer ${
                  actionConfig.type === "delete" ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {actionConfig.type === "delete" ? "Delete Draft" : "Publish Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
