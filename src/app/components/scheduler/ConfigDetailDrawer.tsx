import React, { useState } from "react";
import {
  Calendar,
  ChevronDown,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Pencil,
  Printer,
  Settings2,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import type { ConfigInfo, EventInfo } from "../../../services/sports/tournamentService";
import type { EventRegistration, Venue } from "../../../types/api";
import { getPartnerDetails } from "../sports/admin/sportsPartnerUtils";
import { getSportColor, getSportIcon, isTeamSport } from "../sports/utils/sportsConstants";
import {
  exportBracketToPDF,
  exportScheduleToCSV,
  exportScheduleToExcel,
  exportScheduleToPDF,
  isByeMatch,
  isTeamBasedSchedule,
} from "../../../utils/sportsExportUtils";
import {
  ScheduleExportModal,
  detectSportName,
  extractDateTime,
  extractFlatDetails,
  extractTeamNames,
  getMatchStage,
  prepareExportableMatches,
  type TournamentStageKey,
} from "../sports/admin/ScheduleExportModal";
import { FixturesListView } from "./FixturesListView";
import { FixturesTableView, type FixtureTableRow } from "./FixturesTableView";
import { PlayoffBracketView } from "./PlayoffBracketView";
import {
  buildPlayoffDraftFromSavedMatches,
  isPlaceholderBracketSlot,
  sanitizePlayoffMatches,
  type PlayoffMatchDraft,
} from "./playoffSchedule";
import { attachContactNumbers } from "./scheduleContacts";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";

type DrawerTab = "schedule" | "bracket" | "table" | "players_rules";

export interface ConfigDetailDrawerProps {
  config: ConfigInfo;
  events: EventInfo[];
  venues: Venue[];
  matches: any[];
  players: EventRegistration[];
  loading: boolean;
  error: string;
  showByesInBracket: boolean;
  onToggleShowByes: (nextVal: boolean) => void;
  onClose: () => void;
  onEditConfig: (config: ConfigInfo) => void;
  onEditSchedule: (config: ConfigInfo) => void;
  onDownloadContacts: (config: ConfigInfo, format: "pdf" | "csv" | "excel") => void;
  contactDownloading: boolean;
  formatType: (type: string) => string;
  getConfigCategory: (config: ConfigInfo) => string;
  onToast: (msg: string, type?: "success" | "error" | "info") => void;
}

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  LIVE: "bg-rose-50 text-rose-700 border-rose-200",
  COMPLETED: "bg-sky-50 text-sky-700 border-sky-200",
};

