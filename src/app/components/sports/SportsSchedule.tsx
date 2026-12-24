import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { safeStorage } from "../../../utils/storage";
import { useParams, Link, useSearchParams } from "react-router";
import { Loader2, MapPin, Clock, Filter, ChevronRight, ShieldAlert, CalendarIcon, Calendar, Plus, Trash2, X, Search, Trophy, Play, Check, Activity, ChevronDown, AlertCircle, Radio, Users, Sliders, Info, Zap, Layers, CheckCircle2, Pencil, ArrowLeftRight, ClipboardList } from "lucide-react";
import { BasketballIcon, getSportIcon, getSportColor } from "./utils/sportsConstants";
import { format, parseISO } from "date-fns";
import { sportsService } from "../../../services/sports/sportsService";
import { apiClient } from "../../../services/common/apiClient";
import { sportsScheduleService } from "../../../services/sports/sportsScheduleService";
import { venueService } from "../../../services/bookings/venueService";
import { useAuth } from "../../../contexts/AuthContext";
import type { SportsEvent, Venue, SportMeta } from "../../../types/api";
import { CREATE_EDIT_SPORTS_MAIN } from "../../../constants/permissions";
import { showSuccess, showWarning, showError, showInfo } from "../../../utils/ToastUtils";
import { confirmAction } from "../../../utils/AlertUtils";
import { TIME_OPTIONS } from "../../../constants/timeOptions";
import { extractAssignableTeams, formatAssignableTeamLabel, formatFlatLabel, isByeMatch, isExplicitTime, isPlaceholderOrTbd, propagateByeAdvancements, type AssignableTeamOption } from "../../../utils/sportsValidationUtils";
import { BulkPaperScorecardModal } from "./BulkPaperScorecardModal";
import { DatePicker } from "../ui/date-picker";
import { TimePicker } from "../ui/time-picker";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";

const toast = {
  success: (msg: string) => showSuccess(msg),
  warning: (msg: string) => showWarning(msg),
  error: (msg: string) => showError(msg),
  info: (msg: string) => showInfo(msg),
};

import { TournamentScheduler } from "../scheduler/TournamentScheduler";
import { SetupSchedule } from "../scheduler/SetupSchedule";
import { ManualScheduler } from "../scheduler/ManualScheduler";
import { ScheduleAdminTab } from "./admin/ScheduleAdminTab";
import { tournamentService, type ConfigInfo, type EventInfo, type FeedLiveMatch, type ScoringConfig, type TossDecision, type TournamentDropdownItem } from "../../../services/sports/tournamentService";
import { MatchDetailView } from "./MatchDetailView";
import { LiveMatchView } from "./LiveMatchView";
import { LiveScoringPanel } from "./LiveScoringPanel";
import { GenericMatchDetailView } from "./GenericMatchDetailView";
import { GenericLiveMatchView } from "./GenericLiveMatchView";
import { GenericLiveScoringPanel, isIndividualSport } from "./GenericLiveScoringPanel";
import { isCricketSport, getSportType, isTimeSport } from "./utils/sportScoringConstants";
import {
  buildSetEntries,
  formatSetRulesSummary,
  isSetBasedSportName,
  normalizeSportCode,
  resolveEffectiveSetConfig,
  validateAndSummarizeSetScores,
  type EffectiveSetConfig,
  type SetScoreEntry,
} from "./utils/setScoringHelpers";
import { Leaderboard } from "./Leaderboard";
import { GenericLeaderboard } from "./GenericLeaderboard";
import { RaceScoringPanel } from "./RaceScoringPanel";
import { RaceResultsView } from "./RaceResultsView";
import { TournamentSponsorBanner, DEFAULT_TOURNAMENT_SPONSORS } from "./sponsors";
import { TeamLogoBadge, TeamsHubShowcase } from "./teams";
import { TournamentStageManager } from "./admin/TournamentStageManager";
import { SchedulePublicationManager } from "./admin/SchedulePublicationManager";
import { ScheduleVersionHistory } from "./admin/ScheduleVersionHistory";
import { TournamentEventSelector } from "./admin/TournamentEventSelector";
import { TournamentOperationsHub } from "./admin/TournamentOperationsHub";
import { MatchScoringRulesModal } from "./MatchScoringRulesModal";
import { MatchScoringSetupModal } from "./MatchScoringSetupModal";
import type { HouseRulesConfig } from "./utils/cricketUtils";
import { parseCricketScoreSummary } from "./scoring/CricketScoringTypes";
import { clearSetupDraft, hasCricketLiveOrTossProgress } from "./utils/cricketResume";
import { EmergencyScoreModal } from "./EmergencyScoreModal";
import { StageProgressionBar } from "./StageProgressionBar";
import {
  computeStageProgression,
  formatRoundStageLabel,
  getMatchStage,
  getStageMeta,
  STAGE_ORDER,
  type TournamentStageKey,
} from "../../../utils/sportsStageUtils";
import {
  buildCascadingScheduleData,
  enrichSportsEvents,
  formatScheduleFilterLabel,
  getEventFormatValues,
  getEventGenderValue,
  getScheduleTabSlug,
  normalizeScheduleFilterValue,
  parseScheduleTabParam,
  SCHEDULE_TABS,
  type ScheduleTab,
  type EnrichedSportsEvent,
} from "../../../utils/sportsScheduleFilterUtils";
import { ScheduleCascadingFilterBar, SearchableSchedulePicker } from "./ScheduleCascadingFilterBar";

const TABS = SCHEDULE_TABS;
type Tab = ScheduleTab;

interface ManualCricketBattingRow {
  playerId: string;
  runsScored: string;
  ballsFaced: string;
  fours: string;
  sixes: string;
  dismissalType: string;
  dismissedByPlayerId: string;
  fielderPlayerId: string;
}

interface ManualCricketBowlingRow {
  playerId: string;
  oversBowled: string;
  maidens: string;
  runsConceded: string;
  wicketsTaken: string;
  dotBalls: string;
  wides: string;
  noBalls: string;
}

interface ManualCricketInnings {
  runs: string;
  wickets: string;
  overs: string;
  byes: string;
  legByes: string;
  wides: string;
  noBalls: string;
  penalty: string;
  fallOfWickets: string;
  batting: ManualCricketBattingRow[];
  bowling: ManualCricketBowlingRow[];
}

const emptyCricketInnings = (): ManualCricketInnings => ({
  runs: "", wickets: "", overs: "", byes: "", legByes: "", wides: "", noBalls: "", penalty: "",
  fallOfWickets: "", batting: [], bowling: [],
});




const safeFormatDate = (dateStr: string, formatStr: string) => {
  try {
    const parsed = parseISO(dateStr);
    if (isNaN(parsed.getTime())) {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return format(d, formatStr);
      }
      return dateStr;
    }
    return format(parsed, formatStr);
  } catch (err) {
    return dateStr;
  }
};

// ─── Schedule Helper Utilities ────────────────────────────────────────────────

export function formatRecentResultScore(value: string | null | undefined): string {
  const score = String(value ?? "").trim();
  return !score || /^(nan|undefined|null)$/i.test(score) ? "—" : score;
}

export function compareFixtureWinner(fixture: {
  score1?: string | null;
  score2?: string | null;
  winnerTeamId?: number | null;
  teamAId?: number | null;
  teamBId?: number | null;
  winnerName?: string | null;
  team1?: string | null;
  team2?: string | null;
}): "A" | "B" | null {
  if (fixture.winnerTeamId != null && fixture.teamAId != null && String(fixture.winnerTeamId) === String(fixture.teamAId)) {
    return "A";
  }
  if (fixture.winnerTeamId != null && fixture.teamBId != null && String(fixture.winnerTeamId) === String(fixture.teamBId)) {
    return "B";
  }
  if (fixture.winnerName && fixture.team1 && fixture.winnerName.trim() === fixture.team1.trim()) {
    return "A";
  }
  if (fixture.winnerName && fixture.team2 && fixture.winnerName.trim() === fixture.team2.trim()) {
    return "B";
  }
  const s1 = formatRecentResultScore(fixture.score1);
  const s2 = formatRecentResultScore(fixture.score2);
  const parseNum = (s: string) => (/^\d+(?:\.\d+)?(?:\/\d+)?$/.test(s) ? Number(s.split("/")[0]) : null);
  const n1 = parseNum(s1);
  const n2 = parseNum(s2);
  if (n1 != null && n2 != null && n1 !== n2) {
    return n1 > n2 ? "A" : "B";
  }
  return null;
}

export function findFixturesForMyEvent(
  entry: { name?: string; sport?: string; playerName?: string; partnerName?: string },
  fixtures: any[]
): any[] {
  if (!fixtures || fixtures.length === 0) return [];
  const entryName = String(entry.name || "").trim().toLowerCase();
  const entrySport = String(entry.sport || "").trim().toLowerCase();
  const player = String(entry.playerName || "").trim().toLowerCase();
  const partner = String(entry.partnerName || "").trim().toLowerCase();

  return fixtures.filter((f) => {
    const fEvent = String(f.eventName || f.name || "").toLowerCase();
    const fSport = String(f.sport || "").toLowerCase();
    const t1 = String(f.team1 || "").toLowerCase();
    const t2 = String(f.team2 || "").toLowerCase();

    const matchesPlayer =
      (player && (t1.includes(player) || t2.includes(player))) ||
      (partner && (t1.includes(partner) || t2.includes(partner)));
    const matchesEvent =
      entryName &&
      (fEvent === entryName || fEvent.includes(entryName) || entryName.includes(String(f.eventName || "").toLowerCase()));
    const matchesSport = !entrySport || fSport.includes(entrySport) || entrySport.includes(fSport);

    if (matchesPlayer && matchesSport) return true;
    if (matchesEvent && matchesSport) return true;
    return false;
  });
}

// ─── Timeline item ────────────────────────────────────────────────────────────

interface ScheduleEntry {
  id: number;
  registrationId?: number;
  date: string;
  endDate: string;
  time: string;
  sport: string;
  name: string;
  venue: string;
  venueCity: string;
  category: string;
  status: string;
  statusColor: string;
  playerName?: string;
  partnerName?: string;
  partnerStatus?: string;
  isDoubles?: boolean;
  flatNumber?: string;
  partnerFlat?: string;
}


function MyMatchCard({
  item,
  linkedFixtures = [],
  onInspectFixture,
}: {
  item: ScheduleEntry;
  linkedFixtures?: any[];
  onInspectFixture?: (fixture: any) => void;
}) {
  const SportIcon = getSportIcon(item.sport);
  const sportColors = getSportColor(item.sport);
  const statusLabel = item.status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase()) || "Registered";
  const statusTone = item.statusColor === "#10b981"
    ? "bg-emerald-50 text-emerald-700 ring-emerald-600/15"
    : item.statusColor === "#6366f1"
      ? "bg-indigo-50 text-indigo-700 ring-indigo-600/15"
      : "bg-amber-50 text-amber-700 ring-amber-600/15";

  const prioritizedFixture =
    linkedFixtures.find((f) => f.status === "LIVE") ||
    linkedFixtures.find((f) => f.status === "SCHEDULED") ||
    linkedFixtures[0] ||
    null;

  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border" style={{ backgroundColor: sportColors.bg, borderColor: `${sportColors.color}25`, color: sportColors.color }}>
            <SportIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: sportColors.color }}>{item.sport}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${statusTone}`}>{statusLabel}</span>
              {item.isDoubles && (
                <span className="rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/15 px-2 py-0.5 text-[10px] font-bold uppercase">Doubles</span>
              )}
              {prioritizedFixture && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  prioritizedFixture.status === "LIVE"
                    ? "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200 animate-pulse"
                    : prioritizedFixture.status === "COMPLETED"
                      ? "bg-slate-100 text-slate-700"
                      : "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200"
                }`}>
                  {prioritizedFixture.status === "LIVE" ? "Match Live" : `${linkedFixtures.length} Fixture${linkedFixtures.length === 1 ? "" : "s"}`}
                </span>
              )}
            </div>
            <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">{item.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{item.category}</p>
            {item.playerName && item.playerName !== item.name && (
              <p className="mt-1 text-xs text-slate-700">
                Player: <span className="font-bold text-slate-900">{item.playerName}</span>
              </p>
            )}
            {item.partnerName && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-indigo-900 bg-indigo-50/70 border border-indigo-100 rounded-lg px-2.5 py-1 w-fit">
                <Users className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Partner: <strong className="font-semibold">{item.partnerName}</strong></span>
                {item.partnerStatus && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                    ["CONFIRMED", "ACCEPTED"].includes(item.partnerStatus.toUpperCase()) ? "bg-emerald-100 text-emerald-800" :
                    ["DECLINED", "REJECTED"].includes(item.partnerStatus.toUpperCase()) ? "bg-rose-100 text-rose-800" :
                    "bg-amber-100 text-amber-800"
                  }`}>
                    {item.partnerStatus.toUpperCase() === "CONFIRMED" ? "Confirmed" : item.partnerStatus}
                  </span>
                )}
              </div>
            )}
            {prioritizedFixture && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 truncate">
                    {prioritizedFixture.team1} <span className="text-slate-400 font-normal">vs</span> {prioritizedFixture.team2}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {prioritizedFixture.date ? safeFormatDate(prioritizedFixture.date, "EEE, d MMM") : "Date TBD"}
                    {prioritizedFixture.time ? ` · ${prioritizedFixture.time}` : ""}
                    {prioritizedFixture.venue && prioritizedFixture.venue !== "TBD" ? ` · ${prioritizedFixture.venue}` : ""}
                  </div>
                </div>
                {onInspectFixture && (
                  <button
                    type="button"
                    onClick={() => onInspectFixture(prioritizedFixture)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      prioritizedFixture.status === "LIVE"
                        ? "bg-red-600 text-white hover:bg-red-700"
                        : "border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
                    }`}
                  >
                    {prioritizedFixture.status === "LIVE" ? "Watch Live" : prioritizedFixture.status === "COMPLETED" ? "Scorecard" : "View Fixture"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:w-[310px] sm:shrink-0 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800">{item.date ? safeFormatDate(item.date, "EEE, d MMM yyyy") : "Date to be announced"}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{item.time || "Time to be announced"}{item.endDate && item.endDate.slice(0, 10) !== item.date.slice(0, 10) ? ` · until ${safeFormatDate(item.endDate, "d MMM")}` : ""}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{item.venue}</p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">{item.venueCity || "Community venue"}</p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

// ─── Bracket view ─────────────────────────────────────────────────────────────

type BracketPlayer = { id?: number; initials: string; fullName: string; flatNumber?: string; isTBD?: boolean };
type BracketMatch = {
  id: string; matchId?: number; label: string; date: string; time: string;
  scheduledAt?: string;
  teamAId?: number; teamBId?: number;
  p1: BracketPlayer | null; p2: BracketPlayer | null;
  venue: { initials: string; name: string };
  isBye?: boolean;
  status?: string;
  score1?: string;
  score2?: string;
  winnerSide?: "A" | "B" | null;
  stageKey?: TournamentStageKey;
  groupName?: string;
  sport?: string;
  roundName?: string;
};
type BracketRound = { name: string; stageKey: TournamentStageKey; matches: BracketMatch[] };

export function getPlayerInitials(fullName: string): string {
  if (!fullName) return "";
  if (fullName.includes(" / ")) {
    return fullName.split(" / ").map(part => part.trim().split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase()).join(" / ");
  }
  if (fullName.includes(" & ")) {
    return fullName.split(" & ").map(part => part.trim().split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase()).join(" & ");
  }
  return fullName.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

function MatchCard({
  match,
  onOpenMatch,
  canEditSchedule,
  onEditSchedule,
  canFixBracket,
  onFixBracket,
}: {
  match: BracketMatch;
  onOpenMatch?: (match: BracketMatch) => void;
  canEditSchedule?: boolean;
  onEditSchedule?: (match: BracketMatch) => void;
  canFixBracket?: boolean;
  onFixBracket?: (match: BracketMatch) => void;
}) {
  const isByeMatch = Boolean(match.isBye || (match.p1 && !match.p2) || (!match.p1 && match.p2));
  const players = [match.p1, match.p2].filter(Boolean) as BracketPlayer[];
  const statusUpper = String(match.status || "").toUpperCase();
  const isLive = statusUpper === "LIVE" || statusUpper === "IN_PROGRESS";
  const isCompleted = statusUpper === "COMPLETED";
  const canOpen = Boolean(onOpenMatch && match.matchId && (isLive || isCompleted));

  return (
    <div
      onClick={() => { if (canOpen) onOpenMatch?.(match); }}
      className={`rounded-xl overflow-hidden border bg-white shadow-xs transition ${
        isLive
          ? "border-red-300 ring-1 ring-red-100"
          : "border-slate-200/90"
      } ${canOpen ? "cursor-pointer hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md" : ""}`}
    >
      <div className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 text-left">
        <div className="flex items-center justify-between gap-1.5">
          <div className="text-xs font-bold text-slate-800 truncate">{match.label}</div>
          {isLive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700 shrink-0 animate-pulse">
              LIVE
            </span>
          ) : isCompleted ? (
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 shrink-0">
              DONE
            </span>
          ) : null}
        </div>
        <div className="text-[11px] mt-0.5 flex items-center justify-between gap-1 text-slate-500 font-medium">
          <span>
            {isByeMatch
              ? (match.date && match.date !== "—" ? match.date : "Date TBD")
              : `${match.date} | ${match.time}`}
          </span>
          {canEditSchedule && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50"
              aria-label={`Edit schedule for ${match.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onEditSchedule?.(match);
              }}
            >
              <Pencil className="h-3 w-3" /> Edit
            </button>
          )}
          {canFixBracket && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2 py-1 text-[10px] font-semibold text-amber-700 hover:bg-amber-50"
              aria-label={`Fix bracket for ${match.label}`}
              onClick={(event) => {
                event.stopPropagation();
                onFixBracket?.(match);
              }}
            >
              <Sliders className="h-3 w-3" /> Fix
            </button>
          )}
          {match.groupName && match.stageKey === "GROUP" && (
            <span className="text-[10px] font-semibold text-indigo-600 truncate">{match.groupName}</span>
          )}
        </div>
        {isByeMatch && <div className="text-xs text-emerald-600 font-bold mt-1">BYE</div>}
      </div>
      <div className="px-3 py-3 space-y-2.5 text-left">
        {players.map((p, i) => {
          const isWinner = (i === 0 && match.winnerSide === "A") || (i === 1 && match.winnerSide === "B");
          const scoreText = i === 0 ? match.score1 : match.score2;
          return (
            <div key={i}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {p.isTBD ? (
                    <div className="w-7 h-7 rounded-full border border-dashed border-slate-300 shrink-0" />
                  ) : (
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isWinner ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      <span className="text-[10px] font-bold">{p.initials}</span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs truncate ${p.isTBD ? "text-slate-400 italic" : isWinner ? "text-emerald-700 font-extrabold" : "text-slate-800 font-semibold"}`}>
                      {p.fullName}
                    </div>
                    {p.flatNumber && !p.isTBD && (
                      <div className="text-xs text-slate-500">{p.flatNumber}</div>
                    )}
                  </div>
                </div>
                {(isLive || isCompleted) && scoreText && (
                  <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 shrink-0">
                    {scoreText}
                  </span>
                )}
              </div>
              {i === 0 && !isByeMatch && players.length > 1 && (
                <div className="border-b border-slate-100 my-2" />
              )}
            </div>
          );
        })}
      </div>
      <div className="px-3 py-2 border-t border-slate-100 flex items-center justify-between gap-1.5 text-left bg-slate-50/70">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
          <span className="text-[11px] font-medium text-slate-600 truncate">{match.venue.name}</span>
        </div>
        {canOpen ? (
          <span className={`text-[10px] font-bold shrink-0 ${isLive ? "text-red-600" : "text-indigo-600"}`}>
            {isLive ? "Watch Live →" : "Scorecard →"}
          </span>
        ) : !isByeMatch ? (
          <span className="text-[10px] font-semibold text-slate-400 shrink-0">Scheduled</span>
        ) : null}
      </div>
    </div>
  );
}