export function ConfigDetailDrawer({
  config,
  events,
  venues,
  matches,
  players,
  loading,
  error,
  showByesInBracket,
  onToggleShowByes,
  onClose,
  onEditConfig,
  onEditSchedule,
  onDownloadContacts,
  contactDownloading,
  formatType,
  getConfigCategory,
  onToast,
}: ConfigDetailDrawerProps) {
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("schedule");
  const [bracketSubView, setBracketSubView] = useState<"tree" | "list">("tree");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showStageExportModal, setShowStageExportModal] = useState(false);
  const [playerSearch, setPlayerSearch] = useState("");

  const event = events.find((item) => item.id === config.eventId);
  const venue = venues.find((item) => item.id === config.venueId);
  const resolvedSport =
    config.sportName ||
    event?.sportName ||
    detectSportName(config.tournamentName) ||
    detectSportName(config.eventName) ||
    "Tournament";
  const SportIcon = getSportIcon(resolvedSport);
  const sportColor = getSportColor(resolvedSport);
  const category = getConfigCategory(config);
  const statusUpper = (config.status || "DRAFT").toUpperCase();
  const statusCls = STATUS_BADGE[statusUpper] || "bg-sky-50 text-sky-700 border-sky-200";
  const isTeamEventTournament = isTeamBasedSchedule(
    matches,
    config.tournamentName || event?.name || config.eventName,
    isTeamSport(resolvedSport)
  );

  const dateLabel = (value?: string) =>
    value
      ? new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : "Not set";

  const handleExport = (formatTypeArg: "csv" | "excel" | "pdf", stageFilter: TournamentStageKey = "ALL") => {
    if (matches.length === 0) return;
    const exportData = prepareExportableMatches(matches, stageFilter, resolvedSport);
    if (exportData.length === 0) {
      onToast(`No matches found for stage: ${stageFilter}`, "error");
      return;
    }
    const stageSuffix =
      stageFilter === "ALL"
        ? "Full_Schedule"
        : stageFilter === "GROUP"
          ? "Group_Stage"
          : stageFilter === "ROUND_OF_64"
            ? "Round_of_64"
            : stageFilter === "ROUND_OF_32"
              ? "Round_of_32"
              : stageFilter === "ROUND_OF_16"
                ? "Round_of_16"
                : stageFilter === "QUARTER_FINAL"
                  ? "Quarter_Finals"
                  : stageFilter === "SEMI_FINAL"
                    ? "Semi_Finals"
                    : stageFilter === "FINAL"
                      ? "Finals"
                      : stageFilter;
    const title = `${config.tournamentName || "Tournament"}_${stageSuffix}`;
    if (formatTypeArg === "csv") exportScheduleToCSV(exportData, title, isTeamEventTournament);
    else if (formatTypeArg === "excel") exportScheduleToExcel(exportData, title, isTeamEventTournament);
    else
      exportScheduleToPDF(
        exportData,
        `${config.tournamentName || "Tournament Schedule"} - ${stageSuffix.replace(/_/g, " ")}`,
        "Community Sports",
        isTeamEventTournament
      );
    const playable = exportData.filter((m) => !m.isBye).length;
    const byes = exportData.filter((m) => m.isBye).length;
    onToast(
      `Exported ${playable} ${stageSuffix.replace(/_/g, " ")} match${playable !== 1 ? "es" : ""}${
        byes > 0 ? ` (+${byes} byes)` : ""
      } as ${formatTypeArg.toUpperCase()}`
    );
  };

  // Stage counts
  const stageCounts: Record<TournamentStageKey, number> = {
    ALL: 0,
    GROUP: 0,
    ROUND_OF_64: 0,
    ROUND_OF_32: 0,
    ROUND_OF_16: 0,
    QUARTER_FINAL: 0,
    SEMI_FINAL: 0,
    FINAL: 0,
    THIRD_PLACE: 0,
  };
  const stageByeCounts: Record<TournamentStageKey, number> = { ...stageCounts };
  matches.forEach((m) => {
    const s = getMatchStage(m);
    stageCounts[s] = (stageCounts[s] || 0) + 1;
    stageCounts.ALL++;
    if (isByeMatch(m)) {
      stageByeCounts[s] = (stageByeCounts[s] || 0) + 1;
      stageByeCounts.ALL++;
    }
  });

  const availableStages: { key: TournamentStageKey; label: string; count: number; byes: number }[] = [
    { key: "ALL", label: "Full Tournament", count: stageCounts.ALL, byes: stageByeCounts.ALL },
    ...(stageCounts.GROUP > 0 ? [{ key: "GROUP" as const, label: "Group Stage", count: stageCounts.GROUP, byes: stageByeCounts.GROUP }] : []),
    ...(stageCounts.ROUND_OF_64 > 0 ? [{ key: "ROUND_OF_64" as const, label: "Round of 64", count: stageCounts.ROUND_OF_64, byes: stageByeCounts.ROUND_OF_64 }] : []),
    ...(stageCounts.ROUND_OF_32 > 0 ? [{ key: "ROUND_OF_32" as const, label: "Round of 32", count: stageCounts.ROUND_OF_32, byes: stageByeCounts.ROUND_OF_32 }] : []),
    ...(stageCounts.ROUND_OF_16 > 0 ? [{ key: "ROUND_OF_16" as const, label: "Round of 16", count: stageCounts.ROUND_OF_16, byes: stageByeCounts.ROUND_OF_16 }] : []),
    ...(stageCounts.QUARTER_FINAL > 0 ? [{ key: "QUARTER_FINAL" as const, label: "Quarter-Finals", count: stageCounts.QUARTER_FINAL, byes: stageByeCounts.QUARTER_FINAL }] : []),
    ...(stageCounts.SEMI_FINAL > 0 ? [{ key: "SEMI_FINAL" as const, label: "Semi-Finals", count: stageCounts.SEMI_FINAL, byes: stageByeCounts.SEMI_FINAL }] : []),
    ...(stageCounts.FINAL > 0 || stageCounts.THIRD_PLACE > 0
      ? [{ key: "FINAL" as const, label: "Finals & 3rd Place", count: stageCounts.FINAL + stageCounts.THIRD_PLACE, byes: stageByeCounts.FINAL + stageByeCounts.THIRD_PLACE }]
      : []),
  ];

  // Prepare rows
  const maxSavedMatchNumber = matches.reduce((max, match) => {
    const number = Number(match.matchNumber);
    return Number.isFinite(number) && number > max ? number : max;
  }, 0);
  let nextFallbackMatchNumber = maxSavedMatchNumber;
  const fixturesTableRows: FixtureTableRow[] = matches
    .map((m, idx) => {
      const { team1, team2 } = extractTeamNames(m);
      const { team1Flat, team2Flat } = extractFlatDetails(m);
      const { date, time } = extractDateTime(m);
      const savedMatchNumber = Number(m.matchNumber);
      const matchNumber = Number.isFinite(savedMatchNumber) && savedMatchNumber > 0 ? savedMatchNumber : ++nextFallbackMatchNumber;
      const stageKey = getMatchStage(m);
      const isPlayoff = stageKey !== "GROUP";
      const stageLabel =
        stageKey === "GROUP"
          ? m.groupName || m.roundName || "Group Stage"
          : stageKey === "QUARTER_FINAL"
            ? "Quarter-Finals"
            : stageKey === "SEMI_FINAL"
              ? "Semi-Finals"
              : stageKey === "FINAL"
                ? "Final"
                : stageKey === "THIRD_PLACE"
                  ? "3rd Place"
                  : stageKey === "ROUND_OF_64"
                    ? "Round of 64"
                    : stageKey === "ROUND_OF_32"
                      ? "Round of 32"
                      : stageKey === "ROUND_OF_16"
                        ? "Round of 16"
                        : m.roundName || `Round ${m.roundNumber || 1}`;
      return {
        id: String(m.matchId || m.id || idx),
        key: `fixture-${m.matchId || m.id || idx}`,
        matchNumber,
        stage: stageLabel,
        isPlayoff,
        date: date || (m.scheduledAt ? String(m.scheduledAt).split("T")[0] : m.matchDate || ""),
        time: time || "",
        duration: m.duration || 30,
        venueId: m.venueId || null,
        courtId: m.courtId || null,
        venueName: m.venueName || venue?.name || "Main Arena",
        courtName: m.courtName || "",
        home: { id: `p1-${idx}`, name: team1, flatNumber: team1Flat !== "—" ? team1Flat : undefined },
        away: { id: `p2-${idx}`, name: team2, flatNumber: team2Flat !== "—" ? team2Flat : undefined },
        conflicts: [],
        rawMatch: m,
      };
    })
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const playoffMatchesForBracket: PlayoffMatchDraft[] = buildPlayoffDraftFromSavedMatches(matches, config);
  const displayPlayoffMatchesForBracket = playoffMatchesForBracket.filter((match) => !isPlaceholderBracketSlot(match));
  const normalizedPlayoffMatches = sanitizePlayoffMatches(playoffMatchesForBracket, true);
  const normalizedPlayoffById = new Map(normalizedPlayoffMatches.map((match) => [String(match.id), match]));
  const rawDisplayFixturesTableRows = fixturesTableRows.flatMap((row) => {
    if (!row.isPlayoff) return [row];
    const normalizedMatch = normalizedPlayoffById.get(String(row.id));
    if (!normalizedMatch || isPlaceholderBracketSlot(normalizedMatch)) return [];
    return [
      {
        ...row,
        home: { ...row.home, name: normalizedMatch.home.name, flatNumber: normalizedMatch.home.flatNumber || row.home.flatNumber },
        away: { ...row.away, name: normalizedMatch.away.name, flatNumber: normalizedMatch.away.flatNumber || row.away.flatNumber },
        rawMatch: normalizedMatch,
      },
    ];
  });
  const displayFixturesTableRows = rawDisplayFixturesTableRows.map((row, rIdx) => ({ ...row, matchNumber: rIdx + 1 }));

  const bracketRoundsForDisplay = displayPlayoffMatchesForBracket.filter((m) => m.round !== "THIRD_PLACE");
  const earliestPlayoffRound = bracketRoundsForDisplay.length > 0 ? Math.min(...bracketRoundsForDisplay.map((m) => m.roundIndex)) : 0;
  const firstRoundMatchesCount = bracketRoundsForDisplay.filter((m) => m.roundIndex === earliestPlayoffRound).length;
  let drawPower = 1;
  while (drawPower < firstRoundMatchesCount * 2) drawPower <<= 1;
  const totalDrawCount = drawPower >= 2 ? drawPower : config.totalTeams || undefined;

  const handleExportBracketPDF = () => {
    const matchesToExport = showByesInBracket ? displayPlayoffMatchesForBracket : sanitizePlayoffMatches(displayPlayoffMatchesForBracket, false);
    if (matchesToExport.length === 0) {
      onToast("No bracket matches available to download", "error");
      return;
    }
    exportBracketToPDF(
      matchesToExport as any,
      `${config.tournamentName || "Tournament"} Knockout Draw`,
      "Mana Community Sports",
      resolvedSport
    );
    onToast("Exported tournament bracket draw as PDF", "success");
  };

  const filteredPlayers = players.filter((player) => {
    if (!playerSearch.trim()) return true;
    const q = playerSearch.trim().toLowerCase();
    const name = (player.playerName || player.user?.fullName || "").toLowerCase();
    const flat = (player.flatNumber || "").toLowerCase();
    const cat = (player.category?.name || "").toLowerCase();
    return name.includes(q) || flat.includes(q) || cat.includes(q);
  });

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-[2px] transition-opacity"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-details-title"
          className={`flex h-dvh flex-col bg-white shadow-2xl transition-all duration-200 ${
            isFullscreen ? "w-screen" : "w-full max-w-full sm:max-w-2xl lg:max-w-3xl xl:max-w-4xl border-l border-slate-200"
          }`}
        >
          {/* Drawer Header */}
          <header className="shrink-0 border-b border-slate-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 px-4 py-3.5 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs"
                  style={{ backgroundColor: sportColor.bg, borderColor: `${sportColor.color}30`, color: sportColor.color }}
                >
                  <SportIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {resolvedSport}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="truncate text-[11px] font-medium text-slate-500">
                      {event?.name || config.eventName || "Tournament Schedule"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <h2 id="schedule-details-title" className="truncate text-base font-extrabold text-slate-900 sm:text-lg">
                      {config.tournamentName}
                    </h2>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusCls}`}>
                      {statusUpper}
                    </span>
                    {category && (
                      <span className="rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        {category}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditConfig(config);
                  }}
                  title="Edit configuration settings"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Edit Config</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditSchedule(config);
                  }}
                  aria-label="Edit complete schedule"
                  title="Open Setup Schedule with this configuration"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">Edit Schedule</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  aria-label={isFullscreen ? "Exit full screen schedule" : "View schedule full screen"}
                  title={isFullscreen ? "Exit full screen" : "Expand to full screen"}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-700 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close schedule details"
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Compact 4-Metric Strip */}
            {!isFullscreen && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Format</div>
                  <div className="mt-0.5 truncate text-xs font-bold text-slate-800">{formatType(config.tournamentType)}</div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Players / Teams</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Users className="h-3.5 w-3.5 text-indigo-500" />
                    <span>{players.length} reg · {config.totalTeams || "—"} slots</span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Matches</div>
                  <div className="mt-0.5 text-xs font-bold text-indigo-700">{matches.length} fixtures</div>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dates &amp; Venue</div>
                  <div className="mt-0.5 truncate text-xs font-semibold text-slate-700" title={`${dateLabel(config.startDate)} – ${dateLabel(config.endDate)} · ${venue?.name || "TBD"}`}>
                    {dateLabel(config.startDate)}{venue?.name ? ` · ${venue.name}` : ""}
                  </div>
                </div>
              </div>
            )}

            {/* Sub-Navigation Tabs + Export Toolbar */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 overflow-x-auto">
                {[
                  { id: "schedule" as DrawerTab, label: "Match Schedule", icon: Calendar, count: displayFixturesTableRows.length },
                  { id: "bracket" as DrawerTab, label: "Bracket", icon: LayoutGrid, count: displayPlayoffMatchesForBracket.length },
                  { id: "table" as DrawerTab, label: "Table", icon: List, count: matches.length },
                  { id: "players_rules" as DrawerTab, label: "Players & Rules", icon: Settings2, count: players.length },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = drawerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDrawerTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                        active ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${active ? "text-indigo-600" : "text-slate-400"}`} />
                      <span>{tab.label}</span>
                      <span className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${active ? "bg-indigo-50 text-indigo-700" : "bg-slate-200/70 text-slate-600"}`}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Export & Contacts Actions */}
              <div className="flex items-center gap-1.5">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      disabled={contactDownloading}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 cursor-pointer disabled:opacity-50"
                    >
                      {contactDownloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      <span>Contacts</span>
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-[10rem] border-slate-200 bg-white">
                    <DropdownMenuItem onSelect={() => onDownloadContacts(config, "pdf")} className="cursor-pointer text-xs font-semibold text-slate-700">
                      <Printer className="h-3.5 w-3.5" /> PDF with Contacts
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onDownloadContacts(config, "csv")} className="cursor-pointer text-xs font-semibold text-slate-700">
                      <FileText className="h-3.5 w-3.5" /> CSV with Contacts
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onDownloadContacts(config, "excel")} className="cursor-pointer text-xs font-semibold text-slate-700">
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Excel with Contacts
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="relative">
                  <button
                    type="button"
                    disabled={matches.length === 0}
                    onClick={() => setShowExportMenu((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Export</span>
                    <ChevronDown className="h-3 w-3" />
                  </button>

                  {showExportMenu && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                      <div className="absolute right-0 top-full mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-2xl z-50 flex flex-col gap-1.5 max-h-[420px] overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setShowExportMenu(false);
                            setShowStageExportModal(true);
                          }}
                          className="w-full flex items-center gap-2.5 p-2.5 text-xs text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100/90 rounded-lg transition-colors cursor-pointer text-left font-medium border border-indigo-200/80"
                        >
                          <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
                          <div className="flex flex-col">
                            <span className="font-bold text-indigo-900">Stage Export Center</span>
                            <span className="text-[10px] text-indigo-600">Select stages, format &amp; preview</span>
                          </div>
                        </button>

                        {playoffMatchesForBracket.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowExportMenu(false);
                              handleExportBracketPDF();
                            }}
                            className="w-full flex items-center gap-2.5 p-2.5 text-xs text-purple-700 bg-purple-50/80 hover:bg-purple-100/90 rounded-lg transition-colors cursor-pointer text-left font-medium border border-purple-200/80"
                          >
                            <Download className="h-4 w-4 text-purple-600 shrink-0" />
                            <div className="flex flex-col">
                              <span className="font-bold text-purple-900">Download Bracket Draw (PDF)</span>
                              <span className="text-[10px] text-purple-600">Printable multi-round tree diagram</span>
                            </div>
                          </button>
                        )}

                        <div className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-t border-slate-100">
                          Stage-wise Downloads
                        </div>
                        {availableStages.map((stage) => (
                          <div key={stage.key} className="p-2 rounded-lg bg-slate-50 border border-slate-100 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800">{stage.label}</span>
                              <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                                {stage.count - stage.byes} matches
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              {(["csv", "excel", "pdf"] as const).map((fmt) => (
                                <button
                                  key={fmt}
                                  type="button"
                                  onClick={() => {
                                    setShowExportMenu(false);
                                    handleExport(fmt, stage.key);
                                  }}
                                  className="flex items-center justify-center gap-1 py-1 px-1.5 text-[11px] font-semibold text-slate-700 bg-white hover:bg-indigo-50 border border-slate-200 rounded transition-colors cursor-pointer uppercase"
                                >
                                  {fmt}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Drawer Body */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/50 p-4 sm:p-6 space-y-4">
            {loading ? (
              <div className="flex min-h-56 items-center justify-center gap-2 text-sm font-medium text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                Loading tournament schedule &amp; players…
              </div>
            ) : (
              <>
                {error && (
                  <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                    {error}
                  </div>
                )}

                {drawerTab === "schedule" && (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                    {displayFixturesTableRows.length === 0 ? (
                      <div className="py-12 text-center">
                        <Calendar className="mx-auto h-9 w-9 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-slate-700">No saved matches yet</p>
                        <p className="mt-1 text-xs text-slate-500">Use Edit Schedule to generate and save fixtures for this configuration.</p>
                      </div>
                    ) : (
                      <FixturesListView
                        fixtures={displayFixturesTableRows}
                        onEditMatch={() => {}}
                        sportName={resolvedSport}
                        isTeamEvent={isTeamEventTournament}
                        compactColumns={!isFullscreen}
                      />
                    )}
                  </div>
                )}

                {drawerTab === "bracket" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                      <span className="text-xs font-bold text-slate-700">
                        Knockout Draw ({displayPlayoffMatchesForBracket.length} matches)
                      </span>
                      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() => setBracketSubView("tree")}
                          className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            bracketSubView === "tree" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"
                          }`}
                        >
                          Visual Tree
                        </button>
                        <button
                          type="button"
                          onClick={() => setBracketSubView("list")}
                          className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer ${
                            bracketSubView === "list" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-600"
                          }`}
                        >
                          Bracket List
                        </button>
                      </div>
                    </div>

                    {displayPlayoffMatchesForBracket.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
                        <Trophy className="mx-auto h-8 w-8 text-slate-300" />
                        <p className="mt-2 text-sm font-bold text-slate-700">No knockout bracket matches</p>
                        <p className="mt-1 text-xs text-slate-500">This configuration currently has no playoff/knockout draw.</p>
                      </div>
                    ) : bracketSubView === "tree" ? (
                      <div className="rounded-2xl border border-slate-200 bg-white p-3">
                        <PlayoffBracketView
                          matches={
                            showByesInBracket
                              ? displayPlayoffMatchesForBracket
                              : sanitizePlayoffMatches(displayPlayoffMatchesForBracket, false)
                          }
                          onEditMatch={() => {}}
                          onDownloadBracket={handleExportBracketPDF}
                          resolveVenueName={(id) => venues.find((x) => x.id === id)?.name || venue?.name || ""}
                          resolveCourtName={(courtId) => {
                            if (!courtId) return "";
                            return matches.find((x) => String(x.courtId) === String(courtId))?.courtName || "";
                          }}
                          showByes={showByesInBracket}
                          onToggleShowByes={() => {
                            const nextVal = !showByesInBracket;
                            onToggleShowByes(nextVal);
                            onToast(
                              nextVal ? `Showing full ${totalDrawCount || ""} draw with BYEs` : "Hiding BYEs (compact bracket)",
                              "info"
                            );
                          }}
                          totalDrawCount={totalDrawCount}
                        />
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-white p-3">
                        <FixturesListView
                          fixtures={displayFixturesTableRows.filter((f) => f.isPlayoff)}
                          onEditMatch={() => {}}
                          sportName={resolvedSport}
                          isTeamEvent={isTeamEventTournament}
                          compactColumns={!isFullscreen}
                        />
                      </div>
                    )}
                  </div>
                )}

                {drawerTab === "table" && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <FixturesTableView
                      fixtures={displayFixturesTableRows}
                      onEditMatch={() => {}}
                      onExportCSV={() => handleExport("csv", "ALL")}
                      onExportExcel={() => handleExport("excel", "ALL")}
                      onExportPDF={() => handleExport("pdf", "ALL")}
                      sportName={resolvedSport}
                      isTeamEvent={isTeamEventTournament}
                    />
                  </div>
                )}

                {drawerTab === "players_rules" && (
                  <div className="space-y-4">
                    {/* Match & Scoring Settings */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                      <h3 className="m-0 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Match &amp; Schedule Rules
                      </h3>
                      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 text-xs">
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Match Duration</span>
                          <p className="m-0 mt-1.5 flex items-center gap-1.5 font-bold text-slate-800">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span>{config.matchDurationMinutes ? `${config.matchDurationMinutes} min` : "Not set"}</span>
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Break Between</span>
                          <p className="m-0 mt-1.5 font-bold text-slate-800">
                            {config.breakBetweenMatchesMinutes != null ? `${config.breakBetweenMatchesMinutes} min` : "Not set"}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Venue</span>
                          <p className="m-0 mt-1.5 flex items-center gap-1.5 font-bold text-slate-800 min-w-0">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            <span className="truncate">{venue?.name || "Not set"}</span>
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Groups / Advancing</span>
                          <p className="m-0 mt-1.5 font-bold text-slate-800">
                            {config.numberOfGroups ?? "—"} groups · {config.teamsAdvancingPerGroup ?? "—"} adv.
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Swiss Rounds</span>
                          <p className="m-0 mt-1.5 font-bold text-slate-800">{config.swissRounds ?? "—"}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Points (W / D / L)</span>
                          <p className="m-0 mt-1.5 font-bold text-slate-800">
                            {config.pointsForWin ?? 2} / {config.pointsForDraw ?? 1} / {config.pointsForLoss ?? 0}
                          </p>
                        </div>
                      </div>
                    </section>

                    {/* Registered Players */}
                    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                        <h3 className="m-0 inline-flex items-center gap-2 text-xs font-extrabold text-slate-800">
                          <Users className="h-4 w-4 text-indigo-600" />
                          Registered Players ({players.length})
                        </h3>
                        {players.length > 0 && (
                          <input
                            type="search"
                            value={playerSearch}
                            onChange={(e) => setPlayerSearch(e.target.value)}
                            placeholder="Filter player or flat…"
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-indigo-500"
                          />
                        )}
                      </div>
                      {filteredPlayers.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          {players.length === 0 ? "No confirmed player registrations for this event yet." : "No players match your search."}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 sm:gap-1 sm:p-2 max-h-96 overflow-y-auto">
                          {filteredPlayers.map((player) => {
                            const partnerInfo = getPartnerDetails(player, players, event);
                            return (
                              <div
                                key={player.id}
                                className="flex min-w-0 items-start justify-between gap-3 px-3 py-2 sm:rounded-lg hover:bg-slate-50 transition-colors text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="m-0 truncate font-bold text-slate-800">
                                    {player.playerName || player.user?.fullName || "Player"}
                                  </p>
                                  {partnerInfo.isDoublesEvent && partnerInfo.hasPartner && (
                                    <p className="m-0 mt-0.5 truncate text-[11px] font-semibold text-indigo-700">
                                      + {partnerInfo.name} {partnerInfo.relation ? `(${partnerInfo.relation})` : ""}
                                    </p>
                                  )}
                                  <p className="m-0 mt-0.5 truncate text-[10px] text-slate-500">
                                    {[player.category?.name, player.flatNumber].filter(Boolean).join(" · ") || player.status}
                                  </p>
                                </div>
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-700">
                                  {player.status}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Drawer Footer */}
          <footer className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            <span className="text-xs font-medium text-slate-400">Config #{config.id} · {dateLabel(config.startDate)} – {dateLabel(config.endDate)}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditSchedule(config);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5" />
                Edit Complete Schedule
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </footer>
        </section>
      </div>

      {showStageExportModal && (
        <ScheduleExportModal
          isOpen={showStageExportModal}
          onClose={() => setShowStageExportModal(false)}
          tournamentName={config.tournamentName || "Tournament"}
          matches={attachContactNumbers(matches, players, event)}
          defaultStage="ALL"
          sportName={resolvedSport}
          isTeamEvent={isTeamEventTournament}
        />
      )}
    </>
  );
}