function BracketView({
  eventId,
  tournamentConfigs,
  initialConfigId,
  isAdmin,
  refreshSignal = 0,
  onOpenMatch,
  onOpenBulkPaperModal,
}: {
  eventId?: string;
  tournamentConfigs: ConfigInfo[];
  initialConfigId?: number | null;
  isAdmin?: boolean;
  refreshSignal?: number;
  onOpenMatch?: (match: { matchId?: number; status?: string; sport?: string; team1: string; team2: string; roundName?: string; tournamentName?: string; eventName?: string }) => void;
  onOpenBulkPaperModal?: (configId: number, stageFilter?: TournamentStageKey) => void;
}) {
  const [rounds, setRounds] = useState<BracketRound[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedConfigId, setSelectedConfigId] = useState<number | null>(initialConfigId ?? null);
  const [bracketMatches, setBracketMatches] = useState<any[]>([]);
  const [configTeamsList, setConfigTeamsList] = useState<any[]>([]);
  const [selectedStageFilter, setSelectedStageFilter] = useState<TournamentStageKey>("ALL");
  const [editingSchedule, setEditingSchedule] = useState<BracketMatch | null>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [scheduleTeamAId, setScheduleTeamAId] = useState("");
  const [scheduleTeamBId, setScheduleTeamBId] = useState("");
  const [scheduleAllowDuplicate, setScheduleAllowDuplicate] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [fixMatch, setFixMatch] = useState<BracketMatch | null>(null);
  const [fixWinnerId, setFixWinnerId] = useState("");
  const [fixReset, setFixReset] = useState(false);
  const [fixNextId, setFixNextId] = useState("");
  const [fixNextSlot, setFixNextSlot] = useState<"A" | "B">("A");
  const [savingFix, setSavingFix] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const lastLoadedConfigIdRef = useRef<string | null>(null);

  const visibleConfigs = useMemo(() => {
    return isAdmin ? tournamentConfigs : tournamentConfigs.filter(c => c.status !== "DRAFT");
  }, [tournamentConfigs, isAdmin]);

  useEffect(() => {
    if (initialConfigId) {
      setSelectedConfigId(initialConfigId);
    } else if (visibleConfigs.length > 0 && !selectedConfigId) {
      setSelectedConfigId(visibleConfigs[0].id);
    }
  }, [visibleConfigs, initialConfigId, selectedConfigId]);

  useEffect(() => {
    if (selectedConfigId) {
      const loadKey = `${selectedConfigId}:${reloadTick}:${refreshSignal}`;
      if (lastLoadedConfigIdRef.current === loadKey) return;
      lastLoadedConfigIdRef.current = loadKey;
      setSelectedStageFilter("ALL");
      setLoading(true);
      Promise.all([
        tournamentService.getMatchesByConfigId(selectedConfigId, refreshSignal > 0 || reloadTick > 0),
        isAdmin ? tournamentService.getConfigTeams(selectedConfigId).catch(() => []) : Promise.resolve([]),
      ])
        .then(([matches, teams]) => {
          setConfigTeamsList(Array.isArray(teams) ? teams : []);
          const nonDraftMatches = isAdmin ? matches : matches.filter(m => m.status !== "DRAFT");
          const propagatedMatches = propagateByeAdvancements(nonDraftMatches);
          setBracketMatches(propagatedMatches);
          const matchesBySport = propagatedMatches.filter(m => m.status !== "BYE");
          if (matchesBySport.length > 0) {
            const roundMap = new Map<string, { stageKey: TournamentStageKey; matches: any[] }>();
            for (const m of matchesBySport) {
              const stageKey = getMatchStage(m);
              const roundName = m.roundName || formatRoundStageLabel(m.roundName, m.groupName, stageKey);
              if (!roundMap.has(roundName)) roundMap.set(roundName, { stageKey, matches: [] });
              roundMap.get(roundName)!.matches.push(m);
            }
            const generatedRounds: BracketRound[] = Array.from(roundMap.entries())
              .sort(([, a], [, b]) => {
                const idxA = STAGE_ORDER.indexOf(a.stageKey as any);
                const idxB = STAGE_ORDER.indexOf(b.stageKey as any);
                return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
              })
              .map(([name, group]) => ({
              name,
              stageKey: group.stageKey,
              matches: group.matches.map((m, idx) => {
                const isBye = isByeMatch(m);
                const hasExplicit = isExplicitTime(m.matchTime, m.scheduledAt);
                const rawAName = m.teamAName || m.homeName || m.team1 || "";
                const rawBName = m.teamBName || m.awayName || m.team2 || "";
                const aIsBye = String(rawAName).trim().toUpperCase() === "BYE";
                const bIsBye = String(rawBName).trim().toUpperCase() === "BYE";

                const p1: BracketPlayer | null = aIsBye ? null : {
                  initials: isPlaceholderOrTbd(rawAName) ? "TBD" : getPlayerInitials(rawAName),
                  fullName: isPlaceholderOrTbd(rawAName) ? (rawAName || "TBD") : rawAName,
                  flatNumber: m.teamAFlat || m.homeFlat,
                  isTBD: isPlaceholderOrTbd(rawAName),
                };

                const p2: BracketPlayer | null = bIsBye ? null : {
                  initials: isPlaceholderOrTbd(rawBName) ? "TBD" : getPlayerInitials(rawBName),
                  fullName: isPlaceholderOrTbd(rawBName) ? (rawBName || "TBD") : rawBName,
                  flatNumber: m.teamBFlat || m.awayFlat,
                  isTBD: isPlaceholderOrTbd(rawBName),
                };

                const teamAId = m.teamAId ?? m.homeId ?? m.teamA?.id;
                const teamBId = m.teamBId ?? m.awayId ?? m.teamB?.id;
                const winnerSide: "A" | "B" | null =
                  m.winnerTeamId != null && teamAId != null && String(m.winnerTeamId) === String(teamAId)
                    ? "A"
                    : m.winnerTeamId != null && teamBId != null && String(m.winnerTeamId) === String(teamBId)
                      ? "B"
                      : m.winnerName && m.winnerName === rawAName
                        ? "A"
                        : m.winnerName && m.winnerName === rawBName
                          ? "B"
                          : null;

                return {
                  id: `M-${m.matchId}`,
                  matchId: m.matchId,
                  label: `${formatRoundStageLabel(name, m.groupName, group.stageKey)} #${m.matchNumber || idx + 1}`,
                  date: m.scheduledAt ? safeFormatDate(m.scheduledAt.split("T")[0], "MMM dd") : "—",
                  time: isBye || !hasExplicit ? "—" : safeFormatDate(m.scheduledAt, "hh:mm a"),
                  scheduledAt: m.scheduledAt,
                  teamAId,
                  teamBId,
                  p1,
                  p2,
                  venue: { initials: m.venueName ? m.venueName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 3) : "TBD", name: m.venueName || "TBD" },
                  isBye,
                  status: m.status,
                  score1: m.scoreTeamA || undefined,
                  score2: m.scoreTeamB || undefined,
                  winnerSide,
                  stageKey: group.stageKey,
                  groupName: m.groupName || undefined,
                  roundName: name,
                };
              }),
            }));
            setRounds(generatedRounds);
          } else {
            setRounds([]);
          }
        })
        .catch(() => setRounds([]))
        .finally(() => setLoading(false));
      return;
    }

    if (!eventId) { setRounds([]); return; }

    const fetchAndGenerateBracket = async () => {
      setLoading(true);
      try {
        const registrations = await sportsService.getEventRegistrations(Number(eventId));
        const confirmed = registrations.filter(r => r.status === 'CONFIRMED');

        if (confirmed.length === 0) {
          setRounds([]);
          return;
        }

        const players = confirmed.map((r, idx) => {
          let name = r.playerName || r.user?.fullName || `Player ${idx + 1}`;
          const rawFmt = r.matchFormat || r.matchType || (r as any).format;
          const fmtStr = Array.isArray(rawFmt) ? rawFmt.join(" ") : String(rawFmt || "");
          const isDoubles = fmtStr.toUpperCase().includes("DOUBLES") || Boolean(r.partnerName || r.partner?.fullName);
          if (isDoubles) {
            const pName = (r.partnerFamilyMember?.name || (r as any).partnerFamilyMemberName || r.partnerName || r.partner?.fullName || "").trim();
            if (pName && pName.toLowerCase() !== name.trim().toLowerCase()) name = `${name} / ${pName}`;
          }
          return {
            id: r.user?.id ?? r.id,
            initials: getPlayerInitials(name),
            fullName: name,
            flatNumber: r.flatNumber || undefined,
          };
        });

        const generatedRounds = generateKnockoutBracket(players);
        setRounds(generatedRounds);
      } catch (err) {
        console.error('Failed to load bracket:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAndGenerateBracket();
  }, [eventId, selectedConfigId, reloadTick]);

  const distinctTournaments = useMemo(() => {
    const set = new Set<string>();
    visibleConfigs.forEach(c => {
      const name = c.tournamentName ? c.tournamentName.trim() : (c.eventName ? c.eventName.trim() : '');
      if (name) set.add(name);
    });
    return Array.from(set);
  }, [visibleConfigs]);

  const activeTournamentConfig = useMemo(() => {
    return visibleConfigs.find(c => c.id === selectedConfigId) || null;
  }, [visibleConfigs, selectedConfigId]);

  const activeTournamentName = useMemo(() => {
    if (activeTournamentConfig?.tournamentName) return activeTournamentConfig.tournamentName.trim();
    return distinctTournaments[0] || '';
  }, [activeTournamentConfig, distinctTournaments]);

  const eventsForActiveTournament = useMemo(() => {
    if (!activeTournamentName) return visibleConfigs;
    const match = visibleConfigs.filter(c => {
      const name = c.tournamentName ? c.tournamentName.trim() : (c.eventName ? c.eventName.trim() : '');
      return name === activeTournamentName;
    });
    return match;
  }, [visibleConfigs, activeTournamentName]);

  const tournamentResults = useMemo(() => {
    const finalMatch = bracketMatches.find(m => {
      const rName = (m.roundName || m.round || m.stage || '').toLowerCase();
      return rName.includes('final') && !rName.includes('semi') && !rName.includes('quarter');
    });

    if (!finalMatch) {
      return {
        winner: "TBD (Tournament in progress)",
        runnerUp: "TBD (Tournament in progress)",
        isDecided: false,
      };
    }

    if (finalMatch.status === 'COMPLETED' || finalMatch.winnerTeamName || finalMatch.winnerTeamId) {
      let winner = finalMatch.winnerTeamName;
      if (!winner && finalMatch.winnerTeamId) {
        if (String(finalMatch.winnerTeamId) === String(finalMatch.teamAId || finalMatch.homeTeamId)) {
          winner = finalMatch.teamAName || finalMatch.homeTeamName;
        } else if (String(finalMatch.winnerTeamId) === String(finalMatch.teamBId || finalMatch.awayTeamId)) {
          winner = finalMatch.teamBName || finalMatch.awayTeamName;
        }
      }
      winner = winner || "Winner Decided";

      let runnerUp = "Runner-up";
      if (winner === (finalMatch.teamAName || finalMatch.homeTeamName)) {
        runnerUp = finalMatch.teamBName || finalMatch.awayTeamName || "Runner-up";
      } else if (winner === (finalMatch.teamBName || finalMatch.awayTeamName)) {
        runnerUp = finalMatch.teamAName || finalMatch.homeTeamName || "Runner-up";
      }

      return { winner, runnerUp, isDecided: true };
    }

    const tA = finalMatch.teamAName || finalMatch.homeTeamName;
    const tB = finalMatch.teamBName || finalMatch.awayTeamName;
    if (tA && tB && tA !== 'TBD' && tB !== 'TBD') {
      return {
        winner: `Awaiting Final (${tA} vs ${tB})`,
        runnerUp: `Awaiting Final (${tA} vs ${tB})`,
        isDecided: false,
      };
    }

    return {
      winner: "TBD (Finals stage)",
      runnerUp: "TBD (Finals stage)",
      isDecided: false,
    };
  }, [bracketMatches]);

  const bracketProgression = useMemo(() => {
    return computeStageProgression(bracketMatches, { includeDrafts: Boolean(isAdmin) });
  }, [bracketMatches, isAdmin]);

  const visibleRounds = useMemo(() => {
    if (selectedStageFilter === "ALL") return rounds;
    return rounds.filter(r => r.stageKey === selectedStageFilter);
  }, [rounds, selectedStageFilter]);

  const availableParticipants = useMemo(() => {
    const bracketEntries: Array<Record<string, any>> = [];
    bracketMatches.forEach(match => {
      bracketEntries.push(
        { id: match.teamAId ?? match.homeId ?? match.teamA?.id, name: match.teamAName || match.homeName || match.team1, flat: match.teamAFlat || match.homeFlat },
        { id: match.teamBId ?? match.awayId ?? match.teamB?.id, name: match.teamBName || match.awayName || match.team2, flat: match.teamBFlat || match.awayFlat }
      );
    });
    return extractAssignableTeams(configTeamsList, bracketEntries);
  }, [configTeamsList, bracketMatches]);

  const openScheduleEditor = (match: BracketMatch) => {
    if (!match.matchId) return;
    setEditingSchedule(match);
    setScheduleDate(match.scheduledAt ? match.scheduledAt.slice(0, 10) : "");
    setScheduleTime(match.scheduledAt ? match.scheduledAt.slice(11, 16) : "");
    setScheduleTeamAId(match.teamAId == null ? "" : String(match.teamAId));
    setScheduleTeamBId(match.teamBId == null ? "" : String(match.teamBId));
    setScheduleAllowDuplicate(false);
  };

  const saveScheduleChanges = async () => {
    if (!editingSchedule?.matchId) return;
    const teamAId = scheduleTeamAId ? Number(scheduleTeamAId) : null;
    const teamBId = scheduleTeamBId ? Number(scheduleTeamBId) : null;
    if (!teamAId && !teamBId) {
      showError("Select at least one participant to assign.");
      return;
    }
    if (teamAId && teamBId && teamAId === teamBId) {
      showError("Select two different participants for this match.");
      return;
    }
    const selectedA = teamAId ? availableParticipants.find(participant => participant.id === teamAId) : undefined;
    const selectedB = teamBId ? availableParticipants.find(participant => participant.id === teamBId) : undefined;
    if ((teamAId && !selectedA) || (teamBId && !selectedB)) {
      showError("Selected participants are no longer available in this tournament.");
      return;
    }
    setSavingSchedule(true);
    const hasScheduleInputs = Boolean(scheduleDate && scheduleTime);
    const scheduledAt = hasScheduleInputs ? `${scheduleDate}T${scheduleTime}:00` : (editingSchedule.scheduledAt || undefined);
    try {
      const updatedMatch = await tournamentService.updateKnockoutMatchParticipants(editingSchedule.matchId, {
        teamAId,
        teamBId,
        scheduledAt: scheduledAt ?? null,
        allowDuplicateInRound: scheduleAllowDuplicate,
      });
      const resolvedAId = updatedMatch?.teamAId ?? selectedA?.id ?? editingSchedule.teamAId;
      const resolvedBId = updatedMatch?.teamBId ?? selectedB?.id ?? editingSchedule.teamBId;
      const resolvedAName = updatedMatch?.teamAName || selectedA?.name || editingSchedule.p1?.fullName || "TBD";
      const resolvedBName = updatedMatch?.teamBName || selectedB?.name || editingSchedule.p2?.fullName || "TBD";
      const resolvedAFlat = updatedMatch?.teamAFlat ?? selectedA?.flat ?? editingSchedule.p1?.flatNumber;
      const resolvedBFlat = updatedMatch?.teamBFlat ?? selectedB?.flat ?? editingSchedule.p2?.flatNumber;

      setRounds(current => current.map(round => ({
        ...round,
        matches: round.matches.map(match => match.matchId === editingSchedule.matchId
          ? {
              ...match,
              teamAId: resolvedAId,
              teamBId: resolvedBId,
              p1: { id: resolvedAId, fullName: resolvedAName, initials: isPlaceholderOrTbd(resolvedAName) ? "TBD" : getPlayerInitials(resolvedAName), flatNumber: resolvedAFlat, isTBD: isPlaceholderOrTbd(resolvedAName) },
              p2: { id: resolvedBId, fullName: resolvedBName, initials: isPlaceholderOrTbd(resolvedBName) ? "TBD" : getPlayerInitials(resolvedBName), flatNumber: resolvedBFlat, isTBD: isPlaceholderOrTbd(resolvedBName) },
              scheduledAt: scheduledAt ?? match.scheduledAt,
              date: hasScheduleInputs ? safeFormatDate(scheduleDate, "MMM dd") : match.date,
              time: hasScheduleInputs && scheduledAt ? safeFormatDate(scheduledAt, "hh:mm a") : match.time,
            }
          : match),
      })));
      setBracketMatches(current => current.map(match => match.matchId === editingSchedule.matchId
        ? {
            ...match,
            scheduledAt: scheduledAt ?? match.scheduledAt,
            teamAId: resolvedAId,
            teamAName: resolvedAName,
            teamAFlat: resolvedAFlat,
            teamBId: resolvedBId,
            teamBName: resolvedBName,
            teamBFlat: resolvedBFlat,
          }
        : match));
      showSuccess(`${editingSchedule.label} participants and schedule updated.`);
      setEditingSchedule(null);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not update the match schedule.");
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleBracketQuickWalkover = async (winnerSide: "A" | "B") => {
    if (!editingSchedule?.matchId) return;
    const teamAId = scheduleTeamAId ? Number(scheduleTeamAId) : editingSchedule.teamAId ?? null;
    const teamBId = scheduleTeamBId ? Number(scheduleTeamBId) : editingSchedule.teamBId ?? null;
    const selectedWinnerId = winnerSide === "A" ? teamAId : teamBId;
    const selectedWinner = selectedWinnerId
      ? availableParticipants.find((p) => p.id === selectedWinnerId)
      : undefined;
    const winnerName =
      selectedWinner?.name || (winnerSide === "A" ? editingSchedule.p1?.fullName : editingSchedule.p2?.fullName) || "";
    if (!selectedWinnerId || isPlaceholderOrTbd(winnerName)) {
      showError(`Select a real participant for Side ${winnerSide} before recording a walkover.`);
      return;
    }
    setSavingSchedule(true);
    try {
      const changedTeams = Boolean(scheduleTeamAId || scheduleTeamBId);
      if (changedTeams) {
        await tournamentService.updateKnockoutMatchParticipants(editingSchedule.matchId, {
          teamAId: scheduleTeamAId ? Number(scheduleTeamAId) : null,
          teamBId: scheduleTeamBId ? Number(scheduleTeamBId) : null,
          allowDuplicateInRound: scheduleAllowDuplicate,
        });
      }
      const payload = {
        matchId: editingSchedule.matchId,
        winnerTeamId: selectedWinnerId,
        winnerName,
        winnerSide,
        resultType: "WALK_OVER",
        scoreTeamA: "0",
        scoreTeamB: "0",
        matchNotes: `Walkover awarded to ${winnerName}`,
      };
      try {
        await tournamentService.recordDetailedResult(payload);
      } catch {
        await tournamentService.recordResult(payload);
      }
      showSuccess(`Walkover recorded — ${winnerName} advances.`);
      setEditingSchedule(null);
      setReloadTick((tick) => tick + 1);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not record walkover.");
    } finally {
      setSavingSchedule(false);
    }
  };

  const openFixBracket = (match: BracketMatch) => {
    if (!match.matchId) return;
    setFixMatch(match);
    setFixWinnerId("");
    setFixReset(false);
    setFixNextId("");
    setFixNextSlot("A");
  };

  const fixNextCandidates = useMemo(() => {
    if (!fixMatch) return [] as BracketMatch[];
    const currentIdx = STAGE_ORDER.indexOf((fixMatch.stageKey || "") as any);
    return rounds
      .filter(round => STAGE_ORDER.indexOf(round.stageKey as any) > currentIdx)
      .flatMap(round => round.matches)
      .filter(candidate => candidate.matchId && candidate.matchId !== fixMatch.matchId);
  }, [rounds, fixMatch]);

  const saveFixBracket = async () => {
    if (!fixMatch?.matchId) return;
    if (!fixReset && !fixWinnerId && !fixNextId) {
      showError("Choose a winner, reset the result, or pick a next match.");
      return;
    }
    setSavingFix(true);
    try {
      await tournamentService.adminFixKnockoutMatch(fixMatch.matchId, {
        winnerTeamId: fixWinnerId ? Number(fixWinnerId) : null,
        resetResult: fixReset,
        nextMatchId: fixNextId ? Number(fixNextId) : null,
        nextSlot: fixNextId ? fixNextSlot : null,
      });
      showSuccess(`${fixMatch.label} updated.`);
      setFixMatch(null);
      setReloadTick(tick => tick + 1);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Could not update the bracket.");
    } finally {
      setSavingFix(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Dual Tournament & Event Selector */}
      {visibleConfigs.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-indigo-600" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Tournament Bracket Fixtures</span>
            </div>
            {activeTournamentConfig && (
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500">
                <span className="font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                  {activeTournamentConfig.tournamentType}
                </span>
                <span>· {activeTournamentConfig.totalTeams} teams</span>
                {isAdmin && onOpenBulkPaperModal && (
                  <button
                    type="button"
                    onClick={() => onOpenBulkPaperModal(activeTournamentConfig.id, selectedStageFilter)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>Bulk Paper Scores</span>
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SearchableSchedulePicker
              id="bracketTournamentSelect"
              label="Tournament"
              icon={<Trophy className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
              placeholder="Select Tournament"
              includeAllOption={false}
              value={activeTournamentName}
              options={distinctTournaments.map(tName => {
                const count = visibleConfigs.filter(c => (c.tournamentName || c.eventName || "").trim() === tName).length;
                return {
                  key: tName,
                  value: tName,
                  label: tName,
                  subtitle: `${count} event${count === 1 ? "" : "s"}`,
                  searchValue: tName,
                };
              })}
              onSelect={(tName) => {
                const first = visibleConfigs.find(c => (c.tournamentName || c.eventName || '').trim() === tName);
                if (first) setSelectedConfigId(first.id);
              }}
              searchPlaceholder="Search tournaments..."
            />
            <SearchableSchedulePicker
              id="bracketEventSelect"
              label="Sports Event / Category"
              icon={<Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
              placeholder="Select Sports Event"
              includeAllOption={false}
              accent="sky"
              value={selectedConfigId ? String(selectedConfigId) : ""}
              options={eventsForActiveTournament.map(c => ({
                key: String(c.id),
                value: String(c.id),
                label: c.eventName || c.tournamentName,
                badge: c.sportName || undefined,
                subtitle: `${c.tournamentType}${c.totalTeams ? ` · ${c.totalTeams} teams` : ""}`,
                searchValue: [c.eventName, c.tournamentName, c.sportName, c.tournamentType].filter(Boolean).join(" "),
              }))}
              onSelect={(val) => setSelectedConfigId(val ? Number(val) : null)}
              searchPlaceholder="Search sports event or format..."
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12 rounded-2xl border border-slate-200/80 bg-white">
          <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
        </div>
      ) : rounds.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-2xs">
          <Trophy className="w-8 h-8 text-indigo-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600 m-0">
            {visibleConfigs.length === 0
              ? "No tournaments configured yet. Create a tournament from the Config tab to see brackets."
              : "No matches found for this tournament. Generate a schedule first."}
          </p>
        </div>
      ) : (
        <>
          {bracketProgression.stages.length > 0 && (
            <StageProgressionBar
              progression={bracketProgression}
              title={activeTournamentConfig ? `${activeTournamentConfig.eventName || activeTournamentConfig.tournamentName} — Stage Progress` : "Stage Progress"}
              selectedStage={selectedStageFilter}
              onSelectStage={setSelectedStageFilter}
            />
          )}
          {visibleRounds.map(round => {
            const stageMeta = getStageMeta(round.stageKey);
            return (
              <div key={round.name}>
                <div className="flex items-center gap-2.5 mb-3">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${stageMeta.badgeClass}`}>
                    {round.name}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {round.matches.length} {round.matches.length === 1 ? "match" : "matches"}
                  </span>
                  <div className="flex-1 h-px bg-slate-200" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {round.matches.map(match => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      canEditSchedule={Boolean(
                        isAdmin &&
                        match.matchId &&
                        !match.isBye &&
                        !["IN_PROGRESS", "COMPLETED", "CANCELLED", "ABANDONED", "NO_RESULT", "FORFEITED", "WALKOVER", "AUTO_ADVANCED"].includes(
                          String(match.status || "").toUpperCase()
                        ) &&
                        !(String(match.status || "").toUpperCase() === "LIVE" &&
                          (Boolean(String(match.score1 || "").trim() && String(match.score1 || "").trim() !== "0") ||
                           Boolean(String(match.score2 || "").trim() && String(match.score2 || "").trim() !== "0")))
                      )}
                      onEditSchedule={openScheduleEditor}
                      canFixBracket={Boolean(
                        isAdmin &&
                        selectedConfigId &&
                        match.matchId &&
                        ["ROUND_OF_64", "ROUND_OF_32", "ROUND_OF_16", "QUARTER_FINAL", "SEMI_FINAL", "FINAL"].includes(match.stageKey || "")
                      )}
                      onFixBracket={openFixBracket}
                      onOpenMatch={(m) => {
                        onOpenMatch?.({
                          matchId: m.matchId,
                          status: m.status,
                          sport: activeTournamentConfig?.sportName || activeTournamentConfig?.eventName || "Tournament",
                          team1: m.p1?.fullName || "TBD",
                          team2: m.p2?.fullName || "TBD",
                          roundName: m.roundName || round.name,
                          tournamentName: activeTournamentConfig?.tournamentName,
                          eventName: activeTournamentConfig?.eventName,
                        });
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">Tournament Podium</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 flex items-center gap-3 shadow-xs">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xl border border-amber-100">🏆</span>
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Champion</div>
                  <div className={`text-sm mt-0.5 ${tournamentResults.isDecided ? 'font-extrabold text-emerald-700' : 'text-slate-500 italic'}`}>
                    {tournamentResults.winner}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 flex items-center gap-3 shadow-xs">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl border border-slate-200">🥈</span>
                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Runner-up</div>
                  <div className={`text-sm mt-0.5 ${tournamentResults.isDecided ? 'font-bold text-slate-800' : 'text-slate-500 italic'}`}>
                    {tournamentResults.runnerUp}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {fixMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fix-bracket-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !savingFix) setFixMatch(null);
          }}
        >
          <form
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-xl"
            onSubmit={(event) => {
              event.preventDefault();
              void saveFixBracket();
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="fix-bracket-title" className="text-base font-bold text-slate-900">Fix bracket</h2>
                <p className="mt-1 text-sm text-slate-500">{fixMatch.label}: {fixMatch.p1?.fullName || "TBD"} vs {fixMatch.p2?.fullName || "TBD"}</p>
              </div>
              <button type="button" onClick={() => setFixMatch(null)} disabled={savingFix} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Admin correction. Changes apply in this order: next-match link, reset, then winner. A result can't be changed once the next-round match has started.</p>
            <label className="block text-xs font-semibold text-slate-700">
              Winner
              <select value={fixWinnerId} onChange={event => setFixWinnerId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                <option value="">No change</option>
                {fixMatch.teamAId != null && <option value={fixMatch.teamAId}>{fixMatch.p1?.fullName || "Participant 1"}</option>}
                {fixMatch.teamBId != null && <option value={fixMatch.teamBId}>{fixMatch.p2?.fullName || "Participant 2"}</option>}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={fixReset} onChange={event => setFixReset(event.target.checked)} />
              Reset this match's result (removes the winner from the next round)
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="col-span-2 block text-xs font-semibold text-slate-700">
                Winner advances to
                <select value={fixNextId} onChange={event => setFixNextId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                  <option value="">Keep current link</option>
                  {fixNextCandidates.map(candidate => <option key={candidate.matchId} value={candidate.matchId}>{candidate.label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                Slot
                <select value={fixNextSlot} onChange={event => setFixNextSlot(event.target.value as "A" | "B")} disabled={!fixNextId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal disabled:opacity-50">
                  <option value="A">Side A</option>
                  <option value="B">Side B</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setFixMatch(null)} disabled={savingFix} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={savingFix} className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50">
                {savingFix && <Loader2 className="h-4 w-4 animate-spin" />}
                {savingFix ? "Saving…" : "Apply fix"}
              </button>
            </div>
          </form>
        </div>
      )}
      {editingSchedule && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingSchedule) setEditingSchedule(null);
          }}
        >
          <form
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-knockout-schedule-title"
            onSubmit={(event) => {
              event.preventDefault();
              void saveScheduleChanges();
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="edit-knockout-schedule-title" className="text-base font-bold text-slate-900">Edit match participants and schedule</h2>
                <p className="mt-1 text-sm text-slate-500">{editingSchedule.label}: {editingSchedule.p1?.fullName || "TBD"} vs {editingSchedule.p2?.fullName || "TBD"}</p>
              </div>
              <button type="button" onClick={() => setEditingSchedule(null)} disabled={savingSchedule} aria-label="Close" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">Assign either or both participants (for example after paper-scored rounds) and optionally update the date or time.</p>
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setScheduleTeamAId(scheduleTeamBId);
                  setScheduleTeamBId(scheduleTeamAId);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeftRight className="h-3 w-3" /> Swap sides
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Participant 1
                <select value={scheduleTeamAId} onChange={event => setScheduleTeamAId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                  <option value="">Keep current ({editingSchedule.p1?.fullName || "TBD"})</option>
                  {availableParticipants.map(participant => <option key={participant.id} value={participant.id}>{formatAssignableTeamLabel(participant)}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Participant 2
                <select value={scheduleTeamBId} onChange={event => setScheduleTeamBId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">
                  <option value="">Keep current ({editingSchedule.p2?.fullName || "TBD"})</option>
                  {availableParticipants.map(participant => <option key={participant.id} value={participant.id}>{formatAssignableTeamLabel(participant)}</option>)}
                </select>
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleAllowDuplicate}
                onChange={event => setScheduleAllowDuplicate(event.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>Allow participant even if assigned in another match of this round</span>
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                Date (optional)
                <input type="date" value={scheduleDate} onChange={event => setScheduleDate(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
              <label className="text-xs font-semibold text-slate-700">
                Start time (optional)
                <input type="time" value={scheduleTime} onChange={event => setScheduleTime(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
              <span className="text-[11px] font-semibold text-amber-900">Opponent dropped out / BYE?</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={savingSchedule}
                  onClick={() => void handleBracketQuickWalkover("A")}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                >
                  Walkover: Side A Wins
                </button>
                <button
                  type="button"
                  disabled={savingSchedule}
                  onClick={() => void handleBracketQuickWalkover("B")}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                >
                  Walkover: Side B Wins
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setEditingSchedule(null)} disabled={savingSchedule} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={savingSchedule || (!scheduleTeamAId && !scheduleTeamBId)} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                {savingSchedule && <Loader2 className="h-4 w-4 animate-spin" />}
                {savingSchedule ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function generateKnockoutBracket(players: BracketPlayer[]): BracketRound[] {
  const rounds: BracketRound[] = [];
  let currentRound = players;
  let roundNum = 1;

  while (currentRound.length > 1) {
    const roundName = roundNum === 1 ? 'Round 1'
      : roundNum === 2 ? 'Round 2'
      : roundNum === 3 ? 'Semi-Finals'
      : 'Finals';

    const matches: BracketMatch[] = [];
    let matchNum = 1;

    for (let i = 0; i < currentRound.length; i += 2) {
      const p1 = currentRound[i];
      const p2 = currentRound[i + 1] || null;
      const isByeMatch = !p2;

      matches.push({
        id: `M${roundNum}-${matchNum}`,
        label: roundName === 'Finals' ? 'Final'
          : roundName === 'Semi-Finals' ? `Semi-Final ${matchNum}`
          : `Match ${matchNum}`,
        date: '—',
        time: '—',
        p1,
        p2: p2 || { initials: '', fullName: '', isTBD: true },
        venue: { initials: 'TBD', name: 'TBD' },
        isBye: isByeMatch,
      });
      matchNum++;
    }

    rounds.push({ name: roundName, stageKey: getMatchStage({ roundName }), matches });

    currentRound = Array.from({ length: Math.ceil(currentRound.length / 2) }, (_, i) => ({
      initials: 'W',
      fullName: `Match ${i + 1} (Winner)`,
      isTBD: true,
    }));

    roundNum++;
  }

  return rounds;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SportsSchedule() {
  const { eventId } = useParams<{ eventId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, hasPermission, isAdmin: authIsAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const isSportsAdminOnly = Boolean(isSuperAdmin || authIsAdmin || isSportsAdmin);
  const isAdmin = isSportsAdminOnly || (hasPermission ? hasPermission(CREATE_EDIT_SPORTS_MAIN) : false);

  const searchParamsString = searchParams.toString();
  const lastSyncedSearchRef = useRef<string>(searchParamsString);

  const [setupScheduleConfigId, setSetupScheduleConfigId] = useState<number | null>(() => {
    const cid = searchParams.get('configId');
    return cid ? Number(cid) : null;
  });
  const [setupScheduleEventId, setSetupScheduleEventId] = useState<string | undefined>(() => {
    return searchParams.get('eventId') || eventId;
  });

  const handleEditScheduleFromConfig = (config: ConfigInfo) => {
    setSetupScheduleConfigId(config.id);
    if (config.eventId) {
      setSetupScheduleEventId(String(config.eventId));
    }
    setActiveTab("Setup Schedule");
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', 'setup');
      next.set('configId', String(config.id));
      if (config.eventId) {
        next.set('eventId', String(config.eventId));
      }
      lastSyncedSearchRef.current = next.toString();
      return next;
    }, { replace: true });
  };

  const handleOpenSetupFromPublished = useCallback((opts?: { eventId?: number | string; configId?: number | null }) => {
    const nextConfigId = opts?.configId ?? null;
    const nextEventId = opts?.eventId != null ? String(opts.eventId) : undefined;
    setSetupScheduleConfigId(nextConfigId);
    setSetupScheduleEventId(nextEventId);
    setActiveTab("Setup Schedule");
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', 'setup');
      if (nextConfigId !== null) {
        next.set('configId', String(nextConfigId));
      } else {
        next.delete('configId');
      }
      if (nextEventId) {
        next.set('eventId', nextEventId);
      } else {
        next.delete('eventId');
      }
      lastSyncedSearchRef.current = next.toString();
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const [activeTab, setActiveTab] = useState<Tab>(() => {
    return parseScheduleTabParam(searchParams.get('tab'), {
      isAdmin,
      isSportsAdminOnly,
      eventId,
    });
  });

  const changeActiveTab = useCallback((nextTab: Tab) => {
    setActiveTab(nextTab);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', getScheduleTabSlug(nextTab));
      lastSyncedSearchRef.current = next.toString();
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const handleScheduleSaved = useCallback(() => {
    setSetupScheduleConfigId(null);
    setActiveTab("Config");
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', getScheduleTabSlug("Config"));
      next.delete('configId');
      lastSyncedSearchRef.current = next.toString();
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // Guard: Published Schedules is strictly for Admin and Sports Admin only
  useEffect(() => {
    if (!isSportsAdminOnly && activeTab === "Published Schedules") {
      changeActiveTab("Overview");
    }
  }, [isSportsAdminOnly, activeTab, changeActiveTab]);
  const [myMatches, setMyMatches] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [scheduleLoadError, setScheduleLoadError] = useState<string | null>(null);

  // ─── Fixtures / Schedule state & handlers ───
  const [fixturesList, setFixturesList] = useState<{ id: number; matchId?: number; configId?: number; winnerAdvancesToMatchId?: number; tournamentName?: string; eventName?: string; roundName?: string; groupName?: string; stageKey?: TournamentStageKey; teamAId?: number; teamBId?: number; winnerTeamId?: number; winnerName?: string; name: string; sport: string; venue: string; date: string; time: string; scheduledAt?: string; publishedSchedule?: boolean; status: string; team1: string; team2: string; team1Logo?: string; team2Logo?: string; team1Flat?: string; team2Flat?: string; score1: string; score2: string; rawStartDate?: string | null; rawEndDate?: string | null }[]>([]);
  const [showFixtureForm, setShowFixtureForm] = useState(false);
  const [editingFixtureId, setEditingFixtureId] = useState<number | null>(null);
  const [fixtureName, setFixtureName] = useState("");
  const [fixtureSport, setFixtureSport] = useState("");
  const [fixtureVenue, setFixtureVenue] = useState("");
  const [fixtureDate, setFixtureDate] = useState("");
  const [fixtureTime, setFixtureTime] = useState("");
  const [fixtureTeam1, setFixtureTeam1] = useState("");
  const [fixtureTeam2, setFixtureTeam2] = useState("");
  const [fixtureStatus, setFixtureStatus] = useState("SCHEDULED");
  const [fixtureScore1, setFixtureScore1] = useState("");
  const [fixtureScore2, setFixtureScore2] = useState("");
  const [fixtureSearchQuery, setFixtureSearchQuery] = useState("");
  const [fixtureSportFilter, setFixtureSportFilter] = useState(() => searchParams.get('sport') || "All");
  const [fixtureDateFilter, setFixtureDateFilter] = useState<string | null>(null);
  const [fixtureStageFilter, setFixtureStageFilter] = useState<TournamentStageKey>("ALL");

  const [confirmGoLiveFixture, setConfirmGoLiveFixture] = useState<any | null>(null);
  const [goLiveFeedVisibility, setGoLiveFeedVisibility] = useState<"inherit" | "show" | "hide">("inherit");
  const [pickerTeamsByConfig, setPickerTeamsByConfig] = useState<Record<number, AssignableTeamOption[]>>({});
  const [loadingPickerConfigId, setLoadingPickerConfigId] = useState<number | null>(null);
  const [goLiveTeamAId, setGoLiveTeamAId] = useState("");
  const [goLiveTeamBId, setGoLiveTeamBId] = useState("");
  const [goLiveAllowDuplicate, setGoLiveAllowDuplicate] = useState(false);
  const [goLiveSaving, setGoLiveSaving] = useState(false);
  const [editingTeamsFixture, setEditingTeamsFixture] = useState<any | null>(null);
  const [editFixtureTeamAId, setEditFixtureTeamAId] = useState("");
  const [editFixtureTeamBId, setEditFixtureTeamBId] = useState("");
  const [editFixtureAllowDuplicate, setEditFixtureAllowDuplicate] = useState(false);
  const [savingFixtureTeams, setSavingFixtureTeams] = useState(false);
  const [bulkPaperModalState, setBulkPaperModalState] = useState<{
    open: boolean;
    configId?: number | null;
    stageFilter?: TournamentStageKey;
  }>({ open: false });
  const [reschedulingFixture, setReschedulingFixture] = useState<any | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleVenueId, setRescheduleVenueId] = useState<string>("");
  const [rescheduleCourtId, setRescheduleCourtId] = useState<string>("");
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [scoringFixtureId, setScoringFixtureId] = useState<number | null>(null);
  const [viewingMatchId, setViewingMatchId] = useState<number | null>(null);
  const [liveViewMatchId, setLiveViewMatchId] = useState<number | null>(null);
  const [scoreSummaryFixture, setScoreSummaryFixture] = useState<(typeof fixturesList)[number] | null>(null);
  const [liveScoringMatchId, setLiveScoringMatchId] = useState<number | null>(null);
  const [activeMatchSport, setActiveMatchSport] = useState<string>("");
  const [activeMatchFixture, setActiveMatchFixture] = useState<{ configId?: number; teamAId?: number; teamBId?: number; team1: string; team2: string; roundName?: string; tournamentName?: string; eventName?: string } | null>(null);
  const [rulesModalFixture, setRulesModalFixture] = useState<any | null>(null);
  const [scoreSetupFixture, setScoreSetupFixture] = useState<FeedLiveMatch | null>(null);
  const [scoreSetupConfig, setScoreSetupConfig] = useState<ScoringConfig | null>(null);
  const [scoreSetupConfigSource, setScoreSetupConfigSource] = useState<"match" | "default" | null>(null);
  const [scoreSetupToss, setScoreSetupToss] = useState<{
    winnerTeamId?: number | null;
    decision?: string | null;
  } | null>(null);
  const [startingSetupMatch, setStartingSetupMatch] = useState(false);
  const [emergencyModalFixture, setEmergencyModalFixture] = useState<any | null>(null);

  const openLiveView = (fixture: { matchId?: number; sport: string; teamAId?: number; teamBId?: number; team1: string; team2: string; roundName?: string; tournamentName?: string; eventName?: string }) => {
    if (!fixture.matchId) return;
    setActiveMatchSport(fixture.sport);
    setActiveMatchFixture({ teamAId: fixture.teamAId, teamBId: fixture.teamBId, team1: fixture.team1, team2: fixture.team2, roundName: fixture.roundName, tournamentName: fixture.tournamentName, eventName: fixture.eventName });
    setLiveViewMatchId(fixture.matchId);
  };

  const openMatchDetail = (fixture: { matchId?: number; sport: string; teamAId?: number; teamBId?: number; team1: string; team2: string; roundName?: string; tournamentName?: string; eventName?: string }) => {
    if (!fixture.matchId) return;
    setActiveMatchSport(fixture.sport);
    setActiveMatchFixture({ teamAId: fixture.teamAId, teamBId: fixture.teamBId, team1: fixture.team1, team2: fixture.team2, roundName: fixture.roundName, tournamentName: fixture.tournamentName, eventName: fixture.eventName });
    setViewingMatchId(fixture.matchId);
  };

  const openLiveScoring = async (fixture: { matchId?: number; configId?: number; sport: string; teamAId?: number; teamBId?: number; team1: string; team2: string; team1Flat?: string; team2Flat?: string; roundName?: string; tournamentName?: string; eventName?: string; venue?: string; scheduledAt?: string; status?: string; score1?: string; score2?: string }) => {
    if (!fixture.matchId) return;
    setActiveMatchSport(fixture.sport);
    setActiveMatchFixture({ configId: fixture.configId, teamAId: fixture.teamAId, teamBId: fixture.teamBId, team1: fixture.team1, team2: fixture.team2, roundName: fixture.roundName, tournamentName: fixture.tournamentName, eventName: fixture.eventName });

    const sportType = getSportType(fixture.sport || fixture.eventName || "Sports") || "DEFAULT";
    const isCricketMatch = isCricketSport(fixture.sport || fixture.eventName || "");
    const [matchConfig, defaultConfig, liveState] = await Promise.all([
      tournamentService.getMatchScoringConfig(fixture.matchId).catch(() => null),
      tournamentService.getDefaultScoringConfig(sportType).catch(() => null),
      isCricketMatch ? tournamentService.getLiveMatchState(fixture.matchId).catch(() => null) : Promise.resolve(null),
    ]);

    const hasLiveProgress = isCricketMatch
      ? hasCricketLiveOrTossProgress(liveState, fixture.score1, fixture.score2)
      : Boolean(String(fixture.score1 || "").trim() || String(fixture.score2 || "").trim());
    if (hasLiveProgress) {
      setLiveScoringMatchId(fixture.matchId);
      return;
    }

    const effectiveConfig = isCricketMatch
      ? (matchConfig?.oversPerInnings && matchConfig.oversPerInnings > 0 ? matchConfig : null)
      : matchConfig || defaultConfig;

    const resolvedTeamAId = fixture.teamAId ?? liveState?.teamAId ?? null;
    const resolvedTeamBId = fixture.teamBId ?? liveState?.teamBId ?? null;
    setActiveMatchFixture({
      configId: fixture.configId,
      teamAId: resolvedTeamAId ?? undefined,
      teamBId: resolvedTeamBId ?? undefined,
      team1: fixture.team1,
      team2: fixture.team2,
      roundName: fixture.roundName,
      tournamentName: fixture.tournamentName,
      eventName: fixture.eventName,
    });

    setScoreSetupConfig(effectiveConfig);
    setScoreSetupConfigSource(effectiveConfig ? (matchConfig ? "match" : "default") : null);
    setScoreSetupToss(
      liveState?.tossWinnerTeamId || liveState?.tossDecision
        ? { winnerTeamId: liveState?.tossWinnerTeamId, decision: liveState?.tossDecision }
        : null
    );
    setScoreSetupFixture({
      matchId: fixture.matchId,
      configId: fixture.configId ?? null,
      teamAId: resolvedTeamAId,
      teamBId: resolvedTeamBId,
      teamAName: fixture.team1,
      teamBName: fixture.team2,
      teamAFlat: fixture.team1Flat ?? null,
      teamBFlat: fixture.team2Flat ?? null,
      sportName: fixture.sport,
      eventName: fixture.eventName ?? null,
      tournamentName: fixture.tournamentName ?? null,
      roundName: fixture.roundName ?? null,
      venueName: fixture.venue ?? null,
      scheduledAt: fixture.scheduledAt ?? null,
      status: fixture.status || "LIVE",
    });
  };

  const handleConfirmScheduleScoreSetup = async (params: {
    oversLimit?: number;
    ballsPerOver?: number;
    maxOversPerBowler?: number;
    houseRules?: HouseRulesConfig;
    tossWinnerTeamId?: number;
    tossDecision?: TossDecision;
  }) => {
    if (!scoreSetupFixture) return;
    const match = scoreSetupFixture;
    setStartingSetupMatch(true);
    try {
      const sportName = match.sportName || match.eventName || "Sports";
      if (isCricketSport(sportName)) {
        const overs = params.oversLimit || 20;
        const bowlerMax = params.maxOversPerBowler || Math.ceil(overs / 5);
        const balls = params.ballsPerOver || 6;
        await tournamentService.updateMatchConfigOverride(match.matchId, {
          sportType: "CRICKET",
          periodsCount: 2,
          mustWinByTwo: false,
          hasOvertime: false,
          hasPenaltyShootout: false,
          oversPerInnings: overs,
          maxOversPerBowler: bowlerMax,
          ballsPerOver: balls,
          noExtraRuns: params.houseRules?.enabled !== false && !!params.houseRules?.noExtraRuns,
          noFreeHits: params.houseRules?.enabled !== false && !!params.houseRules?.noFreeHits,
        });
        if (params.houseRules && typeof localStorage !== "undefined") {
          try {
            localStorage.setItem(`mc-match-${match.matchId}-house-rules`, JSON.stringify(params.houseRules));
          } catch {}
        }
      }
      if (params.tossWinnerTeamId && params.tossDecision) {
        try {
          await tournamentService.recordMatchToss(match.matchId, {
            tossWinnerTeamId: params.tossWinnerTeamId,
            tossDecision: params.tossDecision,
          });
        } catch (error) {
          if (isCricketSport(sportName)) throw error;
        }
      }
      clearSetupDraft(match.matchId);
      setScoreSetupFixture(null);
      setScoreSetupToss(null);
      setLiveScoringMatchId(match.matchId);
    } catch (error: any) {
      toast.error(error?.message || "Could not start scoring for this match.");
    } finally {
      setStartingSetupMatch(false);
    }
  };

  const activeIsCricket = isCricketSport(activeMatchSport);
  const activeIsTimeSport = isTimeSport(activeMatchSport);
  const activeSportType = getSportType(activeMatchSport) || "DEFAULT";

  const [venues, setVenues] = useState<Venue[]>([]);
  const [sportsMeta, setSportsMeta] = useState<SportMeta[]>([]);

  // ─── Tournament & Event selectors ───
  const [tournamentConfigs, setTournamentConfigs] = useState<ConfigInfo[]>([]);
  const [actualTournaments, setActualTournaments] = useState<TournamentDropdownItem[]>([]);
  const [rawDropdownEvents, setRawDropdownEvents] = useState<EventInfo[]>([]);
  const [communityEventsMeta, setCommunityEventsMeta] = useState<SportsEvent[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(() => {
    const raw = searchParams.get('configId');
    return raw && Number(raw) > 0 ? Number(raw) : null;
  });
  const [selectedActualTournamentId, setSelectedActualTournamentId] = useState<number | null>(() => {
    const raw = searchParams.get('tournamentId');
    return raw && Number(raw) > 0 ? Number(raw) : null;
  });
  const [selectedSportsEventId, setSelectedSportsEventId] = useState<number | null>(() => {
    const raw = searchParams.get('sportsEventId');
    return raw && Number(raw) > 0 ? Number(raw) : null;
  });
  const [selectedTournamentName, setSelectedTournamentName] = useState<string | null>(null);
  const [selectedSportFilter, setSelectedSportFilter] = useState<string>(() => searchParams.get('sport') || "All");
  const [selectedGenderFilter, setSelectedGenderFilter] = useState<string>(() => searchParams.get('gender') || "All");
  const [selectedFormatFilter, setSelectedFormatFilter] = useState<string>(() => searchParams.get('format') || "All");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>(() => searchParams.get('category') || "All");
  const [fixtureStatusFilter, setFixtureStatusFilter] = useState<string>(() => searchParams.get('status') || "All");
  const [bracketRefreshSignal, setBracketRefreshSignal] = useState(0);
  const [leaderboardViewType, setLeaderboardViewType] = useState<"auto" | "cricket" | "generic">("auto");

  // Stage admin tab config IDs (driven by TournamentEventSelector)
  const [stageManagerConfigId, setStageManagerConfigId] = useState<number>(0);
  const [publicationConfigId, setPublicationConfigId] = useState<number>(0);
  const [historyConfigId, setHistoryConfigId] = useState<number>(0);

  const metaLoadedRef = useRef(false);
  const needsMeta = activeTab === "Overview" || activeTab === "Setup Schedule" || activeTab === "Config" || activeTab === "Manual" || activeTab === "All Events" || activeTab === "My Matches";
  useEffect(() => {
    if (metaLoadedRef.current || !needsMeta) return;
    metaLoadedRef.current = true;
    venueService.getVenues(user?.communityId ?? null).then(setVenues).catch(() => {});
    sportsService.getSportsMeta().then(setSportsMeta).catch(() => {});
  }, [user?.communityId, needsMeta]);

  useEffect(() => {
    tournamentService.getConfigs()
      .then(cfgs => {
        setTournamentConfigs(cfgs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      tournamentService.getTournamentsForDropdown().catch(() => [] as TournamentDropdownItem[]),
      tournamentService.getEventsForDropdown().catch(() => [] as EventInfo[]),
      user?.communityId
        ? sportsService.getCommunityEvents(user.communityId).catch(() => [] as SportsEvent[])
        : Promise.resolve([] as SportsEvent[]),
    ]).then(([tournaments, events, communityEvents]) => {
      if (cancelled) return;
      setActualTournaments(tournaments);
      setRawDropdownEvents(events);
      setCommunityEventsMeta(communityEvents);
    });
    return () => { cancelled = true; };
  }, [user?.communityId]);

  const sportsEvents: EnrichedSportsEvent[] = useMemo(
    () => enrichSportsEvents(actualTournaments, rawDropdownEvents, communityEventsMeta, tournamentConfigs),
    [actualTournaments, rawDropdownEvents, communityEventsMeta, tournamentConfigs]
  );

  const allEventsTournamentScoped = useMemo(() => {
    const tournament = actualTournaments.find(item => Number(item.id) === selectedActualTournamentId);
    const tournamentName = String(tournament?.name || "").trim().toLowerCase();
    return sportsEvents.filter(event => {
      if (String(event.status || "").toUpperCase() === "CANCELLED") return false;
      if (selectedActualTournamentId === null) return true;
      return Number(event.tournamentId) === selectedActualTournamentId ||
        (tournamentName !== "" && String(event.tournamentName || "").trim().toLowerCase() === tournamentName);
    });
  }, [sportsEvents, actualTournaments, selectedActualTournamentId]);

  const allEventsSportOptions = useMemo(() => Array.from(new Set(
    allEventsTournamentScoped.map(event => String(event.sportName || "").trim()).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b)), [allEventsTournamentScoped]);

  const allEventsSportScoped = useMemo(() => allEventsTournamentScoped.filter(event =>
    selectedSportFilter === "All" || normalizeScheduleFilterValue(event.sportName) === normalizeScheduleFilterValue(selectedSportFilter)
  ), [allEventsTournamentScoped, selectedSportFilter]);

  const allEventsGenderOptions = useMemo(() => Array.from(new Set(
    allEventsSportScoped.map(getEventGenderValue).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b)), [allEventsSportScoped]);

  const allEventsGenderScoped = useMemo(() => allEventsSportScoped.filter(event =>
    selectedGenderFilter === "All" || getEventGenderValue(event) === normalizeScheduleFilterValue(selectedGenderFilter)
  ), [allEventsSportScoped, selectedGenderFilter]);

  const allEventsFormatOptions = useMemo(() => Array.from(new Set(
    allEventsGenderScoped.flatMap(getEventFormatValues)
  )).sort((a, b) => a.localeCompare(b)), [allEventsGenderScoped]);

  const allEventsFilteredEvents = useMemo(() => allEventsGenderScoped.filter(event =>
    selectedFormatFilter === "All" || getEventFormatValues(event).includes(normalizeScheduleFilterValue(selectedFormatFilter))
  ), [allEventsGenderScoped, selectedFormatFilter]);

  const allEventsPickerOptions = useMemo(() => allEventsFilteredEvents.map(event => {
    const config = tournamentConfigs.find(item => Number(item.eventId) === Number(event.id));
    const matchCount = config ? fixturesList.filter(fixture => fixture.configId === config.id).length : 0;
    const detail = [
      getEventGenderValue(event) ? formatScheduleFilterLabel(getEventGenderValue(event)) : "",
      getEventFormatValues(event).map(formatScheduleFilterLabel).join(" / "),
      event.categoriesLabel,
      `${matchCount} match${matchCount === 1 ? "" : "es"}`,
    ].filter(Boolean).join(" · ");
    return {
      event,
      config,
      matchCount,
      detail,
      searchValue: [event.name, event.sportName, event.gender, ...getEventFormatValues(event), event.categoriesLabel, event.tournamentName].filter(Boolean).join(" "),
    };
  }).sort((a, b) => (b.matchCount - a.matchCount) || a.event.name.localeCompare(b.event.name)), [allEventsFilteredEvents, tournamentConfigs, fixturesList]);

  const {
    allTournamentOptions: tournamentOptions,
    selectableTournaments,
    selectableSports,
    selectableCategories,
    selectableEvents,
    categoriesByConfigId,
  } = useMemo(
    () =>
      buildCascadingScheduleData({
        tournaments: actualTournaments,
        events: sportsEvents,
        configs: tournamentConfigs,
        fixtures: fixturesList,
        isAdmin,
        selectedTournamentId: selectedActualTournamentId,
        selectedSport: selectedSportFilter,
        selectedCategory: selectedCategoryFilter,
        selectedSportsEventId,
      }),
    [
      actualTournaments,
      sportsEvents,
      tournamentConfigs,
      fixturesList,
      isAdmin,
      selectedActualTournamentId,
      selectedSportFilter,
      selectedCategoryFilter,
      selectedSportsEventId,
    ]
  );

  // Sync external URL navigation (e.g., <Link> clicks or browser back/forward) into component state
  useEffect(() => {
    if (searchParamsString === lastSyncedSearchRef.current) return;
    lastSyncedSearchRef.current = searchParamsString;

    const nextTab = parseScheduleTabParam(searchParams.get('tab'), {
      isAdmin,
      isSportsAdminOnly,
      eventId,
    });
    const cidParam = searchParams.get('configId');
    const nextConfigId = cidParam && Number.isFinite(Number(cidParam)) ? Number(cidParam) : null;
    const nextEventId = searchParams.get('eventId') || eventId || undefined;

    setActiveTab(nextTab);
    setSetupScheduleConfigId(nextConfigId);
    setSetupScheduleEventId(nextEventId);
  }, [searchParamsString, searchParams, isAdmin, isSportsAdminOnly, eventId]);

  // Sync active filter state to URL searchParams so refreshing stays in exact view/selection
  useEffect(() => {
    if (searchParamsString !== lastSyncedSearchRef.current) return;
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', getScheduleTabSlug(activeTab));
      if (selectedActualTournamentId !== null) next.set('tournamentId', String(selectedActualTournamentId));
      else next.delete('tournamentId');
      if (selectedSportsEventId !== null) next.set('sportsEventId', String(selectedSportsEventId));
      else next.delete('sportsEventId');
      if (activeTab === "Setup Schedule") {
        if (setupScheduleConfigId !== null) next.set('configId', String(setupScheduleConfigId));
        else next.delete('configId');
        if (setupScheduleEventId) next.set('eventId', String(setupScheduleEventId));
        else if (!eventId) next.delete('eventId');
      } else {
        if (selectedTournamentId !== null) next.set('configId', String(selectedTournamentId));
        else next.delete('configId');
      }
      if (selectedSportFilter && selectedSportFilter !== 'All') next.set('sport', selectedSportFilter);
      else next.delete('sport');
      if (selectedGenderFilter && selectedGenderFilter !== 'All') next.set('gender', selectedGenderFilter);
      else next.delete('gender');
      if (selectedFormatFilter && selectedFormatFilter !== 'All') next.set('format', selectedFormatFilter);
      else next.delete('format');
      if (selectedCategoryFilter && selectedCategoryFilter !== 'All') next.set('category', selectedCategoryFilter);
      else next.delete('category');
      if (fixtureStatusFilter && fixtureStatusFilter !== 'All') next.set('status', fixtureStatusFilter);
      else next.delete('status');
      const nextStr = next.toString();
      lastSyncedSearchRef.current = nextStr;
      if (nextStr === prev.toString()) return prev;
      return next;
    }, { replace: true });
  }, [
    searchParamsString,
    activeTab,
    setupScheduleConfigId,
    setupScheduleEventId,
    eventId,
    selectedActualTournamentId,
    selectedSportsEventId,
    selectedTournamentId,
    selectedSportFilter,
    selectedGenderFilter,
    selectedFormatFilter,
    selectedCategoryFilter,
    fixtureStatusFilter,
    setSearchParams,
  ]);

  const activeActualTournament = useMemo(() => (
    tournamentOptions.find(option => option.id === selectedActualTournamentId)?.tournament || null
  ), [tournamentOptions, selectedActualTournamentId]);

  const activeTournamentName = useMemo(() => {
    if (selectedTournamentName) return selectedTournamentName;
    return activeActualTournament?.name?.trim() || '';
  }, [activeActualTournament, selectedTournamentName]);

  const eventsForActiveTournament = useMemo(
    () => selectableEvents.map(item => item.event),
    [selectableEvents]
  );

  const configsForActiveTournament = useMemo(() => {
    const eventIds = new Set(eventsForActiveTournament.map(event => Number(event.id)));
    return tournamentConfigs.filter(config => eventIds.has(Number(config.eventId)));
  }, [eventsForActiveTournament, tournamentConfigs]);

  const handleSelectTournamentFilter = useCallback((rawId: string) => {
    const selectedId = rawId ? Number(rawId) : null;
    const tournament = tournamentOptions.find(option => option.id === selectedId) || null;
    setSelectedActualTournamentId(selectedId);
    setSelectedTournamentName(tournament?.name || null);
    setSelectedTournamentId(null);

    if (selectedId === null) {
      setSelectedSportsEventId(null);
      return;
    }

    const tournamentEvents = tournament?.relatedEvents || [];
    if (
      selectedSportFilter !== "All" &&
      !tournamentEvents.some(ev => ev.sportName.toLowerCase().includes(selectedSportFilter.toLowerCase()))
    ) {
      setSelectedSportFilter("All");
      setFixtureSportFilter("All");
    }
    if (
      selectedCategoryFilter !== "All" &&
      !tournamentEvents.some(ev => ev.categories.some(c => c.toLowerCase() === selectedCategoryFilter.toLowerCase()))
    ) {
      setSelectedCategoryFilter("All");
    }
    if (
      selectedSportsEventId !== null &&
      !tournamentEvents.some(ev => Number(ev.id) === selectedSportsEventId)
    ) {
      setSelectedSportsEventId(null);
    }
  }, [tournamentOptions, selectedSportFilter, selectedCategoryFilter, selectedSportsEventId]);

  const handleSelectSportFilter = useCallback((nextSport: string) => {
    const normalized = nextSport || "All";
    setSelectedSportFilter(normalized);
    setFixtureSportFilter(normalized);
    if (normalized === "All") return;

    if (selectedSportsEventId !== null) {
      const currentEvent = sportsEvents.find(ev => Number(ev.id) === selectedSportsEventId);
      if (currentEvent && !currentEvent.sportName.toLowerCase().includes(normalized.toLowerCase())) {
        setSelectedSportsEventId(null);
        setSelectedTournamentId(null);
      }
    }
    if (selectedCategoryFilter !== "All") {
      const hasCatUnderSport = sportsEvents.some(
        ev =>
          ev.sportName.toLowerCase().includes(normalized.toLowerCase()) &&
          ev.categories.some(c => c.toLowerCase() === selectedCategoryFilter.toLowerCase())
      );
      if (!hasCatUnderSport) {
        setSelectedCategoryFilter("All");
      }
    }
  }, [sportsEvents, selectedSportsEventId, selectedCategoryFilter]);

  const handleSelectCategoryFilter = useCallback((nextCategory: string) => {
    const normalized = nextCategory || "All";
    setSelectedCategoryFilter(normalized);
    if (normalized === "All") return;

    if (selectedSportsEventId !== null) {
      const currentEvent = sportsEvents.find(ev => Number(ev.id) === selectedSportsEventId);
      if (currentEvent && !currentEvent.categories.some(c => c.toLowerCase() === normalized.toLowerCase())) {
        setSelectedSportsEventId(null);
        setSelectedTournamentId(null);
      }
    }
  }, [sportsEvents, selectedSportsEventId]);

  const handleSelectSportsEventFilter = useCallback((rawEventId: string) => {
    const nextEventId = rawEventId ? Number(rawEventId) : null;
    setSelectedSportsEventId(nextEventId);
    if (nextEventId === null) {
      setSelectedTournamentId(null);
      return;
    }
    const matchedOpt = selectableEvents.find(item => Number(item.event.id) === nextEventId);
    const ev = matchedOpt?.event || sportsEvents.find(item => Number(item.id) === nextEventId);
    const cfg = matchedOpt?.config || tournamentConfigs.find(c => Number(c.eventId) === nextEventId);
    setSelectedTournamentId(cfg?.id ?? null);
    if (ev?.sportName) {
      setSelectedSportFilter(ev.sportName);
      setFixtureSportFilter(ev.sportName);
    }
    if (ev) {
      setSelectedGenderFilter(getEventGenderValue(ev) || "All");
      const formats = getEventFormatValues(ev);
      setSelectedFormatFilter(formats.length === 1 ? formats[0] : "All");
    }
    if (ev?.tournamentId && selectedActualTournamentId === null) {
      const tOpt = tournamentOptions.find(t => t.id === Number(ev.tournamentId));
      if (tOpt) {
        setSelectedActualTournamentId(tOpt.id);
        setSelectedTournamentName(tOpt.name);
      }
    }
  }, [selectableEvents, sportsEvents, tournamentConfigs, selectedActualTournamentId, tournamentOptions]);

  const handleAllEventsTournamentFilter = useCallback((rawId: string) => {
    setSelectedSportFilter("All");
    setFixtureSportFilter("All");
    setSelectedGenderFilter("All");
    setSelectedFormatFilter("All");
    setSelectedCategoryFilter("All");
    setSelectedSportsEventId(null);
    handleSelectTournamentFilter(rawId);
  }, [handleSelectTournamentFilter]);

  const handleAllEventsSportFilter = useCallback((nextSport: string) => {
    setSelectedGenderFilter("All");
    setSelectedFormatFilter("All");
    setSelectedCategoryFilter("All");
    setSelectedSportsEventId(null);
    setSelectedTournamentId(null);
    handleSelectSportFilter(nextSport || "All");
  }, [handleSelectSportFilter]);

  const handleAllEventsGenderFilter = useCallback((nextGender: string) => {
    setSelectedGenderFilter(nextGender || "All");
    setSelectedFormatFilter("All");
    setSelectedSportsEventId(null);
    setSelectedTournamentId(null);
    setSelectedCategoryFilter("All");
  }, []);

  const handleAllEventsFormatFilter = useCallback((nextFormat: string) => {
    setSelectedFormatFilter(nextFormat || "All");
    setSelectedSportsEventId(null);
    setSelectedTournamentId(null);
    setSelectedCategoryFilter("All");
  }, []);

  const clearAllScheduleFilters = useCallback(() => {
    setSelectedActualTournamentId(null);
    setSelectedTournamentName(null);
    setSelectedSportsEventId(null);
    setSelectedTournamentId(null);
    setSelectedSportFilter("All");
    setFixtureSportFilter("All");
    setSelectedGenderFilter("All");
    setSelectedFormatFilter("All");
    setSelectedCategoryFilter("All");
    setFixtureStageFilter("ALL");
    setFixtureDateFilter(null);
  }, []);


  const handleFixtureSave = () => {
    if (!fixtureName.trim() || !fixtureSport || !fixtureVenue || !fixtureDate || !fixtureTime || !fixtureTeam1 || !fixtureTeam2) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (editingFixtureId !== null) {
      setFixturesList(prev => prev.map(f => f.id === editingFixtureId ? {
        ...f,
        name: fixtureName,
        sport: fixtureSport,
        venue: fixtureVenue,
        date: fixtureDate,
        time: fixtureTime,
        team1: fixtureTeam1,
        team2: fixtureTeam2,
        status: fixtureStatus,
        score1: fixtureScore1,
        score2: fixtureScore2
      } : f));
      toast.success("Fixture updated successfully");
    } else {
      const newFixture = {
        id: Date.now(),
        name: fixtureName,
        sport: fixtureSport,
        venue: fixtureVenue,
        date: fixtureDate,
        time: fixtureTime,
        team1: fixtureTeam1,
        team2: fixtureTeam2,
        status: fixtureStatus,
        score1: fixtureScore1,
        score2: fixtureScore2
      };
      setFixturesList(prev => [...prev, newFixture]);
      toast.success("Fixture added successfully");
    }

    resetFixtureForm();
  };

  const handleFixtureEdit = (f: any) => {
    setEditingFixtureId(f.id);
    setFixtureName(f.name);
    setFixtureSport(f.sport);
    setFixtureVenue(f.venue);
    setFixtureDate(f.date);
    setFixtureTime(f.time);
    setFixtureTeam1(f.team1);
    setFixtureTeam2(f.team2);
    setFixtureStatus(f.status);
    setFixtureScore1(f.score1);
    setFixtureScore2(f.score2);
    setShowFixtureForm(true);
  };

  const handleFixtureDelete = async (id: number) => {
    const confirmed = await confirmAction(
      "Delete Fixture",
      "Are you sure you want to delete this fixture?"
    );
    if (!confirmed) return;
    const fixture = fixturesList.find(f => f.id === id);
    if (!fixture?.matchId) {
      toast.error("Only saved tournament matches can be deleted here.");
      return;
    }
    try {
      await tournamentService.deleteMatch(fixture.matchId);
      setFixturesList(prev => prev.filter(f => f.id !== id));
      toast.success("Match deleted successfully");
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete match");
    }
  };

  const [scoreSaving, setScoreSaving] = useState(false);
  const [scoreWinnerId, setScoreWinnerId] = useState<number | null>(null);
  const [scoreWinnerSide, setScoreWinnerSide] = useState<"A" | "B" | null>(null);
  const [scoreWinnerName, setScoreWinnerName] = useState("");
  const [scoreResultType, setScoreResultType] = useState("WIN");
  const [scoreMatchNotes, setScoreMatchNotes] = useState("");
  const [scoreTossWinnerSide, setScoreTossWinnerSide] = useState<"A" | "B" | "">("");
  const [scoreTossDecision, setScoreTossDecision] = useState<"BAT" | "BOWL" | "">("");
  const [setGames, setSetGames] = useState<SetScoreEntry[]>([
    { teamA: "", teamB: "" },
    { teamA: "", teamB: "" },
    { teamA: "", teamB: "" },
  ]);
  const [scoreModalSetConfig, setScoreModalSetConfig] = useState<EffectiveSetConfig | null>(null);
  const [scoreModalConfigLoading, setScoreModalConfigLoading] = useState(false);
  const [cricketTeamAScore, setCricketTeamAScore] = useState<ManualCricketInnings>(emptyCricketInnings);
  const [cricketTeamBScore, setCricketTeamBScore] = useState<ManualCricketInnings>(emptyCricketInnings);
  const [cricketPlayersA, setCricketPlayersA] = useState<{ id: number; name: string }[]>([]);
  const [cricketPlayersB, setCricketPlayersB] = useState<{ id: number; name: string }[]>([]);
  const [cricketRosterLoading, setCricketRosterLoading] = useState(false);
  const [scoreModalTeamAId, setScoreModalTeamAId] = useState("");
  const [scoreModalTeamBId, setScoreModalTeamBId] = useState("");
  const [scoreModalAllowDuplicate, setScoreModalAllowDuplicate] = useState(false);
  const [applyingScoreTeams, setApplyingScoreTeams] = useState(false);
  const [scorePreserveDownstream, setScorePreserveDownstream] = useState(false);

  const loadAssignableTeamsForConfig = useCallback(async (configId?: number | null): Promise<AssignableTeamOption[]> => {
    if (!configId) return [];
    const cached = pickerTeamsByConfig[configId];
    if (cached && cached.length > 0) return cached;
    setLoadingPickerConfigId(configId);
    try {
      const rawTeams = await tournamentService.getConfigTeams(configId);
      const listTeams = fixturesList
        .filter((f) => Number(f.configId) === Number(configId))
        .flatMap((f) => [
          { id: f.teamAId, name: f.team1, flat: f.team1Flat },
          { id: f.teamBId, name: f.team2, flat: f.team2Flat },
        ]);
      const normalized = extractAssignableTeams(rawTeams, listTeams);
      setPickerTeamsByConfig((prev) => ({ ...prev, [configId]: normalized }));
      return normalized;
    } catch {
      return [];
    } finally {
      setLoadingPickerConfigId((prev) => (prev === configId ? null : prev));
    }
  }, [pickerTeamsByConfig, fixturesList]);

  const applyParticipantAssignmentToFixture = useCallback(async (
    fixture: any,
    teamAIdStr: string,
    teamBIdStr: string,
    allowDuplicate: boolean
  ) => {
    if (!fixture?.matchId) throw new Error("Match record is required to assign participants.");
    const nextA = teamAIdStr ? Number(teamAIdStr) : null;
    const nextB = teamBIdStr ? Number(teamBIdStr) : null;
    if (!nextA && !nextB) {
      throw new Error("Select at least one player or team to assign.");
    }
    if (nextA && nextB && nextA === nextB) {
      throw new Error("Participant 1 and Participant 2 must be different.");
    }
    const teams = fixture.configId ? await loadAssignableTeamsForConfig(fixture.configId) : [];
    const updated = await tournamentService.updateKnockoutMatchParticipants(fixture.matchId, {
      teamAId: nextA,
      teamBId: nextB,
      allowDuplicateInRound: allowDuplicate,
    });
    const teamAObj = nextA ? teams.find((t) => t.id === nextA) : undefined;
    const teamBObj = nextB ? teams.find((t) => t.id === nextB) : undefined;
    const resolvedAId = updated?.teamAId ?? nextA ?? fixture.teamAId;
    const resolvedBId = updated?.teamBId ?? nextB ?? fixture.teamBId;
    const resolvedAName = updated?.teamAName || teamAObj?.name || fixture.team1;
    const resolvedBName = updated?.teamBName || teamBObj?.name || fixture.team2;
    const resolvedAFlat = updated?.teamAFlat ?? teamAObj?.flat ?? fixture.team1Flat;
    const resolvedBFlat = updated?.teamBFlat ?? teamBObj?.flat ?? fixture.team2Flat;

    setFixturesList((prev) =>
      prev.map((f) =>
        f.matchId === fixture.matchId
          ? {
              ...f,
              teamAId: resolvedAId,
              teamBId: resolvedBId,
              team1: resolvedAName,
              team2: resolvedBName,
              team1Flat: resolvedAFlat,
              team2Flat: resolvedBFlat,
            }
          : f
      )
    );
    setBracketRefreshSignal((prev) => prev + 1);
    return {
      teamAId: resolvedAId,
      teamBId: resolvedBId,
      team1: resolvedAName,
      team2: resolvedBName,
      team1Flat: resolvedAFlat,
      team2Flat: resolvedBFlat,
    };
  }, [loadAssignableTeamsForConfig]);

  useEffect(() => {
    if (!confirmGoLiveFixture) {
      setGoLiveTeamAId("");
      setGoLiveTeamBId("");
      setGoLiveAllowDuplicate(false);
      return;
    }
    setGoLiveTeamAId(confirmGoLiveFixture.teamAId ? String(confirmGoLiveFixture.teamAId) : "");
    setGoLiveTeamBId(confirmGoLiveFixture.teamBId ? String(confirmGoLiveFixture.teamBId) : "");
    setGoLiveAllowDuplicate(false);
    if (confirmGoLiveFixture.configId) {
      void loadAssignableTeamsForConfig(confirmGoLiveFixture.configId);
    }
  }, [confirmGoLiveFixture, loadAssignableTeamsForConfig]);

  const openFixtureTeamsEditor = (fixture: any) => {
    setEditingTeamsFixture(fixture);
    setEditFixtureTeamAId(fixture.teamAId ? String(fixture.teamAId) : "");
    setEditFixtureTeamBId(fixture.teamBId ? String(fixture.teamBId) : "");
    setEditFixtureAllowDuplicate(false);
    if (fixture.configId) {
      void loadAssignableTeamsForConfig(fixture.configId);
    }
  };

  const openScoreEntry = async (fixture: (typeof fixturesList)[number]) => {
    setScoringFixtureId(fixture.id);
    setFixtureScore1(fixture.score1 || "");
    setFixtureScore2(fixture.score2 || "");

    const initialWinnerSide: "A" | "B" | null =
      (fixture.winnerTeamId && fixture.teamAId && Number(fixture.winnerTeamId) === Number(fixture.teamAId)) ||
      (fixture.winnerName && fixture.team1 && fixture.winnerName.trim().toLowerCase() === fixture.team1.trim().toLowerCase())
        ? "A"
        : (fixture.winnerTeamId && fixture.teamBId && Number(fixture.winnerTeamId) === Number(fixture.teamBId)) ||
            (fixture.winnerName && fixture.team2 && fixture.winnerName.trim().toLowerCase() === fixture.team2.trim().toLowerCase())
          ? "B"
          : null;

    setScoreWinnerId(fixture.winnerTeamId ?? null);
    setScoreWinnerSide(initialWinnerSide);
    setScoreWinnerName(fixture.winnerName || "");
    setScoreResultType("WIN");
    setScoreMatchNotes("");
    setScoreTossWinnerSide("");
    setScoreTossDecision("");
    setScoreModalTeamAId(fixture.teamAId ? String(fixture.teamAId) : "");
    setScoreModalTeamBId(fixture.teamBId ? String(fixture.teamBId) : "");
    setScoreModalAllowDuplicate(false);
    const downstreamAlreadyActive = Boolean(
      fixture.winnerAdvancesToMatchId &&
      fixturesList.some(
        (candidate) =>
          Number(candidate.matchId) === Number(fixture.winnerAdvancesToMatchId) &&
          (candidate.status === "LIVE" || candidate.status === "COMPLETED")
      )
    );
    setScorePreserveDownstream(downstreamAlreadyActive);
    if (fixture.configId) {
      void loadAssignableTeamsForConfig(fixture.configId);
    }

    const isSetSport = isSetBasedSportName(fixture.sport);
    const fallbackSetCfg = isSetSport ? resolveEffectiveSetConfig(fixture.sport) : null;
    setScoreModalSetConfig(fallbackSetCfg);
    setSetGames(buildSetEntries(fallbackSetCfg?.periodsCount ?? 3));
    setScoreModalConfigLoading(Boolean(isSetSport && (fixture.matchId || fixture.configId)));
    setCricketTeamAScore(emptyCricketInnings());
    setCricketTeamBScore(emptyCricketInnings());
    setCricketPlayersA([]);
    setCricketPlayersB([]);
    setCricketRosterLoading(false);
    setShowScoreModal(true);

    if (isSetSport && (fixture.matchId || fixture.configId)) {
      try {
        const [matchCfg, eventCfg, defaultCfg, matchState] = await Promise.all([
          fixture.matchId ? tournamentService.getMatchScoringConfig(fixture.matchId).catch(() => null) : Promise.resolve(null),
          fixture.configId ? tournamentService.getScoringConfig(fixture.configId).catch(() => null) : Promise.resolve(null),
          tournamentService.getDefaultScoringConfig(normalizeSportCode(fixture.sport)).catch(() => null),
          fixture.matchId ? tournamentService.getGenericMatchState(fixture.matchId).catch(() => null) : Promise.resolve(null),
        ]);
        const resolved = resolveEffectiveSetConfig(
          fixture.sport,
          matchCfg ?? matchState?.scoringConfig ?? eventCfg,
          defaultCfg ?? eventCfg
        );
        setScoreModalSetConfig(resolved);
        setSetGames(buildSetEntries(resolved.periodsCount, matchState?.periods));
      } finally {
        setScoreModalConfigLoading(false);
      }
    }

    if (!isCricketSport(fixture.sport) && fixture.matchId && fixture.status === "COMPLETED") {
      void tournamentService.getMatchDetail(fixture.matchId).then((detail) => {
        if (!detail) return;
        if (detail.resultType) setScoreResultType(detail.resultType);
        if (detail.matchNotes) setScoreMatchNotes(detail.matchNotes);
      }).catch(() => {});
    }

    if (isCricketSport(fixture.sport) && (fixture.configId || fixture.matchId)) {
      setCricketRosterLoading(true);
      try {
        const [teams, detail, liveState] = await Promise.all([
          fixture.configId ? tournamentService.getConfigTeams(fixture.configId).catch(() => []) : Promise.resolve([]),
          fixture.matchId
            ? tournamentService.getMatchDetail(fixture.matchId).catch(() => null)
            : Promise.resolve(null),
          fixture.matchId && fixture.status === "COMPLETED"
            ? tournamentService.getLiveMatchState(fixture.matchId).catch(() => null)
            : Promise.resolve(null),
        ]);
        const normalizeRoster = (teamId?: number) => {
          const team = teams.find((item: any) => Number(item.id) === Number(teamId));
          return Array.isArray(team?.players)
            ? team.players.map((player: any) => ({
                id: Number(player.id ?? player.playerId),
                name: String(player.playerName ?? player.name ?? "").trim(),
              })).filter((player: any) => Number.isFinite(player.id) && player.id > 0 && player.name)
            : [];
        };
        const rosterA = normalizeRoster(fixture.teamAId);
        const rosterB = normalizeRoster(fixture.teamBId);
        setCricketPlayersA(rosterA);
        setCricketPlayersB(rosterB);

        const normTeamName = (value?: string | null) =>
          (value || "").trim().replace(/\s+/g, " ").toLowerCase();

        const summaryFallback = (scoreText?: string | null): ManualCricketInnings | null => {
          const parsed = parseCricketScoreSummary(scoreText);
          if (!parsed) return null;
          return {
            ...emptyCricketInnings(),
            runs: String(parsed.runs),
            wickets: String(parsed.wickets),
            overs: parsed.overs,
          };
        };

        if (detail) {
          if (detail.resultType) setScoreResultType(detail.resultType);
          if (detail.matchNotes || detail.winMargin) {
            setScoreMatchNotes(detail.matchNotes || detail.winMargin || "");
          }
          if (detail.winnerName) {
            const winNorm = normTeamName(detail.winnerName);
            if (fixture.team1 && winNorm === normTeamName(fixture.team1)) {
              setScoreWinnerSide("A");
              if (fixture.teamAId) setScoreWinnerId(fixture.teamAId);
              setScoreWinnerName(detail.winnerName);
            } else if (fixture.team2 && winNorm === normTeamName(fixture.team2)) {
              setScoreWinnerSide("B");
              if (fixture.teamBId) setScoreWinnerId(fixture.teamBId);
              setScoreWinnerName(detail.winnerName);
            }
          }
          if (detail.tossWinnerName) {
            if (fixture.team1 && normTeamName(detail.tossWinnerName) === normTeamName(fixture.team1)) {
              setScoreTossWinnerSide("A");
            } else if (fixture.team2 && normTeamName(detail.tossWinnerName) === normTeamName(fixture.team2)) {
              setScoreTossWinnerSide("B");
            }
          }
          if (detail.tossDecision === "BAT" || detail.tossDecision === "BOWL") {
            setScoreTossDecision(detail.tossDecision);
          }

          const toManualInnings = (
            inn: NonNullable<typeof detail.innings>[number] | undefined,
            opponentRoster: { id: number; name: string }[]
          ): ManualCricketInnings => {
            if (!inn) return emptyCricketInnings();
            const findIdByName = (name?: string) => {
              if (!name) return "";
              const found = opponentRoster.find((p) => normTeamName(p.name) === normTeamName(name));
              return found ? String(found.id) : "";
            };
            const parseExtra = (label: string) => {
              const m = inn.extrasDetail?.match(new RegExp(`\\b${label}\\s+(\\d+)`, "i"));
              return m ? m[1] : "";
            };
            return {
              runs: String(inn.totalRuns ?? ""),
              wickets: String(inn.totalWickets ?? ""),
              overs: String(inn.totalOvers ?? ""),
              byes: parseExtra("b"),
              legByes: parseExtra("lb"),
              wides: parseExtra("w"),
              noBalls: parseExtra("nb"),
              penalty: parseExtra("p"),
              fallOfWickets: inn.fallOfWickets || "",
              batting: (inn.batting || []).map((row) => ({
                playerId: String(row.playerId),
                runsScored: String(row.runsScored ?? 0),
                ballsFaced: String(row.ballsFaced ?? 0),
                fours: String(row.fours ?? 0),
                sixes: String(row.sixes ?? 0),
                dismissalType: row.dismissalType || "",
                dismissedByPlayerId: findIdByName(row.dismissedBy),
                fielderPlayerId: findIdByName(row.fielder),
              })),
              bowling: (inn.bowling || []).map((row) => ({
                playerId: String(row.playerId),
                oversBowled: String(row.oversBowled ?? "0.0"),
                maidens: String(row.maidens ?? 0),
                runsConceded: String(row.runsConceded ?? 0),
                wicketsTaken: String(row.wicketsTaken ?? 0),
                dotBalls: String(row.dotBalls ?? 0),
                wides: String(row.wides ?? 0),
                noBalls: String(row.noBalls ?? 0),
              })),
            };
          };

          const findInningsForSide = (teamId?: number, teamName?: string) => {
            if (!detail.innings?.length) return undefined;
            if (teamId != null) {
              const byId = detail.innings.find(
                (inn) => inn.battingTeamId != null && Number(inn.battingTeamId) === Number(teamId)
              );
              if (byId) return byId;
            }
            if (teamName) {
              return detail.innings.find((inn) => normTeamName(inn.battingTeamName) === normTeamName(teamName));
            }
            return undefined;
          };

          const innA = findInningsForSide(fixture.teamAId, fixture.team1);
          const innB = findInningsForSide(fixture.teamBId, fixture.team2);
          const fromLive = (sideId?: number, sideName?: string): ManualCricketInnings | null => {
            if (!liveState) return null;
            const liveInn = [liveState.innings1, liveState.innings2].find(
              (item) =>
                item &&
                ((sideId != null && item.battingTeamId != null && Number(item.battingTeamId) === Number(sideId)) ||
                  (sideName && normTeamName(item.battingTeamName) === normTeamName(sideName)))
            );
            if (!liveInn || (liveInn.totalRuns === 0 && liveInn.totalWickets === 0 && liveInn.totalOvers === "0.0")) {
              return null;
            }
            return {
              ...emptyCricketInnings(),
              runs: String(liveInn.totalRuns ?? 0),
              wickets: String(liveInn.totalWickets ?? 0),
              overs: String(liveInn.totalOvers || "0.0"),
              batting: (liveInn.batters || []).map((row) => ({
                playerId: String(row.playerId),
                runsScored: String(row.runs ?? 0),
                ballsFaced: String(row.balls ?? 0),
                fours: String(row.fours ?? 0),
                sixes: String(row.sixes ?? 0),
                dismissalType: row.dismissalText ? row.dismissalText.toUpperCase().replace(/\s+/g, "_") : "",
                dismissedByPlayerId: "",
                fielderPlayerId: "",
              })),
              bowling: (liveInn.bowlers || []).map((row) => ({
                playerId: String(row.playerId),
                oversBowled: String(row.overs || "0.0"),
                maidens: String(row.maidens ?? 0),
                runsConceded: String(row.runs ?? 0),
                wicketsTaken: String(row.wickets ?? 0),
                dotBalls: String(row.dots ?? 0),
                wides: "0",
                noBalls: "0",
              })),
            };
          };

          const resolvedA = innA
            ? toManualInnings(innA, rosterB)
            : summaryFallback(detail.scoreTeamA ?? fixture.score1) ?? fromLive(fixture.teamAId, fixture.team1);
          const resolvedB = innB
            ? toManualInnings(innB, rosterA)
            : summaryFallback(detail.scoreTeamB ?? fixture.score2) ?? fromLive(fixture.teamBId, fixture.team2);

          if (resolvedA) setCricketTeamAScore(resolvedA);
          if (resolvedB) setCricketTeamBScore(resolvedB);
        } else {
          const fallbackA = summaryFallback(fixture.score1);
          const fallbackB = summaryFallback(fixture.score2);
          if (fallbackA) setCricketTeamAScore(fallbackA);
          if (fallbackB) setCricketTeamBScore(fallbackB);
        }
      } catch {
        toast.error("Could not load team rosters for the cricket scorecard.");
      } finally {
        setCricketRosterLoading(false);
      }
    }
  };

  const handleScoreUpdateSubmit = async () => {
    if (scoringFixtureId === null) return;
    const fixture = fixturesList.find(f => f.id === scoringFixtureId);
    if (!fixture) return;
    if (!fixture.matchId) {
      toast.error("This fixture is not linked to a saved match record.");
      return;
    }
    const requiredMatchId = fixture.matchId;
    if (isCricketSport(fixture.sport) && Boolean(scoreTossWinnerSide) !== Boolean(scoreTossDecision)) {
      toast.error("Choose both the toss winner and their decision, or leave both blank.");
      return;
    }

    const isCricketFixture = isCricketSport(fixture.sport);
    const isSetSportFixture = isSetBasedSportName(fixture.sport);
    const effectiveSetConfig = scoreModalSetConfig || resolveEffectiveSetConfig(fixture.sport);
    const setResultValidation = isSetSportFixture
      ? validateAndSummarizeSetScores(setGames, effectiveSetConfig, scoreWinnerSide, scoreResultType)
      : null;

    if (isCricketFixture && [cricketTeamAScore, cricketTeamBScore].some(score =>
      !score.runs.trim() || !score.wickets.trim() || !score.overs.trim()
    )) {
      toast.error("Enter runs, wickets, and overs for both innings before saving.");
      return;
    }
    if (isCricketFixture && [cricketTeamAScore, cricketTeamBScore].some(score =>
      !/^\d+$/.test(score.runs) || !/^\d{1,2}$/.test(score.wickets) || Number(score.wickets) > 10 ||
      !/^\d+(?:\.[0-5])?$/.test(score.overs) ||
      [score.byes, score.legByes, score.wides, score.noBalls, score.penalty].some(value => value.trim() && !/^\d+$/.test(value)) ||
      score.batting.some(row => !row.playerId || !/^\d+$/.test(row.runsScored) || !/^\d+$/.test(row.ballsFaced) || !/^\d+$/.test(row.fours) || !/^\d+$/.test(row.sixes)) ||
      score.bowling.some(row => !row.playerId || !/^\d+(?:\.[0-5])?$/.test(row.oversBowled) || !/^\d+$/.test(row.maidens) || !/^\d+$/.test(row.runsConceded) || !/^\d+$/.test(row.wicketsTaken) || !/^\d+$/.test(row.dotBalls) || !/^\d+$/.test(row.wides) || !/^\d+$/.test(row.noBalls))
    )) {
      toast.error("Complete every cricket scorecard row with valid runs, balls, overs, and bowling figures.");
      return;
    }
    if (isCricketFixture && [cricketTeamAScore, cricketTeamBScore].some(score => {
      if (score.batting.length === 0) return false;
      const batterRuns = score.batting.reduce((total, row) => total + (Number(row.runsScored) || 0), 0);
      const extras = [score.byes, score.legByes, score.wides, score.noBalls, score.penalty].reduce((total, value) => total + (Number(value) || 0), 0);
      return batterRuns + extras !== Number(score.runs);
    })) {
      toast.error("Each innings total must equal batter runs plus extras.");
      return;
    }
    if (isSetSportFixture && setResultValidation && !setResultValidation.valid) {
      toast.error(setResultValidation.error || "Check the set scores before saving.");
      return;
    }

    const hasExplicitWinnerResult = ["WIN", "WALK_OVER", "FORFEIT"].includes(scoreResultType);
    const winnerId = !hasExplicitWinnerResult ? null : scoreWinnerId;
    const cricketRunsA = Number(cricketTeamAScore.runs) || 0;
    const cricketRunsB = Number(cricketTeamBScore.runs) || 0;
    const setWinnerSide = setResultValidation?.winnerSide ?? null;

    let finalScoreA = fixtureScore1;
    let finalScoreB = fixtureScore2;
    if (isCricketFixture) {
      finalScoreA = `${cricketRunsA}/${cricketTeamAScore.wickets} (${cricketTeamAScore.overs})`;
      finalScoreB = `${cricketRunsB}/${cricketTeamBScore.wickets} (${cricketTeamBScore.overs})`;
    } else if (isSetSportFixture && setResultValidation) {
      finalScoreA = String(setResultValidation.winsA);
      finalScoreB = String(setResultValidation.winsB);
    }

    const effectiveWinnerId = !hasExplicitWinnerResult
      ? undefined
      : isSetSportFixture
        ? (setWinnerSide === "A" ? fixture.teamAId : fixture.teamBId)
        : (winnerId ?? undefined);

    const effectiveWinnerName = !hasExplicitWinnerResult
      ? undefined
      : scoreWinnerName || (
          isSetSportFixture
            ? (setWinnerSide === "A" ? fixture.team1 : fixture.team2)
            : (effectiveWinnerId === fixture.teamAId
                ? fixture.team1
                : effectiveWinnerId === fixture.teamBId
                  ? fixture.team2
                  : undefined)
        );

    setScoreSaving(true);
    let activeFixture = fixture;
    try {
      const needsTeamAssignment =
        activeFixture.status !== "COMPLETED" &&
        (isPlaceholderOrTbd(activeFixture.team1) || isPlaceholderOrTbd(activeFixture.team2) || !activeFixture.teamAId || !activeFixture.teamBId);
      const pickedChanged =
        (scoreModalTeamAId && Number(scoreModalTeamAId) !== Number(activeFixture.teamAId)) ||
        (scoreModalTeamBId && Number(scoreModalTeamBId) !== Number(activeFixture.teamBId));
      if (needsTeamAssignment && pickedChanged) {
        const assigned = await applyParticipantAssignmentToFixture(
          activeFixture,
          scoreModalTeamAId,
          scoreModalTeamBId,
          scoreModalAllowDuplicate
        );
        activeFixture = {
          ...activeFixture,
          ...assigned,
        };
      }

      const firstBattingSide =
        (scoreTossWinnerSide === "B" && scoreTossDecision === "BAT") ||
        (scoreTossWinnerSide === "A" && scoreTossDecision === "BOWL") ? "B" : "A";
      const firstInningsScore = firstBattingSide === "A" ? cricketTeamAScore : cricketTeamBScore;
      const secondInningsScore = firstBattingSide === "A" ? cricketTeamBScore : cricketTeamAScore;
      const firstInningsTeamId = firstBattingSide === "A" ? activeFixture.teamAId : activeFixture.teamBId;
      const secondInningsTeamId = firstBattingSide === "A" ? activeFixture.teamBId : activeFixture.teamAId;

      const resolvedWinnerSideForRequest = hasExplicitWinnerResult
        ? (isSetSportFixture ? (setWinnerSide ?? undefined) : (scoreWinnerSide ?? undefined))
        : undefined;

      const resolvedWinnerIdForRequest = !hasExplicitWinnerResult
        ? undefined
        : isSetSportFixture
          ? (setWinnerSide === "A" ? activeFixture.teamAId : activeFixture.teamBId)
          : (winnerId ??
              (scoreWinnerSide === "A" ? activeFixture.teamAId : scoreWinnerSide === "B" ? activeFixture.teamBId : undefined));
      const resolvedWinnerNameForRequest = !hasExplicitWinnerResult
        ? undefined
        : scoreWinnerName ||
            (resolvedWinnerSideForRequest === "A"
              ? activeFixture.team1
              : resolvedWinnerSideForRequest === "B"
                ? activeFixture.team2
                : effectiveWinnerName);

      const resultDetail = {
        matchId: requiredMatchId,
        winnerTeamId: resolvedWinnerIdForRequest,
        winnerName: hasExplicitWinnerResult ? (resolvedWinnerNameForRequest || undefined) : undefined,
        winnerSide: resolvedWinnerSideForRequest,
        resultType: scoreResultType,
        scoreTeamA: finalScoreA,
        scoreTeamB: finalScoreB,
        matchNotes: scoreMatchNotes || undefined,
        matchSummary: isSetSportFixture && setResultValidation?.summary
          ? setResultValidation.summary
          : isCricketFixture
            ? `Innings totals: ${activeFixture.team1} ${cricketRunsA}/${cricketTeamAScore.wickets} (${cricketTeamAScore.overs} ov, ${[cricketTeamAScore.byes, cricketTeamAScore.legByes, cricketTeamAScore.wides, cricketTeamAScore.noBalls, cricketTeamAScore.penalty].reduce((sum, value) => sum + (Number(value) || 0), 0)} extras); ${activeFixture.team2} ${cricketRunsB}/${cricketTeamBScore.wickets} (${cricketTeamBScore.overs} ov, ${[cricketTeamBScore.byes, cricketTeamBScore.legByes, cricketTeamBScore.wides, cricketTeamBScore.noBalls, cricketTeamBScore.penalty].reduce((sum, value) => sum + (Number(value) || 0), 0)} extras)`
            : undefined,
        tossWinnerTeamId: scoreTossWinnerSide === "A"
          ? activeFixture.teamAId
          : scoreTossWinnerSide === "B" ? activeFixture.teamBId : undefined,
        tossDecision: scoreTossDecision || undefined,
        preserveDownstream: scorePreserveDownstream,
        ...(isCricketFixture ? {
        innings: [
            {
              inningsNumber: 1,
              battingTeamId: firstInningsTeamId!,
              bowlingTeamId: secondInningsTeamId!,
              totalRuns: Number(firstInningsScore.runs) || 0,
              totalWickets: Number(firstInningsScore.wickets) || 0,
              totalOvers: firstInningsScore.overs,
              extras: [firstInningsScore.byes, firstInningsScore.legByes, firstInningsScore.wides, firstInningsScore.noBalls, firstInningsScore.penalty].reduce((sum, value) => sum + (Number(value) || 0), 0),
              extrasDetail: `b ${firstInningsScore.byes || 0}, lb ${firstInningsScore.legByes || 0}, w ${firstInningsScore.wides || 0}, nb ${firstInningsScore.noBalls || 0}, p ${firstInningsScore.penalty || 0}`,
              fallOfWickets: firstInningsScore.fallOfWickets || undefined,
              batting: firstInningsScore.batting.map((row, index) => ({
                playerId: Number(row.playerId), battingPosition: index + 1,
                runsScored: Number(row.runsScored), ballsFaced: Number(row.ballsFaced),
                fours: Number(row.fours), sixes: Number(row.sixes),
                dismissalType: row.dismissalType || undefined,
                dismissedByPlayerId: row.dismissedByPlayerId ? Number(row.dismissedByPlayerId) : undefined,
                fielderPlayerId: row.fielderPlayerId ? Number(row.fielderPlayerId) : undefined,
              })),
              bowling: firstInningsScore.bowling.map((row, index) => ({
                playerId: Number(row.playerId), bowlingOrder: index + 1,
                oversBowled: row.oversBowled, maidens: Number(row.maidens),
                runsConceded: Number(row.runsConceded), wicketsTaken: Number(row.wicketsTaken),
                dotBalls: Number(row.dotBalls), wides: Number(row.wides), noBalls: Number(row.noBalls),
              })),
            },
            {
              inningsNumber: 2,
              battingTeamId: secondInningsTeamId!,
              bowlingTeamId: firstInningsTeamId!,
              totalRuns: Number(secondInningsScore.runs) || 0,
              totalWickets: Number(secondInningsScore.wickets) || 0,
              totalOvers: secondInningsScore.overs,
              extras: [secondInningsScore.byes, secondInningsScore.legByes, secondInningsScore.wides, secondInningsScore.noBalls, secondInningsScore.penalty].reduce((sum, value) => sum + (Number(value) || 0), 0),
              extrasDetail: `b ${secondInningsScore.byes || 0}, lb ${secondInningsScore.legByes || 0}, w ${secondInningsScore.wides || 0}, nb ${secondInningsScore.noBalls || 0}, p ${secondInningsScore.penalty || 0}`,
              fallOfWickets: secondInningsScore.fallOfWickets || undefined,
              batting: secondInningsScore.batting.map((row, index) => ({
                playerId: Number(row.playerId), battingPosition: index + 1,
                runsScored: Number(row.runsScored), ballsFaced: Number(row.ballsFaced),
                fours: Number(row.fours), sixes: Number(row.sixes),
                dismissalType: row.dismissalType || undefined,
                dismissedByPlayerId: row.dismissedByPlayerId ? Number(row.dismissedByPlayerId) : undefined,
                fielderPlayerId: row.fielderPlayerId ? Number(row.fielderPlayerId) : undefined,
              })),
              bowling: secondInningsScore.bowling.map((row, index) => ({
                playerId: Number(row.playerId), bowlingOrder: index + 1,
                oversBowled: row.oversBowled, maidens: Number(row.maidens),
                runsConceded: Number(row.runsConceded), wicketsTaken: Number(row.wicketsTaken),
                dotBalls: Number(row.dotBalls), wides: Number(row.wides), noBalls: Number(row.noBalls),
              })),
            },
          ],
        } : {}),
      };
      if (isSetSportFixture && setResultValidation) {
        await tournamentService.replacePeriodScores(
          fixture.matchId,
          setResultValidation.completeSets.map((game) => ({
            periodNumber: game.periodNumber,
            scoreA: Number(game.teamA),
            scoreB: Number(game.teamB),
          }))
        );
      }
      try {
        await tournamentService.recordDetailedResult(resultDetail);
      } catch (detailError) {
        if (isCricketFixture) throw detailError;
        await tournamentService.recordResult({
          ...resultDetail,
          winnerName: hasExplicitWinnerResult ? (scoreWinnerName || undefined) : undefined,
          winnerSide: hasExplicitWinnerResult ? (scoreWinnerSide || undefined) : undefined,
        });
      }
      toast.success("Match result saved!");
    } catch (e: any) {
      const msg = e?.message || "Failed to save result";
      if (/next-round match|already\s+(?:LIVE|COMPLETED)/i.test(msg) && !scorePreserveDownstream) {
        setScorePreserveDownstream(true);
        toast.error(`${msg} Enabled "Keep later-round teams unchanged" — click Save again to record this paper scorecard.`);
      } else {
        toast.error(msg);
      }
      setScoreSaving(false);
      return;
    }
    setScoreSaving(false);

    setFixturesList(prev => {
      const updated = prev.map(f => f.id === scoringFixtureId ? {
        ...f,
        score1: finalScoreA,
        score2: finalScoreB,
        status: "COMPLETED",
        winnerTeamId: effectiveWinnerId,
        winnerName: effectiveWinnerName,
      } : f);
      return propagateByeAdvancements(updated);
    });
    setShowScoreModal(false);
    setScoringFixtureId(null);
    setFixtureScore1("");
    setFixtureScore2("");
    setScoreWinnerId(null);
    setScoreWinnerSide(null);
    setScoreWinnerName("");
    setScoreResultType("WIN");
    setScoreMatchNotes("");
    setScoreTossWinnerSide("");
    setScoreTossDecision("");
    setSetGames([{ teamA: "", teamB: "" }, { teamA: "", teamB: "" }, { teamA: "", teamB: "" }]);
    setScoreModalSetConfig(null);
    setCricketTeamAScore(emptyCricketInnings());
    setCricketTeamBScore(emptyCricketInnings());
    setBracketRefreshSignal(prev => prev + 1);
    void loadScheduleFixtures(true);
  };

  const resetFixtureForm = () => {
    setEditingFixtureId(null);
    setFixtureName("");
    setFixtureSport("");
    setFixtureVenue("");
    setFixtureDate("");
    setFixtureTime("");
    setFixtureTeam1("");
    setFixtureTeam2("");
    setFixtureStatus("SCHEDULED");
    setFixtureScore1("");
    setFixtureScore2("");
    setShowFixtureForm(false);
  };

  const overviewFixtures = useMemo(() => {
    const activeTournamentConfigIds = new Set(configsForActiveTournament.map(config => config.id));
    const configEventIds = new Map<number, number>(tournamentConfigs.map(config => [config.id, Number(config.eventId)] as const));
    const sportsEventsById = new Map<number, EnrichedSportsEvent>(sportsEvents.map(event => [Number(event.id), event] as const));
    const selectedEventConfigIds = selectedSportsEventId === null
      ? null
      : new Set(tournamentConfigs.filter(config => Number(config.eventId) === selectedSportsEventId).map(config => config.id));
    const normalizedCategory = selectedCategoryFilter.trim().toLowerCase();
    const hasCategoryFilter = normalizedCategory !== "" && normalizedCategory !== "all";
    const normalizedSport = selectedSportFilter.trim().toLowerCase();
    const hasSportFilter = normalizedSport !== "" && normalizedSport !== "all";
    const normalizedGender = normalizeScheduleFilterValue(selectedGenderFilter);
    const hasGenderFilter = normalizedGender !== "" && normalizedGender !== "ALL";
    const normalizedFormat = normalizeScheduleFilterValue(selectedFormatFilter);
    const hasFormatFilter = normalizedFormat !== "" && normalizedFormat !== "ALL";
    return fixturesList.filter(f => {
      if (isByeMatch({ ...f, teamAName: f.team1, teamBName: f.team2 })) return false;
      const matchesTournament = selectedTournamentId !== null
        ? f.configId === selectedTournamentId
        : selectedActualTournamentId === null || activeTournamentConfigIds.has(f.configId ?? -1);
      const matchesEvent = selectedEventConfigIds === null || selectedEventConfigIds.has(f.configId ?? -1);
      const matchesSport = !hasSportFilter || f.sport.toLowerCase().includes(normalizedSport);
      const matchesCategory = activeTab === "All Events" || !hasCategoryFilter || (categoriesByConfigId.get(f.configId ?? -1) || []).includes(normalizedCategory);
      const eventId = configEventIds.get(f.configId ?? -1);
      const event = eventId === undefined ? undefined : sportsEventsById.get(eventId);
      const matchesGender = !hasGenderFilter || (event ? getEventGenderValue(event) === normalizedGender : false);
      const matchesFormat = !hasFormatFilter || (event ? getEventFormatValues(event).includes(normalizedFormat) : false);
      return matchesTournament && matchesEvent && matchesSport && matchesCategory && matchesGender && matchesFormat;
    });
  }, [fixturesList, selectedTournamentId, selectedActualTournamentId, selectedSportsEventId, selectedSportFilter, selectedGenderFilter, selectedFormatFilter, selectedCategoryFilter, configsForActiveTournament, tournamentConfigs, categoriesByConfigId, sportsEvents, activeTab]);

  const upcomingFixtures = useMemo(() => {
    const now = Date.now();
    return overviewFixtures
      .filter(fixture => {
        if (fixture.status !== "SCHEDULED") return false;
        const start = fixture.scheduledAt
          ? parseISO(fixture.scheduledAt)
          : fixture.date
            ? parseISO(fixture.date)
            : null;
        return !start || Number.isNaN(start.getTime()) || start.getTime() >= now;
      })
      .sort((a, b) => {
        const timestampA = a.scheduledAt ? parseISO(a.scheduledAt).getTime() : parseISO(a.date).getTime();
        const timestampB = b.scheduledAt ? parseISO(b.scheduledAt).getTime() : parseISO(b.date).getTime();
        const safeTimestampA = Number.isNaN(timestampA) ? Number.MAX_SAFE_INTEGER : timestampA;
        const safeTimestampB = Number.isNaN(timestampB) ? Number.MAX_SAFE_INTEGER : timestampB;
        return safeTimestampA - safeTimestampB;
      })
      .slice(0, 6);
  }, [overviewFixtures]);

  const fixtureDates = useMemo(() => {
    const searchQuery = fixtureSearchQuery.trim().toLowerCase();
    const dates = new Set<string>();
    for (const fixture of overviewFixtures) {
      const searchText = `${fixture.name} ${fixture.team1} ${fixture.team2} ${fixture.venue}`.toLowerCase();
      const matchesSearch = !searchQuery || searchText.includes(searchQuery);
      const matchesSport = fixtureSportFilter === "All" || fixture.sport.toLowerCase().includes(fixtureSportFilter.toLowerCase());
      if (!matchesSearch || !matchesSport || !fixture.date) continue;
      try { dates.add(format(parseISO(fixture.date), "yyyy-MM-dd")); } catch {}
    }
    return Array.from(dates).sort();
  }, [overviewFixtures, fixtureSearchQuery, fixtureSportFilter]);

  useEffect(() => {
    if (fixtureDateFilter && !fixtureDates.includes(fixtureDateFilter)) setFixtureDateFilter(null);
  }, [fixtureDateFilter, fixtureDates]);

  const overviewProgression = useMemo(() => {
    return computeStageProgression(overviewFixtures, { includeDrafts: isAdmin });
  }, [overviewFixtures, isAdmin]);

  const eventStageSummaries = useMemo(() => {
    const byConfig = new Map<number, typeof overviewFixtures>();
    for (const f of overviewFixtures) {
      if (!f.configId) continue;
      if (!byConfig.has(f.configId)) byConfig.set(f.configId, []);
      byConfig.get(f.configId)!.push(f);
    }
    return Array.from(byConfig.entries()).map(([configId, matches]) => {
      const cfg = tournamentConfigs.find(c => c.id === configId);
      const progression = computeStageProgression(matches, { includeDrafts: isAdmin });
      return {
        configId,
        eventId: cfg?.eventId,
        tournamentName: cfg?.tournamentName || matches[0]?.tournamentName || "Tournament",
        eventName: cfg?.eventName || matches[0]?.eventName || matches[0]?.sport || "Event",
        sportName: cfg?.sportName || matches[0]?.sport || "Sport",
        progression,
      };
    });
  }, [overviewFixtures, tournamentConfigs, isAdmin]);

  const stageFilterPills = useMemo(() => {
    const counts = new Map<TournamentStageKey, number>();
    for (const f of overviewFixtures) {
      const key = f.stageKey || getMatchStage(f);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const pills: { key: TournamentStageKey; label: string; count: number }[] = [
      { key: "ALL", label: "All Stages", count: overviewFixtures.length },
    ];
    for (const key of STAGE_ORDER) {
      const count = counts.get(key) || 0;
      if (count > 0) {
        pills.push({ key, label: getStageMeta(key).label, count });
      }
    }
    return pills;
  }, [overviewFixtures]);

  useEffect(() => {
    if (fixtureStageFilter !== "ALL" && !stageFilterPills.some(p => p.key === fixtureStageFilter)) {
      setFixtureStageFilter("ALL");
    }
  }, [fixtureStageFilter, stageFilterPills]);

  const scopedFixtures = useMemo(() => overviewFixtures.filter(f => {
    const searchStr = `${f.name} ${f.team1} ${f.team2} ${f.venue} ${f.roundName || ""} ${f.groupName || ""}`.toLowerCase();
    const matchesSearch = searchStr.includes(fixtureSearchQuery.toLowerCase());
    const matchesSport = fixtureSportFilter === "All" || f.sport.toLowerCase().includes(fixtureSportFilter.toLowerCase());
    const matchesStage = fixtureStageFilter === "ALL" || (f.stageKey || getMatchStage(f)) === fixtureStageFilter;
    let matchesDate = true;
    if (fixtureDateFilter) {
      try { matchesDate = format(parseISO(f.date), "yyyy-MM-dd") === fixtureDateFilter; } catch { matchesDate = false; }
    }
    return matchesSearch && matchesSport && matchesStage && matchesDate;
  }), [overviewFixtures, fixtureSearchQuery, fixtureSportFilter, fixtureStageFilter, fixtureDateFilter]);

  const filteredFixtures = useMemo(() => (
    fixtureStatusFilter === "All"
      ? scopedFixtures
      : scopedFixtures.filter(f => f.status === fixtureStatusFilter)
  ), [scopedFixtures, fixtureStatusFilter]);

  const sortedFixtures = useMemo(() => {
    return [...filteredFixtures].sort((a, b) => {
      const timestampA = a.scheduledAt ? parseISO(a.scheduledAt).getTime() : parseISO(a.date).getTime();
      const timestampB = b.scheduledAt ? parseISO(b.scheduledAt).getTime() : parseISO(b.date).getTime();
      const safeTimestampA = Number.isNaN(timestampA) ? Number.MAX_SAFE_INTEGER : timestampA;
      const safeTimestampB = Number.isNaN(timestampB) ? Number.MAX_SAFE_INTEGER : timestampB;
      return safeTimestampA - safeTimestampB;
    });
  }, [filteredFixtures]);

  const loadScheduleFixtures = useCallback(async (forceRefresh = false) => {
    setScheduleLoadError(null);
    try {
      const configs = await tournamentService.getConfigs();
      const matchFixtures: any[] = [];
      let failedConfigReads = 0;
      const candidateConfigs = (configs || []).filter(cfg => {
        const configStatus = String(cfg.status || "").toUpperCase();
        return isAdmin || ["PUBLISHED", "ACTIVE", "COMPLETED"].includes(configStatus);
      });

      const matchResults = await Promise.all(
        candidateConfigs.map(async (cfg) => {
          try {
            const matches = await tournamentService.getMatchesByConfigIdForAnalytics(cfg.id, forceRefresh);
            return { cfg, matches };
          } catch (_e) {
            failedConfigReads += 1;
            return { cfg, matches: [] };
          }
        })
      );

      for (const { cfg, matches } of matchResults) {
        const configIsPublished = ["PUBLISHED", "ACTIVE", "COMPLETED"].includes(String(cfg.status || "").toUpperCase());
        const propagatedMatches = propagateByeAdvancements(matches);
        for (const m of propagatedMatches) {
          const matchStatus = String(m.status || "").toUpperCase();
          if (matchStatus === "BYE" || matchStatus === "DRAFT" || isByeMatch(m)) continue;
          const matchIsPublished = ["PUBLISHED", "COMPLETED", "IN_PROGRESS", "LIVE"].includes(matchStatus);
          if (!configIsPublished && !matchIsPublished) continue;
          const scheduledAt = m.scheduledAt ? parseISO(m.scheduledAt) : null;
          const hasValidScheduledAt = scheduledAt != null && !Number.isNaN(scheduledAt.getTime());
          const scheduledDate = hasValidScheduledAt ? format(scheduledAt, "yyyy-MM-dd") : "";
          const hasExplicit = isExplicitTime(m.matchTime, m.scheduledAt);
          const scheduledTime = (hasValidScheduledAt && hasExplicit) ? format(scheduledAt, "hh:mm a") : "";

          matchFixtures.push({
            id: -(m.matchId ?? 0),
            matchId: m.matchId,
            configId: cfg.id,
            tournamentName: cfg.tournamentName?.trim() || cfg.eventName?.trim(),
            eventName: cfg.eventName?.trim() || undefined,
            roundName: m.roundName || m.round || undefined,
            groupName: m.groupName || undefined,
            stageKey: getMatchStage(m),
            teamAId: m.teamAId ?? (typeof m.homeId === 'number' ? m.homeId : undefined) ?? m.teamA?.id,
            teamBId: m.teamBId ?? (typeof m.awayId === 'number' ? m.awayId : undefined) ?? m.teamB?.id,
            winnerAdvancesToMatchId: m.winnerAdvancesToMatchId ?? undefined,
            winnerTeamId: m.winnerTeamId ?? undefined,
            winnerName: m.winnerName || m.winnerTeamName || undefined,
            name: `${cfg.tournamentName} — ${m.roundName} #${m.matchNumber}`,
            sport: cfg.sportName || cfg.eventName || "Tournament",
            venue: m.venueName || "TBD",
            date: scheduledDate,
            time: scheduledTime,
            scheduledAt: hasValidScheduledAt ? m.scheduledAt : undefined,
            publishedSchedule: configIsPublished || matchIsPublished,
            status: String(m.status || "SCHEDULED").toUpperCase() === "COMPLETED"
              ? "COMPLETED"
              : ["IN_PROGRESS", "LIVE"].includes(String(m.status || "").toUpperCase())
                ? "LIVE"
                : "SCHEDULED",
            team1: m.teamAName || m.homeName || m.teamA?.name || m.placeholderTeamA || "TBD",
            team2: m.teamBName || m.awayName || m.teamB?.name || m.placeholderTeamB || "TBD",
            team1Logo: m.teamALogo || m.teamA?.logoUrl || undefined,
            team2Logo: m.teamBLogo || m.teamB?.logoUrl || undefined,
            team1Flat: m.teamAFlat || m.homeFlat,
            team2Flat: m.teamBFlat || m.awayFlat,
            score1: m.scoreTeamA || "",
            score2: m.scoreTeamB || "",
            rawStartDate: m.scheduledAt || cfg.startDate,
            rawEndDate: cfg.endDate,
          });
        }
      }

      setFixturesList(matchFixtures);
      if (failedConfigReads > 0) {
        setScheduleLoadError(`Could not load matches for ${failedConfigReads} tournament configuration${failedConfigReads === 1 ? "" : "s"}. Some saved fixtures may be missing.`);
      }
    } catch {
      setScheduleLoadError("Could not load tournament matches. Please try again.");
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!user?.userId) return;
    setLoading(true);

    if (activeTab === "My Matches") {
      Promise.all([
        sportsScheduleService.getMyRegistrations(),
        loadScheduleFixtures(false),
      ])
        .then(([response]) => {
          const registrations = Array.isArray(response)
            ? response
            : Array.isArray((response as any)?.data)
              ? (response as any).data
              : Array.isArray((response as any)?.content)
                ? (response as any).content
                : [];
          const activeRegistrations = registrations.filter((registration: any) =>
            !["WITHDRAWN", "CANCELLED", "REJECTED"].includes(String(registration.status ?? "").toUpperCase())
          );
          const registeredEvents = new Map<string, ScheduleEntry>();

          activeRegistrations.forEach((registration: any) => {
            const eventName = registration.eventName ?? registration.event?.name ?? "Sports event";
            const sport = registration.sportName ?? registration.event?.sportName ?? "Other";
            const registrationId = registration.id != null ? String(registration.id) : null;
            const eventKey = registrationId
              ? `reg:${registrationId}`
              : `${sport.toLowerCase()}:${eventName.toLowerCase()}:${registration.playerName || ""}`;
            if (registeredEvents.has(eventKey)) return;

            const rawFmt = registration.format || registration.matchType || registration.event?.format;
            const fmtStr = Array.isArray(rawFmt) ? rawFmt.join(" ") : String(rawFmt || "");
            const isDoubles = fmtStr.toUpperCase().includes("DOUBLES") ||
              Boolean(registration.partnerName || registration.partnerUserId || registration.partnerFamilyMemberId);

            const status = String(registration.status ?? "REGISTERED").toUpperCase();
            registeredEvents.set(eventKey, {
              id: Number(registration.eventId ?? registration.id),
              registrationId: registration.id,
              date: registration.eventDateStart ?? registration.event?.eventDateStart ?? "",
              endDate: registration.eventDateEnd ?? registration.event?.eventDateEnd ?? "",
              time: registration.startTime ?? registration.event?.startTime ?? "",
              sport,
              name: eventName,
              venue: registration.venueName ?? registration.event?.venueName ?? "TBD",
              venueCity: registration.venueCity ?? registration.event?.venueCity ?? "",
              category: registration.categoryName ?? registration.category?.name ?? "General category",
              status,
              statusColor: status === "CONFIRMED" || status === "REGISTERED" ? "#10b981" : "#f97316",
              playerName: registration.playerName || registration.familyMember?.name || registration.user?.fullName,
              partnerName: (() => {
                const primary = (registration.playerName || registration.familyMember?.name || registration.user?.fullName || "").trim();
                const partner = (registration.partnerFamilyMember?.name || (registration as any).partnerFamilyMemberName || registration.partnerName || registration.partner?.fullName || "").trim();
                if (!partner || (primary && partner.toLowerCase() === primary.toLowerCase())) return undefined;
                return partner;
              })(),
              partnerStatus: registration.partnerConfirmationStatus || registration.partnerStatus,
              isDoubles,
              flatNumber: formatFlatLabel(registration.flatNumber || registration.user?.flatNo, (registration as any).user?.block || (registration as any).block),
              partnerFlat: formatFlatLabel(registration.partnerFlat || registration.partnerFlatNumber || registration.partnerFamilyMember?.user?.flatNo || registration.partner?.flatNumber || registration.partner?.flatNo, (registration as any).partner?.block || (registration as any).partnerBlock),
            });
          });

          setMyMatches(Array.from(registeredEvents.values()));
        })
        .catch(() => { })
        .finally(() => setLoading(false));
    } else if (activeTab === "All Events" || activeTab === "Overview") {
      loadScheduleFixtures(false).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [activeTab, user?.userId, loadScheduleFixtures]);

  const liveCount = overviewFixtures.filter(f => f.status === "LIVE").length;
  const completedCount = overviewFixtures.filter(f => f.status === "COMPLETED").length;
  const upcomingCount = overviewFixtures.filter(f => f.status === "SCHEDULED").length;

  const mainScheduleTabs: { key: Tab; label: string; icon: typeof CalendarIcon; badge?: string | number; badgeTone?: "red" | "indigo" }[] = [
    { key: "Overview", label: "Overview", icon: Activity, badge: liveCount > 0 ? `${liveCount} Live` : undefined, badgeTone: "red" },
    { key: "My Matches", label: "My Matches", icon: Users, badge: myMatches.length > 0 ? myMatches.length : undefined, badgeTone: "indigo" },
    { key: "All Events", label: "All Fixtures", icon: CalendarIcon, badge: overviewFixtures.length > 0 ? overviewFixtures.length : undefined, badgeTone: "indigo" },
    { key: "Teams & Squads", label: "Teams & Squads", icon: Trophy },
    { key: "Leaderboard", label: "Leaderboard", icon: Zap },
    { key: "Brackets", label: "Brackets", icon: Layers },
  ];

  const adminScheduleTabs: { key: Tab; label: string; icon: typeof Sliders }[] = [
    { key: "Tournament Operations", label: "Operations Hub", icon: Layers },
    ...(isSportsAdminOnly ? [{ key: "Published Schedules" as Tab, label: "Published Schedules", icon: Radio }] : []),
    { key: "Config", label: "Config & Rules", icon: Sliders },
    { key: "Manual", label: "Manual Scheduler", icon: Pencil },
  ];

  return (
    <div className="w-full min-w-0 flex flex-col gap-4 text-left lg:flex-row lg:items-start lg:gap-5">
      {/* Desktop Light Left Sidebar (Main & Operations Sub-Menus) */}
      <aside
        aria-label="Sports schedule sidebar"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sticky top-2"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-1.5 pb-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
            <Calendar className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold text-slate-900">Sports Scheduler</div>
            <div className="truncate text-[11px] font-medium text-slate-500">Fixtures, brackets &amp; ops</div>
          </div>
        </div>

        <nav aria-label="Main schedule navigation" className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Main Menu
          </div>
          {mainScheduleTabs.map(({ key, label, icon: TabIcon, badge, badgeTone }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => changeActiveTab(key)}
                aria-current={isActive ? "page" : undefined}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-all cursor-pointer ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 font-bold ring-1 ring-indigo-200/80 shadow-2xs"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <TabIcon className={`h-4 w-4 shrink-0 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      badgeTone === "red"
                        ? "bg-red-100 text-red-700"
                        : isActive
                        ? "bg-white text-indigo-700 ring-1 ring-indigo-200/70"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {isAdmin && (
          <nav aria-label="Operations schedule navigation" className="space-y-1 border-t border-slate-100 pt-3">
            <div className="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
              Operations &amp; Admin
            </div>
            {adminScheduleTabs.map(({ key, label, icon: OpIcon }) => {
              const isOpsSub = ["Tournament Operations", "Stage Manager", "Publication", "Schedule History"].includes(activeTab);
              const isActive =
                activeTab === key ||
                (key === "Config" && activeTab === "Setup Schedule") ||
                (key === "Tournament Operations" && isOpsSub);
              return (
                <div key={key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => changeActiveTab(key)}
                    aria-current={isActive ? "page" : undefined}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-all cursor-pointer ${
                      isActive
                        ? "bg-indigo-600 text-white font-bold shadow-xs"
                        : "text-slate-700 hover:bg-indigo-50/70 hover:text-indigo-700 font-semibold"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <OpIcon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-indigo-500"}`} />
                      <span className="truncate">{label}</span>
                    </span>
                    <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-indigo-200" : "text-slate-300"}`} />
                  </button>

                  {key === "Tournament Operations" && isOpsSub && (
                    <div className="ml-4 space-y-0.5 border-l border-indigo-100 pl-2.5">
                      {(["Stage Manager", "Publication", "Schedule History"] as Tab[]).map((sub) => {
                        const subActive = activeTab === sub;
                        return (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => changeActiveTab(sub)}
                            className={`w-full flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                              subActive
                                ? "bg-indigo-50 text-indigo-700 font-bold"
                                : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${subActive ? "bg-indigo-600" : "bg-slate-300"}`} />
                            <span className="truncate">{sub}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 space-y-4 sm:space-y-5">
      {/* Unified Light Hero Banner + Interactive KPI Summary */}
      <section className="rounded-2xl border border-indigo-100/90 bg-gradient-to-r from-indigo-50/90 via-white to-indigo-50/40 p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="m-0 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {activeTab === "Overview"
                    ? "Sports Schedule & Overview"
                    : activeTab === "Manual"
                    ? "Manual Match Scheduler & Fixtures"
                    : activeTab}
                </h1>
                {activeTab === "Tournament Operations" && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        className="p-1 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                        title="Tournament Operations Info"
                        aria-label="Tournament Operations Info"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-80 p-3 bg-white border border-slate-200 shadow-xl rounded-xl z-50">
                      <div className="text-xs font-bold text-slate-800 mb-1">Tournament Operations Hub</div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        End-to-end tournament lifecycle: Stage planning, automatic qualification, fixture rescheduling with impact check, and staged version publishing.
                      </p>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
              <p className="m-0 mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">
                {activeTab === "Overview"
                  ? "Live match scores, upcoming fixtures, stage progress & recent tournament results."
                  : activeTab === "Config"
                  ? "Configure tournament formats, dates, venues and match rules."
                  : activeTab === "Published Schedules"
                  ? "View published fixtures, filter by stage, and export cleanly."
                  : activeTab === "Manual"
                  ? "Custom group pools, interactive team draws, round-robin fixture generator & brackets."
                  : activeTab === "Stage Manager"
                  ? "Configure tournament stages, scheduling modes, and stage progression."
                  : activeTab === "Publication"
                  ? "Manage stage-wise schedule publication, notifications, and version control."
                  : activeTab === "Schedule History"
                  ? "View schedule version history, changes, approvals, and audit trail."
                  : "Browse community sports fixtures, brackets, squads and results."}
              </p>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                setFixtureStatusFilter("All");
                changeActiveTab("All Events");
              }}
              className="min-w-[104px] cursor-pointer rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 text-left transition-all hover:border-indigo-200 hover:bg-white shadow-2xs"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Matches</div>
              <div className="mt-0.5 text-xl font-extrabold leading-tight text-indigo-600">{overviewFixtures.length}</div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-400">View all fixtures</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFixtureStatusFilter("LIVE");
                changeActiveTab("All Events");
              }}
              className="min-w-[104px] cursor-pointer rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 text-left transition-all hover:border-red-200 hover:bg-white shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Live Now</span>
                {liveCount > 0 && <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />}
              </div>
              <div className="mt-0.5 text-xl font-extrabold leading-tight text-red-600">{liveCount}</div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-400">In progress</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFixtureStatusFilter("COMPLETED");
                changeActiveTab("All Events");
              }}
              className="min-w-[104px] cursor-pointer rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 text-left transition-all hover:border-emerald-200 hover:bg-white shadow-2xs"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Completed</div>
              <div className="mt-0.5 text-xl font-extrabold leading-tight text-emerald-600">{completedCount}</div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-400">Final results</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFixtureStatusFilter("SCHEDULED");
                changeActiveTab("All Events");
              }}
              className="min-w-[104px] cursor-pointer rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2.5 text-left transition-all hover:border-amber-200 hover:bg-white shadow-2xs"
            >
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Upcoming</div>
              <div className="mt-0.5 text-xl font-extrabold leading-tight text-amber-600">{upcomingCount}</div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-400">Scheduled</div>
            </button>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet Horizontal Sub-Menu Pill Bar (Desktop uses Left Sidebar) */}
      <div className="space-y-2 lg:hidden">
        <nav aria-label="Schedule sections" className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1.5 hide-scrollbar">
          {mainScheduleTabs.map(({ key, label, icon: TabIcon, badge, badgeTone }) => {
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => changeActiveTab(key)}
                aria-pressed={isActive}
                className={`flex min-w-max flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70 font-bold"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                }`}
              >
                <TabIcon className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-indigo-600" : "text-slate-400"}`} />
                <span>{label}</span>
                {badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                      badgeTone === "red"
                        ? "bg-red-100 text-red-700"
                        : isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100/90 bg-indigo-50/50 px-3 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 mr-1">
                <Sliders className="h-3 w-3" />
                Operations:
              </span>
              {adminScheduleTabs.map(({ key, label, icon: OpIcon }) => {
                const isActive =
                  activeTab === key ||
                  (key === "Config" && activeTab === "Setup Schedule") ||
                  (key === "Tournament Operations" &&
                    ["Stage Manager", "Publication", "Schedule History"].includes(activeTab));
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => changeActiveTab(key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                      isActive
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                        : "border-indigo-200/80 bg-white text-indigo-700 hover:bg-indigo-100/70"
                    }`}
                  >
                    <OpIcon className="h-3 w-3 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            {["Tournament Operations", "Stage Manager", "Publication", "Schedule History"].includes(activeTab) && (
              <div className="flex items-center gap-1">
                {(["Stage Manager", "Publication", "Schedule History"] as Tab[]).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => changeActiveTab(sub)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                      activeTab === sub
                        ? "bg-indigo-100 text-indigo-800"
                        : "text-slate-500 hover:bg-white hover:text-slate-800"
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Overview */}
      {activeTab === "Overview" && (
        <div className="space-y-3 sm:space-y-4 animate-fade-in-up text-left">
          {/* Tournament, Sport, Category & Event Selective Search Pickers */}
          {(actualTournaments.length > 0 || sportsEvents.length > 0) && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                  <Filter className="w-3.5 h-3.5 text-indigo-600" />
                  Filter Schedule
                </div>
                {(selectedActualTournamentId !== null ||
                  selectedSportsEventId !== null ||
                  selectedSportFilter !== "All" ||
                  selectedCategoryFilter !== "All") && (
                  <button
                    type="button"
                    onClick={clearAllScheduleFilters}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <SearchableSchedulePicker
                  id="overviewTournamentSelect"
                  label="Tournament"
                  icon={<Trophy className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  placeholder="All Tournaments"
                  allLabel="All Tournaments"
                  allSubtitle="Show matches from all tournaments"
                  value={selectedActualTournamentId !== null ? String(selectedActualTournamentId) : ""}
                  options={selectableTournaments.map(option => ({
                    key: String(option.id),
                    value: String(option.id),
                    label: option.name,
                    badge: option.sports[0] || undefined,
                    subtitle: `${option.eventCount} event${option.eventCount === 1 ? "" : "s"} · ${option.savedMatchCount} match${option.savedMatchCount === 1 ? "" : "es"}`,
                    searchValue: option.searchValue,
                  }))}
                  onSelect={handleSelectTournamentFilter}
                  searchPlaceholder="Search tournaments..."
                  onClear={() => handleSelectTournamentFilter("")}
                />
                <SearchableSchedulePicker
                  id="overviewEventSelect"
                  label="Sports Event"
                  icon={<Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                  placeholder="All Sports Events"
                  allLabel="All Sports Events"
                  allSubtitle="Show every matching event"
                  accent="sky"
                  value={selectedSportsEventId !== null ? String(selectedSportsEventId) : ""}
                  options={selectableEvents.map(item => ({
                    key: String(item.event.id),
                    value: String(item.event.id),
                    label: item.event.name,
                    badge: item.sport || undefined,
                    subtitle: [item.categoriesLabel, `${item.matchCount} match${item.matchCount === 1 ? "" : "es"}`].filter(Boolean).join(" · "),
                    searchValue: item.searchValue,
                  }))}
                  onSelect={handleSelectSportsEventFilter}
                  searchPlaceholder="Search sports events..."
                  onClear={() => handleSelectSportsEventFilter("")}
                />
                <SearchableSchedulePicker
                  id="overviewSportSelect"
                  label="Sport"
                  icon={<Activity className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                  placeholder="All Sports"
                  allLabel="All Sports"
                  allSubtitle="Show matches across all sports"
                  accent="emerald"
                  value={selectedSportFilter !== "All" ? selectedSportFilter : ""}
                  options={selectableSports.map(s => ({
                    key: s.name,
                    value: s.name,
                    label: s.name,
                    badge: s.matchCount > 0 ? `${s.matchCount} matches` : undefined,
                    subtitle: s.eventCount > 0 ? `${s.eventCount} event${s.eventCount === 1 ? "" : "s"}` : undefined,
                    searchValue: s.name,
                  }))}
                  onSelect={(val) => handleSelectSportFilter(val || "All")}
                  searchPlaceholder="Search sports..."
                  onClear={() => handleSelectSportFilter("All")}
                />
                <SearchableSchedulePicker
                  id="overviewCategorySelect"
                  label="Category"
                  icon={<Layers className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                  placeholder="All Categories"
                  allLabel="All Categories"
                  allSubtitle="Show all divisions & categories"
                  accent="amber"
                  value={selectedCategoryFilter !== "All" ? selectedCategoryFilter : ""}
                  options={selectableCategories.map(cat => ({
                    key: cat.name,
                    value: cat.name,
                    label: cat.name,
                    subtitle: `${cat.eventCount} event${cat.eventCount === 1 ? "" : "s"} · ${cat.matchCount} match${cat.matchCount === 1 ? "" : "es"}`,
                    searchValue: cat.name,
                  }))}
                  onSelect={(val) => handleSelectCategoryFilter(val || "All")}
                  searchPlaceholder="Search categories..."
                  onClear={() => handleSelectCategoryFilter("All")}
                />
              </div>
            </div>
          )}

          {scheduleLoadError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{scheduleLoadError}</span>
            </div>
          )}
          {loading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" /> Loading saved tournament matches…
            </div>
          )}

          {/* Tournament Sponsors Banner */}
          <TournamentSponsorBanner
            sponsors={DEFAULT_TOURNAMENT_SPONSORS}
            variant="compact"
          />

          {/* Event Stage Progression (Single Event Stepper OR Multi-Event Stage Tracker) */}
          {eventStageSummaries.length === 1 && overviewProgression.stages.length > 0 ? (
            <StageProgressionBar
              progression={overviewProgression}
              title={`${eventStageSummaries[0].eventName} — Stage Progress`}
              onSelectStage={(stage) => {
                setFixtureStageFilter(stage);
                setFixtureStatusFilter("All");
                changeActiveTab("All Events");
              }}
              onViewBracket={() => {
                setSelectedTournamentId(eventStageSummaries[0].configId);
                changeActiveTab("Brackets");
              }}
            />
          ) : eventStageSummaries.length > 1 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Layers className="h-3.5 w-3.5" />
                  </div>
                  <h3 className="m-0 text-xs sm:text-sm font-extrabold text-slate-900">
                    Event Stage Progress
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => changeActiveTab("Brackets")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
                >
                  Open Brackets <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {eventStageSummaries.map((ev) => {
                  const current = ev.progression.currentStage;
                  return (
                    <div
                      key={ev.configId}
                      onClick={() => {
                        setSelectedTournamentId(ev.configId);
                        if (ev.eventId) setSelectedSportsEventId(Number(ev.eventId));
                        if (current) setFixtureStageFilter(current.key);
                      }}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 hover:border-indigo-200 hover:bg-indigo-50/30 transition cursor-pointer space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">{ev.eventName}</div>
                          <div className="truncate text-[10px] text-slate-500">
                            {ev.tournamentName} · {ev.sportName}
                          </div>
                        </div>
                        {current && (
                          <span className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            ev.progression.isTournamentCompleted
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : current.status === "LIVE"
                                ? "border-red-200 bg-red-50 text-red-700"
                                : current.badgeClass
                          }`}>
                            {current.status === "LIVE" && <span className="h-1.5 w-1.5 rounded-full bg-red-600 animate-pulse" />}
                            {ev.progression.headline}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                        {ev.progression.stages.map((st, idx) => (
                          <div key={st.key} className="flex items-center gap-1 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${
                                st.status === "COMPLETED"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : st.status === "LIVE"
                                    ? "border-red-200 bg-red-50 text-red-700"
                                    : current?.key === st.key
                                      ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                                      : "border-slate-200 bg-white text-slate-400"
                              }`}
                            >
                              {st.status === "COMPLETED" && <CheckCircle2 className="h-2.5 w-2.5" />}
                              {st.shortLabel}
                            </span>
                            {idx < ev.progression.stages.length - 1 && (
                              <ChevronRight className="h-2.5 w-2.5 text-slate-300" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Two Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
            {/* Left Column: Live Matches & Navigation */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-6">
              {/* Ongoing Matches Section */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>
                    Live Matches
                  </h3>
                  <button onClick={() => changeActiveTab("All Events")} className="inline-flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800 transition">
                    View all <ChevronRight className="ml-0.5 h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2 sm:space-y-3">
                  {overviewFixtures.filter(f => f.status === "LIVE").length === 0 ? (
                    <div className="text-center py-5 sm:py-8 text-slate-400 text-xs">
                      No live matches running at the moment.
                    </div>
                  ) : (
                    overviewFixtures.filter(f => f.status === "LIVE").map((fixture) => {
                      const IconComponent = getSportIcon(fixture.sport);
                      const colors = getSportColor(fixture.sport);
                      const stageMeta = getStageMeta(fixture.stageKey || getMatchStage(fixture));
                      return (
                        <button
                          key={fixture.id}
                          type="button"
                          onClick={() => {
                            if (fixture.matchId) {
                              openLiveView(fixture);
                            } else {
                              setScoreSummaryFixture(fixture);
                            }
                          }}
                          className="w-full text-left p-2.5 sm:p-4 bg-slate-50 hover:bg-red-50/40 border border-slate-200/70 hover:border-red-200 rounded-xl flex flex-wrap items-center justify-between gap-3 active:scale-[0.99] transition-all duration-150 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="p-1.5 sm:p-2.5 rounded-lg shrink-0" style={{ backgroundColor: colors.bg, color: colors.color }}>
                              <IconComponent className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </div>
                            <div className="text-left min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider m-0">{fixture.sport}</p>
                                <span className={`inline-flex items-center rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${stageMeta.badgeClass}`}>
                                  {formatRoundStageLabel(fixture.roundName, fixture.groupName, fixture.stageKey)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-800 leading-snug">
                                  <TeamLogoBadge
                                    name={fixture.team1}
                                    logoUrl={fixture.team1Logo}
                                    teamId={fixture.teamAId}
                                    colorHex="#4f46e5"
                                    className="w-5 h-5"
                                    textClassName="text-[8px] font-bold"
                                    roundedClassName="rounded-md"
                                  />
                                  <span>{fixture.team1}</span>
                                </span>
                                <span className="text-[11px] font-bold text-slate-400">vs</span>
                                <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-800 leading-snug">
                                  <TeamLogoBadge
                                    name={fixture.team2}
                                    logoUrl={fixture.team2Logo}
                                    teamId={fixture.teamBId}
                                    colorHex="#0d9488"
                                    className="w-5 h-5"
                                    textClassName="text-[8px] font-bold"
                                    roundedClassName="rounded-md"
                                  />
                                  <span>{fixture.team2}</span>
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5 mb-0 truncate max-w-[200px] sm:max-w-[280px]">{fixture.venue}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-auto">
                            <div className="flex items-center gap-1.5 sm:gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70 shadow-2xs font-mono text-xs sm:text-sm font-bold text-slate-800">
                              <span>{fixture.score1 || "0"}</span>
                              <span className="text-slate-300">-</span>
                              <span>{fixture.score2 || "0"}</span>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-2xs">
                              <Activity className="h-3 w-3" />
                              {fixture.matchId ? "Watch Live" : "Live Score"}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Upcoming Scheduled Matches */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2 m-0">
                    <Clock className="h-4 w-4 text-amber-500" />
                    Upcoming Matches
                  </h3>
                  <button onClick={() => changeActiveTab("All Events")} className="inline-flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800 transition">
                    View all <ChevronRight className="ml-0.5 h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2 sm:space-y-3">
                  {upcomingFixtures.length === 0 ? (
                    <div className="text-center py-5 sm:py-8 text-slate-400 text-xs">
                      No upcoming scheduled matches.
                    </div>
                  ) : (
                    upcomingFixtures.map(fixture => {
                      const IconComponent = getSportIcon(fixture.sport);
                      const colors = getSportColor(fixture.sport);
                      const stageMeta = getStageMeta(fixture.stageKey || getMatchStage(fixture));
                      return (
                        <button
                          key={fixture.id}
                          type="button"
                          onClick={() => {
                            setFixtureStatusFilter("SCHEDULED");
                            setFixtureSearchQuery(fixture.team1 !== "TBD" ? fixture.team1 : fixture.name);
                            changeActiveTab("All Events");
                          }}
                          className="w-full text-left flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50 p-2.5 sm:p-3.5 transition hover:border-amber-200 hover:bg-amber-50/40 cursor-pointer"
                        >
                          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                            <div className="shrink-0 rounded-lg p-2" style={{ backgroundColor: colors.bg, color: colors.color }}>
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 text-left">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="m-0 text-[10px] font-bold uppercase tracking-wider text-slate-500">{fixture.sport}</p>
                                <span className={`inline-flex items-center rounded-full border px-1.5 py-0.2 text-[9px] font-bold ${stageMeta.badgeClass}`}>
                                  {formatRoundStageLabel(fixture.roundName, fixture.groupName, fixture.stageKey)}
                                </span>
                              </div>
                              <h4 className="m-0 truncate text-xs font-bold text-slate-800">{fixture.team1} vs {fixture.team2}</h4>
                              <p className="m-0 mt-0.5 truncate text-[10px] text-slate-500">{fixture.name}</p>
                              <p className="m-0 mt-0.5 truncate text-[10px] text-slate-500">{fixture.venue}</p>
                            </div>
                          </div>
                          <div className="shrink-0 rounded-lg border border-amber-100 bg-white px-2.5 py-1.5 text-right">
                            <p className="m-0 text-[10px] font-bold text-slate-700">{fixture.date ? safeFormatDate(fixture.date, "EEE, d MMM") : "Date TBD"}</p>
                            <p className="m-0 mt-0.5 text-[10px] font-semibold text-amber-700">{fixture.time || "Time TBD"}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Quick Navigation Cards */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3 m-0">
                  Quick Navigation
                </h3>
                <div className="flex overflow-x-auto gap-2 sm:grid sm:grid-cols-3 sm:gap-4 pb-1 sm:pb-0 -mx-0.5 px-0.5 sm:mx-0 sm:px-0 snap-x snap-mandatory scrollbar-hide">
                  <div
                    onClick={() => changeActiveTab("My Matches")}
                    className="min-w-[145px] sm:min-w-0 snap-start shrink-0 sm:shrink p-3.5 sm:p-4 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200/70 hover:border-indigo-200 transition-all duration-150 cursor-pointer text-left space-y-2 group"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-200">
                      <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">My Matches</h4>
                    <p className="text-xs text-slate-500 leading-relaxed hidden sm:block">Check matches registered for your personal schedule.</p>
                  </div>

                  <div
                    onClick={() => changeActiveTab("All Events")}
                    className="min-w-[145px] sm:min-w-0 snap-start shrink-0 sm:shrink p-3.5 sm:p-4 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200/70 hover:border-indigo-200 transition-all duration-150 cursor-pointer text-left space-y-2 group"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200">
                      <CalendarIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">All Fixtures</h4>
                    <p className="text-xs text-slate-500 leading-relaxed hidden sm:block">Browse, search and configure overall match listings.</p>
                  </div>

                  <div
                    onClick={() => changeActiveTab("Brackets")}
                    className="min-w-[145px] sm:min-w-0 snap-start shrink-0 sm:shrink p-3.5 sm:p-4 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200/70 hover:border-indigo-200 transition-all duration-150 cursor-pointer text-left space-y-2 group"
                  >
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all duration-200">
                      <Trophy className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">Brackets</h4>
                    <p className="text-xs text-slate-500 leading-relaxed hidden sm:block">View elimination rounds, quarter, and semifinals.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Recent Results & Timeline */}
            <div className="space-y-3 sm:space-y-6">
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 border-b border-slate-100 pb-3 m-0">
                  Recent Results
                </h3>
                <div className="space-y-2.5 sm:space-y-3.5">
                  {overviewFixtures.filter(f => f.status === "COMPLETED").length === 0 ? (
                    <div className="text-center py-5 sm:py-8 text-slate-400 text-xs">
                      No completed matches found.
                    </div>
                  ) : (
                    overviewFixtures.filter(f => f.status === "COMPLETED").slice(0, 4).map((fixture) => {
                      const IconComponent = getSportIcon(fixture.sport);
                      const colors = getSportColor(fixture.sport);
                      const score1Text = formatRecentResultScore(fixture.score1);
                      const score2Text = formatRecentResultScore(fixture.score2);
                      const winnerSide = compareFixtureWinner(fixture);
                      const team1Leads = winnerSide === "A";
                      const team2Leads = winnerSide === "B";
                      const stageMeta = getStageMeta(fixture.stageKey || getMatchStage(fixture));
                      return (
                        <button
                          key={fixture.id}
                          type="button"
                          onClick={() => {
                            if (fixture.matchId) {
                              openMatchDetail(fixture);
                            } else {
                              setScoreSummaryFixture(fixture);
                            }
                          }}
                          className="w-full text-left space-y-1.5 sm:space-y-2 pb-2.5 sm:pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 hover:bg-slate-50/80 rounded-lg p-1.5 -mx-1.5 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                            <span className="flex items-center gap-1.5 min-w-0">
                              <IconComponent className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" style={{ color: colors.color }} />
                              <span className="truncate">{fixture.sport}</span>
                              <span className={`inline-flex items-center rounded-full border px-1.5 py-0.2 text-[9px] font-bold normal-case tracking-normal shrink-0 ${stageMeta.badgeClass}`}>
                                {formatRoundStageLabel(fixture.roundName, fixture.groupName, fixture.stageKey)}
                              </span>
                            </span>
                            <span className="shrink-0">{fixture.date ? safeFormatDate(fixture.date, "d MMM") : "Completed"}</span>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={fixture.team1}
                                  logoUrl={fixture.team1Logo}
                                  teamId={fixture.teamAId}
                                  colorHex="#4f46e5"
                                  className="w-4 h-4"
                                  textClassName="text-[7px] font-bold"
                                  roundedClassName="rounded"
                                />
                                <span className={`text-xs truncate ${team1Leads ? "font-bold text-emerald-700" : "text-slate-600"}`}>{fixture.team1}</span>
                              </span>
                              <span className={`text-xs font-mono font-bold shrink-0 ${team1Leads ? "text-emerald-700" : "text-slate-500"}`}>{score1Text}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={fixture.team2}
                                  logoUrl={fixture.team2Logo}
                                  teamId={fixture.teamBId}
                                  colorHex="#0d9488"
                                  className="w-4 h-4"
                                  textClassName="text-[7px] font-bold"
                                  roundedClassName="rounded"
                                />
                                <span className={`text-xs truncate ${team2Leads ? "font-bold text-emerald-700" : "text-slate-600"}`}>{fixture.team2}</span>
                              </span>
                              <span className={`text-xs font-mono font-bold shrink-0 ${team2Leads ? "text-emerald-700" : "text-slate-500"}`}>{score2Text}</span>
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <span className="text-[10px] font-bold text-indigo-600 hover:underline">
                              {fixture.matchId ? "View Scorecard →" : "View Summary →"}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Quick Info Box (Admin vs Resident) */}
              {isAdmin ? (
                <div className="bg-indigo-50/70 rounded-2xl p-4 sm:p-5 border border-indigo-100 text-left space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider m-0">Organizer Operations</h4>
                  <p className="text-xs text-slate-600 leading-relaxed m-0">
                    Use the Operations toolbar above (Operations Hub, Published Schedules, Config, Manual Scheduler) to manage draws, stage rules, and live scoring.
                  </p>
                </div>
              ) : (
                <div className="bg-indigo-50/70 rounded-2xl p-4 sm:p-5 border border-indigo-100 text-left space-y-2.5">
                  <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider m-0">Player Hub</h4>
                  <p className="text-xs text-slate-600 leading-relaxed m-0">
                    Check your personal fixtures, partner confirmations, and court times under My Matches, or browse open registrations.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => changeActiveTab("My Matches")}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 transition cursor-pointer"
                    >
                      Open My Matches
                    </button>
                    <Link
                      to="/sports/tournaments"
                      className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 transition"
                    >
                      Browse Tournaments
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* My Matches */}
      {activeTab === "My Matches" && (
        <div className="space-y-4 sm:space-y-5 animate-fade-in-up text-left">
          <section className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 p-4 shadow-sm sm:px-5 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-900">Sports Calendar</div>
                  <div className="text-xs text-slate-500">Your registered events, partners &amp; linked fixtures</div>
                </div>
              </div>
              <label className="relative z-10 flex w-full shrink-0 items-center gap-2 sm:w-64">
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-500">My Sports</span>
                <span className="relative block min-w-0 flex-1">
                  <select
                    value={selectedSportFilter}
                    onChange={e => setSelectedSportFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-semibold text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 sm:text-sm"
                    aria-label="My sports"
                  >
                    <option value="All">All sports</option>
                    {Array.from(new Set(myMatches.map(match => match.sport))).filter(Boolean).sort((a, b) => a.localeCompare(b)).map(sport => <option key={sport} value={sport}>{sport}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </span>
              </label>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">My events</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{myMatches.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sports</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{new Set(myMatches.map(match => match.sport)).size}</p>
            </div>
            <div className="hidden sm:block col-span-2 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 shadow-sm sm:col-span-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Showing</p>
              <p className="mt-1 text-sm font-bold text-indigo-950">{selectedSportFilter === "All" ? "All registered sports" : selectedSportFilter}</p>
            </div>
          </div>

          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Your schedule</h3>
                <p className="mt-0.5 text-xs text-slate-500">{loading ? "Loading your registered events…" : "Event details and venue information"}</p>
              </div>
              {!loading && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{myMatches.filter(item => selectedSportFilter === "All" || item.sport === selectedSportFilter).length} events</span>}
            </div>
            {loading ? (
              <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12"><Loader2 className="h-6 w-6 animate-spin text-indigo-600" /><span className="ml-2 text-sm text-slate-500">Loading your matches</span></div>
            ) : myMatches.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500"><CalendarIcon className="h-6 w-6" /></div>
                <h4 className="mt-4 text-sm font-bold text-slate-900">No registered events yet</h4>
                <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">When you register for a sports event, its schedule and venue will appear here.</p>
                <button onClick={() => changeActiveTab("All Events")} className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700">Browse sports events</button>
              </div>
            ) : myMatches.filter(item => selectedSportFilter === "All" || item.sport === selectedSportFilter).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-sm">
                <Filter className="mx-auto h-7 w-7 text-slate-300" />
                <h4 className="mt-3 text-sm font-bold text-slate-900">No {selectedSportFilter} events</h4>
                <p className="mt-1 text-xs text-slate-500">Try another sport from the dropdown to see your matches.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myMatches
                  .filter(item => selectedSportFilter === "All" || item.sport === selectedSportFilter)
                  .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))
                  .map(item => (
                    <MyMatchCard
                      key={item.id}
                      item={item}
                      linkedFixtures={findFixturesForMyEvent(item, fixturesList)}
                      onInspectFixture={(fixture) => {
                        if (fixture.status === "LIVE") {
                          if (fixture.matchId) openLiveView(fixture);
                          else setScoreSummaryFixture(fixture);
                        } else if (fixture.status === "COMPLETED") {
                          if (fixture.matchId) openMatchDetail(fixture);
                          else setScoreSummaryFixture(fixture);
                        } else {
                          setFixtureStatusFilter("SCHEDULED");
                          setFixtureSearchQuery(fixture.team1 !== "TBD" ? fixture.team1 : fixture.name);
                          changeActiveTab("All Events");
                        }
                      }}
                    />
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* All Events */}
      {activeTab === "All Events" && (
        <div className="space-y-3 sm:space-y-6 animate-fade-in-up text-left">
          {scheduleLoadError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{scheduleLoadError}</span>
            </div>
          )}
          {loading && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" /> Loading saved tournament matches…
            </div>
          )}

          {/* Add / Edit Fixture Form (Inline Card) */}
          {isAdmin && showFixtureForm && (
            <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-md animate-fade-in-up space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-800 m-0 mb-0">{editingFixtureId !== null ? "Edit Fixture" : "Create New Fixture"}</h3>
                <button onClick={resetFixtureForm} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Match Name / Round</label>
                  <input
                    type="text"
                    placeholder="e.g. Semifinal 1 or Group Match"
                    value={fixtureName}
                    onChange={e => setFixtureName(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Sport</label>
                  <select
                    value={fixtureSport}
                    onChange={e => setFixtureSport(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="">Select Sport</option>
                    {sportsMeta.map(s => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Venue</label>
                  <select
                    value={fixtureVenue}
                    onChange={e => setFixtureVenue(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="">Select Venue</option>
                    {venues.map(v => (
                      <option key={v.id} value={v.name}>{v.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Date</label>
                  <DatePicker
                    value={fixtureDate}
                    onChange={(v) => setFixtureDate(v)}
                    placeholder="Pick fixture date"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Start Time</label>
                  <TimePicker
                    value={fixtureTime}
                    onChange={(v) => setFixtureTime(v)}
                    placeholder="Select time"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Team 1 (Home)</label>
                  <input
                    type="text"
                    placeholder="Home Team Name"
                    value={fixtureTeam1}
                    onChange={e => setFixtureTeam1(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Team 2 (Away)</label>
                  <input
                    type="text"
                    placeholder="Away Team Name"
                    value={fixtureTeam2}
                    onChange={e => setFixtureTeam2(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Status</label>
                  <select
                    value={fixtureStatus}
                    onChange={e => setFixtureStatus(e.target.value)}
                    className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                  >
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="LIVE">Live</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
                {fixtureStatus === "COMPLETED" && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Score 1</label>
                      <input
                        type="number"
                        min="0"
                        value={fixtureScore1}
                        onChange={e => setFixtureScore1(e.target.value)}
                        className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Score 2</label>
                      <input
                        type="number"
                        min="0"
                        value={fixtureScore2}
                        onChange={e => setFixtureScore2(e.target.value)}
                        className="w-full bg-[var(--mana-bg-input)] border border-border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  onClick={resetFixtureForm}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFixtureSave}
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-md shadow-indigo-100"
                >
                  {editingFixtureId !== null ? "Save Changes" : "Add Fixture"}
                </button>
              </div>
            </div>
          )}

          {/* Cascading Tournament → Sport → Gender → Format → Sports Event filters */}
          <ScheduleCascadingFilterBar
            idPrefix="allEvents"
            tournamentValue={selectedActualTournamentId !== null ? String(selectedActualTournamentId) : ""}
            tournamentOptions={tournamentOptions.map(option => ({
              key: String(option.id),
              value: String(option.id),
              label: option.name,
              badge: option.sports[0] || undefined,
              subtitle: `${option.eventCount} event${option.eventCount === 1 ? "" : "s"} · ${option.savedMatchCount} match${option.savedMatchCount === 1 ? "" : "es"}`,
              searchValue: option.searchValue,
            }))}
            onTournamentChange={handleAllEventsTournamentFilter}
            sportValue={selectedSportFilter !== "All" ? selectedSportFilter : ""}
            sportOptions={allEventsSportOptions.map(sport => ({
              key: sport,
              value: sport,
              label: sport,
              searchValue: sport,
            }))}
            onSportChange={handleAllEventsSportFilter}
            genderValue={selectedGenderFilter !== "All" ? selectedGenderFilter : ""}
            genderOptions={allEventsGenderOptions.map(gender => ({
              key: gender,
              value: gender,
              label: formatScheduleFilterLabel(gender),
              searchValue: gender,
            }))}
            onGenderChange={handleAllEventsGenderFilter}
            formatValue={selectedFormatFilter !== "All" ? selectedFormatFilter : ""}
            formatOptions={allEventsFormatOptions.map(format => ({
              key: format,
              value: format,
              label: formatScheduleFilterLabel(format),
              searchValue: format,
            }))}
            onFormatChange={handleAllEventsFormatFilter}
            eventValue={selectedSportsEventId !== null ? String(selectedSportsEventId) : ""}
            eventOptions={allEventsPickerOptions.map(item => ({
              key: String(item.event.id),
              value: String(item.event.id),
              label: item.event.name,
              badge: item.event.sportName || undefined,
              subtitle: item.detail,
              searchValue: item.searchValue,
            }))}
            onEventChange={(eventId) => {
              setSelectedCategoryFilter("All");
              handleSelectSportsEventFilter(eventId);
            }}
            hasActiveFilters={
              selectedActualTournamentId !== null ||
              selectedSportsEventId !== null ||
              selectedSportFilter !== "All" ||
              selectedGenderFilter !== "All" ||
              selectedFormatFilter !== "All"
            }
            onResetAll={clearAllScheduleFilters}
            allTournamentsSubtitle="Show matches from all tournaments"
            allSportsSubtitle="Show matches across all sports"
          />

          {/* Stage Progression Bar (when viewing a specific event/tournament) */}
          {overviewProgression.stages.length > 0 && (selectedTournamentId !== null || selectedSportsEventId !== null || eventStageSummaries.length === 1) && (
            <StageProgressionBar
              progression={overviewProgression}
              title={eventStageSummaries.length === 1 ? `${eventStageSummaries[0].eventName} — Stage Progress` : "Tournament Stage Progress"}
              selectedStage={fixtureStageFilter}
              onSelectStage={setFixtureStageFilter}
              onViewBracket={() => {
                if (eventStageSummaries.length === 1) {
                  setSelectedTournamentId(eventStageSummaries[0].configId);
                }
                changeActiveTab("Brackets");
              }}
              compact
            />
          )}

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-hide">
            {["All", "LIVE", "SCHEDULED", "COMPLETED"].map(status => {
              const isActive = fixtureStatusFilter === status;
              const count = status === "All" ? scopedFixtures.length : scopedFixtures.filter(f => f.status === status).length;
              const statusColors: Record<string, string> = {
                "All": isActive ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-100" : "bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/60",
                "LIVE": isActive ? "bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-md shadow-red-100" : "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/60",
                "SCHEDULED": isActive ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-100" : "bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200/60",
                "COMPLETED": isActive ? "bg-gradient-to-r from-emerald-500 to-green-500 text-white shadow-md shadow-emerald-100" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200/60",
              };
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFixtureStatusFilter(status)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${statusColors[status]}`}
                >
                  {status === "LIVE" && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
                  {status === "All" ? "All" : status === "SCHEDULED" ? "Scheduled · Pending" : status.charAt(0) + status.slice(1).toLowerCase()}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? "bg-white/20" : "bg-slate-200/60 text-slate-500"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stage Filter Chips */}
          {stageFilterPills.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0 mr-0.5">
                <Layers className="w-3 h-3 text-indigo-500" />
                Stage:
              </span>
              {stageFilterPills.map((pill) => {
                const isSelected = fixtureStageFilter === pill.key;
                const meta = pill.key === "ALL" ? null : getStageMeta(pill.key);
                return (
                  <button
                    key={pill.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setFixtureStageFilter(pill.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                      isSelected
                        ? (meta ? meta.activePillClass : "bg-indigo-600 text-white border-indigo-600 shadow-xs")
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${isSelected ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
                      {pill.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Date Strip Navigation */}
          {fixtureDates.length > 1 && (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 hide-scrollbar" style={{ WebkitOverflowScrolling: "touch" }}>
              <button
                onClick={() => setFixtureDateFilter(null)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  fixtureDateFilter === null
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60"
                }`}
              >
                All Dates
              </button>
              {fixtureDates.map(d => {
                const dt = new Date(d + "T00:00:00");
                const isActive = fixtureDateFilter === d;
                return (
                  <button
                    key={d}
                    onClick={() => setFixtureDateFilter(isActive ? null : d)}
                    className={`flex flex-col items-center px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer min-w-[48px] ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60"
                    }`}
                  >
                    <span className="text-[10px] uppercase opacity-70">{format(dt, "EEE")}</span>
                    <span className="font-bold">{format(dt, "d MMM")}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Search and Actions Bar */}
          <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 max-w-md bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80 focus-within:border-indigo-400 focus-within:bg-white transition">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search teams, venues, match names..."
                value={fixtureSearchQuery}
                onChange={e => setFixtureSearchQuery(e.target.value)}
                className="bg-transparent border-none outline-none text-slate-800 placeholder-slate-400 text-sm w-full"
              />
              {fixtureSearchQuery && (
                <button
                  type="button"
                  aria-label="Clear fixture search"
                  onClick={() => setFixtureSearchQuery("")}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && tournamentConfigs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setBulkPaperModalState({
                      open: true,
                      configId: selectedTournamentId ?? tournamentConfigs[0]?.id ?? null,
                      stageFilter: fixtureStageFilter,
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Bulk Paper Scores</span>
                </button>
              )}
              {isAdmin && !showFixtureForm && (
                <button
                  onClick={() => changeActiveTab("Manual")}
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Manage schedule
                </button>
              )}
            </div>
          </div>

          {/* Fixtures List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
            {sortedFixtures.map((fixture) => {
              const IconComponent = getSportIcon(fixture.sport);
              const sportStyle = getSportColor(fixture.sport);
              const isLive = fixture.status === "LIVE";
              const isCompleted = fixture.status === "COMPLETED";
              const winnerIsTeam1 = isCompleted && (fixture.winnerTeamId != null && fixture.teamAId != null
                ? String(fixture.winnerTeamId) === String(fixture.teamAId)
                : Boolean(fixture.winnerName && fixture.winnerName === fixture.team1));
              const winnerIsTeam2 = isCompleted && (fixture.winnerTeamId != null && fixture.teamBId != null
                ? String(fixture.winnerTeamId) === String(fixture.teamBId)
                : Boolean(fixture.winnerName && fixture.winnerName === fixture.team2));

              return (
                <div
                  key={fixture.id}
                  className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200/80 shadow-sm hover:shadow-md active:scale-[0.99] transition-all duration-150 flex flex-col justify-between"
                  style={{
                    borderColor: isLive ? "rgba(239, 68, 68, 0.4)" : "rgba(226, 232, 240, 0.8)",
                    boxShadow: isLive ? "0 4px 18px rgba(239, 68, 68, 0.08)" : "none"
                  }}
                >
                  <div>
                    {/* Card Header: Sport badge, Stage badge, Venue and Status */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span
                          className="inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] font-semibold"
                          style={{ backgroundColor: sportStyle.bg, color: sportStyle.color }}
                        >
                          <IconComponent className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                          {fixture.sport}
                        </span>
                        {(() => {
                          const stageKey = fixture.stageKey || getMatchStage(fixture);
                          const stageMeta = getStageMeta(stageKey);
                          return (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${stageMeta.badgeClass}`}>
                              {formatRoundStageLabel(fixture.roundName, fixture.groupName, stageKey)}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        {isLive && (
                          <span className="flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-red-50 text-red-600 text-[10px] font-bold animate-pulse border border-red-200">
                            <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-red-600 rounded-full"></span>
                            LIVE
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-100">
                            COMPLETED
                          </span>
                        )}
                        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-amber-100 bg-white px-2 py-1.5">
                          <span className="text-[10px] font-extrabold text-slate-800">{fixture.date ? safeFormatDate(fixture.date, "d MMM") : "Date TBD"}</span>
                          <span className="text-[10px] font-extrabold text-amber-800">{fixture.time || "Time TBD"}</span>
                        </div>
                      </div>
                    </div>

                    <h4 className="text-sm sm:text-xs font-bold leading-snug text-slate-800 line-clamp-2 sm:line-clamp-1">{fixture.name}</h4>

                    {/* Venue, Date & Time info */}
                    <div className="mt-2 grid grid-cols-1 gap-2 text-slate-500">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                        <span className="min-w-0 truncate text-[10px] sm:text-xs">{fixture.venue}</span>
                      </div>
                    </div>

                    {/* Teams and Scores Display */}
                    <div className="mt-2 bg-slate-50 rounded-lg sm:rounded-xl p-2 border border-slate-100">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex min-w-0 items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamLogoBadge
                              name={fixture.team1}
                              logoUrl={fixture.team1Logo}
                              teamId={fixture.teamAId}
                              colorHex="#4f46e5"
                              className="w-6 h-6"
                              textClassName="text-[9px] font-bold"
                              roundedClassName="rounded-lg"
                            />
                            <div className="min-w-0">
                              <span className={`text-[11px] sm:text-xs font-semibold block truncate ${winnerIsTeam1 ? "text-emerald-700 font-extrabold" : "text-slate-600"}`}>
                                {fixture.team1}
                              </span>
                              {winnerIsTeam1 && <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700"><Trophy className="h-2.5 w-2.5" />Winner</span>}
                              {fixture.team1Flat && (
                                <span className="text-[9px] sm:text-[10px] text-slate-400 font-normal block truncate">🏠 {fixture.team1Flat}</span>
                              )}
                            </div>
                          </div>
                          {(isLive || isCompleted) && (
                            <span className="text-[10px] font-bold font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-sm text-slate-800 shrink-0">
                              {fixture.score1 || (fixture.matchId ? "0" : "—")}
                            </span>
                          )}
                        </div>
                        <div className="flex min-w-0 items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamLogoBadge
                              name={fixture.team2}
                              logoUrl={fixture.team2Logo}
                              teamId={fixture.teamBId}
                              colorHex="#0d9488"
                              className="w-6 h-6"
                              textClassName="text-[9px] font-bold"
                              roundedClassName="rounded-lg"
                            />
                            <div className="min-w-0">
                              <span className={`text-[11px] sm:text-xs font-semibold block truncate ${winnerIsTeam2 ? "text-emerald-700 font-extrabold" : "text-slate-600"}`}>
                                {fixture.team2}
                              </span>
                              {winnerIsTeam2 && <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700"><Trophy className="h-2.5 w-2.5" />Winner</span>}
                              {fixture.team2Flat && (
                                <span className="text-[9px] sm:text-[10px] text-slate-400 font-normal block truncate">🏠 {fixture.team2Flat}</span>
                              )}
                            </div>
                          </div>
                          {(isLive || isCompleted) && (
                            <span className="text-[10px] font-bold font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-sm text-slate-800 shrink-0">
                              {fixture.score2 || (fixture.matchId ? "0" : "—")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live match view for spectators */}
                  {isLive && (
                    <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-slate-100">
                      <button
                        onClick={() => {
                          if (fixture.matchId) {
                            openLiveView(fixture);
                          } else {
                            setScoreSummaryFixture(fixture);
                          }
                        }}
                        className="w-full flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-lg sm:rounded-xl active:scale-[0.97] transition-all duration-150 cursor-pointer"
                      >
                        <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {fixture.matchId ? "Watch Live" : "View Live Score"}
                      </button>
                    </div>
                  )}

                  {/* View Details for completed tournament matches */}
                  {isCompleted && (
                    <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-slate-100">
                      <button
                        onClick={() => {
                          if (fixture.matchId) {
                            openMatchDetail(fixture);
                          } else {
                            setScoreSummaryFixture(fixture);
                          }
                        }}
                        className="w-full flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg sm:rounded-xl active:scale-[0.97] transition-all duration-150 cursor-pointer"
                      >
                        <Trophy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {fixture.matchId ? "View Scorecard" : "View Result Summary"}
                      </button>
                    </div>
                  )}

                  {/* Actions Row */}
                  {isAdmin && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 flex-1 sm:flex-none">
                        {fixture.status === "SCHEDULED" && (
                          <>
                            <button
                              onClick={() => setConfirmGoLiveFixture(fixture)}
                              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 min-h-10 sm:min-h-[34px] bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-xl sm:rounded-lg transition active:scale-[0.98] cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-red-600" />
                              Go Live
                            </button>
                            {fixture.matchId && (
                              <button
                                onClick={() => openScoreEntry(fixture)}
                                className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 min-h-10 sm:min-h-[34px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl sm:rounded-lg transition active:scale-[0.98] cursor-pointer"
                                title="Enter the final scoreboard for a match played without live scoring"
                              >
                                <Trophy className="w-3 h-3" />
                                Enter Result
                              </button>
                            )}
                          </>
                        )}
                        {fixture.status === "LIVE" && (
                          <>
                            <button
                              onClick={() => {
                                if (fixture.matchId) {
                                  openLiveScoring(fixture);
                                } else {
                                  openScoreEntry(fixture);
                                }
                              }}
                              className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1.5 min-h-[34px] bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold rounded-lg transition active:scale-[0.98] cursor-pointer"
                              title="Record live points, sets, or match scores"
                            >
                              <Activity className="w-3 h-3" />
                              Live Score
                            </button>
                            <button
                              onClick={() => openScoreEntry(fixture)}
                              className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1.5 min-h-[34px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg transition active:scale-[0.98] cursor-pointer"
                            >
                              <Trophy className="w-3 h-3" />
                              End Match
                            </button>
                          </>
                        )}
                        {isCompleted && fixture.matchId && (
                          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={() => openLiveScoring(fixture)}
                              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 min-h-10 sm:min-h-[34px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl sm:rounded-lg transition active:scale-[0.98] cursor-pointer border border-indigo-200/80"
                              title="Open scorer console to edit sets, adjust balls, or reopen match"
                            >
                              <Activity className="w-3 h-3" />
                              Adjust Score
                            </button>
                            <button
                              type="button"
                              onClick={() => openScoreEntry(fixture)}
                              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 min-h-10 sm:min-h-[34px] bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-xl sm:rounded-lg transition active:scale-[0.98] cursor-pointer border border-amber-200/80"
                              title="Update scores or correct the final result for this completed match"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit Result
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1 shrink-0">
                        {fixture.matchId && !isCompleted && !(fixture.status === "LIVE" && (fixture.score1 || fixture.score2)) && (
                          <button
                            type="button"
                            onClick={() => openFixtureTeamsEditor(fixture)}
                            title={isPlaceholderOrTbd(fixture.team1) || isPlaceholderOrTbd(fixture.team2)
                              ? "Assign competing players or teams (needed before scoring skipped rounds)"
                              : `Select or swap participants for ${fixture.name}`}
                            className={`min-h-10 min-w-10 sm:min-w-0 p-2 sm:px-2.5 sm:py-1.5 rounded-lg transition flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer border ${
                              isPlaceholderOrTbd(fixture.team1) || isPlaceholderOrTbd(fixture.team2) || !fixture.teamAId || !fixture.teamBId
                                ? "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                                : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border-slate-200/80"
                            }`}
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {isPlaceholderOrTbd(fixture.team1) || isPlaceholderOrTbd(fixture.team2) || !fixture.teamAId || !fixture.teamBId
                                ? "Assign Teams"
                                : "Teams"}
                            </span>
                          </button>
                        )}
                        {fixture.matchId && (
                          <button
                            type="button"
                            onClick={() => setRulesModalFixture(fixture)}
                            title={`Configure scoring rules for ${fixture.name}`}
                          className="min-h-10 min-w-10 sm:min-w-0 p-2 sm:px-2.5 sm:py-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer border border-slate-200/80"
                          >
                            <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                            <span className="hidden sm:inline">Rules</span>
                          </button>
                        )}
                        {fixture.matchId && (
                          <button
                            type="button"
                            onClick={() => setEmergencyModalFixture(fixture)}
                            title={`Manual Override / Walkover / Forfeit for ${fixture.name}`}
                            className="min-h-10 min-w-10 sm:min-w-0 p-2 sm:px-2.5 sm:py-1.5 text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer border border-amber-200"
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-600" />
                            <span className="hidden sm:inline">Override</span>
                          </button>
                        )}
                        {fixture.matchId && fixture.status !== "COMPLETED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setReschedulingFixture(fixture);
                              setRescheduleDate(fixture.date ? format(new Date(fixture.date), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"));
                              setRescheduleTime(fixture.time || "09:00 AM");
                              const matchedVenue = venues.find(v => v.name.toLowerCase() === (fixture.venue || "").toLowerCase());
                              setRescheduleVenueId(matchedVenue ? String(matchedVenue.id) : "");
                              setRescheduleCourtId("");
                            }}
                            title={`Reschedule ${fixture.name}`}
                          className="min-h-10 min-w-10 sm:min-w-0 p-2 sm:px-2.5 sm:py-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer border border-slate-200/80"
                          >
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            <span className="hidden sm:inline">Reschedule</span>
                          </button>
                        )}
                        {fixture.matchId && (
                          <button
                            onClick={() => handleFixtureDelete(fixture.id)}
                            aria-label={`Delete ${fixture.name}`}
                          className="min-h-10 min-w-10 p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {sortedFixtures.length === 0 && (
              <div className="col-span-1 md:col-span-2 bg-white rounded-2xl p-12 border border-slate-100 shadow-sm text-center">
                <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-xs font-bold text-slate-700">{fixtureStatusFilter === "LIVE" && scopedFixtures.length > 0 ? "No live matches right now" : "No matching fixtures found"}</h4>
                <p className="text-xs text-slate-500 mt-1">{fixtureStatusFilter === "LIVE" && scopedFixtures.length > 0 ? "You can switch to All or Scheduled to see upcoming matches." : "Try adjusting your filters or search keywords."}</p>
                {fixtureStatusFilter === "LIVE" && scopedFixtures.length > 0 && (
                  <button onClick={() => setFixtureStatusFilter("All")} className="mt-3 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700">
                    Show all matches
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Inline Score Modal */}
          {showScoreModal && scoringFixtureId !== null && (() => {
            const scoringFixture = fixturesList.find(f => f.id === scoringFixtureId);
            return createPortal(
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 animate-fade-in">
              <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 w-full max-w-2xl shadow-2xl border border-slate-100 animate-scale-up text-left max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-100 mb-4 pb-2">
                  <h3 className="text-xs font-bold text-slate-800 m-0 mb-0">
                    {scoringFixture?.status === "COMPLETED" ? "Update Match Result & Score" : "Record Final Score"}
                  </h3>
                  <button
                    onClick={() => { setShowScoreModal(false); setScoringFixtureId(null); }}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-xs text-slate-500 mb-4 font-semibold uppercase tracking-wider">
                  {scoringFixture?.name}
                </p>
                <p className="-mt-2 mb-4 text-[11px] text-slate-500">
                  Enter the scoreboard and result after the match. Live scoring is not required.
                </p>

                {scoringFixture?.configId && scoringFixture.status !== "COMPLETED" && (isPlaceholderOrTbd(scoringFixture.team1) || isPlaceholderOrTbd(scoringFixture.team2) || !scoringFixture.teamAId || !scoringFixture.teamBId) && (
                  <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="m-0 text-xs font-bold text-amber-900">Assign Players / Teams Before Saving</p>
                        <p className="m-0 text-[10px] text-amber-800">Placeholder slots detected. Select the real participants for this match.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setScoreModalTeamAId(scoreModalTeamBId);
                          setScoreModalTeamBId(scoreModalTeamAId);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-50"
                      >
                        <ArrowLeftRight className="h-3 w-3" /> Swap
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={scoreModalTeamAId}
                        onChange={(e) => setScoreModalTeamAId(e.target.value)}
                        className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <option value="">Keep Side A ({scoringFixture.team1})</option>
                        {(pickerTeamsByConfig[scoringFixture.configId] || []).map((t) => (
                          <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                        ))}
                      </select>
                      <select
                        value={scoreModalTeamBId}
                        onChange={(e) => setScoreModalTeamBId(e.target.value)}
                        className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <option value="">Keep Side B ({scoringFixture.team2})</option>
                        {(pickerTeamsByConfig[scoringFixture.configId] || []).map((t) => (
                          <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[10px] text-amber-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={scoreModalAllowDuplicate}
                          onChange={(e) => setScoreModalAllowDuplicate(e.target.checked)}
                          className="h-3.5 w-3.5 rounded border-amber-400"
                        />
                        <span>Allow participant already in this round</span>
                      </label>
                      <button
                        type="button"
                        disabled={applyingScoreTeams || (!scoreModalTeamAId && !scoreModalTeamBId)}
                        onClick={async () => {
                          if (!scoringFixture) return;
                          setApplyingScoreTeams(true);
                          try {
                            const updated = await applyParticipantAssignmentToFixture(
                              scoringFixture,
                              scoreModalTeamAId,
                              scoreModalTeamBId,
                              scoreModalAllowDuplicate
                            );
                            if (isCricketSport(scoringFixture.sport) && scoringFixture.configId) {
                              const rawTeams = await tournamentService.getConfigTeams(scoringFixture.configId).catch(() => []);
                              const mapRoster = (tid?: number) => {
                                const t = rawTeams.find((item: any) => Number(item.id) === Number(tid));
                                return Array.isArray(t?.players)
                                  ? t.players
                                      .map((p: any) => ({ id: Number(p.id ?? p.playerId), name: String(p.playerName ?? p.name ?? "").trim() }))
                                      .filter((p: any) => Number.isFinite(p.id) && p.id > 0 && p.name)
                                  : [];
                              };
                              setCricketPlayersA(mapRoster(updated.teamAId));
                              setCricketPlayersB(mapRoster(updated.teamBId));
                            }
                            toast.success("Participants updated for this scorecard.");
                          } catch (err: any) {
                            toast.error(err?.message || "Failed to assign participants.");
                          } finally {
                            setApplyingScoreTeams(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                      >
                        {applyingScoreTeams && <Loader2 className="h-3 w-3 animate-spin" />}
                        <span>Apply Teams</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Result Type */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Result</label>
                  <select value={scoreResultType} onChange={e => setScoreResultType(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl py-2 px-3 text-sm text-slate-800 outline-none focus:border-indigo-500">
                    <option value="WIN">Win</option>
                    <option value="WALK_OVER">Walkover</option>
                    <option value="FORFEIT">Forfeit</option>
                    <option value="TIE">Tie</option>
                    <option value="DRAW">Draw</option>
                    <option value="NO_RESULT">No Result</option>
                    <option value="ABANDONED">Abandoned</option>
                  </select>
                </div>

                {isCricketSport(scoringFixture?.sport || "") ? (
                  <div className="mb-4 space-y-3">
                    {[
                      { side: "A" as const, label: scoringFixture?.team1 || "Team A", score: cricketTeamAScore, setScore: setCricketTeamAScore, batters: cricketPlayersA, bowlers: cricketPlayersB },
                      { side: "B" as const, label: scoringFixture?.team2 || "Team B", score: cricketTeamBScore, setScore: setCricketTeamBScore, batters: cricketPlayersB, bowlers: cricketPlayersA },
                    ].map((innings) => (
                      <section key={innings.side} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
                          <div><h4 className="m-0 text-xs font-extrabold text-slate-800">{innings.label}</h4><p className="m-0 mt-0.5 text-[10px] text-slate-500">Batting innings</p></div>
                          <div className="text-right"><span className="text-lg font-black tabular-nums text-slate-900">{innings.score.runs || "0"}/{innings.score.wickets || "0"}</span><span className="ml-1.5 text-[10px] font-semibold text-slate-500">({innings.score.overs || "0.0"} ov)</span></div>
                        </div>
                        <div className="space-y-3 p-3">
                          <div className="grid grid-cols-3 gap-2">
                            {([["Runs", "runs"], ["Wickets", "wickets"], ["Overs", "overs"]] as const).map(([label, key]) => (
                              <label key={key} className="text-[10px] font-bold uppercase text-slate-500">{label}<input type="text" inputMode={key === "overs" ? "decimal" : "numeric"} value={innings.score[key]} onChange={event => innings.setScore(previous => ({ ...previous, [key]: event.target.value }))} placeholder={key === "overs" ? "20.0" : "0"} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500" /></label>
                            ))}
                          </div>

                          <div>
                            <div className="mb-1.5 flex items-center justify-between"><h5 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">Batting</h5><button type="button" onClick={() => innings.setScore(previous => ({ ...previous, batting: [...previous.batting, { playerId: "", runsScored: "0", ballsFaced: "0", fours: "0", sixes: "0", dismissalType: "", dismissedByPlayerId: "", fielderPlayerId: "" }] }))} className="text-[10px] font-bold text-indigo-600">+ Add batter</button></div>
                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                              <table className="min-w-[720px] w-full text-[10px]"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-2 py-1.5 text-left">Batter</th><th className="px-1 py-1.5 text-right">R</th><th className="px-1 py-1.5 text-right">B</th><th className="px-1 py-1.5 text-right">4s</th><th className="px-1 py-1.5 text-right">6s</th><th className="px-2 py-1.5 text-left">Dismissal</th><th className="px-2 py-1.5"></th></tr></thead>
                                <tbody>{innings.score.batting.map((row, index) => <tr key={index} className="border-t border-slate-100">
                                  <td className="px-2 py-1"><select value={row.playerId} onChange={event => innings.setScore(previous => ({ ...previous, batting: previous.batting.map((item, i) => i === index ? { ...item, playerId: event.target.value } : item) }))} className="w-36 rounded border border-slate-200 bg-white px-1.5 py-1"><option value="">Select batter</option>{innings.batters.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}</select></td>
                                  {([["runsScored", "Runs"], ["ballsFaced", "Balls"], ["fours", "4s"], ["sixes", "6s"]] as const).map(([key, label]) => <td key={key} className="px-1 py-1"><input aria-label={`${label} for batter ${index + 1}`} type="number" min="0" value={row[key]} onChange={event => innings.setScore(previous => ({ ...previous, batting: previous.batting.map((item, i) => i === index ? { ...item, [key]: event.target.value } : item) }))} className="w-12 rounded border border-slate-200 px-1 py-1 text-right" /></td>)}
                                  <td className="px-2 py-1"><select aria-label={`Dismissal for batter ${index + 1}`} value={row.dismissalType} onChange={event => innings.setScore(previous => ({ ...previous, batting: previous.batting.map((item, i) => i === index ? { ...item, dismissalType: event.target.value } : item) }))} className="w-28 rounded border border-slate-200 bg-white px-1 py-1"><option value="">Not out</option><option value="BOWLED">Bowled</option><option value="CAUGHT">Caught</option><option value="LBW">LBW</option><option value="RUN_OUT">Run out</option><option value="STUMPED">Stumped</option><option value="HIT_WICKET">Hit wicket</option><option value="RETIRED_HURT">Retired hurt</option></select></td>
                                  <td className="px-2 py-1 text-right"><button type="button" aria-label={`Remove batter ${index + 1}`} onClick={() => innings.setScore(previous => ({ ...previous, batting: previous.batting.filter((_, i) => i !== index) }))} className="text-slate-400 hover:text-red-600"><X className="h-3 w-3" /></button></td>
                                </tr>)}</tbody>
                              </table>
                            </div>
                            {innings.score.batting.some(row => ["BOWLED", "CAUGHT", "LBW", "STUMPED", "HIT_WICKET"].includes(row.dismissalType)) && <div className="mt-2 grid grid-cols-2 gap-2">{innings.score.batting.map((row, index) => row.dismissalType ? <div key={index} className="grid grid-cols-2 gap-1"><select aria-label={`Bowler for batter ${index + 1}`} value={row.dismissedByPlayerId} onChange={event => innings.setScore(previous => ({ ...previous, batting: previous.batting.map((item, i) => i === index ? { ...item, dismissedByPlayerId: event.target.value } : item) }))} className="min-w-0 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10px]"><option value="">Bowler</option>{innings.bowlers.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}</select>{row.dismissalType === "CAUGHT" && <select aria-label={`Fielder for batter ${index + 1}`} value={row.fielderPlayerId} onChange={event => innings.setScore(previous => ({ ...previous, batting: previous.batting.map((item, i) => i === index ? { ...item, fielderPlayerId: event.target.value } : item) }))} className="min-w-0 rounded border border-slate-200 bg-white px-1.5 py-1 text-[10px]"><option value="">Fielder</option>{innings.bowlers.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}</select>}</div> : null)}</div>}
                          </div>

                          <div>
                            <div className="mb-1.5 flex items-center justify-between"><h5 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-slate-600">Bowling</h5><button type="button" onClick={() => innings.setScore(previous => ({ ...previous, bowling: [...previous.bowling, { playerId: "", oversBowled: "0.0", maidens: "0", runsConceded: "0", wicketsTaken: "0", dotBalls: "0", wides: "0", noBalls: "0" }] }))} className="text-[10px] font-bold text-indigo-600">+ Add bowler</button></div>
                            <div className="overflow-x-auto rounded-lg border border-slate-100"><table className="min-w-[660px] w-full text-[10px]"><thead className="bg-slate-50 text-slate-500"><tr><th className="px-2 py-1.5 text-left">Bowler</th>{["O", "M", "R", "W", "Dots", "Wd", "Nb"].map(label => <th key={label} className="px-1 py-1.5 text-right">{label}</th>)}<th></th></tr></thead><tbody>{innings.score.bowling.map((row, index) => <tr key={index} className="border-t border-slate-100"><td className="px-2 py-1"><select value={row.playerId} onChange={event => innings.setScore(previous => ({ ...previous, bowling: previous.bowling.map((item, i) => i === index ? { ...item, playerId: event.target.value } : item) }))} className="w-36 rounded border border-slate-200 bg-white px-1.5 py-1"><option value="">Select bowler</option>{innings.bowlers.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}</select></td>{([["oversBowled", "Overs"], ["maidens", "Maidens"], ["runsConceded", "Runs"], ["wicketsTaken", "Wickets"], ["dotBalls", "Dots"], ["wides", "Wides"], ["noBalls", "No balls"]] as const).map(([key, label]) => <td key={key} className="px-1 py-1"><input aria-label={`${label} for bowler ${index + 1}`} type="text" inputMode={key === "oversBowled" ? "decimal" : "numeric"} value={row[key]} onChange={event => innings.setScore(previous => ({ ...previous, bowling: previous.bowling.map((item, i) => i === index ? { ...item, [key]: event.target.value } : item) }))} className="w-12 rounded border border-slate-200 px-1 py-1 text-right" /></td>)}<td className="px-2 py-1 text-right"><button type="button" aria-label={`Remove bowler ${index + 1}`} onClick={() => innings.setScore(previous => ({ ...previous, bowling: previous.bowling.filter((_, i) => i !== index) }))} className="text-slate-400 hover:text-red-600"><X className="h-3 w-3" /></button></td></tr>)}</tbody></table></div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">{([["Byes", "byes"], ["Leg byes", "legByes"], ["Wides", "wides"], ["No balls", "noBalls"], ["Penalty", "penalty"]] as const).map(([label, key]) => <label key={key} className="text-[9px] font-bold text-slate-500">{label}<input type="number" min="0" value={innings.score[key]} onChange={event => innings.setScore(previous => ({ ...previous, [key]: event.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-1.5" /></label>)}</div>
                          <label className="block text-[10px] font-semibold text-slate-500">Fall of wickets<input type="text" value={innings.score.fallOfWickets} onChange={event => innings.setScore(previous => ({ ...previous, fallOfWickets: event.target.value }))} placeholder="e.g. 32-1 (Player, 5.4 ov)" className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" /></label>
                        </div>
                      </section>
                    ))}
                    {cricketRosterLoading && <p className="m-0 flex items-center gap-1.5 text-[10px] text-slate-500"><Loader2 className="h-3 w-3 animate-spin" />Loading player rosters…</p>}
                    {!cricketRosterLoading && (!cricketPlayersA.length || !cricketPlayersB.length) && <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[10px] text-amber-800">Team rosters are missing. Add players to both teams before entering the detailed scorecard.</p>}
                    <p className="m-0 text-[10px] text-slate-500">Enter the batting and bowling tables, extras, and fall of wickets for both innings. The saved result will render as a full scorecard.</p>
                  </div>
                ) : isSetBasedSportName(scoringFixture?.sport) ? (() => {
                  const activeSetConfig = scoreModalSetConfig || resolveEffectiveSetConfig(scoringFixture?.sport);
                  return (
                  <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="m-0 text-xs font-bold text-slate-800">
                          {scoreModalConfigLoading ? "Loading scoring rules…" : formatSetRulesSummary(activeSetConfig)}
                        </p>
                      </div>
                      {scoringFixture?.matchId && (
                        <button
                          type="button"
                          onClick={() => setRulesModalFixture(scoringFixture)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                        >
                          <Sliders className="h-3 w-3" />
                          Change Rules
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {setGames.map((game, index) => (
                        <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                          <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                            <span className="block truncate">{scoringFixture?.team1 || "Player 1"}</span>
                            <input
                              type="number"
                              min="0"
                              value={game.teamA}
                              onChange={event => setSetGames(previous => previous.map((item, i) => i === index ? { ...item, teamA: event.target.value } : item))}
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                            />
                          </label>
                          <span className="pt-4 text-[10px] font-bold text-slate-500">Set {index + 1}</span>
                          <label className="min-w-0 text-[10px] font-semibold text-slate-500">
                            <span className="block truncate">{scoringFixture?.team2 || "Player 2"}</span>
                            <input
                              type="number"
                              min="0"
                              value={game.teamB}
                              onChange={event => setSetGames(previous => previous.map((item, i) => i === index ? { ...item, teamB: event.target.value } : item))}
                              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })() : (
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2 truncate">{scoringFixture?.team1}</label>
                      <input type="text" placeholder="0" value={fixtureScore1} onChange={e => setFixtureScore1(e.target.value)} className="w-full text-center bg-white border border-slate-200 rounded-xl py-2 text-lg font-bold text-slate-800 outline-none focus:border-indigo-500" />
                    </div>
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2 truncate">{scoringFixture?.team2}</label>
                      <input type="text" placeholder="0" value={fixtureScore2} onChange={e => setFixtureScore2(e.target.value)} className="w-full text-center bg-white border border-slate-200 rounded-xl py-2 text-lg font-bold text-slate-800 outline-none focus:border-indigo-500" />
                    </div>
                  </div>
                )}

                {/* Winner Selection (for WIN, WALK_OVER, FORFEIT) */}
                {["WIN", "WALK_OVER", "FORFEIT"].includes(scoreResultType) && (
                  <div className="mb-4">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Winner</label>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <button type="button"
                        onClick={() => {
                          if (scoringFixture?.teamAId) setScoreWinnerId(scoringFixture.teamAId);
                          setScoreWinnerSide("A");
                          const isIndiv = isIndividualSport(scoringFixture?.sport);
                          setScoreWinnerName(scoringFixture?.team1 || (isIndiv ? "Player 1" : "Team A"));
                        }}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition truncate ${
                          scoreWinnerSide === "A" || (scoringFixture?.teamAId && scoreWinnerId === scoringFixture.teamAId)
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-400/30'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}>
                        {scoringFixture?.team1 || (isIndividualSport(scoringFixture?.sport) ? "Player 1" : "Team A")}
                      </button>
                      <button type="button"
                        onClick={() => {
                          if (scoringFixture?.teamBId) setScoreWinnerId(scoringFixture.teamBId);
                          setScoreWinnerSide("B");
                          const isIndiv = isIndividualSport(scoringFixture?.sport);
                          setScoreWinnerName(scoringFixture?.team2 || (isIndiv ? "Player 2" : "Team B"));
                        }}
                        className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition truncate ${
                          scoreWinnerSide === "B" || (scoringFixture?.teamBId && scoreWinnerId === scoringFixture.teamBId)
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-400/30'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}>
                        {scoringFixture?.team2 || (isIndividualSport(scoringFixture?.sport) ? "Player 2" : "Team B")}
                      </button>
                    </div>
                  </div>
                )}

                {/* Notes */}
                {isCricketSport(scoringFixture?.sport || "") && scoringFixture?.teamAId && scoringFixture?.teamBId && (
                  <div className="mb-4 rounded-xl border border-amber-100 bg-amber-50/60 p-3">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-amber-800">Toss details (optional)</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">Toss won by</label>
                        <select
                          value={scoreTossWinnerSide}
                          onChange={e => setScoreTossWinnerSide(e.target.value as "A" | "B" | "")}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-500"
                        >
                          <option value="">Select team</option>
                          <option value="A">{scoringFixture.team1}</option>
                          <option value="B">{scoringFixture.team2}</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">Chose to</label>
                        <select
                          value={scoreTossDecision}
                          onChange={e => setScoreTossDecision(e.target.value as "BAT" | "BOWL" | "")}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-500"
                        >
                          <option value="">Select decision</option>
                          <option value="BAT">Bat first</option>
                          <option value="BOWL">Bowl first</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notes */}
                <div className="mb-3">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Notes (optional)</label>
                  <input type="text" placeholder="e.g. Won by 45 runs" value={scoreMatchNotes}
                    onChange={e => setScoreMatchNotes(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl py-2 px-3 text-sm text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>

                {scoringFixture?.matchId && (
                  <label className="mb-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scorePreserveDownstream}
                      onChange={e => setScorePreserveDownstream(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    />
                    <span>
                      <strong>Backfill paper scorecard only</strong> — keep later-round match participants unchanged if Semi-Final / Final has already started or completed.
                    </span>
                  </label>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => { setShowScoreModal(false); setScoringFixtureId(null); }}
                    className="w-full sm:w-auto px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleScoreUpdateSubmit}
                    disabled={scoreSaving || (isCricketSport(scoringFixture?.sport || "") && cricketRosterLoading) || (["WIN", "WALK_OVER", "FORFEIT"].includes(scoreResultType) && !!scoringFixture?.matchId && !scoreWinnerId && !scoreWinnerSide && !isSetBasedSportName(scoringFixture?.sport || ""))}
                    className="w-full sm:w-auto px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-md shadow-emerald-100 disabled:opacity-50 cursor-pointer"
                  >
                    {scoreSaving ? "Saving..." : scoringFixture?.status === "COMPLETED" ? "Update Result" : "Complete & Save"}
                  </button>
                </div>
              </div>
            </div>,
            document.body
            );
          })()}

          {/* Go Live Confirmation Modal with Date Validation */}
          {confirmGoLiveFixture && (() => {
            const fixture = confirmGoLiveFixture;
            const now = new Date();

            // Helper to parse dates safely
            const parseDateSafe = (dateStr?: string | null) => {
              if (!dateStr) return null;
              try {
                const d = new Date(dateStr);
                return isNaN(d.getTime()) ? null : d;
              } catch {
                return null;
              }
            };

            const startDate = parseDateSafe(fixture.rawStartDate) || (fixture.date ? parseDateSafe(fixture.date) : null);
            const endDate = parseDateSafe(fixture.rawEndDate);

            const isBeforeStart = startDate ? now.getTime() < startDate.getTime() : false;
            const isAfterEnd = endDate ? now.getTime() > endDate.getTime() : false;
            const isWithinSchedule = startDate ? (!isBeforeStart && (!endDate || !isAfterEnd)) : true;

            const formatDisplayDate = (d: Date | null, fallback?: string) => {
              if (!d) return fallback || "Not specified";
              try {
                return format(d, "dd MMM yyyy, hh:mm a");
              } catch {
                return fallback || "Not specified";
              }
            };

            const needsGoLiveTeamAssignment = Boolean(
              fixture.configId &&
              (isPlaceholderOrTbd(fixture.team1) ||
                isPlaceholderOrTbd(fixture.team2) ||
                !fixture.teamAId ||
                !fixture.teamBId)
            );
            const goLiveTeams = fixture.configId ? (pickerTeamsByConfig[fixture.configId] || []) : [];

            const handleGoLive = async () => {
              setGoLiveSaving(true);
              try {
                if (!fixture.matchId) throw new Error("This fixture is not linked to a saved match record.");
                let latestTeamUpdates: Record<string, any> = {};
                const selectedGoLiveChanged =
                  (goLiveTeamAId && Number(goLiveTeamAId) !== Number(fixture.teamAId)) ||
                  (goLiveTeamBId && Number(goLiveTeamBId) !== Number(fixture.teamBId));
                if (needsGoLiveTeamAssignment && !goLiveTeamAId && !goLiveTeamBId) {
                  throw new Error("Select the competing players or teams before going live.");
                }
                if (selectedGoLiveChanged) {
                  latestTeamUpdates = await applyParticipantAssignmentToFixture(
                    fixture,
                    goLiveTeamAId,
                    goLiveTeamBId,
                    goLiveAllowDuplicate
                  );
                }
                await apiClient.put(`/sports/matches/${fixture.matchId}/status`, { status: "LIVE" });
                if (goLiveFeedVisibility !== "inherit") {
                  try {
                    await tournamentService.setFeedVisibility("match", fixture.matchId, goLiveFeedVisibility === "show");
                  } catch {
                    toast.error("Match is live, but the feed setting could not be saved.");
                  }
                }
                setFixturesList(prev => prev.map(f => f.id === fixture.id ? { ...f, ...latestTeamUpdates, status: "LIVE" } : f));
                toast.success(`Match "${fixture.name}" is now LIVE!`);
                void loadScheduleFixtures(true);
                setConfirmGoLiveFixture(null);
                setGoLiveFeedVisibility("inherit");
              } catch (err: any) {
                toast.error(err?.message || "Failed to broadcast match status to LIVE on server");
              } finally {
                setGoLiveSaving(false);
              }
            };

            return createPortal(
              <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] overflow-y-auto"
                onClick={(e) => { if (e.target === e.currentTarget) setConfirmGoLiveFixture(null); }}
              >
                <div className="min-h-full flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-slate-100 text-left">
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shadow-inner">
                        <Radio className="w-5 h-5 animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 leading-tight m-0">Confirm Go Live</h3>
                        <p className="text-xs text-slate-400 mt-1 m-0">Check schedule & broadcast live match</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setConfirmGoLiveFixture(null)}
                      className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Fixture Details Card */}
                  <div className="mt-4 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-100">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                        {fixture.sport}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 truncate max-w-[60%] justify-end">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{fixture.venue}</span>
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-800 leading-snug">
                      {fixture.name}
                    </h4>

                    {(fixture.team1 || fixture.team2) && (
                      <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200/60 shadow-xs">
                        <div className="truncate max-w-[42%] text-left">
                          <span className="truncate block text-slate-800">{fixture.team1 || "TBD"}</span>
                          {fixture.team1Flat && <span className="block text-[9px] text-slate-400 font-normal truncate">🏠 {fixture.team1Flat}</span>}
                        </div>
                        <span className="text-[10px] font-black uppercase text-indigo-500 px-1.5 py-0.5 rounded bg-indigo-50 shrink-0">VS</span>
                        <div className="truncate max-w-[42%] text-right">
                          <span className="truncate block text-slate-800">{fixture.team2 || "TBD"}</span>
                          {fixture.team2Flat && <span className="block text-[9px] text-slate-400 font-normal truncate">🏠 {fixture.team2Flat}</span>}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Scheduled Dates Section */}
                  <div className="mt-4 space-y-2.5">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Match Schedule
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-400 uppercase">
                          <Calendar className="w-3 h-3 text-indigo-500" />
                          Start Date & Time
                        </div>
                        <div className="mt-1 font-semibold text-slate-800">
                          {formatDisplayDate(startDate, fixture.date ? `${fixture.date} ${fixture.time || ""}` : undefined)}
                        </div>
                      </div>

                      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-1 text-xs font-bold text-slate-400 uppercase">
                          <Clock className="w-3 h-3 text-amber-500" />
                          End Date & Time
                        </div>
                        <div className="mt-1 font-semibold text-slate-800">
                          {formatDisplayDate(endDate, fixture.rawEndDate || "Same day / TBD")}
                        </div>
                      </div>
                    </div>

                    {/* Validation Alerts */}
                    {isBeforeStart && (
                      <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-amber-800">Early Start Notice</p>
                          <p className="text-xs text-amber-700 mt-0.5">
                            This match is scheduled to start later. Starting now will immediately notify community viewers that live scoring is underway.
                          </p>
                        </div>
                      </div>
                    )}

                    {isAfterEnd && (
                      <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-rose-800">Schedule Expired Notice</p>
                          <p className="text-xs text-rose-700 mt-0.5">
                            The scheduled end date for this event has passed. Confirm if you still wish to broadcast live scoring.
                          </p>
                        </div>
                      </div>
                    )}

                    {isWithinSchedule && (
                      <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-xs flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-emerald-800">Ready to Go Live</p>
                          <p className="text-xs text-emerald-700 mt-0.5">
                            Current time is within the scheduled window. Ready to start live scoring.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inline participant assignment when Go Live is clicked on a TBD/skipped round match */}
                  {needsGoLiveTeamAssignment && (
                    <div className="mt-4 p-3 bg-amber-50/90 rounded-xl border border-amber-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="m-0 text-xs font-bold text-amber-900">Select Competing Teams / Players</p>
                          <p className="m-0 text-[10px] text-amber-800">Earlier rounds not entered yet? Pick who is playing right now.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setGoLiveTeamAId(goLiveTeamBId);
                            setGoLiveTeamBId(goLiveTeamAId);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-50"
                        >
                          <ArrowLeftRight className="h-3 w-3" /> Swap
                        </button>
                      </div>
                      {loadingPickerConfigId === fixture.configId ? (
                        <div className="flex items-center gap-2 text-[11px] text-amber-800">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading tournament participants…
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="text-[11px] font-semibold text-amber-950">
                              Side A
                              <select
                                value={goLiveTeamAId}
                                onChange={(e) => setGoLiveTeamAId(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                              >
                                <option value="">Keep current ({fixture.team1 || "TBD"})</option>
                                {goLiveTeams.map((t) => (
                                  <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                                ))}
                              </select>
                            </label>
                            <label className="text-[11px] font-semibold text-amber-950">
                              Side B
                              <select
                                value={goLiveTeamBId}
                                onChange={(e) => setGoLiveTeamBId(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                              >
                                <option value="">Keep current ({fixture.team2 || "TBD"})</option>
                                {goLiveTeams.map((t) => (
                                  <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <label className="flex items-center gap-1.5 text-[10px] text-amber-900 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={goLiveAllowDuplicate}
                              onChange={(e) => setGoLiveAllowDuplicate(e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-amber-400"
                            />
                            <span>Allow player even if already in another match of this round</span>
                          </label>
                        </>
                      )}
                    </div>
                  )}

                  {/* Community feed visibility */}
                  <div className="mt-4 p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                    <label htmlFor="goLiveFeedVisibility" className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-900 uppercase tracking-wider">
                      <Radio className="w-3 h-3 text-indigo-600" />
                      Show on community feed
                    </label>
                    <select
                      id="goLiveFeedVisibility"
                      value={goLiveFeedVisibility}
                      onChange={(e) => setGoLiveFeedVisibility(e.target.value as "inherit" | "show" | "hide")}
                      className="mt-1.5 w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                    >
                      <option value="inherit">Use tournament / event setting</option>
                      <option value="show">Yes - show this match live on the feed</option>
                      <option value="hide">No - keep off the feed</option>
                    </select>
                    <p className="mt-1 text-[10px] text-indigo-700/80">It leaves the feed automatically when the match completes.</p>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmGoLiveFixture(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={goLiveSaving}
                      onClick={handleGoLive}
                      className="px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-red-500/20 flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
                    >
                      {goLiveSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                      {needsGoLiveTeamAssignment ? "Assign Teams & Go Live" : "Confirm & Go Live"}
                    </button>
                  </div>
                </div>
                </div>
              </div>,
              document.body
            );
          })()}

          {/* Reschedule Match Modal */}
          {reschedulingFixture && createPortal(
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] overflow-y-auto"
              onClick={(e) => { if (e.target === e.currentTarget && !isSubmittingReschedule) setReschedulingFixture(null); }}
            >
              <div className="min-h-full flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-slate-100 text-left">
                  {/* Header */}
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900 leading-tight m-0">Reschedule Match</h3>
                        <p className="text-xs text-slate-400 mt-1 m-0">Update match date, time, and court</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSubmittingReschedule}
                      onClick={() => setReschedulingFixture(null)}
                      className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Match Info Summary */}
                  <div className="mt-4 p-3 bg-slate-50/80 rounded-2xl border border-slate-100">
                    <div className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded inline-block mb-1.5">
                      {reschedulingFixture.sport || "Sport"}
                    </div>
                    <div className="text-xs font-bold text-slate-800 leading-snug">
                      {reschedulingFixture.name}
                    </div>
                    {(reschedulingFixture.team1 || reschedulingFixture.team2) && (
                      <div className="mt-2 text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                        <span className="truncate">{reschedulingFixture.team1 || "TBD"}</span>
                        <span className="text-[10px] font-black text-indigo-500 uppercase px-1 rounded bg-indigo-50">VS</span>
                        <span className="truncate">{reschedulingFixture.team2 || "TBD"}</span>
                      </div>
                    )}
                  </div>

                  {/* Form fields */}
                  <div className="mt-4 space-y-3">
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
                          <option value="">-- Keep Current Venue --</option>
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
                  </div>

                  {/* Actions */}
                  <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={isSubmittingReschedule}
                      onClick={() => setReschedulingFixture(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingReschedule || !rescheduleDate}
                      onClick={async () => {
                        if (!reschedulingFixture.matchId) {
                          toast.error("Match record not linked to server");
                          return;
                        }
                        if (!rescheduleDate) {
                          toast.error("Please pick a scheduled date");
                          return;
                        }
                        setIsSubmittingReschedule(true);
                        try {
                          // Parse time into HH:mm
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

                          await tournamentService.rescheduleMatch(reschedulingFixture.matchId, {
                            scheduledAt: scheduledAtIso,
                            venue: rescheduleVenueId || undefined,
                            court: rescheduleCourtId || undefined,
                          });

                          // Optimistic update in fixturesList
                          const formattedTime = format(new Date(scheduledAtIso), "hh:mm a");
                          const venueObj = venues.find(v => String(v.id) === rescheduleVenueId);
                          const courtObj = venueObj?.courts?.find(c => String(c.id) === rescheduleCourtId);
                          const updatedVenueName = venueObj ? (courtObj ? `${venueObj.name} · ${courtObj.name}` : venueObj.name) : reschedulingFixture.venue;

                          setFixturesList(prev => prev.map(f => {
                            if (f.id === reschedulingFixture.id) {
                              return {
                                ...f,
                                date: rescheduleDate,
                                time: formattedTime,
                                venue: updatedVenueName,
                                rawStartDate: scheduledAtIso,
                              };
                            }
                            return f;
                          }));

                          toast.success(`Match rescheduled to ${rescheduleDate} at ${formattedTime}`);
                          setReschedulingFixture(null);
                        } catch (err: any) {
                          toast.error(err?.message || "Failed to reschedule match on server");
                        } finally {
                          setIsSubmittingReschedule(false);
                        }
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
                    >
                      {isSubmittingReschedule ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving…</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Save Schedule</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* Teams & Squads */}
      {activeTab === "Teams & Squads" && (
        <TeamsHubShowcase />
      )}

      {/* Leaderboard */}
      {activeTab === "Leaderboard" && (() => {
        const activeTournament = tournamentConfigs.find(c => c.id === selectedTournamentId) || tournamentConfigs[0];
        const activeTournamentIsCricket = activeTournament ? isCricketSport(activeTournament.eventName || activeTournament.tournamentName || "") : false;
        const hasCricketConfig = tournamentConfigs.some(c => isCricketSport(c.eventName || c.tournamentName || ""));
        const hasGenericConfig = tournamentConfigs.some(c => !isCricketSport(c.eventName || c.tournamentName || ""));

        const showCricketLeaderboard = leaderboardViewType === "cricket"
          ? true
          : leaderboardViewType === "generic"
          ? false
          : (activeTournament ? activeTournamentIsCricket : (hasCricketConfig || activeIsCricket));

        return (
          <div className="w-full min-w-0 space-y-4">
            {hasCricketConfig && hasGenericConfig && (
              <div className="flex w-full justify-end">
                <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:w-auto">
                <button
                  type="button"
                  onClick={() => setLeaderboardViewType("cricket")}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    showCricketLeaderboard
                      ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  Cricket Leaderboard (Caps & MVP)
                </button>
                <button
                  type="button"
                  onClick={() => setLeaderboardViewType("generic")}
                  className={`rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                    !showCricketLeaderboard
                      ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/70"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  Multi-Sport Leaderboard
                </button>
                </div>
              </div>
            )}
            {showCricketLeaderboard ? <Leaderboard /> : <GenericLeaderboard />}
          </div>
        );
      })()}

      {/* Brackets */}
      {activeTab === "Brackets" && (
        <BracketView
          eventId={eventId}
          tournamentConfigs={tournamentConfigs}
          initialConfigId={selectedTournamentId}
          isAdmin={isAdmin}
          refreshSignal={bracketRefreshSignal}
          onOpenBulkPaperModal={(cfgId, stg) =>
            setBulkPaperModalState({ open: true, configId: cfgId, stageFilter: stg })
          }
          onOpenMatch={(m) => {
            const st = String(m.status || "").toUpperCase();
            if (st === "LIVE" || st === "IN_PROGRESS") {
              openLiveView({
                matchId: m.matchId,
                sport: m.sport || "Tournament",
                team1: m.team1,
                team2: m.team2,
                roundName: m.roundName,
                tournamentName: m.tournamentName,
                eventName: m.eventName,
              });
            } else if (st === "COMPLETED") {
              openMatchDetail({
                matchId: m.matchId,
                sport: m.sport || "Tournament",
                team1: m.team1,
                team2: m.team2,
                roundName: m.roundName,
                tournamentName: m.tournamentName,
                eventName: m.eventName,
              });
            }
          }}
        />
      )}

      {/* Config */}
      {activeTab === "Config" && (
        isAdmin ? <TournamentScheduler onEditSchedule={handleEditScheduleFromConfig} onOpenSetup={() => changeActiveTab("Setup Schedule")} /> : (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <div className="font-bold text-slate-800">Access Restricted</div>
            <p className="text-xs text-slate-500 mt-1">Tournament Configuration is restricted to administrators.</p>
          </div>
        )
      )}

      {/* Setup Schedule */}
      {activeTab === "Setup Schedule" && (
        isAdmin ? (
          <SetupSchedule
            initialEventId={setupScheduleEventId || eventId}
            initialConfigId={setupScheduleConfigId}
            onScheduleSaved={handleScheduleSaved}
            onClearConfigSelection={() => {
              setSetupScheduleConfigId(null);
              setSearchParams(prev => {
                const next = new URLSearchParams(prev);
                next.delete('configId');
                lastSyncedSearchRef.current = next.toString();
                return next;
              }, { replace: true });
            }}
          />
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <div className="font-bold text-slate-800">Access Restricted</div>
            <p className="text-xs text-slate-500 mt-1">Schedule Setup is restricted to administrators.</p>
          </div>
        )
      )}

      {/* Manual Scheduler */}
      {activeTab === "Manual" && (
        isAdmin ? (
          <ManualScheduler
            configId={
              selectedTournamentId ??
              (tournamentConfigs.find(c => eventId && (c.eventId === Number(eventId) || c.id === Number(eventId)))?.id) ??
              (tournamentConfigs[0]?.id) ??
              (eventId ? Number(eventId) : undefined)
            }
            onNavigateToConfig={() => changeActiveTab("Config")}
            onNavigateToSetup={() => changeActiveTab("Setup Schedule")}
          />
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <div className="font-bold text-slate-800">Access Restricted</div>
            <p className="text-xs text-slate-500 mt-1">Manual Scheduler is restricted to administrators.</p>
          </div>
        )
      )}

      {/* Tournament Operations Hub (Unified Console for Stages, Fixtures, Publication, Reserve Days) */}
      {(activeTab === "Tournament Operations" || activeTab === "Stage Manager" || activeTab === "Publication" || activeTab === "Schedule History") && (
        isAdmin ? (
          <div className="p-4 sm:p-6 bg-slate-50/50 min-h-[500px]">
            <TournamentOperationsHub
              initialConfigId={
                selectedTournamentId ??
                (tournamentConfigs.find(c => eventId && (c.eventId === Number(eventId) || c.id === Number(eventId)))?.id) ??
                (tournamentConfigs[0]?.id) ??
                0
              }
              initialSubTab={
                activeTab === "Publication" || activeTab === "Schedule History" ? "publication" : "stages"
              }
            />
          </div>
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-slate-500 border border-slate-200">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <div className="font-bold text-slate-800">Access Restricted</div>
            <p className="text-xs text-slate-500 mt-1">Tournament Operations Hub is restricted to administrators.</p>
          </div>
        )
      )}

      {/* Published Tournament Schedules & Stage-Wise Exports (Admin and Sports Admin Only) */}
      {activeTab === "Published Schedules" && (
        isSportsAdminOnly ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 p-4 sm:p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 border border-indigo-200/80 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5 text-indigo-700" />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-100/80 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 mb-1">
                      <Radio className="w-2.5 h-2.5 text-emerald-600" /> Schedule Operations
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 m-0">
                      Published Tournament Schedules &amp; Stage Exports
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed m-0">
                      Manage unscheduled events, inspect fixtures by stage (Group Stage, Quarter-Finals, Semi-Finals, Final), control community feed broadcasts, and export cleanly.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenSetupFromPublished()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    New Schedule
                  </button>
                  <Link
                    to="/sports/admin?tab=schedule"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 transition-colors"
                  >
                    Open in Admin Hub →
                  </Link>
                </div>
              </div>
            </div>
            <ScheduleAdminTab onOpenScheduleBuilder={handleOpenSetupFromPublished} />
          </div>
        ) : null
      )}

      {scoreSummaryFixture && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setScoreSummaryFixture(null)}>
          <section role="dialog" aria-modal="true" aria-label={scoreSummaryFixture.status === "LIVE" ? "Live match score summary" : "Match result summary"} onClick={(event) => event.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <header className={`flex items-center justify-between px-4 py-3 text-white ${scoreSummaryFixture.status === "LIVE" ? "bg-gradient-to-r from-rose-600 to-red-600" : "bg-gradient-to-r from-indigo-600 to-violet-600"}`}>
              <div className="flex items-center gap-2">{scoreSummaryFixture.status === "LIVE" ? <Activity className="h-4 w-4" /> : <Trophy className="h-4 w-4" />}<h2 className="m-0 text-sm font-extrabold">{scoreSummaryFixture.status === "LIVE" ? "Live score snapshot" : "Match result"}</h2></div>
              <button type="button" aria-label="Close score summary" onClick={() => setScoreSummaryFixture(null)} className="rounded-lg p-1.5 transition hover:bg-white/15"><X className="h-4 w-4" /></button>
            </header>
            <div className="space-y-4 p-4">
              <div><p className="m-0 text-xs font-bold text-slate-900">{scoreSummaryFixture.name}</p><p className="m-0 mt-1 text-[10px] text-slate-500">{scoreSummaryFixture.sport} · {scoreSummaryFixture.date} at {scoreSummaryFixture.time}</p></div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="min-w-0 text-center"><p className="m-0 truncate text-xs font-bold text-slate-800">{scoreSummaryFixture.team1 || "Participant 1"}</p><p className="m-0 mt-1 text-2xl font-black tabular-nums text-slate-900">{scoreSummaryFixture.score1 || "—"}</p></div>
                <span className="text-[10px] font-bold uppercase text-slate-400">vs</span>
                <div className="min-w-0 text-center"><p className="m-0 truncate text-xs font-bold text-slate-800">{scoreSummaryFixture.team2 || "Participant 2"}</p><p className="m-0 mt-1 text-2xl font-black tabular-nums text-slate-900">{scoreSummaryFixture.score2 || "—"}</p></div>
              </div>
              <p className="m-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800">This fixture has no linked match scorecard. The summary shows the score saved with the fixture; detailed innings, player stats, and live updates require a linked match record.</p>
              {scoreSummaryFixture.venue && <p className="m-0 text-[10px] text-slate-500">Venue: {scoreSummaryFixture.venue}</p>}
            </div>
          </section>
        </div>
      )}

      {/* Match Detail Modal */}
      {viewingMatchId !== null && (
        activeIsCricket ? (
          <MatchDetailView
            matchId={viewingMatchId}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => setViewingMatchId(null)}
          />
        ) : activeIsTimeSport ? (
          <RaceResultsView matchId={viewingMatchId} onClose={() => setViewingMatchId(null)} />
        ) : (
          <GenericMatchDetailView
            matchId={viewingMatchId}
            roundName={activeMatchFixture?.roundName}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => setViewingMatchId(null)}
          />
        )
      )}

      {/* Live Match View (Spectator) */}
      {liveViewMatchId !== null && (
        activeIsCricket ? (
          <LiveMatchView
            matchId={liveViewMatchId}
            roundName={activeMatchFixture?.roundName}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => setLiveViewMatchId(null)}
          />
        ) : activeIsTimeSport ? (
          <RaceResultsView matchId={liveViewMatchId} live onClose={() => setLiveViewMatchId(null)} />
        ) : (
          <GenericLiveMatchView
            matchId={liveViewMatchId}
            roundName={activeMatchFixture?.roundName}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => setLiveViewMatchId(null)}
          />
        )
      )}

      {/* Live Scoring Panel (Admin) */}
      {liveScoringMatchId !== null && (
        activeIsCricket ? (
          <LiveScoringPanel
            matchId={liveScoringMatchId}
            configId={activeMatchFixture?.configId}
            teamAName={activeMatchFixture?.team1}
            teamBName={activeMatchFixture?.team2}
            roundName={activeMatchFixture?.roundName}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => {
              setLiveScoringMatchId(null);
              setBracketRefreshSignal(prev => prev + 1);
              void loadScheduleFixtures(true);
            }}
          />
        ) : activeIsTimeSport ? (
          <RaceScoringPanel
            matchId={liveScoringMatchId}
            sportType={activeSportType}
            onClose={() => {
              setLiveScoringMatchId(null);
              setBracketRefreshSignal(prev => prev + 1);
              void loadScheduleFixtures(true);
            }}
          />
        ) : (
          <GenericLiveScoringPanel
            matchId={liveScoringMatchId}
            configId={activeMatchFixture?.configId}
            sportType={activeSportType}
            roundName={activeMatchFixture?.roundName}
            tournamentName={activeMatchFixture?.tournamentName}
            eventName={activeMatchFixture?.eventName}
            onClose={() => {
              setLiveScoringMatchId(null);
              setBracketRefreshSignal(prev => prev + 1);
              void loadScheduleFixtures(true);
            }}
            teamA={{ id: activeMatchFixture?.teamAId || 1, name: activeMatchFixture?.team1 || (isIndividualSport(activeSportType) ? "Player 1" : "Team A"), color: "#6366f1" }}
            teamB={{ id: activeMatchFixture?.teamBId || 2, name: activeMatchFixture?.team2 || (isIndividualSport(activeSportType) ? "Player 2" : "Team B"), color: "#f97316" }}
          />
        )
      )}
      {/* List View Assign / Edit Match Participants Modal */}
      {editingTeamsFixture && createPortal(
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingFixtureTeams) setEditingTeamsFixture(null);
          }}
        >
          <div className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-slate-100 text-left space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 m-0">Assign Match Participants</h3>
                <p className="text-xs text-slate-500 mt-1 m-0">{editingTeamsFixture.name}</p>
              </div>
              <button
                type="button"
                disabled={savingFixtureTeams}
                onClick={() => setEditingTeamsFixture(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="m-0 rounded-xl bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
              Select the real competing players or teams (e.g. when earlier rounds were scored on paper) so you can score this match right away.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditFixtureTeamAId(editFixtureTeamBId);
                  setEditFixtureTeamBId(editFixtureTeamAId);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <ArrowLeftRight className="w-3 w-3" /> Swap sides
              </button>
            </div>
            {editingTeamsFixture.configId && loadingPickerConfigId === editingTeamsFixture.configId ? (
              <div className="flex items-center gap-2 py-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading tournament teams…
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-700">
                  Participant 1
                  <select
                    value={editFixtureTeamAId}
                    onChange={(e) => setEditFixtureTeamAId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="">Keep current ({editingTeamsFixture.team1 || "TBD"})</option>
                    {(editingTeamsFixture.configId ? (pickerTeamsByConfig[editingTeamsFixture.configId] || []) : []).map((t) => (
                      <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Participant 2
                  <select
                    value={editFixtureTeamBId}
                    onChange={(e) => setEditFixtureTeamBId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="">Keep current ({editingTeamsFixture.team2 || "TBD"})</option>
                    {(editingTeamsFixture.configId ? (pickerTeamsByConfig[editingTeamsFixture.configId] || []) : []).map((t) => (
                      <option key={t.id} value={t.id}>{formatAssignableTeamLabel(t)}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={editFixtureAllowDuplicate}
                onChange={(e) => setEditFixtureAllowDuplicate(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>Allow participant even if listed in another match of this round</span>
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
              <span className="text-[11px] font-semibold text-amber-900">Opponent dropped out / BYE?</span>
              <div className="flex items-center gap-1.5">
                {(["A", "B"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    disabled={savingFixtureTeams}
                    onClick={async () => {
                      if (!editingTeamsFixture?.matchId) return;
                      const pickedIdStr = side === "A" ? editFixtureTeamAId : editFixtureTeamBId;
                      const teams = editingTeamsFixture.configId ? (pickerTeamsByConfig[editingTeamsFixture.configId] || []) : [];
                      const targetId = pickedIdStr ? Number(pickedIdStr) : (side === "A" ? editingTeamsFixture.teamAId : editingTeamsFixture.teamBId);
                      const pickedObj = targetId ? teams.find((t) => t.id === targetId) : undefined;
                      const targetName = pickedObj?.name || (side === "A" ? editingTeamsFixture.team1 : editingTeamsFixture.team2) || "";
                      if (!targetId || isPlaceholderOrTbd(targetName)) {
                        toast.error(`Select a real participant for Side ${side} first.`);
                        return;
                      }
                      setSavingFixtureTeams(true);
                      try {
                        if (editFixtureTeamAId || editFixtureTeamBId) {
                          await applyParticipantAssignmentToFixture(
                            editingTeamsFixture,
                            editFixtureTeamAId,
                            editFixtureTeamBId,
                            editFixtureAllowDuplicate
                          );
                        }
                        const payload = {
                          matchId: editingTeamsFixture.matchId,
                          winnerTeamId: targetId,
                          winnerName: targetName,
                          winnerSide: side,
                          resultType: "WALK_OVER",
                          scoreTeamA: "0",
                          scoreTeamB: "0",
                          matchNotes: `Walkover awarded to ${targetName}`,
                        };
                        try {
                          await tournamentService.recordDetailedResult(payload);
                        } catch {
                          await tournamentService.recordResult(payload);
                        }
                        toast.success(`Walkover recorded — ${targetName} advances.`);
                        setEditingTeamsFixture(null);
                        setBracketRefreshSignal((prev) => prev + 1);
                        void loadScheduleFixtures(true);
                      } catch (err: any) {
                        toast.error(err?.message || "Failed to record walkover.");
                      } finally {
                        setSavingFixtureTeams(false);
                      }
                    }}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    Walkover: Side {side} Wins
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={savingFixtureTeams}
                onClick={() => setEditingTeamsFixture(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingFixtureTeams || (!editFixtureTeamAId && !editFixtureTeamBId)}
                onClick={async () => {
                  if (!editingTeamsFixture) return;
                  setSavingFixtureTeams(true);
                  try {
                    await applyParticipantAssignmentToFixture(
                      editingTeamsFixture,
                      editFixtureTeamAId,
                      editFixtureTeamBId,
                      editFixtureAllowDuplicate
                    );
                    toast.success("Match participants updated.");
                    setEditingTeamsFixture(null);
                  } catch (err: any) {
                    toast.error(err?.message || "Failed to update participants.");
                  } finally {
                    setSavingFixtureTeams(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingFixtureTeams && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Participants</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <BulkPaperScorecardModal
        isOpen={bulkPaperModalState.open}
        onClose={() => setBulkPaperModalState({ open: false })}
        configs={tournamentConfigs}
        initialConfigId={bulkPaperModalState.configId}
        initialStageFilter={bulkPaperModalState.stageFilter}
        onSaved={() => {
          setBracketRefreshSignal((prev) => prev + 1);
          void loadScheduleFixtures(true);
        }}
      />

      {/* Match Scoring Setup Modal (1. Teams -> 2. Rules -> 3. Toss -> 4. Score) */}
      {scoreSetupFixture && createPortal(
        <MatchScoringSetupModal
          isOpen={Boolean(scoreSetupFixture)}
          onClose={() => setScoreSetupFixture(null)}
          match={scoreSetupFixture}
          initialConfig={scoreSetupConfig}
          configSource={scoreSetupConfigSource}
          initialTossWinnerTeamId={scoreSetupToss?.winnerTeamId}
          initialTossDecision={scoreSetupToss?.decision}
          isStarting={startingSetupMatch}
          onConfirmStart={handleConfirmScheduleScoreSetup}
          onTeamsUpdated={(updated) => {
            setScoreSetupFixture((prev) =>
              prev
                ? {
                    ...prev,
                    teamAId: updated.teamAId ?? prev.teamAId,
                    teamBId: updated.teamBId ?? prev.teamBId,
                    teamAName: updated.teamAName,
                    teamBName: updated.teamBName,
                    teamAFlat: updated.teamAFlat ?? prev.teamAFlat,
                    teamBFlat: updated.teamBFlat ?? prev.teamBFlat,
                  }
                : prev
            );
            setActiveMatchFixture((prev) =>
              prev
                ? {
                    ...prev,
                    teamAId: updated.teamAId ?? prev.teamAId,
                    teamBId: updated.teamBId ?? prev.teamBId,
                    team1: updated.teamAName,
                    team2: updated.teamBName,
                  }
                : prev
            );
            if (scoreSetupFixture?.matchId) {
              setFixturesList((prev) =>
                prev.map((f) =>
                  f.matchId === scoreSetupFixture.matchId
                    ? {
                        ...f,
                        teamAId: updated.teamAId ?? f.teamAId,
                        teamBId: updated.teamBId ?? f.teamBId,
                        team1: updated.teamAName,
                        team2: updated.teamBName,
                        team1Flat: updated.teamAFlat ?? f.team1Flat,
                        team2Flat: updated.teamBFlat ?? f.team2Flat,
                      }
                    : f
                )
              );
            }
            setBracketRefreshSignal((prev) => prev + 1);
          }}
          onOpenRulesModal={() => {
            setRulesModalFixture({
              matchId: scoreSetupFixture.matchId,
              configId: scoreSetupFixture.configId,
              eventName: scoreSetupFixture.eventName,
              tournamentName: scoreSetupFixture.tournamentName,
              sport: scoreSetupFixture.sportName,
              name: `${scoreSetupFixture.teamAName} vs ${scoreSetupFixture.teamBName}`,
            });
          }}
        />,
        document.body
      )}

      {/* Match Scoring Rules Modal (Admin / Match or Event Scope) */}
      {rulesModalFixture && (
        <MatchScoringRulesModal
          isOpen={!!rulesModalFixture}
          onClose={() => setRulesModalFixture(null)}
          matchId={rulesModalFixture.matchId}
          configId={rulesModalFixture.configId}
          eventName={rulesModalFixture.eventName || rulesModalFixture.tournamentName}
          sportType={rulesModalFixture.sport || activeMatchSport || "General"}
          matchName={rulesModalFixture.name}
          onSaved={(updatedConfig) => {
            if (showScoreModal && scoringFixtureId !== null && rulesModalFixture?.id === scoringFixtureId) {
              const resolved = resolveEffectiveSetConfig(rulesModalFixture.sport, updatedConfig);
              setScoreModalSetConfig(resolved);
              setSetGames((prev) => {
                const filledPeriods = prev
                  .map((g, idx) =>
                    g.teamA.trim() !== "" && g.teamB.trim() !== ""
                      ? { periodNumber: idx + 1, scoreTeamA: Number(g.teamA), scoreTeamB: Number(g.teamB) }
                      : null
                  )
                  .filter((p): p is { periodNumber: number; scoreTeamA: number; scoreTeamB: number } => p !== null);
                return buildSetEntries(resolved.periodsCount, filledPeriods);
              });
            }
            setBracketRefreshSignal(prev => prev + 1);
            void loadScheduleFixtures(true);
          }}
        />
      )}

      {/* Emergency Score / Override Modal */}
      {emergencyModalFixture && (
        <EmergencyScoreModal
          isOpen={!!emergencyModalFixture}
          onClose={() => setEmergencyModalFixture(null)}
          matchId={emergencyModalFixture.matchId}
          configId={emergencyModalFixture.configId}
          sportType={emergencyModalFixture.sport}
          teamAId={emergencyModalFixture.teamAId}
          teamBId={emergencyModalFixture.teamBId}
          teamAName={emergencyModalFixture.team1}
          teamBName={emergencyModalFixture.team2}
          currentScoreA={emergencyModalFixture.score1}
          currentScoreB={emergencyModalFixture.score2}
          matchStatus={emergencyModalFixture.status}
          currentWinnerTeamId={emergencyModalFixture.winnerTeamId}
          currentWinnerName={emergencyModalFixture.winnerName}
          onSuccess={(resultData) => {
            if (emergencyModalFixture) {
              setFixturesList(prev => prev.map(f => f.id === emergencyModalFixture.id ? {
                ...f,
                score1: resultData?.scoreTeamA != null ? String(resultData.scoreTeamA) : f.score1,
                score2: resultData?.scoreTeamB != null ? String(resultData.scoreTeamB) : f.score2,
                winnerTeamId: resultData?.reopened ? undefined : (resultData?.winnerTeamId ?? f.winnerTeamId),
                winnerName: resultData?.reopened ? undefined : (resultData?.winnerName ?? f.winnerName),
                status: resultData?.reopened ? "LIVE" : (resultData?.period != null ? f.status : "COMPLETED"),
              } : f));
            }
            setEmergencyModalFixture(null);
            setBracketRefreshSignal(prev => prev + 1);
            void loadScheduleFixtures(true);
          }}
        />
      )}
      </div>
    </div>
  );
}
