import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from "react";
import { useNavigate, Link } from "react-router";
import { Loader2, AlertTriangle, Bell, Trophy, Users, Zap, CalendarDays, ArrowUpRight, ChevronDown, ChevronRight, X, User, Crown, HeartHandshake, Info, Clock, Sparkles, LayoutGrid, ListTree, CheckCircle2, Award, Trash2, MapPin, Medal, Swords, Search, Check, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../../contexts/AuthContext";
import { sportsService } from "../../../services/sports/sportsService";
import { confirmAction } from "../../../utils/AlertUtils";
import { sportsDashboardService, type DashboardTournamentCard } from "../../../services/sports/sportsDashboardService";
import { auctionService } from "../../../services/sports/auctionService";
import { tournamentService, type ConfigInfo } from "../../../services/sports/tournamentService";
import { familyService, type FamilyMember } from "../../../services/common/familyService";
import { findBestMatchingCategory, calculateAge, getEventFormats } from "./utils/sportsRegistrationHelpers";
import { checkCategoryEligibility, inferGender } from "./utils/sportsEligibilityHelpers";
import { getStoredUser } from "../../../services/common/apiClient";
import { isTeamSport } from "./utils/sportsConstants";
import type { SelectedPartnerInfo } from "./SportsPartnerSelector";
import {
  VIEW_SPORTS_MAIN,
  VIEW_EVENT_REGISTRATIONS,
  VIEW_AUCTION_CONFIG,
  VIEW_LIVE_AUCTION,
  VIEW_TEAMS_DASHBOARD,
  VIEW_PLAYER_POOL,
  VIEW_AUCTION_RESULTS,
  CREATE_EDIT_SPORTS_MAIN,
  DELETE_SPORTS_MAIN,
  CREATE_EDIT_AUCTION_CONFIG,
  CREATE_EDIT_PLAYER_POOL,
  CREATE_EDIT_EVENT_REGISTRATIONS,
} from "../../../constants/permissions";
import { format, differenceInDays } from "date-fns";
import { SPORTS_DATA } from "./sportsData";
import type { OpenRegistration } from "./sportsData";
import { formatFlatLabel, formatUnitDisplay, isByeMatch, isExplicitTime, propagateByeAdvancements } from "../../../utils/sportsValidationUtils";
import { formatRoundStageLabel, getMatchStage, getStageMeta } from "../../../utils/sportsStageUtils";
import {
  TournamentSponsorBanner,
  TournamentSponsorShowcase,
  TournamentSponsorBadge,
  mapDbSponsorToTournamentSponsor,
  type TournamentSponsor,
} from "./sponsors";

const SportsRegister = lazy(() => import("./SportsRegister").then(m => ({ default: m.SportsRegister })));
const SportsPartnerSelector = lazy(() => import("./SportsPartnerSelector").then(m => ({ default: m.SportsPartnerSelector })));
const TournamentDetailsModal = lazy(() => import("./TournamentDetailsModal").then(m => ({ default: m.TournamentDetailsModal })));

const scheduleIdleTask = (task: () => void) => {
  if (typeof window !== "undefined" && typeof (window as any).requestIdleCallback === "function") {
    (window as any).requestIdleCallback(() => task(), { timeout: 1200 });
  } else {
    setTimeout(task, 50);
  }
};

function getSportEmoji(sportName: string | null | undefined): string {
  const n = (sportName || "").toLowerCase();
  if (n.includes("cricket")) return "🏏";
  if (n.includes("football") || n.includes("soccer")) return "⚽";
  if (n.includes("badminton")) return "🏸";
  if (n.includes("volleyball")) return "🏐";
  if (n.includes("basketball")) return "🏀";
  if (n.includes("kabaddi")) return "🤼";
  if (n.includes("hockey")) return "🏑";
  if (n.includes("throwball")) return "🏐";
  if (n.includes("table tennis") || n.includes("tt")) return "🏓";
  if (n.includes("tennis")) return "🎾";
  if (n.includes("chess")) return "♟️";
  if (n.includes("carrom")) return "🎯";
  return "🏆";
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

interface StatCardProps {
  value: number;
  label: string;
  badge: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  onClick?: () => void;
}

function StatCard({ value, label, badge, color, badgeBg, badgeText, icon: Icon, onClick }: StatCardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl px-2.5 py-2 card-hover-lift flex items-center gap-2 bg-white border border-slate-200/90 shadow-2xs transition-all duration-200 hover:border-indigo-300 hover:shadow-xs ${
        onClick ? "cursor-pointer active:scale-[0.99]" : ""
      }`}
    >
      <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs" style={{ background: badgeBg }}>
        <Icon className="h-3.5 w-3.5" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-bold leading-none shrink-0" style={{ color }}>
              {value}
            </span>
            <span className="text-[11px] text-slate-500 font-medium truncate" title={label}>
              {label}
            </span>
          </div>
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider leading-none shrink-0"
            style={{ background: badgeBg, color: badgeText }}
          >
            {badge}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Compact Match Timer ───────────────────────────────────────────────────

function CompactMatchBadge({ targetDate }: { targetDate?: Date }) {
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number } | null>(null);

  useEffect(() => {
    if (!targetDate) return;
    const calculateTime = () => {
      const diff = targetDate.getTime() - new Date().getTime();
      if (diff <= 0) {
        setTimeLeft(null);
        return;
      }
      setTimeLeft({
        d: Math.floor(diff / (1000 * 60 * 60 * 24)),
        h: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        m: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        s: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (!timeLeft) return null;

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 text-[10px] font-bold tabular-nums shrink-0 ml-1 shadow-2xs">
      <span className="text-[10px] text-amber-600/70 mr-0.5">⏱</span>
      {timeLeft.d > 0 && <span>{timeLeft.d}d</span>}
      <span>{pad(timeLeft.h)}h</span>
      <span>:</span>
      <span>{pad(timeLeft.m)}m</span>
      <span>:</span>
      <span className="text-amber-600">{pad(timeLeft.s)}s</span>
    </span>
  );
}

/**
 * Robust helper to determine if a member, relation, ID, or name represents the logged-in user / Self / Head.
 */
export {
  isSelfRelationOrMember,
  getFamilyMembersOnly,
  extractFormatStr,
  isActiveRegistrationStatus,
  isRegistrationForMemberHelper,
} from "./utils/sportsMemberHelpers";
import {
  isSelfRelationOrMember,
  getFamilyMembersOnly,
  extractFormatStr,
  isActiveRegistrationStatus,
  isRegistrationForMemberHelper,
} from "./utils/sportsMemberHelpers";

/**
 * Format compatibility checker to ensure Singles registrations do not match Doubles events,
 * and vice-versa, especially for events sharing the same category name (e.g. "Men's Above 19").
 */
export function isFormatCompatible(r: any, ev: OpenRegistration): boolean {
  if (!r || !ev) return true;

  const isEvTeam = Boolean(ev.isTeamSport || isTeamSport(ev.category || ev.name || ""));
  const rawEvFormats = isEvTeam ? ["TEAM"] : (getEventFormats ? getEventFormats(ev as any) : []);
  const evFormats: string[] = (Array.isArray(rawEvFormats) ? rawEvFormats : [])
    .map(f => (typeof f === "string" ? f : String(f || "")).trim().toUpperCase())
    .filter(Boolean);

  // Determine registration matchType/format
  let rFmt = extractFormatStr(r.matchType) || extractFormatStr((r as any).format) || extractFormatStr((r as any).event?.format) || "";
  if (!rFmt && ((r as any).partnerUserId || (r as any).partnerFamilyMemberId || (r as any).partnerName || (r as any).partner)) {
    rFmt = "DOUBLES";
  }

  const norm = (s?: any) => {
    if (!s) return "";
    if (typeof s === "string") return s.trim().toLowerCase();
    if (Array.isArray(s)) return s.map(x => typeof x === "string" ? x : String(x || "")).join(" ").trim().toLowerCase();
    if (typeof s === "object") return String(s.name || s.title || "").trim().toLowerCase();
    return String(s).trim().toLowerCase();
  };

  const rName = norm(r.eventName || r.event?.name);
  const rCatName = norm(r.categoryName || r.category?.name);
  const evName = norm(ev.name);
  const evCatName = norm(ev.categoryName || (ev as any).rawEvent?.categoryName || (ev as any).category?.name);

  if (!rFmt) {
    const combinedR = `${rName} ${rCatName}`;
    if (combinedR.includes("mixed") || combinedR.includes("mixed doubles")) {
      rFmt = "MIXED_DOUBLES";
    } else if (combinedR.includes("doubles")) {
      rFmt = "DOUBLES";
    } else if (combinedR.includes("singles")) {
      rFmt = "SINGLES";
    }
  }

  const isEvStrictlyDoublesByFormat = evFormats.length > 0 && evFormats.every(f => f.includes("DOUBLES") && !f.includes("MIXED"));
  const isEvStrictlySinglesByFormat = evFormats.length > 0 && evFormats.every(f => f.includes("SINGLES"));
  const isEvStrictlyMixedByFormat = evFormats.length > 0 && evFormats.every(f => f.includes("MIXED"));

  // Check textual keywords in event / category name AND explicit event formats
  const evStrictlyDoubles = ((evName.includes("doubles") || evCatName.includes("doubles")) && !evName.includes("singles") && !evCatName.includes("singles")) || isEvStrictlyDoublesByFormat;
  const evStrictlySingles = ((evName.includes("singles") || evCatName.includes("singles")) && !evName.includes("doubles") && !evCatName.includes("doubles")) || isEvStrictlySinglesByFormat;
  const evStrictlyMixed = (evName.includes("mixed") || evCatName.includes("mixed")) || isEvStrictlyMixedByFormat;

  const rHasSingles = rFmt.includes("SINGLES");
  const rHasDoubles = rFmt.includes("DOUBLES") && !rFmt.includes("MIXED");
  const rHasMixed = rFmt.includes("MIXED");
  const rHasTeam = rFmt === "TEAM" || rFmt.includes("TEAM");

  // If r is strictly Singles (does NOT also support doubles/team):
  if (rHasSingles && !rHasDoubles && !rHasMixed && !rHasTeam) {
    if (isEvTeam) return false;
    if (evStrictlyDoubles) return false;
    if (evStrictlyMixed) return false;
    if (evFormats.length > 0 && !evFormats.some(f => f.includes("SINGLES"))) {
      return false;
    }
  }

  // If r is strictly Doubles (excluding Mixed, and does NOT also support singles):
  if (rHasDoubles && !rHasSingles && !rHasMixed && !rHasTeam) {
    if (isEvTeam) return false;
    if (evStrictlySingles) return false;
    if (evStrictlyMixed) return false;
    if (evFormats.length > 0 && !evFormats.some(f => f.includes("DOUBLES") && !f.includes("MIXED"))) {
      return false;
    }
  }

  // If r is strictly Mixed Doubles:
  if (rHasMixed && !rHasSingles && !rHasDoubles && !rHasTeam) {
    if (isEvTeam) return false;
    if (evStrictlySingles) return false;
    if (evStrictlyDoubles && !evStrictlyMixed) return false;
    if (evFormats.length > 0 && !evFormats.some(f => f.includes("MIXED"))) {
      return false;
    }
  }

  // If r is strictly Team:
  if (rHasTeam && !rHasSingles && !rHasDoubles && !rHasMixed) {
    if (!isEvTeam && evFormats.length > 0 && !evFormats.includes("TEAM")) {
      return false;
    }
  }

  // If ev is strictly Doubles, a registration that does not support doubles cannot match
  if (evStrictlyDoubles && !rHasDoubles && (rHasSingles || ((rName.includes("singles") || rCatName.includes("singles")) && !rName.includes("doubles") && !rCatName.includes("doubles")))) {
    return false;
  }
  // If ev is strictly Singles, a registration that does not support singles cannot match
  if (evStrictlySingles && !rHasSingles && (rHasDoubles || rHasMixed || ((rName.includes("doubles") || rCatName.includes("doubles")) && !rName.includes("singles") && !rCatName.includes("singles")))) {
    return false;
  }
  // If ev is strictly Mixed Doubles, a registration without mixed cannot match
  if (evStrictlyMixed && !rHasMixed && !rName.includes("mixed") && !rCatName.includes("mixed") && (rHasSingles || rHasDoubles)) {
    return false;
  }

  return true;
}

/**
 * Robust helper to match an event/category registration with a dashboard event card.
 * Handles numeric/string IDs, UUIDs, nested rawEvent, category ID, and normalized event/category names.
 * Strictly respects format compatibility so Singles registrations do not match Doubles event cards.
 */
export function isEventMatch(r: any, ev: OpenRegistration): boolean {
  if (!r || !ev) return false;

  // Format compatibility check: a Singles registration MUST NOT match a Doubles event, and vice-versa
  if (!isFormatCompatible(r, ev)) {
    return false;
  }

  const rEvId = r.eventId != null ? String(r.eventId).trim() : (r.event?.id != null ? String(r.event.id).trim() : null);
  const evId = ev.id != null ? String(ev.id).trim() : null;
  const evUuid = ev.uuid != null ? String(ev.uuid).trim() : null;
  const rEvUuid = (r as any).eventUuid != null
    ? String((r as any).eventUuid).trim()
    : ((r as any).uuid != null ? String((r as any).uuid).trim() : (r.event?.uuid != null ? String(r.event.uuid).trim() : null));

  // Check explicit category IDs: if both have explicit category IDs and they differ, they cannot match
  const rCatId = r.category?.id != null ? String(r.category.id).trim() : ((r as any).categoryId != null ? String((r as any).categoryId).trim() : null);
  const evCatId = (ev as any).category?.id != null
    ? String((ev as any).category.id).trim()
    : ((ev as any).categoryId != null
      ? String((ev as any).categoryId).trim()
      : ((ev as any).rawEvent?.categoryId != null
        ? String((ev as any).rawEvent.categoryId).trim()
        : null));

  if (rCatId && evCatId && rCatId !== evCatId) {
    return false;
  }

  // Match by numeric or string IDs
  if (rEvId && evId && rEvId === evId) return true;
  // Match by UUID
  if (rEvUuid && evUuid && rEvUuid === evUuid) return true;
  if (evUuid && rEvId && rEvId === evUuid) return true;
  if (evId && rEvUuid && evId === rEvUuid) return true;

  // Match by rawEvent or nested eventId
  const evRawId = (ev as any).rawEvent?.id != null ? String((ev as any).rawEvent.id).trim() : null;
  if (evRawId && rEvId && evRawId === rEvId) return true;

  const evEventId = (ev as any).eventId != null ? String((ev as any).eventId).trim() : null;
  if (evEventId && rEvId && evEventId === rEvId) return true;

  // If BOTH r and ev have explicit IDs, but they do NOT match:
  // prevent matching across different event IDs for generic categories (e.g. "Men's Above 19", "Under-16")
  const norm = (s?: string | null) => (s || "").trim().toLowerCase();
  const rCatName = norm(r.categoryName || r.category?.name);
  const evCatName = norm(ev.categoryName || (ev as any).rawEvent?.categoryName || (ev as any).category?.name);
  const rName = norm(r.eventName || r.event?.name);
  const evName = norm(ev.name);

  if (rEvId && evId && rEvId !== evId) {
    const isSpecificFormatCategory =
      rCatName.includes("doubles") ||
      rCatName.includes("singles") ||
      rCatName.includes("mixed") ||
      evCatName.includes("doubles") ||
      evCatName.includes("singles") ||
      evCatName.includes("mixed");

    if (!isSpecificFormatCategory) {
      return false;
    }
  }

  // 4. Exact Category Name + Event Name matching
  // BOTH category name AND event name MUST match. Never match by event name alone!
  if (rCatName && evCatName) {
    if (rCatName === evCatName && (!rName || !evName || rName === evName)) {
      return true;
    }
  } else if (!rCatName && !evCatName && rName && evName && rName === evName) {
    // Single standalone event with no sub-categories
    return true;
  }

  return false;
}

/**
 * Checks whether a tournament registration specifically belongs to or is related
 * to the given sports event (e.g. Cricket registrations only match Cricket events,
 * and do not show up under Volleyball, Badminton, etc.).
 */
export function isRegForSportEvent(
  reg: any,
  targetEvent: OpenRegistration | null,
  targetEventId: number | null
): boolean {
  if (!reg) return false;

  const regEvId = Number(reg.eventId ?? reg.event?.id ?? reg.sportsEvent?.id ?? (reg as any).tournamentEventId);
  const targetId = Number(targetEventId ?? targetEvent?.id ?? (targetEvent?.rawEvent as any)?.id);

  // 1. Exact numeric ID match
  if (Number.isFinite(regEvId) && regEvId > 0 && Number.isFinite(targetId) && targetId > 0 && regEvId === targetId) {
    return true;
  }

  // 2. Event match utility (format compatibility, UUIDs, event categories)
  if (targetEvent && isEventMatch(reg, targetEvent)) {
    return true;
  }

  const norm = (s?: string | null) => (s || "").trim().toLowerCase();
  const regEvName = norm(reg.eventName || reg.event?.name);
  const targetEvName = norm(targetEvent?.name);
  const regSport = norm(reg.sportName || reg.event?.sport?.name || reg.event?.sportName);
  const targetSport = norm(
    (targetEvent as any)?.sportName ||
    (targetEvent?.rawEvent as any)?.sportName ||
    (targetEvent?.rawEvent as any)?.sport?.name ||
    targetEvent?.category ||
    targetEvent?.name
  );

  // 3. Match by specific event name
  if (regEvName && targetEvName && (regEvName === targetEvName || targetEvName.includes(regEvName) || regEvName.includes(targetEvName))) {
    return true;
  }

  // 4. Match by sport name (e.g. "Cricket", "Volleyball", "Football", "Badminton")
  if (regSport && targetSport && (targetSport.includes(regSport) || regSport.includes(targetSport))) {
    return true;
  }

  return false;
}

/**
 * Helper to determine if a sports event is in DRAFT status.
 * Checks registrationStatus, status, eventStatus, eventRegistrationStatus on the event object and nested rawEvent.
 */
export function isDraftSportEvent(ev: any): boolean {
  if (!ev) return false;
  const statusValues = [
    ev.registrationStatus,
    ev.status,
    ev.eventStatus,
    ev.eventRegistrationStatus,
    ev.rawEvent?.registrationStatus,
    ev.rawEvent?.status,
    ev.rawEvent?.eventStatus,
    ev.rawEvent?.eventRegistrationStatus,
  ];
  return statusValues.some(st => String(st || "").toUpperCase().trim() === "DRAFT");
}

/**
 * Helper to determine if a tournament is in DRAFT status.
 */
export function isDraftTournament(t: any): boolean {
  if (!t) return false;
  const statusValues = [
    t.registrationStatus,
    t.status,
    t.tournamentStatus,
    (t as any).rawEvent?.registrationStatus,
    (t as any).rawEvent?.status,
  ];
  return statusValues.some(st => String(st || "").toUpperCase().trim() === "DRAFT");
}



// ─── Event Row ───────────────────────────────────────────────────────────────

interface EventRowProps {
  event: (typeof SPORTS_DATA.upcomingEvents)[number] & {
    targetDate?: Date;
    registrantBadge?: string;
    isScheduledMatch?: boolean;
    matchId?: number;
    tournamentName?: string;
    eventName?: string;
    roundName?: string;
    matchNumber?: number;
    teamAName?: string;
    teamBName?: string;
    userSideName?: string;
    opponentSideName?: string;
    venueName?: string;
    courtName?: string;
    scoreTeamA?: string;
    scoreTeamB?: string;
    matchData?: any;
    config?: any;
  };
  onClick: () => void;
  onShowInfo?: (event: any) => void;
}

function EventRow({ event, onClick, onShowInfo }: EventRowProps) {
  const dotClass = event.status === "LIVE" ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)] animate-pulse"
    : event.status === "COMPLETED" ? "bg-slate-400" : "bg-amber-500";

  return (
    <div
      onClick={onClick}
      className="flex items-center justify-between gap-2 sm:gap-3 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg cursor-pointer bg-white border border-slate-200/90 shadow-2xs transition-all duration-200 hover:border-indigo-300 hover:bg-slate-50/70 hover:shadow-xs relative"
    >
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${dotClass}`} />
        <div className="min-w-0 text-left flex-1">
          <div className="text-xs font-bold text-slate-900 flex items-center flex-wrap gap-1.5">
            <span className="truncate">{event.name}</span>
            {event.targetDate && event.targetDate.getTime() > Date.now() && (
              <CompactMatchBadge targetDate={event.targetDate} />
            )}
            {event.registrantBadge &&
              !String(event.registrantBadge).toUpperCase().includes("SELF") &&
              !String(event.registrantBadge).toUpperCase().includes("HEAD") && (
              <span className="text-[10px] px-1.5 py-0.2 bg-indigo-50 text-indigo-700 rounded border border-indigo-100 font-semibold inline-flex items-center gap-1">
                {event.registrantBadge}
              </span>
            )}
            {event.isScheduledMatch && (() => {
              const rawRound = event.roundName || event.matchData?.roundName || event.matchData?.round;
              if (rawRound) {
                const stageKey = getMatchStage({ roundName: rawRound, groupName: event.matchData?.groupName });
                const stageMeta = getStageMeta(stageKey);
                return (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full border font-bold inline-flex items-center gap-0.5 ${stageMeta.badgeClass}`}>
                    {formatRoundStageLabel(rawRound, event.matchData?.groupName, stageKey)}
                  </span>
                );
              }
              return (
                <span className="text-[10px] px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded border border-emerald-100 font-semibold inline-flex items-center gap-0.5">
                  ⚔️ Fixture
                </span>
              );
            })()}
            {(event.subtitle || event.venue) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onShowInfo) {
                    onShowInfo(event);
                  } else {
                    onClick();
                  }
                }}
                className="p-1 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition cursor-pointer flex items-center justify-center shrink-0"
                title={`${event.subtitle || ""}${event.venue ? ` · ${event.venue}` : ""}`}
                aria-label="Tournament and venue info"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-xs font-semibold" style={{ color: event.wonColor ?? event.timeColor }}>
          {event.statusText}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
          {event.statusSub}
        </div>
      </div>
    </div>
  );
}

// ─── Registration Card ───────────────────────────────────────────────────────

interface RegCardProps {
  item: OpenRegistration;
  onRegister: (item: OpenRegistration) => void;
  onView: (item: OpenRegistration) => void;
  onWithdraw?: (item: OpenRegistration) => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: (item: OpenRegistration) => void;
  isAdmin?: boolean;
  onToggleStatus?: (item: OpenRegistration) => void;
  onStartAuction?: (item: OpenRegistration) => void;
  onScheduleMatches?: (item: OpenRegistration) => void;
  toggling?: boolean;
}

function RegCard({
  item,
  onRegister,
  onView,
  onWithdraw,
  secondaryActionLabel,
  onSecondaryAction,
  isAdmin,
  onToggleStatus,
  onStartAuction,
  onScheduleMatches,
  toggling
}: RegCardProps) {
  return (
    <div className="flex items-start gap-2.5 p-2 sm:p-2.5 rounded-xl mb-1.5 bg-white border border-slate-200/90 shadow-2xs transition-all duration-200 hover:border-indigo-300 hover:shadow-xs">
      {item.sportEmoji ? (
        <span className="text-xs flex-shrink-0 mt-0.5">{item.sportEmoji}</span>
      ) : (
        <div className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ background: item.dotColor }} />
      )}
      <div className="flex-1 min-w-0 text-left">
        <div className="text-xs font-bold text-slate-900 truncate">
          {item.name} <span className="text-slate-500 font-medium">— {item.date}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1 mt-0.5">
          <span className="text-[11px] text-slate-500 font-medium">{item.category}</span>
          {item.categoryName && (
            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-600 border border-indigo-100">
              {item.categoryName}
            </span>
          )}
        </div>
        {item.spots && item.spots !== "Unlimited spots" && item.spots.toLowerCase() !== "registration closed" && (
          <div className="text-[11px] text-indigo-600 font-semibold mt-0.5">{item.spots}</div>
        )}
      </div>
      <div className="flex flex-col gap-1 flex-shrink-0 items-end">
        <div className="flex gap-1 justify-end">
          {(() => {
            const checkClosed = (st?: string | null) => {
              if (!st) return false;
              const s = String(st).toUpperCase().trim();
              return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
            };
            const isClosed = checkClosed(item.status)
              || checkClosed((item.rawEvent as any)?.registrationStatus)
              || checkClosed((item.rawEvent as any)?.status)
              || checkClosed((item as any).eventRegistrationStatus)
              || (item.isTeamSport && item.captainNominationOpen === false);
            const isRegistered = Boolean(
              item.registrationId ||
              item.action === "Withdraw" ||
              item.action === "Confirmed" ||
              item.action === "Registered"
            );

            if (item.action === "Nominations Closed") {
              return (
                <span
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1 cursor-default opacity-85"
                  title="Captain nominations are closed for this event"
                >
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Nominations Closed</span>
                </span>
              );
            }

            if (item.action === "Nominated") {
              return (
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 flex items-center gap-1 cursor-default shadow-2xs"
                  title="Captaincy nomination is active (nominations are closed)"
                >
                  <span>Nominated</span>
                </span>
              );
            }

            if (String(item.action).startsWith("Nominate")) {
              return (
                <button
                  type="button"
                  onClick={() => onView(item)}
                  className="text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-2xs active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>{item.action}</span>
                  <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                </button>
              );
            }

            if (isClosed) {
              if (isRegistered) {
                return (
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Registered</span>
                    </span>
                  </div>
                );
              }
              if (item.action === "Register") {
                return null;
              }
              return (
                <button
                  onClick={() => onView(item)}
                  className="text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                >
                  {item.action || "View"}
                </button>
              );
            }

            return (
              <button
                onClick={() => {
                  if (item.action === "Confirmed") return;
                  if (item.action === "Register") onRegister(item);
                  else if (item.action === "Withdraw" && onWithdraw) onWithdraw(item);
                  else onView(item);
                }}
                disabled={item.action === "Confirmed"}
                className={`text-xs font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg transition-all flex items-center justify-center gap-1 shadow-2xs cursor-pointer ${
                  item.action === "Register"
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white active:scale-95"
                    : item.action === "Confirmed"
                      ? "bg-emerald-50 text-emerald-600 border border-emerald-200 cursor-default"
                      : item.action === "Withdraw"
                        ? "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                        : "bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                }`}
              >
                <span>{item.action}</span>
                {item.action === "Register" && <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />}
              </button>
            );
          })()}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              onClick={() => onSecondaryAction(item)}
              className="text-xs font-bold px-2.5 py-1 rounded-lg cursor-pointer transition-all bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs hover:opacity-95"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
        {isAdmin && (
          <div className="flex flex-col gap-1.5 mt-0.5">
            {onToggleStatus && (
              <button
                onClick={() => onToggleStatus(item)}
                disabled={toggling}
                className={`text-xs py-1 rounded-lg font-bold border cursor-pointer transition-all bg-transparent disabled:opacity-50 ${item.status === "REGISTRATION_OPEN"
                  ? "border-red-500/30 text-red-500 hover:bg-red-500/5"
                  : "border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/5"
                  }`}
              >
                {toggling ? "..." : item.status === "REGISTRATION_OPEN" ? "Close Registration" : "Resume"}
              </button>
            )}

            {item.status === "REGISTRATION_CLOSED" && (
              <>
                {item.auctionStatus === "COMPLETED" ? (
                  <button
                    disabled
                    className="text-xs py-1 rounded-lg font-bold border transition-all bg-emerald-50 border-emerald-200 text-emerald-600 cursor-default"
                  >
                    Auction Completed
                  </button>
                ) : (
                  <button
                    onClick={() => onStartAuction?.(item)}
                    className="text-xs py-1 rounded-lg font-bold border cursor-pointer transition-all bg-transparent border-indigo-500/30 text-indigo-600 hover:bg-indigo-50"
                  >
                    {item.auctionStatus === "LIVE" ? "Resume Auction" : "Start Auction"}
                  </button>
                )}
                <button
                  onClick={() => onScheduleMatches?.(item)}
                  className="text-xs py-1 rounded-lg font-bold border cursor-pointer transition-all bg-transparent border-violet-500/30 text-violet-600 hover:bg-violet-50"
                >
                  Schedule Matches
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Next Match Timer ─────────────────────────────────────────────────────────

interface NextMatchData {
  title: string;
  subtitle: string;
  targetDate: Date;
}

function NextMatchTimer({ nextMatch }: { nextMatch: NextMatchData | null }) {
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number }>({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    if (!nextMatch) return;
    const calculateTime = () => {
      const diff = nextMatch.targetDate.getTime() - new Date().getTime();
      if (diff <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 });
        return;
      }
      setTimeLeft({
        d: Math.floor(diff / (1000 * 60 * 60 * 24)),
        h: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        m: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        s: Math.floor((diff % (1000 * 60)) / 1000),
      });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [nextMatch]);

  if (!nextMatch) return null;

  const isUrgent = timeLeft.d === 0 && timeLeft.h === 0 && timeLeft.m < 60;
  const accent = isUrgent ? "#ef4444" : "#f97316";

  const timeUnits = [
    { v: timeLeft.d, l: "DAYS" },
    { v: timeLeft.h, l: "HOURS" },
    { v: timeLeft.m, l: "MIN" },
    { v: timeLeft.s, l: "SEC" },
  ];

  return (
    <div className="rounded-xl p-2 sm:p-2.5 bg-white border border-slate-200/90 shadow-2xs">
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-orange-500" />
          <span>Next Match Timer</span>
        </div>
        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-orange-50 text-orange-600 border border-orange-200/60">
          Upcoming
        </span>
      </div>
      <div className="text-center">
        <div className="text-xs mb-1.5 font-bold text-slate-800 truncate px-1" title={nextMatch.title}>
          {nextMatch.title}
        </div>
        <div className="flex justify-center items-center gap-1 sm:gap-1.5">
          {timeUnits.map(({ v, l }, i) => (
            <div key={l} className="flex items-center gap-1 sm:gap-1.5">
              <div className="text-center">
                <div
                  className="text-xs sm:text-sm font-bold bg-gradient-to-b from-orange-50/60 to-slate-50 px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-md min-w-[28px] sm:min-w-[32px] tabular-nums leading-none flex items-center justify-center shadow-2xs"
                  style={{ color: accent, border: `1px solid ${accent}30` }}
                >
                  {v < 10 ? `0${v}` : v}
                </div>
                <div className="text-[9px] mt-0.5 font-bold tracking-wider text-slate-400">
                  {l}
                </div>
              </div>
              {i < timeUnits.length - 1 && (
                <div className="text-xs text-slate-300 font-bold mb-2.5 select-none">:</div>
              )}
            </div>
          ))}
        </div>
        {nextMatch.subtitle && (
          <div className="text-[10px] mt-1.5 font-medium truncate px-1.5 py-0.5 text-slate-500 bg-slate-50 rounded border border-slate-100/80 inline-block max-w-full" title={nextMatch.subtitle}>
            {nextMatch.subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

type DashboardTournamentWithEvents = Omit<DashboardTournamentCard, "sponsors"> & {
  mappedEvents: OpenRegistration[];
  sponsors?: TournamentSponsor[];
};

export function SportsDashboard() {
  const { user, hasPermission, hasAnyPermission, isSuperAdmin, isAdmin, isSportsAdmin } = useAuth();
  const canAccessAdminSports = isAdmin || isSuperAdmin || isSportsAdmin;
  const navigate = useNavigate();
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [openRegs, setOpenRegs] = useState<OpenRegistration[]>([]);
  const [openTournaments, setOpenTournaments] = useState<DashboardTournamentWithEvents[]>([]);
  const [expandedTournaments, setExpandedTournaments] = useState<Set<number>>(new Set());
  const [expandedSports, setExpandedSports] = useState<Set<string>>(new Set());
  const [closedRegs, setClosedRegs] = useState<OpenRegistration[]>([]);
  const [closedTournaments, setClosedTournaments] = useState<DashboardTournamentWithEvents[]>([]);
  const [expandedClosedTournaments, setExpandedClosedTournaments] = useState<Set<number>>(new Set());
  const [myRegistrations, setMyRegistrations] = useState<any[]>([]);
  const [pendingPartnerInvites, setPendingPartnerInvites] = useState<any[]>([]);
  const [respondingInviteId, setRespondingInviteId] = useState<number | null>(null);
  const [captainRegistration, setCaptainRegistration] = useState<any[]>([]);
  const [captainRegs, setCaptainRegs] = useState<any[]>([]);
  const [selectedCaptainEventId, setSelectedCaptainEventId] = useState<number | null>(null);
  const [selectedCaptainEvent, setSelectedCaptainEvent] = useState<OpenRegistration | null>(null);
  const [captainSearchQuery, setCaptainSearchQuery] = useState("");
  const [isCaptainDropdownOpen, setIsCaptainDropdownOpen] = useState(false);
  const captainDropdownRef = useRef<HTMLDivElement>(null);
  const [loadingCaptains, setLoadingCaptains] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (captainDropdownRef.current && !captainDropdownRef.current.contains(event.target as Node)) {
        setIsCaptainDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const filteredCaptainRegs = useMemo(() => {
    if (!captainSearchQuery.trim()) return captainRegs;
    const q = captainSearchQuery.trim().toLowerCase();
    return captainRegs.filter(reg => {
      const name = (reg.playerName || (reg as any).user?.fullName || "").toLowerCase();
      const flat = (reg.flatNumber || (reg as any).flatNo || "").toLowerCase();
      const phone = (reg.phone || "").toLowerCase();
      const relation = (reg.relation || "").toLowerCase();
      const team = (reg.proposedTeamName || "").toLowerCase();
      return name.includes(q) || flat.includes(q) || phone.includes(q) || relation.includes(q) || team.includes(q);
    });
  }, [captainRegs, captainSearchQuery]);

  const [isNominateModalOpen, setIsNominateModalOpen] = useState(false);
  const [isAdminNomination, setIsAdminNomination] = useState(false);
  const [selectedRegForNomination, setSelectedRegForNomination] = useState<number | null>(null);
  const [nominateTeamName, setNominateTeamName] = useState("");
  const [nominatingRegId, setNominatingRegId] = useState<number | null>(null);
  const [isSubmittingNomination, setIsSubmittingNomination] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const [stats, setStats] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [nextMatch, setNextMatch] = useState<NextMatchData | null>(null);

  // Family members for tournament registration selector
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMemberByTournament, setSelectedMemberByTournament] = useState<Record<string | number, string>>({});
  // Upcoming Events Family Member Filter ("ALL" | "SELF" | memberId)
  const [upcomingFamilyFilter, setUpcomingFamilyFilter] = useState<string>("ALL");
  // Stats Card Modal State ("registrations" | "live_events" | null)
  const [activeStatsModal, setActiveStatsModal] = useState<"registrations" | "live_events" | null>(null);
  // Match & Event Fixture Details Modal State
  const [activeInfoEvent, setActiveInfoEvent] = useState<any | null>(null);
  // Tournament Sponsors State (dynamic from database)
  const [sponsors, setSponsors] = useState<TournamentSponsor[]>([]);
  const [featuredTournamentName, setFeaturedTournamentName] = useState<string>("");
  const [tournamentViewMode, setTournamentViewMode] = useState<Record<number, "groups" | "grid">>({});
  const [tournamentEligibleOnly, setTournamentEligibleOnly] = useState<Record<number, boolean>>({});
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [detailsModalTournament, setDetailsModalTournament] = useState<any>(null);
  const [showOpenRegInfo, setShowOpenRegInfo] = useState(false);
  const [withdrawnRegistrationIds, setWithdrawnRegistrationIds] = useState<Set<number>>(new Set());
  // Partner Nomination Modal State
  const [partnerModalState, setPartnerModalState] = useState<{
    open: boolean;
    registration: any | null;
    selectedPartner: SelectedPartnerInfo | null;
    saving: boolean;
  }>({
    open: false,
    registration: null,
    selectedPartner: null,
    saving: false,
  });

  useEffect(() => {
    const loadFamily = async () => {
      try {
        // Always fetch fresh from the database for sports registration
        const list = await familyService.getFamilyMembers(true);
        setFamilyMembers(list);
      } catch (err) {
        console.warn("Could not load family members in SportsDashboard:", err);
      }
    };
    window.addEventListener("mana_family_updated", loadFamily);
    return () => window.removeEventListener("mana_family_updated", loadFamily);
  }, []);

  const familyMembersOnly = useMemo(() => {
    return getFamilyMembersOnly(familyMembers, user?.fullName);
  }, [familyMembers, user?.fullName]);

  const isRegistrationForMember = useCallback((
    reg: any,
    selectedMemberId: string | number | undefined,
  ) => {
    return isRegistrationForMemberHelper(reg, selectedMemberId, familyMembersOnly, user?.fullName, user?.userId);
  }, [familyMembersOnly, user?.fullName, user?.userId]);

  const filteredLiveEvents = useMemo(() => {
    if (upcomingFamilyFilter === "ALL") {
      return liveEvents.filter(ev => {
        const isSelf = isSelfRelationOrMember(ev.relation, ev.familyMemberId, ev.playerName, user?.fullName);
        if (isSelf) return true;
        return familyMembersOnly.some(f =>
          (ev.familyMemberId != null && String(f.id) === String(ev.familyMemberId)) ||
          (ev.playerName && f.name && f.name.trim().toLowerCase() === ev.playerName.trim().toLowerCase())
        );
      });
    }

    return liveEvents.filter(ev => {
      // Direct check on event's registrant details
      return isRegistrationForMember(
        {
          familyMemberId: ev.familyMemberId,
          playerName: ev.playerName,
          relation: ev.relation,
        },
        upcomingFamilyFilter
      );
    });
  }, [liveEvents, upcomingFamilyFilter, isRegistrationForMember, familyMembersOnly, user?.fullName]);

  const selectedMemberDisplayName = useMemo(() => {
    if (upcomingFamilyFilter === "ALL") return "";
    if (upcomingFamilyFilter === "SELF") return user?.fullName || "Self";
    const found = familyMembers.find(m => String(m.id) === upcomingFamilyFilter);
    return found ? `${found.name} (${found.relation || "Family"})` : "Selected Member";
  }, [upcomingFamilyFilter, familyMembers, user?.fullName]);

  const getMemberProfileStatus = useCallback((memberId: string | number | undefined) => {
    const isSelf = isSelfRelationOrMember(undefined, memberId);
    if (isSelf) {
      const stored = getStoredUser();
      const rawDob = user?.dateOfBirth || (user as any)?.dob || stored?.dateOfBirth || (stored as any)?.dob;
      const parsedAge = calculateAge(rawDob);
      const hasDob = Boolean(rawDob || (user as any)?.age > 0 || (stored as any)?.age > 0 || (parsedAge !== null && parsedAge > 0));
      const hasGender = Boolean((user?.gender && String(user.gender).trim()) || (stored?.gender && String(stored.gender).trim()));
      const missingFields: string[] = [];
      if (!hasDob) missingFields.push("Date of Birth / Age");
      if (!hasGender) missingFields.push("Gender");
      return {
        isValid: hasDob && hasGender,
        hasDob,
        hasGender,
        memberName: user?.fullName || stored?.fullName || "Self",
        isSelf: true,
        missingFields,
      };
    }

    const member = familyMembers.find(m => String(m.id) === String(memberId));
    if (!member) {
      return {
        isValid: true,
        hasDob: true,
        hasGender: true,
        memberName: "Family Member",
        isSelf: false,
        missingFields: [],
      };
    }

    const rawDob = member.dob || (member as any)?.dateOfBirth || (member as any)?.birthDate;
    const parsedAge = calculateAge(rawDob);
    const hasDob = Boolean(rawDob || (member.age && Number(member.age) > 0) || (parsedAge !== null && parsedAge > 0));
    const memberGen = inferGender(member, user?.gender);
    const hasGender = Boolean((member.gender && String(member.gender).trim()) || memberGen);
    const missingFields: string[] = [];
    if (!hasDob) missingFields.push("Date of Birth / Age");
    if (!hasGender) missingFields.push("Gender");

    return {
      isValid: hasDob && hasGender,
      hasDob,
      hasGender,
      memberName: member.name || "Family Member",
      isSelf: false,
      missingFields,
    };
  }, [familyMembers, user]);

  const upcomingMemberProfileStatus = useMemo(() => {
    if (upcomingFamilyFilter === "ALL") return null;
    return getMemberProfileStatus(upcomingFamilyFilter);
  }, [upcomingFamilyFilter, getMemberProfileStatus]);

  const upcomingTargetMember = useMemo(() => {
    if (upcomingFamilyFilter === "ALL") return null;
    const isSelf = upcomingFamilyFilter === "SELF" || upcomingFamilyFilter === "self";
    if (isSelf) {
      const computedAge = calculateAge(user?.dateOfBirth || (user as any)?.dob);
      return {
        age: (computedAge !== null && computedAge > 0 ? computedAge : Number((user as any)?.age)) || 0,
        gender: user?.gender || "Male",
      };
    }
    const fm = familyMembers.find(m => String(m.id) === String(upcomingFamilyFilter));
    const computedAge = calculateAge(fm?.dob || (fm as any)?.dateOfBirth);
    const inferredGen = inferGender(fm, user?.gender);
    return {
      age: (computedAge !== null && computedAge > 0 ? computedAge : Number(fm?.age)) || 0,
      gender: inferredGen || fm?.gender || "",
    };
  }, [upcomingFamilyFilter, user, familyMembers]);

  const notifyIncompleteProfile = useCallback((memberId: string | number | undefined) => {
    const status = getMemberProfileStatus(memberId);
    if (!status.isValid) {
      const missingText = status.missingFields.join(" and ");
      toast.warning(
        `Profile Incomplete for ${status.memberName}: Missing ${missingText}. Please update profile to register.`,
        {
          duration: 6000,
          action: {
            label: "Update Profile",
            onClick: () => {
              navigate(status.isSelf ? "/profile" : "/profile?tab=family");
            },
          },
        }
      );
    }
  }, [getMemberProfileStatus, navigate]);

  const handleTournamentMemberChange = useCallback((tournament: DashboardTournamentWithEvents, memberId: string | number) => {
    const val = String(memberId);
    setSelectedMemberByTournament(prev => ({
      ...prev,
      [tournament.id]: val,
      [String(tournament.id)]: val,
    }));

    const status = getMemberProfileStatus(val);
    if (!status.isValid) {
      notifyIncompleteProfile(val);
      return;
    }

    const isSelfMember = !val || val === "self" || isSelfRelationOrMember(undefined, val);
    const stored = getStoredUser();
    const member = isSelfMember
      ? {
          name: user?.fullName || stored?.fullName || "Self",
          age: calculateAge(user?.dateOfBirth || (user as any)?.dob || stored?.dateOfBirth || (stored as any)?.dob) || (user as any)?.age || (stored as any)?.age || 0,
          gender: user?.gender || stored?.gender || "",
        }
      : (() => {
          const fm = familyMembers.find(m => String(m.id) === String(val));
          const computedAge = calculateAge(fm?.dob || (fm as any)?.dateOfBirth);
          const inferredGen = inferGender(fm, user?.gender || stored?.gender);
          return {
            name: fm?.name || "Family Member",
            age: (computedAge !== null && computedAge > 0 ? computedAge : Number(fm?.age)) || 0,
            gender: fm?.gender || inferredGen || "",
          };
        })();

    const eligibleCount = tournament.mappedEvents.filter(ev => {
      const elig = checkCategoryEligibility(ev, member.age, member.gender);
      return elig.eligible;
    }).length;

    const genderLabel = member.gender
      ? member.gender.toLowerCase().startsWith("m")
        ? "Male"
        : "Female"
      : "unspecified gender";
    const ageLabel = member.age > 0 ? `${member.age}y` : "unspecified age";

    if (eligibleCount === 0) {
      toast.warning(
        `${member.name} (${genderLabel}, ${ageLabel}) is not eligible for categories in this tournament based on age/gender.`,
        { duration: 5000 }
      );
    } else {
      toast.success(
        `Selected ${member.name} (${genderLabel}, ${ageLabel}) · ${eligibleCount} eligible ${eligibleCount === 1 ? "category" : "categories"}`,
        { duration: 3000 }
      );
    }
  }, [getMemberProfileStatus, notifyIncompleteProfile, user, familyMembers]);

  // Registration Modal State for mobile view / quick registration popup
  const [regModalState, setRegModalState] = useState<{
    open: boolean;
    eventUuid?: string;
    forType: "self" | "family";
    memberId?: string | number;
  }>({
    open: false,
    forType: "self",
  });

  const isSportsAdminUser = Boolean(
    isAdmin ||
    isSportsAdmin ||
    isSuperAdmin ||
    canAccessAdminSports ||
    hasAnyPermission(CREATE_EDIT_PLAYER_POOL, CREATE_EDIT_SPORTS_MAIN)
  );

  const handleOpenRegistration = (eventUuidOrId: string | number, forType: "self" | "family" = "self", memberId?: string | number) => {
    const targetEvent = openRegs.find(e => String(e.uuid) === String(eventUuidOrId) || String(e.id) === String(eventUuidOrId))
      || closedRegs.find(e => String(e.uuid) === String(eventUuidOrId) || String(e.id) === String(eventUuidOrId));
    const isClosedTarget = targetEvent && (
      targetEvent.status === "REGISTRATION_CLOSED" ||
      targetEvent.rawEvent?.status === "REGISTRATION_CLOSED" ||
      targetEvent.rawEvent?.registrationStatus === "REGISTRATION_CLOSED" ||
      targetEvent.status === "COMPLETED" ||
      targetEvent.status === "CANCELLED"
    );
    if (isClosedTarget) {
      toast.error("Registration for this event is closed.");
      return;
    }

    const targetId = forType === "self" ? "self" : memberId;
    const status = getMemberProfileStatus(targetId);
    if (!status.isValid) {
      notifyIncompleteProfile(targetId);
      return;
    }
    setRegModalState({
      open: true,
      eventUuid: String(eventUuidOrId),
      forType,
      memberId,
    });
  };
  const canManageCaptainNominations = isSportsAdminUser;
  const activeMyRegistrations = useMemo(() => {
    return myRegistrations.filter(r =>
      isActiveRegistrationStatus(r.status) && !withdrawnRegistrationIds.has(Number(r.id))
    );
  }, [myRegistrations, withdrawnRegistrationIds]);
  const confirmedMyRegistrations = useMemo(() => {
    return activeMyRegistrations.filter(r => r.status === "CONFIRMED" || r.status === "REGISTERED");
  }, [activeMyRegistrations]);

  const isItemTeamSport = useCallback((ev: any) => {
    return Boolean(
      ev?.isTeamSport ||
      ev?.matchType === "TEAM" ||
      ev?.eventType === "TEAM" ||
      ev?.teamSport ||
      ev?.rawEvent?.teamSport ||
      ev?.rawEvent?.matchType === "TEAM" ||
      ev?.rawEvent?.eventType === "TEAM" ||
      isTeamSport(ev?.name) ||
      isTeamSport(typeof ev?.category === "string" ? ev.category : ev?.category?.name) ||
      isTeamSport(ev?.sportName) ||
      isTeamSport(ev?.rawEvent?.sportName) ||
      isTeamSport(ev?.rawEvent?.sport?.name) ||
      isTeamSport(ev?.sport?.name)
    );
  }, []);

  const adminTeamEvents = useMemo(() => {
    const list: OpenRegistration[] = [];
    const seenIds = new Set<number>();

    // 1. Team events from closed tournaments
    for (const t of closedTournaments) {
      for (const ev of (t.mappedEvents || [])) {
        if (isItemTeamSport(ev) && !seenIds.has(ev.id)) {
          seenIds.add(ev.id);
          list.push(ev);
        }
      }
    }

    // 2. Team events from closedRegs fallback
    for (const ev of closedRegs) {
      if (isItemTeamSport(ev) && !seenIds.has(ev.id)) {
        seenIds.add(ev.id);
        list.push(ev);
      }
    }

    // 3. Team events from open tournaments
    for (const t of openTournaments) {
      if (isDraftTournament(t)) continue;
      for (const ev of (t.mappedEvents || [])) {
        if (!isDraftSportEvent(ev) && isItemTeamSport(ev) && !seenIds.has(ev.id)) {
          seenIds.add(ev.id);
          list.push(ev);
        }
      }
    }

    // 4. Team events from openRegs fallback
    for (const ev of openRegs) {
      if (!isDraftSportEvent(ev) && isItemTeamSport(ev) && !seenIds.has(ev.id)) {
        seenIds.add(ev.id);
        list.push(ev);
      }
    }

    return list;
  }, [closedTournaments, closedRegs, openTournaments, openRegs, isItemTeamSport]);

  const teamClosedRegs = adminTeamEvents;
  const confirmedTeamRegistrations = useMemo(() => {
    return confirmedMyRegistrations.filter(r =>
      Boolean(
        r.matchType === "TEAM" ||
        r.event?.matchType === "TEAM" ||
        r.event?.teamSport ||
        r.event?.isTeamSport ||
        isItemTeamSport(r.event) ||
        isItemTeamSport(r)
      )
    );
  }, [confirmedMyRegistrations, isItemTeamSport]);

  const displayedConfirmedTeamRegs = useMemo(() => {
    if (!upcomingFamilyFilter || upcomingFamilyFilter === "ALL") {
      return confirmedTeamRegistrations;
    }
    return confirmedTeamRegistrations.filter(r => isRegistrationForMember(r, upcomingFamilyFilter));
  }, [confirmedTeamRegistrations, upcomingFamilyFilter, isRegistrationForMember]);

  const fetchSeqRef = useRef(0);
  const familyMembersRef = useRef<FamilyMember[]>(familyMembers);
  familyMembersRef.current = familyMembers;
  const withdrawnRegistrationIdsRef = useRef<Set<number>>(withdrawnRegistrationIds);
  withdrawnRegistrationIdsRef.current = withdrawnRegistrationIds;

  const fetchData = useCallback(async () => {
    if (!user?.userId) return;
    const currentFetchId = ++fetchSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      // Critical first wave: only the data required to render stats, open events/registrations and family details.
      // Everything else (closed tournaments, notifications, sponsors/metadata, partner invites, captaincies
      // and scheduled match hydration) is loaded in a deferred background pass below.
      const [statsData, openTournamentsData, myRegsData, fetchedFamilyMembers] = await Promise.all([
        sportsDashboardService.getStats(),
        sportsDashboardService.getOpenTournaments(),
        sportsDashboardService.getMyRegistrations(),
        familyService.getFamilyMembers().catch(() => [] as FamilyMember[]),
      ]);
      if (fetchSeqRef.current !== currentFetchId) return;

      const effectiveFamilyMembers =
        Array.isArray(fetchedFamilyMembers) && fetchedFamilyMembers.length > 0
          ? fetchedFamilyMembers
          : familyMembersRef.current;
      const familyMembersOnlySnapshot = getFamilyMembersOnly(effectiveFamilyMembers, user?.fullName);
      const withdrawnSnapshot = withdrawnRegistrationIdsRef.current;

      if (Array.isArray(fetchedFamilyMembers) && fetchedFamilyMembers.length > 0) {
        setFamilyMembers(fetchedFamilyMembers);
      }

      const fmtRange = (start: string | null, end: string | null) =>
        start && end ? `${format(new Date(start), "MMM d")} - ${format(new Date(end), "MMM d")}` : "TBD";

      // Sponsors are included directly in the dashboard tournament payload.
      const getSponsorsForTournament = (t: DashboardTournamentCard): TournamentSponsor[] => {
        if (t.sponsors && t.sponsors.length > 0) {
          return t.sponsors.map(s => mapDbSponsorToTournamentSponsor(s, t.id));
        }
        return [];
      };

      // Map my registrations
      const fetchedMyRegs = myRegsData.map(r => ({
        ...r,
        id: r.id,
        eventId: r.eventId,
        event: {
          id: r.eventId,
          name: r.eventName,
          eventDateStart: r.eventDateStart,
          sport: { name: r.sportName },
          registrationStatus: r.eventRegistrationStatus,
          ...(r as any).event,
        },
        category: { name: r.categoryName, ...(r as any).category },
        status: r.status,
        matchType: r.matchType,
        captainNomination: r.captainNomination,
        captainConfirmation: r.captainConfirmation,
        playerName: r.playerName || (r as any).user?.fullName,
        flatNumber: formatFlatLabel(
          r.flatNumber || (r as any).flatNo || (r as any).user?.flatNo || (r as any).user?.flatNumber,
          (r as any).user?.block || (r as any).block
        ),
        relation: r.relation,
        familyMemberId: r.familyMemberId || (r as any).familyMember?.id,
        partnerUserId: r.partnerUserId || (r as any).partner?.id || (r as any).partnerUserId,
        partnerFamilyMemberId: r.partnerFamilyMemberId || (r as any).partnerFamilyMember?.id || (r as any).partnerFamilyMemberId,
        partnerName: r.partnerName || (r as any).partner?.fullName || (r as any).partner?.name || (r as any).partnerPlayerName,
        partnerPhone: r.partnerPhone || (r as any).partner?.phone,
        partnerFlatNumber: formatFlatLabel(
          r.partnerFlatNumber || (r as any).partner?.flatNo || (r as any).partner?.flatNumber,
          (r as any).partner?.block || (r as any).partnerFamilyMember?.user?.block || (r as any).partnerBlock
        ),
        partnerStatus: r.partnerStatus || (r as any).partnerConfirmationStatus,
        partnerConfirmationStatus: (r as any).partnerConfirmationStatus || r.partnerStatus,
        partner: (r as any).partner,
        partnerFamilyMember: (r as any).partnerFamilyMember,
      }));
      setMyRegistrations(fetchedMyRegs);

      // Pre-compute per-registration flags once instead of repeatedly scanning/re-evaluating them per event card.
      const regMeta = fetchedMyRegs.map(r => ({
        r,
        idNum: Number(r.id),
        isSelf: isRegistrationForMemberHelper(r, "self", familyMembersOnlySnapshot, user?.fullName, user?.userId),
        isActive: isActiveRegistrationStatus(r.status),
        isWithdrawn: withdrawnSnapshot.has(Number(r.id)),
      }));
      const regMetaById = new Map<number, (typeof regMeta)[number]>();
      for (const meta of regMeta) {
        if (!Number.isNaN(meta.idNum)) regMetaById.set(meta.idNum, meta);
      }

      // Helper event mapping function
      const mapEventCard = (e: any): OpenRegistration => {
        // ONLY match active registrations from fetchedMyRegs for SELF (family member registrations are mapped dynamically per selected dropdown member)
        const matchingReg = regMeta.find(m =>
          isEventMatch(m.r, e) &&
          m.isSelf &&
          m.isActive &&
          !m.isWithdrawn
        )?.r;

        // Check if there is an explicit inactive (withdrawn/cancelled) record in fetchedMyRegs
        const isWithdrawnInMyRegs = regMeta.some(m =>
          (m.r.id === e.myRegistrationId || isEventMatch(m.r, e)) &&
          !m.isActive
        );

        // Check if backend e.myRegistrationStatus itself says WITHDRAWN, CANCELLED, or REJECTED:
        const backendStatus = String(e.myRegistrationStatus || "").toUpperCase().trim();
        const isBackendInactive = backendStatus === "CANCELLED" || backendStatus === "WITHDRAWN" || backendStatus === "REJECTED";

        // Check if locally marked withdrawn in this session:
        const isLocallyWithdrawn = Boolean(
          (e.myRegistrationId && withdrawnSnapshot.has(Number(e.myRegistrationId))) ||
          (matchingReg?.id && withdrawnSnapshot.has(Number(matchingReg.id)))
        );

        const isForFamilyInMyRegs = regMeta.some(m =>
          (Number(m.r.id) === Number(e.myRegistrationId) || isEventMatch(m.r, e)) &&
          !m.isSelf
        );

        const matchingRegByBackendId = e.myRegistrationId ? regMetaById.get(Number(e.myRegistrationId))?.r : undefined;
        const isBackendIdValidForEvent = !matchingRegByBackendId || isEventMatch(matchingRegByBackendId, e);

        const hasActiveBackendReg = Boolean(e.myRegistrationId && isBackendIdValidForEvent && !isBackendInactive && !isWithdrawnInMyRegs && !isLocallyWithdrawn && !isForFamilyInMyRegs);

        const rawRegId = hasActiveBackendReg ? e.myRegistrationId : (matchingReg && !isLocallyWithdrawn ? matchingReg.id : undefined);
        const rawRegStatus = hasActiveBackendReg ? (e.myRegistrationStatus || "CONFIRMED") : (matchingReg?.status ?? undefined);

        const activeRegId = (rawRegId && isActiveRegistrationStatus(rawRegStatus) && !isLocallyWithdrawn) ? rawRegId : undefined;
        let actionVal = "Register";
        if (activeRegId) {
          actionVal = rawRegStatus === "CONFIRMED" ? "Confirmed" : "Withdraw";
        }
        const regCount = (e as any).registeredCount ?? (e as any).registrationCount ?? (e as any).registeredParticipants ?? 0;
        return {
          id: e.id,
          uuid: e.uuid ?? undefined,
          name: e.name,
          date: fmtRange(e.eventDateStart, e.eventDateEnd),
          category: [e.sportName, e.venueName].filter(Boolean).join(" · ") || (e.sportName ?? "Sport"),
          spots: e.maxParticipants ? `${regCount}/${e.maxParticipants} spots` : "",
          progress: activeRegId ? (rawRegStatus === "CONFIRMED" ? 100 : 50) : 0,
          progressColor: activeRegId ? (rawRegStatus === "CONFIRMED" ? "#10b981" : "#f97316") : "#e2e8f0",
          dotColor: "#10b981",
          action: actionVal,
          status: e.registrationStatus ?? "REGISTRATION_OPEN",
          registrationId: activeRegId,
          isTeamSport: Boolean(e.teamSport || isTeamSport(e.sportName || e.name || "") || (e as any).matchType === "TEAM" || (e as any).eventType === "TEAM"),
          captainNominationOpen: Boolean(e.captainNominationOpen ?? (e as any).rawEvent?.captainNominationOpen),
          sportEmoji: getSportEmoji(e.sportName),
          categoryName: e.categoryName ?? (e as any).category?.name ?? (e as any).playerCategory?.name ?? (e as any).categories?.[0]?.name ?? undefined,
          gender: e.gender ?? (e as any).genderCategory ?? (e as any).category?.gender ?? (e as any).playerCategory?.gender ?? (e as any).categories?.[0]?.gender ?? undefined,
          minAge: (() => {
            const raw = e.minAge ?? (e as any).category?.minAge ?? (e as any).playerCategory?.minAge ?? (e as any).categories?.[0]?.minAge;
            return raw != null && !isNaN(Number(raw)) ? Number(raw) : undefined;
          })(),
          maxAge: (() => {
            const raw = e.maxAge ?? (e as any).category?.maxAge ?? (e as any).playerCategory?.maxAge ?? (e as any).categories?.[0]?.maxAge;
            return raw != null && !isNaN(Number(raw)) ? Number(raw) : undefined;
          })(),
          categories: e.categories ?? undefined,
          allowedGenders: e.allowedGenders ?? undefined,
          formats: e.formats ?? (e.format ? (Array.isArray(e.format) ? e.format : [e.format]) : undefined),
          format: e.format ?? e.formats,
          rawEvent: e,
        };
      };

      // Grouped open tournaments (community metadata/sponsors are merged when the deferred pass resolves)
      let totalOpenNonDraftEvents = 0;
      let nonDraftOpenTournaments: any[] = [];
      if (openTournamentsData?.length) {
        // Exclude draft tournaments and draft events from open registrations
        nonDraftOpenTournaments = openTournamentsData
          .filter(t => !isDraftTournament(t))
          .map(t => ({
            ...t,
            events: (t.events || []).filter(e => !isDraftSportEvent(e)),
          }))
          .filter(t => (t.events || []).length > 0);

        totalOpenNonDraftEvents = nonDraftOpenTournaments.flatMap(t => t.events).length;
        const openEventCardCache = new Map<any, OpenRegistration>();
        const getOpenEventCard = (e: any) => {
          let card = openEventCardCache.get(e);
          if (!card) {
            card = mapEventCard(e);
            openEventCardCache.set(e, card);
          }
          return card;
        };

        setOpenTournaments(nonDraftOpenTournaments.map(t => ({
          ...t,
          mappedEvents: t.events.map(getOpenEventCard),
          sponsors: getSponsorsForTournament(t),
        })));
        setOpenRegs(nonDraftOpenTournaments.flatMap(t => t.events).map(getOpenEventCard));
        setExpandedTournaments(new Set(nonDraftOpenTournaments.map(t => t.id)));

        // Hero/sponsor showcase is rendered from the open tournament payload immediately.
        let initialSponsors: TournamentSponsor[] = [];
        let initialTourneyName = "";
        for (const t of nonDraftOpenTournaments) {
          const tSponsors = getSponsorsForTournament(t);
          if (tSponsors.length > 0) {
            initialSponsors = tSponsors;
            initialTourneyName = t.name;
            break;
          }
        }
        setSponsors(initialSponsors);
        setFeaturedTournamentName(initialTourneyName);
      } else {
        setOpenTournaments([]);
        setOpenRegs([]);
        setSponsors([]);
        setFeaturedTournamentName("");
      }

      const activeRegCount = fetchedMyRegs.filter(r =>
        isActiveRegistrationStatus(r.status) && !withdrawnSnapshot.has(Number(r.id))
      ).length;

      // Stats (server-computed counts) — set immediately before deferred background work
      setStats([
        { id: 1, value: statsData.yourRegistrations ?? activeRegCount, label: "Your Registrations", badge: "Live Updates", badgeType: "orange", color: "#f97316", icon: Trophy },
        { id: 2, value: statsData.liveEvents, label: "Live Events", badge: statsData.liveEvents > 0 ? "● Running" : "None live", badgeType: "green", color: "#10b981", icon: Zap },
        { id: 3, value: statsData.openRegistrations ?? totalOpenNonDraftEvents, label: "Open Registrations", badge: "Join now", badgeType: "blue", color: "#3b82f6", icon: CalendarDays },
        { id: 4, value: statsData.upcomingTournaments, label: "Upcoming Tournaments", badge: "Register", badgeType: "purple", color: "#8b5cf6", icon: Trophy },
      ] as any);

      // Helper closed event mapping function (also uses the pre-computed registration metadata)
      const mapClosedEventCard = (e: any): OpenRegistration => {
        const isLocallyWithdrawn = withdrawnSnapshot.has(Number(e.id)) || (e.myRegistrationId && withdrawnSnapshot.has(Number(e.myRegistrationId)));
        const isBackendInactive = e.myRegistrationStatus && !isActiveRegistrationStatus(e.myRegistrationStatus);
        const matchingReg = regMeta.find(m =>
          isEventMatch(m.r, e) &&
          m.isSelf &&
          !m.isWithdrawn
        )?.r;
        const isWithdrawnInMyRegs = regMeta.some(m =>
          isEventMatch(m.r, e) &&
          !m.isActive &&
          m.isSelf
        );
        const isForFamilyInMyRegs = regMeta.some(m =>
          isEventMatch(m.r, e) &&
          !m.isSelf
        );

        const matchingRegByBackendId = e.myRegistrationId ? regMetaById.get(Number(e.myRegistrationId))?.r : undefined;
        const isBackendIdValidForEvent = !matchingRegByBackendId || isEventMatch(matchingRegByBackendId, e);

        const hasActiveBackendReg = Boolean(e.myRegistrationId && isBackendIdValidForEvent && !isBackendInactive && !isWithdrawnInMyRegs && !isLocallyWithdrawn && !isForFamilyInMyRegs);
        const rawRegId = hasActiveBackendReg ? e.myRegistrationId : (matchingReg && !isLocallyWithdrawn ? matchingReg.id : undefined);
        const rawRegStatus = hasActiveBackendReg ? (e.myRegistrationStatus || "CONFIRMED") : (matchingReg?.status ?? undefined);
        const activeRegId = (rawRegId && isActiveRegistrationStatus(rawRegStatus) && !isLocallyWithdrawn) ? rawRegId : undefined;

        const regCount = (e as any).registeredCount ?? (e as any).registrationCount ?? (e as any).registeredParticipants ?? 0;
        return {
          id: e.id,
          uuid: e.uuid ?? undefined,
          name: e.name,
          date: fmtRange(e.eventDateStart, e.eventDateEnd),
          category: [e.sportName, e.venueName].filter(Boolean).join(" · ") || (e.sportName ?? "Sport"),
          spots: e.maxParticipants ? `${regCount}/${e.maxParticipants} spots` : "",
          progress: 100,
          progressColor: activeRegId ? "#10b981" : "#ef4444",
          dotColor: activeRegId ? "#10b981" : "#ef4444",
          action: activeRegId ? ("Registered" as const) : ("View" as const),
          registrationId: activeRegId,
          sportEmoji: getSportEmoji(e.sportName),
          categoryName: e.categoryName ?? (e as any).category?.name ?? (e as any).playerCategory?.name ?? (e as any).categories?.[0]?.name ?? undefined,
          status: e.registrationStatus ?? "REGISTRATION_CLOSED",
          auctionStatus: e.auctionStatus ?? "DRAFT",
          isTeamSport: Boolean(e.teamSport || isTeamSport(e.sportName || e.name || "") || (e as any).matchType === "TEAM" || (e as any).eventType === "TEAM"),
          captainNominationOpen: Boolean(e.captainNominationOpen ?? (e as any).rawEvent?.captainNominationOpen),
          formats: e.formats ?? (e.format ? (Array.isArray(e.format) ? e.format : [e.format]) : undefined),
          format: e.format ?? e.formats,
          rawEvent: e,
        };
      };

      // Deferred background pass runs when the main thread is idle so the dashboard paints first.
      scheduleIdleTask(() => {
        void (async () => {
        if (fetchSeqRef.current !== currentFetchId) return;

        const [closedDataRaw, notificationsDataRaw] = await Promise.all([
          sportsDashboardService.getClosedTournaments().catch(() => [] as any[]),
          sportsDashboardService.getNotifications().catch(() => [] as any[]),
        ]);
        if (fetchSeqRef.current !== currentFetchId) return;

        const closedTournamentsData: any[] = Array.isArray(closedDataRaw) ? closedDataRaw : [];
        const notificationsData: any[] = Array.isArray(notificationsDataRaw) ? notificationsDataRaw : [];

        // Database notifications
        setNotifications(notificationsData.map(n => ({
          id: n.id,
          icon: n.icon || "🔔",
          iconBg: n.priority === "HIGH" ? "rgba(239,68,68,0.15)" : "rgba(99,102,241,0.15)",
          iconColor: n.priority === "HIGH" ? "#ef4444" : "#6366f1",
          text: n.title,
          bold: n.body || "",
          textAfter: "",
          time: n.createdAt ? format(new Date(n.createdAt), "MMM d, h:mm a") : "Recent"
        })));

        // Grouped closed tournaments
        const closedEventCardCache = new Map<any, OpenRegistration>();
        const getClosedEventCard = (e: any) => {
          let card = closedEventCardCache.get(e);
          if (!card) {
            card = mapClosedEventCard(e);
            closedEventCardCache.set(e, card);
          }
          return card;
        };

        if (closedTournamentsData.length) {
          setClosedTournaments(closedTournamentsData.map(t => ({
            ...t,
            mappedEvents: (t.events || []).map(getClosedEventCard),
            sponsors: getSponsorsForTournament(t),
          })));
          setExpandedClosedTournaments(new Set(closedTournamentsData.map(t => t.id)));
        } else {
          setClosedTournaments([]);
        }
        setClosedRegs(closedTournamentsData.flatMap(t => (t.events || []).map(getClosedEventCard)));

        const hasAnyOpenOrClosedEvents =
          totalOpenNonDraftEvents > 0 || closedTournamentsData.some(t => (t.events || []).length > 0);
        const shouldFetchCaptainRegistration =
          regMeta.some(m => isItemTeamSport(m.r)) ||
          (canAccessAdminSports && (
            nonDraftOpenTournaments.some(t => (t.events || []).some((e: any) => isItemTeamSport(e))) ||
            closedTournamentsData.some(t => (t.events || []).some((e: any) => isItemTeamSport(e)))
          ));

        const [partnerInvitesData, fetchedCaptainRegs] = await Promise.all([
          hasAnyOpenOrClosedEvents
            ? sportsService.getPartnerInvitations("PENDING").catch(() => [] as any[])
            : Promise.resolve([] as any[]),
          shouldFetchCaptainRegistration
            ? auctionService.getCaptainRegistration().catch(() => [] as any[])
            : Promise.resolve([] as any[]),
        ]);
        if (fetchSeqRef.current !== currentFetchId) return;

        setPendingPartnerInvites(Array.isArray(partnerInvitesData) ? partnerInvitesData : []);
        setCaptainRegistration(Array.isArray(fetchedCaptainRegs) ? fetchedCaptainRegs : []);

        // Determine active tournament sponsors for the Hero banner & showcase from already-loaded cards.
        let activeSponsors: TournamentSponsor[] = [];
        let activeTourneyName = "";

        for (const t of nonDraftOpenTournaments) {
          const tSponsors = getSponsorsForTournament(t);
          if (tSponsors.length > 0) {
            activeSponsors = tSponsors;
            activeTourneyName = t.name;
            break;
          }
        }
        if (activeSponsors.length === 0) {
          for (const t of closedTournamentsData) {
            const tSponsors = getSponsorsForTournament(t);
            if (tSponsors.length > 0) {
              activeSponsors = tSponsors;
              activeTourneyName = t.name;
              break;
            }
          }
        }

        setSponsors(activeSponsors);
        setFeaturedTournamentName(activeTourneyName);

        // Hydrate scheduled matches only for configs tied to events this user/family actually registered for
        // (or captaincy appointments). This avoids the previous N+1 fan-out across every tournament config.
        const relevantEventIds = new Set<string>();
        for (const r of fetchedMyRegs) {
          const rawEventId = (r as any).eventId ?? (r as any).event?.id;
          if (rawEventId != null && String(rawEventId).trim()) {
            relevantEventIds.add(String(rawEventId).trim());
          }
        }
        for (const cap of (Array.isArray(fetchedCaptainRegs) ? fetchedCaptainRegs : [])) {
          if (cap?.eventId != null) {
            relevantEventIds.add(String(cap.eventId).trim());
          }
        }

        if (relevantEventIds.size === 0) {
          setLiveEvents([]);
          setNextMatch(null);
          return;
        }

        const configsData = await tournamentService.getConfigs();
        if (fetchSeqRef.current !== currentFetchId) return;

        const relevantConfigs = (configsData || []).filter(cfg =>
          relevantEventIds.has(String(cfg.eventId)) &&
          (canAccessAdminSports || cfg.status !== "DRAFT")
        );
        if (relevantConfigs.length === 0) {
          setLiveEvents([]);
          setNextMatch(null);
          return;
        }

        const scheduledMatchesRaw: { config: ConfigInfo; match: any }[] = [];
        const matchResults = await Promise.allSettled(
          relevantConfigs.map(cfg =>
            tournamentService.getMatchesByConfigId(cfg.id).then(matches => ({ cfg, matches }))
          )
        );
        if (fetchSeqRef.current !== currentFetchId) return;
        matchResults.forEach(res => {
          if (res.status === "fulfilled" && Array.isArray(res.value?.matches)) {
            const propagatedMatches = propagateByeAdvancements(res.value.matches);
            propagatedMatches.forEach((m: any) => {
              if (m && !isByeMatch(m)) {
                if (!canAccessAdminSports && m.status === "DRAFT") return;
                scheduledMatchesRaw.push({ config: res.value.cfg, match: m });
              }
            });
          }
        });

        // Map scheduled matches belonging to the logged-in user or family members
        const norm = (str?: string | null) => (str || "").trim().toLowerCase();
        const currentUserName = norm(user?.fullName);
        const currentUserIdStr = user?.userId ? String(user.userId) : null;

        const userScheduledMatches: any[] = [];
        const matchedConfigEventIds = new Set<number>();
        const captainRegs = Array.isArray(fetchedCaptainRegs) ? fetchedCaptainRegs : [];

        for (const { config, match: m } of scheduledMatchesRaw) {
          const rawTeamA = m.teamAName || m.homeName || m.teamA?.name || "";
          const rawTeamB = m.teamBName || m.awayName || m.teamB?.name || "";
          const teamA = norm(rawTeamA);
          const teamB = norm(rawTeamB);
          const teamAId = m.teamAId != null ? String(m.teamAId) : (m.homeId != null ? String(m.homeId) : (m.teamA?.id != null ? String(m.teamA.id) : null));
          const teamBId = m.teamBId != null ? String(m.teamBId) : (m.awayId != null ? String(m.awayId) : (m.teamB?.id != null ? String(m.teamB.id) : null));

          const playersListA: string[] = (
            Array.isArray(m.teamA?.players) ? m.teamA.players.map((p: any) => norm(p?.name || p?.playerName || p)) :
            Array.isArray(m.teamAPlayers) ? m.teamAPlayers.map((p: any) => norm(p?.name || p)) : []
          );
          const playersListB: string[] = (
            Array.isArray(m.teamB?.players) ? m.teamB.players.map((p: any) => norm(p?.name || p?.playerName || p)) :
            Array.isArray(m.teamBPlayers) ? m.teamBPlayers.map((p: any) => norm(p?.name || p)) : []
          );
          const hasNameInA = (n: string) => Boolean(n && (teamA.includes(n) || playersListA.some(p => p.includes(n))));
          const hasNameInB = (n: string) => Boolean(n && (teamB.includes(n) || playersListB.some(p => p.includes(n))));

          let matchedMember: FamilyMember | null = null;
          let matchedReg: any = null;
          let isSelfMatch = false;

          // 1. Direct check if it's the primary user
          if (currentUserName && (hasNameInA(currentUserName) || hasNameInB(currentUserName))) {
            isSelfMatch = true;
          }

          // 2. Check genuine family members by name (strictly activeFamilyMembersOnly, excluding self/head)
          if (!isSelfMatch) {
            for (const fm of familyMembersOnlySnapshot) {
              const fmName = norm(fm.name);
              if (fmName && (hasNameInA(fmName) || hasNameInB(fmName))) {
                matchedMember = fm;
                break;
              }
            }
          }

          // 3. Check registrations in fetchedMyRegs
          if (!isSelfMatch && !matchedMember) {
            for (const r of fetchedMyRegs) {
              const isSelfReg = Boolean(
                currentUserName &&
                (norm(r.playerName) === currentUserName ||
                  (!r.familyMemberId && isSelfRelationOrMember(r.relation, null, r.playerName, user?.fullName)))
              );
              const familyMemberMatch = !isSelfReg
                ? familyMembersOnlySnapshot.find(f =>
                    (r.familyMemberId != null && String(f.id) === String(r.familyMemberId)) ||
                    (r.playerName && norm(f.name) === norm(r.playerName))
                  )
                : null;

              // If r belongs to someone else (e.g. an external resident registered for others), skip it
              if (!isSelfReg && !familyMemberMatch) {
                continue;
              }

              const rName = norm(r.playerName);
              const rTeam = norm((r as any).teamName || (r as any).proposedTeamName);
              const isRegMatch =
                (rName && (hasNameInA(rName) || hasNameInB(rName))) ||
                (rTeam && (teamA === rTeam || teamB === rTeam));

              if (isRegMatch) {
                matchedReg = r;
                if (isSelfReg) {
                  isSelfMatch = true;
                  matchedMember = null;
                } else if (familyMemberMatch) {
                  matchedMember = familyMemberMatch;
                  isSelfMatch = false;
                }
                break;
              }
            }
          }

          // 4. Check captain teams if still not matched
          if (!isSelfMatch && !matchedMember && captainRegs.length > 0) {
            for (const cap of captainRegs) {
              const capTeam = norm(cap.teamName);
              if (capTeam && (teamA === capTeam || teamB === capTeam)) {
                isSelfMatch = true;
                break;
              }
            }
          }

          if (matchedMember || isSelfMatch) {
            const isSelf = isSelfMatch;
            const regPlayerName: string = isSelf
              ? (user?.fullName || "You")
              : matchedMember!.name;
            const regRelation: string = isSelf
              ? "SELF"
              : (matchedMember!.relation || (matchedMember as any).relationship || "FAMILY");
            const regFamId = isSelf ? "self" : matchedMember!.id;

            let registrantBadge: string | undefined;
            // Strictly omit badge for the logged-in user / Self
            if (!isSelf && regPlayerName && !isSelfRelationOrMember(regRelation, regFamId, regPlayerName, user?.fullName)) {
              if (regRelation && !isSelfRelationOrMember(regRelation)) {
                registrantBadge = `👥 ${regPlayerName} (${regRelation})`;
              } else {
                registrantBadge = `👤 ${regPlayerName}`;
              }
            }

            const myIdStr = norm(matchedMember?.name || (isSelf ? user?.fullName : "") || (matchedReg as any)?.teamName);
            const isTeamASide = (myIdStr && hasNameInA(myIdStr)) || ((matchedReg as any)?.teamName && teamA === norm((matchedReg as any).teamName));
            const userSideName = isTeamASide ? (rawTeamA || "You") : (rawTeamB || "You");
            const opponentSideName = isTeamASide ? (rawTeamB || "TBD") : (rawTeamA || "TBD");

            const roundStr = m.roundName || m.round;
            const roundPrefix = roundStr ? `${roundStr.replace(/_/g, " ")}: ` : "";
            const matchTitle = `${roundPrefix}${userSideName} vs ${opponentSideName}`;

            let exactMatchDate: Date | undefined;
            let hasExplicitMatchTime = false;
            if (m.scheduledAt) {
              try {
                const parsed = new Date(m.scheduledAt);
                if (!isNaN(parsed.getTime())) {
                  exactMatchDate = parsed;
                  hasExplicitMatchTime = isExplicitTime(m.matchTime, m.scheduledAt);
                }
              } catch {}
            } else if (m.matchDate) {
              try {
                hasExplicitMatchTime = isExplicitTime(m.matchTime);
                const timeStr = hasExplicitMatchTime && m.matchTime
                  ? (m.matchTime.length === 5 ? `${m.matchTime}:00` : m.matchTime)
                  : "00:00:00";
                const parsed = new Date(`${m.matchDate}T${timeStr}`);
                if (!isNaN(parsed.getTime())) exactMatchDate = parsed;
              } catch {}
            }

            const isMatchLive = m.status === "LIVE" || m.status === "IN_PROGRESS";
            const isMatchCompleted = m.status === "COMPLETED";
            const statusVal = isMatchLive ? "LIVE" : isMatchCompleted ? "COMPLETED" : "UPCOMING";
            const statusTextVal = isMatchLive ? "LIVE NOW"
              : isMatchCompleted ? (m.scoreTeamA && m.scoreTeamB ? `${m.scoreTeamA} - ${m.scoreTeamB}` : "Completed")
              : exactMatchDate
                ? (hasExplicitMatchTime ? format(exactMatchDate, "MMM d, h:mm a") : format(exactMatchDate, "MMM d"))
                : "Scheduled";
            const statusSubVal = isMatchLive ? "In Progress"
              : isMatchCompleted ? "Finished"
              : m.courtName || (roundStr ? roundStr.replace(/_/g, " ") : "Fixture Scheduled ✓");

            const eventIdNum = config.eventId || m.eventId;
            if (eventIdNum) {
              matchedConfigEventIds.add(Number(eventIdNum));
            }

            userScheduledMatches.push({
              id: m.id ? -Math.abs(Number(m.id)) : -Math.abs(Number(m.matchId || Math.floor(Math.random() * 100000))),
              matchId: m.id || m.matchId,
              eventId: eventIdNum,
              name: matchTitle,
              subtitle: `${config.tournamentName || "Tournament"}${config.eventName ? ` · ${config.eventName}` : ""}${roundStr ? ` · ${roundStr.replace(/_/g, " ")}` : ""}`,
              tournamentName: config.tournamentName || "Tournament",
              eventName: config.eventName,
              roundName: roundStr ? roundStr.replace(/_/g, " ") : undefined,
              matchNumber: m.matchNumber,
              teamAName: rawTeamA,
              teamBName: rawTeamB,
              userSideName,
              opponentSideName,
              venue: [m.venueName, m.courtName].filter(Boolean).join(" · ") || (config as any).venueName || "Venue TBD",
              venueName: m.venueName || (config as any).venueName || "Community Sports Arena",
              courtName: m.courtName,
              category: config.eventName || (roundStr ? roundStr.replace(/_/g, " ") : "Match"),
              registrantBadge,
              playerName: regPlayerName,
              relation: regRelation,
              familyMemberId: regFamId,
              status: statusVal as any,
              statusText: statusTextVal,
              statusSub: statusSubVal,
              scoreTeamA: m.scoreTeamA,
              scoreTeamB: m.scoreTeamB,
              dotColor: isMatchLive ? "#10b981" : "#f97316",
              timeColor: isMatchLive ? "#10b981" : "#f97316",
              targetDate: exactMatchDate,
              isScheduledMatch: true,
              matchData: m,
              config,
            });
          }
        }

        // ONLY show scheduled matches when matches got scheduled (do not show generic registered events)
        const finalEventsList: any[] = [...userScheduledMatches];

        // Sort with LIVE first, then closest upcoming targetDate
        finalEventsList.sort((a, b) => {
          if (a.status === "LIVE" && b.status !== "LIVE") return -1;
          if (b.status === "LIVE" && a.status !== "LIVE") return 1;
          const timeA = a.targetDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
          const timeB = b.targetDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
          return timeA - timeB;
        });

        if (fetchSeqRef.current !== currentFetchId) return;
        setLiveEvents(finalEventsList);

        // Next match (prioritizes concrete scheduled fixtures over generic registration events)
        const upcoming = finalEventsList
          .filter(e => e.targetDate && e.targetDate.getTime() > new Date().getTime() && e.status !== "COMPLETED")
          .sort((a, b) => (a.targetDate?.getTime() ?? 0) - (b.targetDate?.getTime() ?? 0))[0];

        if (upcoming && upcoming.targetDate) {
          setNextMatch({
            title: upcoming.name,
            subtitle: upcoming.subtitle ? `${upcoming.subtitle} · ${upcoming.venue}` : `${upcoming.venue} · ${upcoming.category}`,
            targetDate: upcoming.targetDate
          });
        } else {
          setNextMatch(null);
        }
        })().catch(() => {});
      });

    } catch {
      setError("Could not load live events.");
    } finally {
      if (fetchSeqRef.current === currentFetchId) {
        setLoading(false);
      }
    }
  }, [user?.userId]);

  const handleSavePartner = async () => {
    if (!partnerModalState.registration) return;
    const regId = partnerModalState.registration.id;
    setPartnerModalState(prev => ({ ...prev, saving: true }));
    try {
      const partnerUserId = partnerModalState.selectedPartner?.userId || null;
      const partnerFamilyMemberId = partnerModalState.selectedPartner?.familyMemberId
        ? Number(partnerModalState.selectedPartner.familyMemberId)
        : null;
      await sportsService.nominatePartner(regId, partnerUserId, partnerFamilyMemberId);
      toast.success(
        partnerUserId || partnerFamilyMemberId
          ? `Partner invitation sent to ${partnerModalState.selectedPartner?.name || "partner"}!`
          : "Registered in Open Pairing Pool. You'll be matched with a partner soon."
      );
      await fetchData();
      setPartnerModalState({ open: false, registration: null, selectedPartner: null, saving: false });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to update partner");
      setPartnerModalState(prev => ({ ...prev, saving: false }));
    }
  };

  const fetchCaptainRegs = useCallback(async (eventId: number, eventObj?: OpenRegistration | null) => {
    setLoadingCaptains(true);
    try {
      const regs = await sportsService.getEventRegistrations(eventId);
      const targetEvent = eventObj || selectedCaptainEvent || adminTeamEvents.find(e => e.id === eventId) || null;
      const confirmed = regs.filter(r => r.status === "CONFIRMED");
      const hasAnyDifferentiatingMetadata = confirmed.some(r => {
        const s = (r as any).sportName || r.event?.sport?.name || (r as any).eventName || r.event?.name;
        return Boolean(s);
      });
      let matched = confirmed.filter(r => isRegForSportEvent(r, targetEvent, eventId));
      if (matched.length === 0 && !hasAnyDifferentiatingMetadata) {
        matched = confirmed;
      }
      setCaptainRegs(matched);
    } catch {
      toast.error("Failed to fetch registrations for captaincy");
    } finally {
      setLoadingCaptains(false);
    }
  }, [selectedCaptainEvent, adminTeamEvents]);

  useEffect(() => {
    if (selectedCaptainEventId) {
      fetchCaptainRegs(selectedCaptainEventId, selectedCaptainEvent);
    }
  }, [selectedCaptainEventId, selectedCaptainEvent, fetchCaptainRegs]);

  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    let registrationRefreshPending = false;
    let notificationRefreshPending = false;
    let disposed = false;

    const refreshNotifications = async () => {
      try {
        const [notificationsData, partnerInvitesData] = await Promise.all([
          sportsDashboardService.getNotifications(),
          sportsService.getPartnerInvitations("PENDING").catch(() => [] as any[]),
        ]);
        if (disposed) return;
        setPendingPartnerInvites(Array.isArray(partnerInvitesData) ? partnerInvitesData : []);
        setNotifications(notificationsData.map(n => ({
          id: n.id,
          icon: n.icon || "🔔",
          iconBg: n.priority === "HIGH" ? "rgba(239,68,68,0.15)" : "rgba(99,102,241,0.15)",
          iconColor: n.priority === "HIGH" ? "#ef4444" : "#6366f1",
          text: n.title,
          bold: n.body || "",
          textAfter: "",
          time: n.createdAt ? format(new Date(n.createdAt), "MMM d, h:mm a") : "Recent"
        })));
      } catch {}
    };

    const scheduleRefresh = () => {
      if (refreshTimer || disposed) return;
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        if (disposed) return;
        if (registrationRefreshPending) {
          // fetchData also refreshes notifications + partner invites, so clear both flags.
          registrationRefreshPending = false;
          notificationRefreshPending = false;
          fetchData();
        } else if (notificationRefreshPending) {
          notificationRefreshPending = false;
          void refreshNotifications();
        }
      }, 0);
    };

    const handleRegUpdate = () => {
      // Coalesce bursts of update events (e.g. a mutation that dispatches both
      // registration and notification events, in either order) into one refresh.
      registrationRefreshPending = true;
      scheduleRefresh();
    };
    const handleNotifUpdate = () => {
      notificationRefreshPending = true;
      scheduleRefresh();
    };

    fetchData();
    window.addEventListener("mana_registrations_updated", handleRegUpdate);
    window.addEventListener("mana_notifications_updated", handleNotifUpdate);
    return () => {
      disposed = true;
      // Invalidate any in-flight initial/deferred loads so they stop issuing requests after unmount.
      fetchSeqRef.current += 1;
      if (refreshTimer) clearTimeout(refreshTimer);
      window.removeEventListener("mana_registrations_updated", handleRegUpdate);
      window.removeEventListener("mana_notifications_updated", handleNotifUpdate);
    };
  }, [fetchData]);

  const handleNominateSubmit = async () => {
    if ((isAdminNomination && !selectedRegForNomination) || (!isAdminNomination && !nominatingRegId)) {
      toast.error("Required data missing");
      return;
    }
    if (!nominateTeamName.trim()) {
      toast.error("Please enter a team name");
      return;
    }

    setIsSubmittingNomination(true);
    try {
      const regId = isAdminNomination ? selectedRegForNomination : nominatingRegId;
      if (!regId) return;

      const foundReg = myRegistrations.find(r => r.id === regId) || captainRegs.find(r => r.id === regId);
      const eventId = isAdminNomination ? selectedCaptainEventId : (foundReg?.eventId || foundReg?.event?.id || selectedCaptainEventId);
      if (!eventId) {
        toast.error("Event not found");
        return;
      }

      const assignedName = nominateTeamName.trim();

      if (isAdminNomination && selectedRegForNomination) {
        // Step 1: Nominate player registration with the assigned team name
        await sportsService.nominateCaptain(selectedRegForNomination, true, assignedName);
        // Step 2: Confirm captain appointment
        await sportsService.confirmCaptain(selectedRegForNomination, true);
        toast.success(`Captain appointed for team "${assignedName}"!`);
      } else {
        // Player self or member nomination flow
        if (nominatingRegId) {
          await sportsService.nominateCaptain(nominatingRegId, true, assignedName);
        }
        try {
          await auctionService.nominateCaptain(eventId, true, assignedName);
        } catch (auctionErr) {
          console.warn("Auction team nominate sync note:", auctionErr);
        }
        toast.success(`Captain nomination submitted for team "${assignedName}"!`);
      }

      setIsNominateModalOpen(false);
      setNominateTeamName("");
      setNominatingRegId(null);
      setSelectedRegForNomination(null);
      setSelectedCaptainEvent(null);
      setCaptainSearchQuery("");
      setIsCaptainDropdownOpen(false);
      setIsAdminNomination(false);
      window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Failed to appoint captain";
      toast.error(errMsg);
    } finally {
      setIsSubmittingNomination(false);
    }
  };

  const handleCloseNominateModal = () => {
    setIsNominateModalOpen(false);
    setIsAdminNomination(false);
    setSelectedCaptainEvent(null);
    setSelectedRegForNomination(null);
    setNominateTeamName("");
    setCaptainSearchQuery("");
    setIsCaptainDropdownOpen(false);
    setNominatingRegId(null);
  };

  const handleAcceptPartnerInvite = async (registrationId: number) => {
    setRespondingInviteId(registrationId);
    try {
      await sportsService.respondToPartnerInvitation(registrationId, true);
      toast.success("Partner invitation accepted!");
      window.dispatchEvent(new CustomEvent("mana_notifications_updated"));
      window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to accept partner invitation");
    } finally {
      setRespondingInviteId(null);
    }
  };

  const handleDeclinePartnerInvite = async (registrationId: number) => {
    const entered = window.prompt("Optional reason for declining partner invitation:");
    if (entered === null) return;
    const reason = entered.trim() || undefined;
    setRespondingInviteId(registrationId);
    try {
      await sportsService.respondToPartnerInvitation(registrationId, false, reason);
      toast.success("Partner invitation declined");
      window.dispatchEvent(new CustomEvent("mana_notifications_updated"));
      window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to decline partner invitation");
    } finally {
      setRespondingInviteId(null);
    }
  };


  const badgeMap = {
    orange: { bg: "rgba(249,115,22,0.15)", text: "#f97316" },
    green: { bg: "rgba(16,185,129,0.15)", text: "#10b981" },
    blue: { bg: "rgba(59,130,246,0.15)", text: "#3b82f6" },
    purple: { bg: "rgba(139,92,246,0.15)", text: "#8b5cf6" },
  };

  const renderTournamentCard = (t: DashboardTournamentWithEvents, tIdx: number, isClosed: boolean = false) => {
    const isExpanded = isClosed
      ? expandedClosedTournaments.has(t.id)
      : expandedTournaments.has(t.id);

    const toggleExpanded = () => {
      if (isClosed) {
        setExpandedClosedTournaments(prev => {
          const next = new Set(prev);
          if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
          return next;
        });
      } else {
        setExpandedTournaments(prev => {
          const next = new Set(prev);
          if (next.has(t.id)) next.delete(t.id); else next.add(t.id);
          return next;
        });
      }
    };

    const totalCount = isClosed ? t.mappedEvents.length : t.mappedEvents.filter(ev => !isDraftSportEvent(ev)).length;
    const deadlineDays = t.eventDateStart ? differenceInDays(new Date(t.eventDateStart), new Date()) : null;
    const viewMode = tournamentViewMode[t.id] || "grid";

    const selectedMemberId = selectedMemberByTournament[t.id] ?? (t.id ? selectedMemberByTournament[String(t.id)] : undefined) ?? "self";
    const memberProfileStatus = getMemberProfileStatus(selectedMemberId);
    const isSelf = !selectedMemberId || selectedMemberId === "self" || isSelfRelationOrMember(undefined, selectedMemberId);
    const stored = getStoredUser();
    const targetMember = isSelf
      ? {
          age: calculateAge(user?.dateOfBirth || (user as any)?.dob || stored?.dateOfBirth || (stored as any)?.dob) || (user as any)?.age || (stored as any)?.age || 0,
          gender: user?.gender || stored?.gender || "",
        }
      : (() => {
          const fm = familyMembers.find(m => String(m.id) === String(selectedMemberId));
          const computedAge = calculateAge(fm?.dob || (fm as any)?.dateOfBirth);
          const inferredGen = inferGender(fm, user?.gender || stored?.gender);
          return {
            age: (computedAge !== null && computedAge > 0 ? computedAge : Number(fm?.age)) || 0,
            gender: fm?.gender || inferredGen || "",
          };
        })();

    const getMemberRegsForEvent = (ev: OpenRegistration) => {
      const fromMyRegs = myRegistrations.filter(r =>
        isEventMatch(r, ev) &&
        isRegistrationForMember(r, selectedMemberId) &&
        isActiveRegistrationStatus(r.status) &&
        !withdrawnRegistrationIds.has(Number(r.id))
      );
      if (fromMyRegs.length > 0) return fromMyRegs;

      // If this member has an inactive (WITHDRAWN/CANCELLED/REJECTED) registration in myRegistrations,
      // they are definitely NOT registered!
      const hasInactiveForMember = myRegistrations.some(r =>
        isEventMatch(r, ev) &&
        isRegistrationForMember(r, selectedMemberId) &&
        !isActiveRegistrationStatus(r.status)
      );
      if (hasInactiveForMember) return [];

      // If this event or registration ID was marked withdrawn in this session:
      if (ev.registrationId && withdrawnRegistrationIds.has(Number(ev.registrationId))) return [];
      if ((ev as any).myRegistrationId && withdrawnRegistrationIds.has(Number((ev as any).myRegistrationId))) return [];

      // If backend event object reports withdrawn/cancelled status:
      const evStatus = (ev as any).myRegistrationStatus;
      if (evStatus && !isActiveRegistrationStatus(evStatus)) return [];

      // Direct check on event card's own registrationId / myRegistrationId
      const rawId = ev.registrationId || (ev as any).myRegistrationId;
      if (rawId && !withdrawnRegistrationIds.has(Number(rawId))) {
        const isWithdrawnInMyRegs = myRegistrations.some(r => Number(r.id) === Number(rawId) && !isActiveRegistrationStatus(r.status));
        if (!isWithdrawnInMyRegs) {
          const matchingRegById = myRegistrations.find(r => Number(r.id) === Number(rawId));
          if (matchingRegById) {
            // Must strictly match event and format, and be for the selected member!
            if (
              isEventMatch(matchingRegById, ev) &&
              isRegistrationForMember(matchingRegById, selectedMemberId) &&
              isActiveRegistrationStatus(matchingRegById.status)
            ) {
              return [matchingRegById];
            }
          } else {
            // rawId was populated directly from backend event DTO for the primary user
            const isTargetMember = isSelf || !selectedMemberId || selectedMemberId === "self";
            const evStatus = (ev as any).myRegistrationStatus || "CONFIRMED";
            if (isTargetMember && isActiveRegistrationStatus(evStatus)) {
              const isEvTeam = Boolean(ev.isTeamSport || isTeamSport(ev.category || ev.name || ""));
              const evFormats = isEvTeam ? ["TEAM"] : getEventFormats(ev as any);
              const defaultFmt = evFormats[0] || (isEvTeam ? "TEAM" : "SINGLES");
              return [{
                id: rawId,
                eventId: ev.id,
                status: evStatus,
                matchType: (ev as any).matchType || defaultFmt,
                playerName: user?.fullName || "Self",
                relation: "SELF",
              }];
            }
          }
        }
      }

      return [];
    };
    const isMemberRegisteredForEvent = (ev: OpenRegistration) => {
      return getMemberRegsForEvent(ev).length > 0;
    };
    const getMemberRegForEvent = (ev: OpenRegistration) => {
      return getMemberRegsForEvent(ev)[0];
    };
    const getMemberRegisteredFormats = (ev: OpenRegistration) => {
      const isEvTeam = Boolean(ev.isTeamSport || isTeamSport(ev.category || ev.name || ""));
      if (isEvTeam) return ["TEAM"];
      const evFormats = getEventFormats(ev as any);
      const regs = getMemberRegsForEvent(ev);
      if (regs.length === 0) return [];

      // If event only offers 1 format (e.g. DOUBLES), any registration for this event is for that format
      if (evFormats.length <= 1) {
        const singleFmt = evFormats[0] || (isEvTeam ? "TEAM" : "SINGLES");
        return [singleFmt.toUpperCase()];
      }

      const registered = regs.map(r => {
        const rawFmt = (typeof r.matchType === "string" ? r.matchType : Array.isArray(r.matchType) ? r.matchType.join(" ") : String(r.matchType || (r as any).format || "")).toUpperCase().trim();
        if (rawFmt && evFormats.map(f => f.toUpperCase()).includes(rawFmt)) {
          return rawFmt;
        }
        if (((r as any).partnerUserId || (r as any).partnerFamilyMemberId) && evFormats.some(f => f.toUpperCase().includes("DOUBLES"))) {
          return (evFormats.find(f => f.toUpperCase() === "DOUBLES") || evFormats.find(f => f.toUpperCase().includes("DOUBLES"))!).toUpperCase();
        }
        return (evFormats[0] || "SINGLES").toUpperCase();
      });
      return Array.from(new Set(registered));
    };
    const getUnregisteredFormats = (ev: OpenRegistration) => {
      const isEvTeam = Boolean(ev.isTeamSport || isTeamSport(ev.category || ev.name || ""));
      if (isEvTeam) {
        return isMemberRegisteredForEvent(ev) ? [] : ["TEAM"];
      }
      const allFormats = getEventFormats(ev as any);
      if (allFormats.length <= 1) {
        return isMemberRegisteredForEvent(ev) ? [] : (allFormats.length === 1 ? allFormats : ["SINGLES"]);
      }
      const regFormats = getMemberRegisteredFormats(ev);
      return allFormats.filter(f => !regFormats.some(rf => rf.toUpperCase() === f.toUpperCase()));
    };
    const isFullyRegisteredForEvent = (ev: OpenRegistration) => {
      const isEvTeam = Boolean(ev.isTeamSport || isTeamSport(ev.category || ev.name || ""));
      if (isEvTeam) return isMemberRegisteredForEvent(ev);
      const allFormats = getEventFormats(ev as any);
      if (allFormats.length <= 1) return isMemberRegisteredForEvent(ev);
      return getUnregisteredFormats(ev).length === 0;
    };

    const isSelfTarget = !selectedMemberId || selectedMemberId === "self" || isSelfRelationOrMember(undefined, selectedMemberId);

    const getPendingPartnerInviteForEvent = (ev: OpenRegistration) => {
      return pendingPartnerInvites.find(inv => {
        const evMatch = isEventMatch(inv, ev);
        if (!evMatch) return false;
        const pStatus = String(inv.partnerConfirmationStatus || inv.partnerStatus || "").toUpperCase().trim();
        if (pStatus !== "PENDING") return false;

        if (isSelfTarget) {
          const partnerUid = inv.partnerUserId || (inv as any).partner?.id;
          return user?.userId != null && String(partnerUid) === String(user.userId);
        } else {
          const normId = (id: any) => String(id ?? "").replace(/^fam-/, "").trim();
          const targetId = normId(selectedMemberId);
          const partnerFamId = inv.partnerFamilyMemberId || (inv as any).partnerFamilyMember?.id;
          return partnerFamId != null && normId(partnerFamId) === targetId;
        }
      });
    };

    const handleUnregisterCategory = async (item: OpenRegistration, targetRegId?: number) => {
      const checkClosed = (st?: string | null) => {
        if (!st) return false;
        const s = String(st).toUpperCase().trim();
        return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
      };
      const isRegClosed = isClosed
        || checkClosed(item.status)
        || checkClosed((item.rawEvent as any)?.registrationStatus)
        || checkClosed((item.rawEvent as any)?.status)
        || checkClosed(t.registrationStatus)
        || checkClosed((t as any).status);

      const isNomOpen = Boolean(item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen);
      const isTeam = Boolean(item.isTeamSport || isTeamSport(item.category || item.name || "") || (item as any).matchType === "TEAM" || (item as any).eventType === "TEAM");
      const isWithdrawDisabled = isRegClosed || isClosed || (isTeam && !isNomOpen);

      if (isWithdrawDisabled && !isSportsAdminUser) {
        toast.error("Registration is closed for this event. Unregistering is not allowed.");
        return;
      }

      const allMemberRegs = getMemberRegsForEvent(item);
      const regs = targetRegId
        ? allMemberRegs.filter(r => Number(r.id) === targetRegId)
        : allMemberRegs;
      if (regs.length === 0) return;

      const displayName = item.categoryName || item.name;
      const isSelfMember = !selectedMemberId || selectedMemberId === "self" || isSelfRelationOrMember(undefined, selectedMemberId);
      const participantName = isSelfMember ? "yourself" : (familyMembers.find(m => String(m.id) === String(selectedMemberId))?.name || "this family member");

      const isAnyConfirmedPartner = regs.some(r => {
        const isPartner = Boolean(user?.userId && String(r?.partnerUserId || (r as any)?.partner?.id || "") === String(user.userId));
        const isPartnerFam = Boolean(selectedMemberId && selectedMemberId !== "self" && String(r?.partnerFamilyMemberId || (r as any)?.partnerFamilyMember?.id || "") === String(selectedMemberId));
        return isPartner || isPartnerFam;
      });

      const fmtList = regs.map(r => extractFormatStr(r.matchType || (r as any).format)).filter(Boolean).join(", ");
      const confirmMsg = isAnyConfirmedPartner
        ? `Are you sure you want to withdraw as doubles partner from ${displayName}${fmtList ? ` (${fmtList})` : ""}? The primary player will be notified.`
        : fmtList
        ? `Are you sure you want to unregister ${participantName} from ${displayName} (${fmtList})? You will lose your reserved spot.`
        : `Are you sure you want to unregister ${participantName} from ${displayName}? You will lose your reserved spot.`;

      if (!(await confirmAction("Unregister", confirmMsg))) return;

      const withdrawnIds = regs.map(r => Number(r.id)).filter(id => !isNaN(id) && id > 0);

      // 1. Mark IDs as locally withdrawn immediately
      setWithdrawnRegistrationIds(prev => {
        const next = new Set(prev);
        withdrawnIds.forEach(id => next.add(id));
        return next;
      });

      // 2. Optimistically update myRegistrations: mark status as WITHDRAWN
      setMyRegistrations(prev =>
        prev.map(r => withdrawnIds.includes(Number(r.id)) ? { ...r, status: "WITHDRAWN" } : r)
      );

      // 3. Optimistically update openTournaments & closedTournaments: only if all active registrations for this event are withdrawn
      const remainingActiveCount = allMemberRegs.filter(r => !withdrawnIds.includes(Number(r.id))).length;
      if (remainingActiveCount === 0) {
        const updateTourneyList = (prev: DashboardTournamentWithEvents[]) => prev.map(tourney => ({
          ...tourney,
          mappedEvents: tourney.mappedEvents.map(ev => {
            const isTarget = ev.id === item.id || isEventMatch(item, ev);
            if (isTarget) {
              return {
                ...ev,
                registrationId: undefined,
                action: "Register",
                progress: 0,
                progressColor: "#e2e8f0",
                rawEvent: {
                  ...ev.rawEvent,
                  myRegistrationId: null,
                  myRegistrationStatus: "WITHDRAWN",
                },
              };
            }
            return ev;
          })
        }));
        setOpenTournaments(updateTourneyList);
        setClosedTournaments(updateTourneyList);
      }

      // 4. Optimistically update stats count
      setStats(prev => Array.isArray(prev) ? prev.map(s => s.id === 1 ? { ...s, value: Math.max(0, Number(s.value || 0) - regs.length) } : s) : prev);

      try {
        for (const r of regs) {
          const rId = Number(r.id);
          if (!isNaN(rId) && rId > 0) {
            try {
              await sportsService.withdraw(rId);
            } catch (withdrawErr: any) {
              const msg = String(withdrawErr?.message || withdrawErr?.response?.data?.message || "");
              if (canAccessAdminSports && (msg.toLowerCase().includes("started") || msg.toLowerCase().includes("organizer"))) {
                await sportsService.rejectRegistration(rId, "Withdrawn by Admin");
              } else {
                throw withdrawErr;
              }
            }
          }
        }
        const unregLabel = fmtList ? `${displayName} (${fmtList})` : displayName;
        toast.success(isAnyConfirmedPartner ? `Withdrew as partner from ${unregLabel}` : `Unregistered from ${unregLabel}`);
        window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
      } catch (err: any) {
        const msg = err?.message || err?.response?.data?.message || "Failed to unregister";
        toast.error(msg);
        fetchData();
      }
    };

    // Eligibility filter state: default selected (true)
    const showEligibleOnly = tournamentEligibleOnly[t.id] ?? true;

    const isCategoryEligibleOrRegistered = (item: OpenRegistration) => {
      const elig = checkCategoryEligibility(item, targetMember.age, targetMember.gender);
      return elig.eligible || elig.isAgeUnknown || isMemberRegisteredForEvent(item) || Boolean(getPendingPartnerInviteForEvent(item));
    };

    const totalEligibleCount = t.mappedEvents.filter(ev => (isClosed || !isDraftSportEvent(ev)) && isCategoryEligibleOrRegistered(ev)).length;

    // Group child events by sport (filtered when showEligibleOnly is active)
    const sportGroupMap = new Map<string, { emoji: string; events: OpenRegistration[] }>();
    t.mappedEvents.forEach(ev => {
      if (!isClosed && isDraftSportEvent(ev)) {
        return;
      }
      if (showEligibleOnly && !isCategoryEligibleOrRegistered(ev)) {
        return;
      }
      const sport = (ev.category?.split(" · ")[0]) || "Sport";
      if (!sportGroupMap.has(sport)) sportGroupMap.set(sport, { emoji: ev.sportEmoji || getSportEmoji(sport), events: [] });
      sportGroupMap.get(sport)!.events.push(ev);
    });
    const sportEntries = Array.from(sportGroupMap.entries());

    const gridEvents = (showEligibleOnly
      ? t.mappedEvents.filter(isCategoryEligibleOrRegistered)
      : t.mappedEvents
    ).filter(ev => isClosed || !isDraftSportEvent(ev));

    const renderCategoryCard = (item: OpenRegistration) => {
      if (!isClosed && isDraftSportEvent(item)) {
        return null;
      }
      const checkClosed = (st?: string | null) => {
        if (!st) return false;
        const s = String(st).toUpperCase().trim();
        return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
      };
      const isRegClosed = isClosed
        || checkClosed(item.status)
        || checkClosed((item.rawEvent as any)?.registrationStatus)
        || checkClosed((item.rawEvent as any)?.status)
        || checkClosed(t.registrationStatus)
        || checkClosed((t as any).status);

      const sportName = (item.category?.split(" · ")[0]) || "Sport";
      const emoji = item.sportEmoji || getSportEmoji(sportName);
      const isTeam = Boolean(item.isTeamSport || isTeamSport(sportName) || isTeamSport(item.name || "") || (item as any).matchType === "TEAM" || (item as any).eventType === "TEAM");
      const isNomOpen = Boolean(item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen);
      const isWithdrawDisabled = isRegClosed || isClosed || (isTeam && !isNomOpen);
      const regs = getMemberRegsForEvent(item);
      const memberReg = regs[0];
      const isReg = regs.length > 0;
      const isUserRegistered = isReg;
      const elig = checkCategoryEligibility(item, targetMember.age, targetMember.gender);
      const isBlocked = !elig.eligible;
      const eventFormats = isTeam ? ["TEAM"] : getEventFormats(item as any);
      const regFormats = getMemberRegisteredFormats(item);
      const unregFormats = getUnregisteredFormats(item);
      const isFullyReg = isReg && (isTeam || eventFormats.length <= 1 || unregFormats.length === 0);
      const isPartiallyReg = !isTeam && isReg && eventFormats.length > 1 && unregFormats.length > 0;

      const displayFormats = isTeam
        ? ["TEAM"]
        : eventFormats && eventFormats.length > 0
        ? eventFormats
        : [(item.categoryName || item.name || "").toLowerCase().includes("double") ? "DOUBLES" : "SINGLES"];

      const spotsText = item.spots || "";
      const matchSpots = spotsText.match(/(\d+)\/(\d+)/);
      const regCount = matchSpots ? parseInt(matchSpots[1], 10) : 0;
      const maxSpots = matchSpots ? parseInt(matchSpots[2], 10) : null;
      const percentFilled = maxSpots && maxSpots > 0 ? Math.min(100, Math.round((regCount / maxSpots) * 100)) : 0;
      const isNearlyFull = maxSpots && maxSpots > 0 && percentFilled >= 75 && regCount < maxSpots;
      const isFull = maxSpots && maxSpots > 0 && regCount >= maxSpots;

      const pendingInvite = getPendingPartnerInviteForEvent(item);
      const isPendingInvite = Boolean(pendingInvite);
      const invitingPlayerName = (pendingInvite as any)?.familyMember?.name || (pendingInvite as any)?.playerName || (pendingInvite as any)?.user?.fullName || (pendingInvite as any)?.user?.name || "Partner";
      const invitingFlatNumber = (pendingInvite as any)?.flatNumber || (pendingInvite as any)?.flatNo || (pendingInvite as any)?.user?.flatNo || (pendingInvite as any)?.user?.flatNumber;
      const cleanInvitingFlat = invitingFlatNumber ? formatFlatLabel(invitingFlatNumber, (pendingInvite as any)?.user?.block || (pendingInvite as any)?.block) : "";
      const inviteRawFmt = extractFormatStr((pendingInvite as any)?.matchType || (pendingInvite as any)?.format || "DOUBLES");
      const inviteFormatLabel = inviteRawFmt ? inviteRawFmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase()) : "Doubles";
      const invitePartnerFam = (pendingInvite as any)?.partnerFamilyMember;
      const invitePartnerFamName = invitePartnerFam?.name;
      const invitePartnerFamRel = invitePartnerFam?.relation;
      const invitePrimaryFam = (pendingInvite as any)?.familyMember;
      const invitePrimaryFamName = invitePrimaryFam?.name;

      return (
        <div
          key={item.id}
          className={`p-2 sm:p-2.5 rounded-lg border transition-all text-left flex flex-col justify-between gap-1.5 ${
            isFullyReg
              ? "border-emerald-200 bg-emerald-50/30 shadow-2xs"
              : isPendingInvite
              ? "border-amber-200 bg-amber-50/20 shadow-2xs"
              : isBlocked
              ? "border-slate-200 bg-slate-50/60 opacity-90"
              : "border-slate-200/90 bg-white hover:border-indigo-300 hover:shadow-2xs"
          }`}
        >
          <div>
            {/* Card Header: Emoji + Title + Format Badge(s) */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] p-1 rounded-md bg-slate-50 border border-slate-100 shrink-0">
                  {emoji}
                </span>
                <div className="min-w-0">
                  <h5 className="text-xs font-bold text-slate-900 truncate" title={item.name || item.categoryName}>
                    {item.name || item.categoryName}
                  </h5>
                  <div className="text-xs text-slate-500 font-medium truncate flex items-center gap-1.5 flex-wrap mt-0.5">
                    <span>{sportName} {item.date ? `· ${item.date}` : ""}</span>
                    {item.categoryName && (
                      <span
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100/80 shrink-0"
                        title={`Player Category: ${item.categoryName}`}
                      >
                        {item.categoryName}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                {displayFormats.map(fmt => {
                  const isTeamFmt = fmt === "TEAM";
                  const isMixed = fmt === "MIXED_DOUBLES" || fmt.includes("MIXED");
                  const isDbl = fmt === "DOUBLES" || (fmt.includes("DOUBLES") && !isMixed);
                  const isSingles = fmt === "SINGLES" || fmt.includes("SINGLE");
                  const label =
                    isTeamFmt
                      ? "Team Squad"
                      : isMixed
                      ? "Mixed Doubles"
                      : isDbl
                      ? "Doubles"
                      : fmt === "SINGLES"
                      ? "Singles"
                      : fmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());

                  return (
                    <span
                      key={fmt}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                        isTeamFmt
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : isMixed
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : isDbl
                          ? "bg-blue-50 text-blue-700 border border-blue-200"
                          : isSingles
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                      }`}
                    >
                      {label}
                    </span>
                  );
                })}
                {(isClosed || isRegClosed) && isUserRegistered && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                    <span>{isPartiallyReg ? `Registered (${regFormats.map(f => f.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase())).join(", ")})` : "Registered"}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Partner Details for Registered Events */}
            {isReg && regs.some(r => r.partnerName || r.partnerUserId || (r as any).partner || (r as any).openPool || (r as any).partnerDeclineReason || (extractFormatStr(r.matchType || (r as any).format) || "").toUpperCase().includes("DOUBLE")) && (
              <div className="mt-1.5 flex flex-col gap-1">
                {regs.map(r => {
                  const isSelectedSelf = !selectedMemberId || selectedMemberId === "self";
                  const selectedTargetId = isSelectedSelf ? "self" : String(selectedMemberId).replace(/^fam-/, "").trim();
                  const selectedTargetMember = !isSelectedSelf ? familyMembers.find(m => String(m.id) === selectedTargetId) : undefined;
                  const selectedTargetName = (isSelectedSelf ? (user?.fullName || "") : (selectedTargetMember?.name || "")).trim().toLowerCase();

                  // ─── Player 1 (Primary Registrant on record) ───
                  const p1FamId = r.familyMemberId != null
                    ? String(r.familyMemberId).replace(/^fam-/, "").trim()
                    : (r.familyMember?.id != null ? String(r.familyMember.id).replace(/^fam-/, "").trim() : null);
                  const p1UserId = r.userId != null ? String(r.userId) : (r.user?.id != null ? String(r.user.id) : null);
                  const currentUid = user?.userId != null ? String(user.userId) : ((user as any)?.id != null ? String((user as any).id) : null);

                  const isOtherUserPrimary = Boolean(
                    currentUid && p1UserId && p1UserId !== currentUid
                  );
                  const p1ExplicitSelf = isSelfRelationOrMember(r.relation, p1FamId, r.playerName, user?.fullName);
                  const p1MatchesSelfName = Boolean(
                    user?.fullName && r.playerName && r.playerName.trim().toLowerCase() === user.fullName.trim().toLowerCase()
                  );
                  const p1HasNonSelfName = Boolean(
                    user?.fullName && r.playerName && r.playerName.trim().toLowerCase() !== user.fullName.trim().toLowerCase()
                  );

                  const p1IsSelf = !p1FamId && (
                    p1ExplicitSelf ||
                    p1MatchesSelfName ||
                    (!isOtherUserPrimary && !p1HasNonSelfName && !r.relation)
                  );

                  const p1Name = (r.familyMember?.name || (r as any).familyMemberName || r.playerName || (p1IsSelf ? (user?.fullName || "Self") : "Primary Player")).trim();
                  const p1Relation = (r.familyMember?.relation || r.relation || (p1IsSelf ? "Self" : "")).trim();
                  const p1Flat = formatFlatLabel(
                    r.flatNumber || (r as any).flatNo || r.user?.flatNo || r.user?.flatNumber || (user as any)?.flatNo || "",
                    (r.user as any)?.block || (r as any).block || (p1IsSelf ? (user as any)?.block : undefined)
                  );

                  // ─── Player 2 (Partner on record) ───
                  const p2FamId = r.partnerFamilyMemberId != null
                    ? String(r.partnerFamilyMemberId).replace(/^fam-/, "").trim()
                    : (r.partnerFamilyMember?.id != null ? String(r.partnerFamilyMember.id).replace(/^fam-/, "").trim() : null);
                  const p2UserId = r.partnerUserId != null ? String(r.partnerUserId) : (r.partner?.id != null ? String(r.partner.id) : null);
                  const p2IsSelf = Boolean(
                    (currentUid && p2UserId && String(p2UserId) === currentUid) ||
                    (!p2FamId && r.partnerName && user?.fullName && r.partnerName.toLowerCase().trim() === user.fullName.toLowerCase().trim())
                  );
                  const p2Name = (
                    r.partnerFamilyMember?.name ||
                    (r as any).partnerFamilyMemberName ||
                    (p2FamId != null ? "" : (r.partnerName || r.partner?.fullName || r.partner?.name || (r as any).partnerUser?.fullName || "")) ||
                    r.partnerName ||
                    ""
                  ).trim();
                  const p2Relation = ((r as any).partnerRelation || r.partnerFamilyMember?.relation || (p2IsSelf ? "Self" : "")).trim();
                  const p2Flat = formatFlatLabel(
                    r.partnerFlatNumber ||
                    (r as any).partnerFlat ||
                    r.partner?.flatNo ||
                    (r.partner as any)?.flatNumber ||
                    (r as any).partnerFamilyMember?.user?.flatNo ||
                    (p2IsSelf ? ((user as any)?.flatNo || "") : ""),
                    r.partner?.block ||
                    (r as any).partnerFamilyMember?.user?.block ||
                    (r as any).partnerBlock ||
                    (p2IsSelf ? (user as any)?.block : undefined)
                  );

                  const isOpenPool = Boolean((r as any).openPool || (!p2Name && !p2UserId && !p2FamId));

                  // Determine if the current viewing member is Player 2
                  const isViewingAsPlayer2 = Boolean(
                    (isSelectedSelf && p2IsSelf && !p1IsSelf) ||
                    (!isSelectedSelf && p2FamId != null && p2FamId === selectedTargetId) ||
                    (!isSelectedSelf && p2Name && selectedTargetName && p2Name.toLowerCase() === selectedTargetName && (!p1FamId || p1FamId !== selectedTargetId))
                  );

                  // The partner to display is the OTHER player:
                  let partnerDisplayName = isViewingAsPlayer2 ? p1Name : p2Name;
                  let partnerDisplayRelation = isViewingAsPlayer2 ? p1Relation : p2Relation;
                  let partnerDisplayFlat = isViewingAsPlayer2 ? p1Flat : p2Flat;
                  let partnerDisplayIsSelf = isViewingAsPlayer2 ? p1IsSelf : p2IsSelf;
                  const rawStatus = isViewingAsPlayer2 ? "CONFIRMED" : String(r.partnerConfirmationStatus || r.partnerStatus || "").toUpperCase().trim();

                  // ─── Anti-Self-Partner Guard ───
                  // Under no circumstances should the Doubles Partner be the same as the selected dropdown member!
                  if (!isOpenPool && partnerDisplayName) {
                    const normDisplayName = partnerDisplayName.toLowerCase().trim();
                    if (
                      (selectedTargetName && normDisplayName === selectedTargetName) ||
                      (!isSelectedSelf && (isViewingAsPlayer2 ? p1FamId : p2FamId) === selectedTargetId)
                    ) {
                      // Swap to the other player
                      const otherName = isViewingAsPlayer2 ? p2Name : p1Name;
                      if (otherName && otherName.toLowerCase().trim() !== selectedTargetName) {
                        partnerDisplayName = otherName;
                        partnerDisplayRelation = isViewingAsPlayer2 ? p2Relation : p1Relation;
                        partnerDisplayFlat = isViewingAsPlayer2 ? p2Flat : p1Flat;
                        partnerDisplayIsSelf = isViewingAsPlayer2 ? p2IsSelf : p1IsSelf;
                      } else {
                        partnerDisplayName = "";
                      }
                    }
                  }

                  const isConfirmed = rawStatus === "CONFIRMED" || rawStatus === "ACCEPTED";
                  const isPending = rawStatus === "PENDING";
                  const isDeclined = rawStatus === "DECLINED" || rawStatus === "REJECTED";
                  const isRegisteredFormat = (extractFormatStr(r.matchType || (r as any).format) || "").toUpperCase().includes("DOUBLE");
                  if (!isRegisteredFormat && !partnerDisplayName && !isOpenPool) return null;

                  const rFmt = extractFormatStr(r.matchType || (r as any).format) || "Doubles";
                  const rFmtLabel = rFmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase());

                  const cleanPartnerFlat = partnerDisplayFlat;
                  const pName = partnerDisplayName;
                  const pRelation = partnerDisplayRelation;
                  const isConfirmedPartner = partnerDisplayIsSelf;

                  return (
                    <div
                      key={r.id}
                      className="px-2 py-1 rounded-md bg-indigo-50/70 border border-indigo-100 flex items-center justify-between gap-1 text-[11px]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-indigo-900 shrink-0">
                          {rFmtLabel} Partner:
                        </span>
                        {isOpenPool ? (
                          <span className="text-amber-700 font-medium italic truncate">
                            Open Pool (Seeking Partner)
                          </span>
                        ) : pName ? (
                          <span className="text-slate-800 font-medium truncate flex items-center gap-1">
                            <span>{pName}</span>
                            {pRelation && pRelation.toUpperCase() !== "SELF" && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200 shrink-0">
                                {pRelation}
                              </span>
                            )}
                            {cleanPartnerFlat && (
                              <span className="text-[10px] px-1 py-0.2 rounded bg-indigo-100/70 text-indigo-700 font-semibold shrink-0">
                                🏠 {cleanPartnerFlat}
                              </span>
                            )}
                            {isConfirmedPartner && (
                              <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold shrink-0">
                                You
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-1">
                        {isOpenPool ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                            Open Pool
                          </span>
                        ) : isConfirmed ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-0.5">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Confirmed
                          </span>
                        ) : isPending ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                            Invited (Pending)
                          </span>
                        ) : isDeclined ? (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 border border-rose-200" title={(r as any).partnerDeclineReason || "Invitation declined"}>
                            Declined
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pending Partner Invitation banner */}
            {isPendingInvite && (
              <div className="mt-1.5 p-1.5 rounded-md bg-amber-50/90 border border-amber-200 flex flex-col gap-1 text-[11px] text-amber-900 animate-fade-in">
                <div className="flex items-center gap-1 font-bold text-amber-800">
                  <span>📩 Invited as {inviteFormatLabel} Partner!</span>
                </div>
                <div className="text-amber-800">
                  <span className="font-semibold text-slate-800">{invitingPlayerName}</span>
                  {cleanInvitingFlat && (
                    <span className="font-semibold text-indigo-700 ml-1">
                      (🏠 {cleanInvitingFlat})
                    </span>
                  )}
                  {invitePrimaryFamName && (
                    <span className="text-slate-600 ml-1">
                      for <span className="font-semibold text-slate-800">{invitePrimaryFamName}</span>
                    </span>
                  )}
                  {" "}invited{" "}
                  <span className="font-semibold text-slate-800">
                    {invitePartnerFamName ? `${invitePartnerFamName}${invitePartnerFamRel ? ` (${invitePartnerFamRel})` : ""}` : (user?.fullName || "you")}
                  </span>
                  {" "}to play doubles.
                </div>
              </div>
            )}

            {/* Team Category Captaincy Status & Action Banner */}
            {isReg && isItemTeamSport(item) && (() => {
              const teamReg = regs[0];
              const targetEventId = Number(teamReg?.eventId || item.id);
              const capNom = captainRegistration.find(c => Number(c.eventId) === targetEventId);
              const isNominated = Boolean(capNom?.captainNomination || teamReg?.captainNomination);
              const isCaptainConfirmed = Boolean(capNom?.captainConfirmation || teamReg?.captainConfirmation);
              const isSelf = isSelfRelationOrMember(teamReg?.relation, teamReg?.familyMemberId, teamReg?.playerName, user?.fullName);
              const regPersonName = teamReg?.playerName || (isSelf ? (user?.fullName || "You") : "Member");
              const teamDisplay = capNom?.teamName || teamReg?.proposedTeamName || teamReg?.teamName;
              const isNomOpen = Boolean(item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen);

              return (
                <div className="mt-1.5 p-1.5 rounded-lg bg-indigo-50/70 border border-indigo-100 flex items-center justify-between gap-2 text-[11px] animate-fade-in">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Trophy className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <div className="truncate leading-tight">
                      <span className="font-bold text-slate-800">Captaincy: </span>
                      {isCaptainConfirmed ? (
                        <span className="text-emerald-700 font-bold">Confirmed Captain 🏆</span>
                      ) : isNominated ? (
                        <span className="text-orange-600 font-bold">
                          Nominated{teamDisplay ? `: "${teamDisplay}"` : ""}
                        </span>
                      ) : isNomOpen ? (
                        <span className="text-indigo-600 font-semibold">Nominations Open</span>
                      ) : (
                        <span className="text-slate-500 italic">Nominations Closed</span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    {isCaptainConfirmed ? (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Appointed
                      </span>
                    ) : isNominated ? (
                      isNomOpen && !isRegClosed && !isClosed ? (
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              if (teamReg?.id) {
                                await sportsService.nominateCaptain(teamReg.id, false).catch(() => {});
                              }
                              if (targetEventId) {
                                await auctionService.nominateCaptain(targetEventId, false).catch(() => {});
                              }
                              toast.success("Nomination withdrawn");
                              fetchData();
                            } catch {
                              toast.error("Failed to withdraw nomination");
                            }
                          }}
                          className="text-[9px] font-bold px-2 py-0.5 rounded bg-orange-100 text-orange-800 hover:bg-orange-200 border border-orange-200 transition-colors cursor-pointer"
                          title="Withdraw your captaincy nomination"
                        >
                          Withdraw
                        </button>
                      ) : (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 border border-orange-200">
                          Nominated
                        </span>
                      )
                    ) : isNomOpen && !isRegClosed && !isClosed ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setNominatingRegId(teamReg?.id ?? null);
                          setSelectedCaptainEventId(targetEventId);
                          setSelectedCaptainEvent(teamReg?.event || item);
                          setIsAdminNomination(false);
                          setNominateTeamName(teamReg?.proposedTeamName || teamReg?.teamName || "");
                          setIsNominateModalOpen(true);
                        }}
                        className="text-[9px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-2xs cursor-pointer"
                        title={isSelf ? "Nominate yourself as captain" : `Nominate ${regPersonName} as captain`}
                      >
                        {isSelf ? "Nominate Me" : `Nominate ${regPersonName}`}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Footer: Spots indicator + Action Button(s) */}
          <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
            {/* Spots / Capacity text */}
            {spotsText && spotsText !== "Unlimited spots" && spotsText.toLowerCase() !== "registration closed" ? (
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-500 truncate flex items-center gap-1">
                  <span>{spotsText}</span>
                  {isFull && <span className="text-rose-600 font-bold">· Full</span>}
                  {isNearlyFull && <span className="text-amber-600 font-bold">· Fast Filling</span>}
                </div>
                {maxSpots && maxSpots > 0 ? (
                  <div className="w-20 bg-slate-100 h-1 rounded-full overflow-hidden mt-0.5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isFull ? "bg-rose-500" : isNearlyFull ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${percentFilled}%` }}
                    />
                  </div>
                ) : null}
              </div>
            ) : isNearlyFull ? (
              <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0">
                ⚡ Filling Fast
              </span>
            ) : (
              <div />
            )}

            {/* Action / Registration button */}
            <div className="shrink-0 ml-auto">
              {isFullyReg ? (
                isClosed ? null : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {regs.length > 1 ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isRegClosed && !isClosed && (
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center gap-1"
                          title="Registration is closed for this event"
                        >
                          <Lock className="w-2.5 h-2.5 text-slate-400" />
                          <span>Registration Closed</span>
                        </span>
                      )}
                      {regs.map(r => {
                        const rawFmt = extractFormatStr(r.matchType || (r as any).format) || "REGISTERED";
                        const fmtLabel = rawFmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
                        const isPartner = Boolean(user?.userId && String(r.partnerUserId || (r as any).partner?.id || "") === String(user.userId));
                        const isPartnerFam = Boolean(selectedMemberId && selectedMemberId !== "self" && String(r.partnerFamilyMemberId || (r as any).partnerFamilyMember?.id || "") === String(selectedMemberId));
                        const isConfirmedPartner = isPartner || isPartnerFam;
                        return (
                          <span
                            key={r.id}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shadow-2xs"
                          >
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                            <span>✓ {fmtLabel}</span>
                            {isConfirmedPartner && (
                              <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold ml-0.5" title="Registered as Confirmed Partner">
                                Partner
                              </span>
                            )}
                            {!isWithdrawDisabled && (
                              <button
                                type="button"
                                onClick={() => handleUnregisterCategory(item, Number(r.id))}
                                className="ml-0.5 text-rose-500 hover:text-rose-700 hover:bg-rose-100 rounded px-1 transition-colors cursor-pointer font-bold"
                                title={isConfirmedPartner ? `Withdraw as partner from ${fmtLabel}` : `Unregister from ${fmtLabel}`}
                                aria-label={isConfirmedPartner ? `Withdraw as partner from ${fmtLabel}` : `Unregister from ${fmtLabel}`}
                              >
                                ✕
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(() => {
                        const r = regs[0];
                        const isPartner = Boolean(user?.userId && String(r?.partnerUserId || (r as any)?.partner?.id || "") === String(user.userId));
                        const isPartnerFam = Boolean(selectedMemberId && selectedMemberId !== "self" && String(r?.partnerFamilyMemberId || (r as any)?.partnerFamilyMember?.id || "") === String(selectedMemberId));
                        const isConfirmedPartner = isPartner || isPartnerFam;
                        return (
                          <>
                            {!isClosed && (
                              <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Registered{isConfirmedPartner ? " (Partner)" : ""}</span>
                              </span>
                            )}
                            {isRegClosed && !isClosed && (
                              <span
                                className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1"
                                title="Registration is closed for this event"
                              >
                                <Lock className="w-2.5 h-2.5 text-slate-400" />
                                <span>Registration Closed</span>
                              </span>
                            )}
                            {!isWithdrawDisabled && (
                              <button
                                type="button"
                                onClick={() => handleUnregisterCategory(item, regs[0]?.id ? Number(regs[0].id) : undefined)}
                                className="text-[10px] font-bold px-2 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer transition-colors"
                                title={isConfirmedPartner ? "Withdraw as partner from this category" : "Unregister from this category"}
                              >
                                Unregister
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
                )
              ) : isPartiallyReg ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {isRegClosed && !isClosed && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center gap-1"
                      title="Registration is closed for this event"
                    >
                      <Lock className="w-2.5 h-2.5 text-slate-400" />
                      <span>Registration Closed</span>
                    </span>
                  )}
                  {regs.map(r => {
                    const rawFmt = extractFormatStr(r.matchType || (r as any).format) || regFormats.join(", ");
                    const fmtLabel = rawFmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
                    const isPartner = Boolean(user?.userId && String(r.partnerUserId || (r as any).partner?.id || "") === String(user.userId));
                    const isPartnerFam = Boolean(selectedMemberId && selectedMemberId !== "self" && String(r.partnerFamilyMemberId || (r as any).partnerFamilyMember?.id || "") === String(selectedMemberId));
                    const isConfirmedPartner = isPartner || isPartnerFam;
                    return (
                      <span
                        key={r.id}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shadow-2xs"
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                        <span>✓ {fmtLabel}</span>
                        {isConfirmedPartner && (
                          <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold ml-0.5" title="Registered as Confirmed Partner">
                            Partner
                          </span>
                        )}
                        {!isWithdrawDisabled && (
                          <button
                            type="button"
                            onClick={() => handleUnregisterCategory(item, Number(r.id))}
                            className="ml-0.5 text-rose-500 hover:text-rose-700 hover:bg-rose-100 rounded px-1 transition-colors cursor-pointer font-bold"
                            title={isConfirmedPartner ? `Withdraw as partner from ${fmtLabel}` : `Unregister from ${fmtLabel}`}
                            aria-label={isConfirmedPartner ? `Withdraw as partner from ${fmtLabel}` : `Unregister from ${fmtLabel}`}
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    );
                  })}
                  {pendingInvite ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isRegClosed || respondingInviteId === Number(pendingInvite.id)}
                        onClick={() => handleDeclinePartnerInvite(Number(pendingInvite.id))}
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        title={isRegClosed ? "Registration is closed" : "Decline partner invitation"}
                      >
                        ✕ Decline
                      </button>
                      <button
                        type="button"
                        disabled={isRegClosed || respondingInviteId === Number(pendingInvite.id)}
                        onClick={() => handleAcceptPartnerInvite(Number(pendingInvite.id))}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 shadow-2xs transition-colors cursor-pointer flex items-center gap-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={isRegClosed ? "Registration is closed" : "Accept partner invitation"}
                      >
                        {respondingInviteId === Number(pendingInvite.id) ? (
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        )}
                        <span>{respondingInviteId === Number(pendingInvite.id) ? "Confirming..." : (invitePartnerFamName ? `Accept for ${invitePartnerFamName}` : `Accept ${inviteFormatLabel}`)}</span>
                      </button>
                    </div>
                  ) : isRegClosed ? null : (
                    <button
                      type="button"
                      onClick={() => {
                        const isSelfMember = isSelf;
                        handleOpenRegistration(item.uuid ?? item.id, isSelfMember ? "self" : "family", isSelfMember ? undefined : selectedMemberId);
                      }}
                      className="text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer flex items-center gap-0.5 transition-colors"
                    >
                      <span>+ {unregFormats.join(", ")}</span>
                      <ArrowUpRight className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              ) : pendingInvite ? (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={isRegClosed || respondingInviteId === Number(pendingInvite.id)}
                    onClick={() => handleDeclinePartnerInvite(Number(pendingInvite.id))}
                    className="text-[10px] font-bold px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    title={isRegClosed ? "Registration is closed" : "Decline partner invitation"}
                  >
                    ✕ Decline
                  </button>
                  <button
                    type="button"
                    disabled={isRegClosed || respondingInviteId === Number(pendingInvite.id)}
                    onClick={() => handleAcceptPartnerInvite(Number(pendingInvite.id))}
                    className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-600 shadow-2xs transition-colors cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={isRegClosed ? "Registration is closed" : "Accept partner invitation"}
                  >
                    {respondingInviteId === Number(pendingInvite.id) ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3 h-3" />
                    )}
                    <span>{respondingInviteId === Number(pendingInvite.id) ? "Confirming..." : (invitePartnerFamName ? `Accept for ${invitePartnerFamName}` : "Accept")}</span>
                  </button>
                  {unregFormats.filter(f => !inviteRawFmt.includes(f)).length > 0 && (
                    isRegClosed ? (
                      !isClosed ? (
                        <button
                          type="button"
                          disabled
                          title="Registration is closed for this event"
                          className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-60 flex items-center gap-1"
                        >
                          <Lock className="w-2.5 h-2.5 text-slate-400" />
                          <span>Closed</span>
                        </button>
                      ) : null
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const isSelfMember = isSelf;
                          handleOpenRegistration(item.uuid ?? item.id, isSelfMember ? "self" : "family", isSelfMember ? undefined : selectedMemberId);
                        }}
                        className="text-xs font-bold px-2 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer flex items-center gap-0.5 transition-colors"
                      >
                        <span>+ {unregFormats.filter(f => !inviteRawFmt.includes(f)).join(", ")}</span>
                        <ArrowUpRight className="w-2.5 h-2.5" />
                      </button>
                    )
                  )}
                </div>
              ) : isRegClosed ? (
                isUserRegistered ? (
                  !isClosed ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-2xs">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>{isPartiallyReg ? `Registered (${regFormats.map(f => f.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase())).join(", ")})` : "Registered"}</span>
                      </span>
                    </div>
                  ) : null
                ) : isClosed ? null : (
                  <button
                    type="button"
                    disabled
                    title="Registration is closed for this event"
                    className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold cursor-not-allowed opacity-75 flex items-center gap-1.5 min-h-[36px]"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Registration Closed</span>
                  </button>
                )
              ) : isBlocked ? (
                <span
                  title={elig.warningMsg}
                  className={`text-[10px] font-bold px-2 py-1 rounded-md border cursor-not-allowed ${
                    elig.isAgeUnknown
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {elig.isGenderMismatch ? "Gender Ineligible" : elig.isOverAge ? "Over Age Limit" : elig.isAgeUnknown ? "Age Not Set" : "Under Age Limit"}
                </span>
              ) : !memberProfileStatus.isValid ? (
                <button
                  type="button"
                  onClick={() => notifyIncompleteProfile(selectedMemberId)}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors"
                >
                  Complete Profile →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const isSelfMember = isSelf;
                    handleOpenRegistration(item.uuid ?? item.id, isSelfMember ? "self" : "family", isSelfMember ? undefined : selectedMemberId);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 min-h-[36px]"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Admin Actions (Schedule, Auction, Reopen/Close) */}
          {isSportsAdminUser && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-slate-100 mt-1">
              <button
                type="button"
                onClick={async () => {
                  setTogglingId(item.id);
                  try {
                    const newStatus = item.status === "REGISTRATION_OPEN" ? "REGISTRATION_CLOSED" : "REGISTRATION_OPEN";
                    await sportsService.updateEventStatus(item.id, newStatus);
                    toast.success(`Registration ${newStatus === "REGISTRATION_OPEN" ? "reopened" : "closed"} for ${item.name}`);
                    fetchData();
                  } catch {
                    toast.error("Failed to update status");
                  } finally {
                    setTogglingId(null);
                  }
                }}
                disabled={togglingId === item.id}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                  item.status === "REGISTRATION_OPEN"
                    ? "border-red-300 text-red-600 bg-red-50 hover:bg-red-100"
                    : "border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                }`}
              >
                {togglingId === item.id ? "..." : item.status === "REGISTRATION_OPEN" ? "Close Reg" : "Reopen Reg"}
              </button>
              {isItemTeamSport(item) && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      setTogglingId(item.id);
                      try {
                        const currentOpen = Boolean(item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen);
                        const newOpen = !currentOpen;
                        await sportsService.setCaptainNominationOpen(item.id, newOpen);
                        toast.success(`Captain nominations ${newOpen ? "opened" : "stopped"} for ${item.name}`);
                        fetchData();
                      } catch {
                        toast.error("Failed to update captain nominations");
                      } finally {
                        setTogglingId(null);
                      }
                    }}
                    disabled={togglingId === item.id}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border transition-all cursor-pointer ${
                      (item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen)
                        ? "border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100"
                        : "border-indigo-300 text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                    }`}
                    title={(item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen) ? "Stop accepting captain nominations" : "Open captain nominations for registered players"}
                  >
                    {togglingId === item.id ? "..." : (item.captainNominationOpen || (item.rawEvent as any)?.captainNominationOpen) ? "⏹ Stop Captaincy" : "🏆 Open Captaincy"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await auctionService.updateStatus(item.id, "LIVE");
                        navigate(`/sports/auction/${item.id}`);
                      } catch {
                        navigate(`/sports/auction/${item.id}`);
                      }
                    }}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-300 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer transition-all"
                  >
                    Auction
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => navigate(`/sports/schedule/${item.id}`)}
                className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-violet-300 text-violet-700 bg-violet-50 hover:bg-violet-100 cursor-pointer transition-all"
              >
                Schedule
              </button>
            </div>
          )}
        </div>
      );
    };

    return (
      <div key={t.id} className={`mb-2 last:mb-0 rounded-xl border ${isClosed ? "border-slate-200/90" : "border-indigo-100/90"} bg-white shadow-2xs overflow-hidden transition-all text-left`}>
        {/* Tournament Header with Details */}
        <div className={`p-2 sm:p-2.5 ${isClosed ? "bg-gradient-to-r from-slate-100/90 via-white to-slate-50/90 border-b border-slate-200/80" : "bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/80 border-b border-indigo-100/80"}`}>
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            {/* Tournament Name, Details Button & Badges */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate max-w-full m-0 mb-0">{t.name}</h3>

              <button
                type="button"
                onClick={() => {
                  setDetailsModalTournament(t);
                  setIsDetailsModalOpen(true);
                }}
                className="p-1 sm:px-2.5 sm:py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer shadow-2xs shrink-0"
                title="View full tournament rules, venue, and description"
                aria-label="Tournament Details"
              >
                <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="hidden sm:inline">Tournament Details</span>
              </button>

              {t.eventDateStart && t.eventDateEnd && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium shrink-0">
                  <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {format(new Date(t.eventDateStart), "MMM d")} - {format(new Date(t.eventDateEnd), "MMM d")}
                  </span>
                </span>
              )}

              {isClosed ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-600 border border-red-200/60 uppercase tracking-wider shrink-0">
                  Closed
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-200/60 uppercase tracking-wider shrink-0">
                  Open
                </span>
              )}

              {t.sponsors && t.sponsors.length > 0 && (
                <TournamentSponsorBadge sponsor={t.sponsors[0]} size="sm" />
              )}
            </div>

            {/* Hide / Show Button */}
            <button
              type="button"
              onClick={toggleExpanded}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer shrink-0 ml-auto sm:ml-0 shadow-2xs"
              title={isExpanded ? "Collapse tournament details" : "Expand tournament details"}
            >
              <span>{isExpanded ? "Hide" : "Show"}</span>
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Family member registration selector */}
          {isExpanded && (
            <div className="mt-1.5 pt-1.5 border-t border-indigo-100/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <label htmlFor={`tournament-reg-for-${t.id}`} className="text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Register For:
                  </label>
                  <div className="relative">
                    <select
                      id={`tournament-reg-for-${t.id}`}
                      name={`tournamentRegFor_${t.id}`}
                      value={selectedMemberByTournament[t.id] ?? (t.id ? selectedMemberByTournament[String(t.id)] : undefined) ?? "self"}
                      onChange={(e) => handleTournamentMemberChange(t, e.target.value)}
                      className="text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg bg-white border border-indigo-200 text-slate-800 shadow-2xs hover:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer appearance-none transition-all"
                      title="Choose participant to register"
                    >
                      <option value="self">👤 {user?.fullName || "Self"}</option>
                      {familyMembersOnly.map(m => (
                        <option key={m.id} value={String(m.id)}>
                          👥 {m.name}{m.relation && m.relation !== "Family" ? ` (${m.relation})` : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* Profile readiness & eligibility chip */}
                  {!memberProfileStatus.isValid ? (
                    <button
                      type="button"
                      onClick={() => navigate(memberProfileStatus.isSelf ? "/profile" : "/profile?tab=family")}
                      className="text-[10px] font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-md border border-rose-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition"
                      title={`Profile Incomplete: Missing ${memberProfileStatus.missingFields.join(" & ")}. Click to update profile.`}
                    >
                      <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                      <span>Missing {memberProfileStatus.missingFields.join(" & ")}</span>
                    </button>
                  ) : totalEligibleCount === 0 ? (
                    <span
                      className="text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      title={`0 eligible categories in this tournament for ${targetMember.gender ? (targetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : "unspecified"}, ${targetMember.age > 0 ? `${targetMember.age}y` : "age unspecified"}`}
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                      <span>Ineligible ({targetMember.gender ? (targetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : ""}{targetMember.age > 0 ? `, ${targetMember.age}y` : ""})</span>
                    </span>
                  ) : (
                    <span
                      className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      title={`Profile Ready & Verified: ${targetMember.gender ? (targetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : "Ready"}${targetMember.age > 0 ? `, ${targetMember.age}y` : ""} (${totalEligibleCount} eligible categories)`}
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span>Ready ({targetMember.gender ? (targetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : "Ready"}{targetMember.age > 0 ? `, ${targetMember.age}y` : ""})</span>
                    </span>
                  )}
                </div>
              </div>

              {/* View mode & eligibility filter toolbar */}
              <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-1 bg-slate-100/90 p-1 rounded-xl sm:rounded-lg text-xs font-semibold text-slate-600 border border-slate-200/60 shadow-2xs">
                {/* Eligible filter toggle: Default selected */}
                <button
                  type="button"
                  onClick={() => setTournamentEligibleOnly(prev => ({ ...prev, [t.id]: !(prev[t.id] ?? true) }))}
                  className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 select-none active:scale-[0.98] ${
                    showEligibleOnly
                      ? "bg-white text-emerald-700 shadow-2xs font-bold border border-emerald-100/60"
                      : "text-slate-500 hover:text-slate-800 hover:bg-slate-200/50"
                  }`}
                  title={
                    showEligibleOnly
                      ? "Showing eligible categories only. Click to view all categories (including ineligible)."
                      : "Showing all categories (eligible & ineligible). Click to show eligible only."
                  }
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${showEligibleOnly ? "text-emerald-600" : "text-slate-400"}`} />
                  <span className="whitespace-nowrap">Eligible</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${ showEligibleOnly ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-200 text-slate-600" }`}
                  >
                    {totalEligibleCount}
                  </span>
                </button>

                <div className="w-px h-4 bg-slate-300 mx-0.5 shrink-0" />

                {/* View Switcher: Grid vs By Sport */}
                <div className="flex items-center gap-1 flex-1 sm:flex-initial">
                  <button
                    type="button"
                    onClick={() => setTournamentViewMode(prev => ({ ...prev, [t.id]: "grid" }))}
                    className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded-md transition-all cursor-pointer flex items-center justify-center gap-1 select-none active:scale-[0.98] ${
                      viewMode === "grid"
                        ? "bg-white text-indigo-700 shadow-2xs font-bold border border-indigo-100/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                    }`}
                    title="View all categories in a grid"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">
                      <span className="hidden sm:inline">All </span>Grid
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTournamentViewMode(prev => ({ ...prev, [t.id]: "groups" }))}
                    className={`flex-1 sm:flex-initial min-h-[32px] sm:min-h-0 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg sm:rounded-md transition-all cursor-pointer flex items-center justify-center gap-1 select-none active:scale-[0.98] ${
                      viewMode === "groups"
                        ? "bg-white text-indigo-700 shadow-2xs font-bold border border-indigo-100/60"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                    }`}
                    title="Group categories by sport"
                  >
                    <ListTree className="w-3.5 h-3.5 shrink-0" />
                    <span className="whitespace-nowrap">By Sport</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sports Group View - Body */}
        {isExpanded && (
          <div className="p-2 sm:p-2.5 bg-slate-50/30">
            {showEligibleOnly && (viewMode === "groups" ? sportEntries.length === 0 : gridEvents.length === 0) ? (
              <div className="py-6 px-3 text-center bg-white rounded-xl border border-dashed border-slate-200">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-1.5 text-base">
                  🔍
                </div>
                <p className="text-xs font-semibold text-slate-700">No eligible categories found for this participant</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Based on age ({targetMember.age > 0 ? `${targetMember.age}y` : "unspecified"}) and gender ({targetMember.gender || "unspecified"}).
                </p>
                {!memberProfileStatus.isValid && (
                  <div className="mt-2 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => navigate(memberProfileStatus.isSelf ? "/profile" : "/profile?tab=family")}
                      className="text-[10px] font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 px-2 py-0.5 rounded-md border border-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition shadow-2xs"
                      title={`Profile Incomplete: Missing ${memberProfileStatus.missingFields.join(" & ")}. Click to update profile.`}
                    >
                      <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                      <span>Missing {memberProfileStatus.missingFields.join(" & ")}</span>
                      <span className="font-semibold underline ml-0.5">· Update Profile →</span>
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setTournamentEligibleOnly(prev => ({ ...prev, [t.id]: false }))}
                  className="mt-2.5 px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <span>Show All Categories ({t.mappedEvents.length})</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : viewMode === "groups" ? (
              <div className="space-y-1.5 sm:space-y-2">
                {sportEntries.map(([sport, { emoji, events: sportEvents }]) => {
                  const eligibleCount = sportEvents.filter(e => checkCategoryEligibility(e, targetMember.age, targetMember.gender).eligible).length;
                  const regCount = sportEvents.filter(e => isMemberRegisteredForEvent(e)).length;

                  return (
                    <div key={sport} className="p-2 sm:p-2.5 rounded-lg border border-slate-200/80 bg-white shadow-2xs">
                      <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-slate-100 flex-wrap gap-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] shrink-0">{emoji}</span>
                          <h3 className="text-xs font-bold text-slate-900 m-0 mb-0 truncate">{sport}</h3>
                          <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                            · {sportEvents.length} {sportEvents.length === 1 ? "category" : "categories"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          {eligibleCount > 0 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {eligibleCount} eligible
                            </span>
                          )}
                          {regCount > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✓ {regCount} registered
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setDetailsModalTournament(t);
                              setIsDetailsModalOpen(true);
                            }}
                            className="p-1 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer flex items-center justify-center"
                            title="View tournament rules and details"
                            aria-label="Tournament rules and details"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className={`grid gap-1.5 sm:gap-2 ${isClosed ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                        {sportEvents.map(renderCategoryCard)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className={`grid gap-1.5 sm:gap-2 ${isClosed ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                {gridEvents.map(renderCategoryCard)}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">

      {error && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000] w-[90%] max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-red-200/80 dark:border-red-800/40 shadow-[0_15px_40px_rgba(220,38,38,0.15)] rounded-2xl p-4 flex items-center justify-between gap-3 text-left animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-50 dark:bg-red-950/40 text-red-500 rounded-xl flex-shrink-0">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">Live Tracker Alert</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">{error}</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={() => setError(null)}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer flex-shrink-0"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}


      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={`shimmer-bg-light border border-slate-200/60 rounded-xl px-2.5 py-2 flex items-center gap-2 ${idx >= 2 ? "hidden sm:flex" : ""}`}>
              <div className="h-7 w-7 rounded-lg bg-slate-200/60 shrink-0"></div>
              <div className="flex-1 min-w-0 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 flex-1">
                  <div className="h-4 bg-slate-200/60 rounded w-6"></div>
                  <div className="h-3 bg-slate-200/60 rounded w-20"></div>
                </div>
                <div className="h-4 bg-slate-200/60 rounded-full w-12 shrink-0"></div>
              </div>
            </div>
          ))
        ) : (
          stats.map((s, idx) => {
            const bc = badgeMap[s.badgeType as keyof typeof badgeMap] || { bg: "rgba(0,0,0,0.1)", text: "#94a3b8" };
            const isHiddenOnMobile = s.label === "Open Registrations" || s.label === "Upcoming Tournaments" || s.id === 3 || s.id === 4;

            const handleCardClick = () => {
              if (s.id === 1 || s.label === "Your Registrations") {
                setActiveStatsModal("registrations");
              } else if (s.id === 2 || s.label === "Live Events") {
                setActiveStatsModal("live_events");
              }
            };

            return (
              <div key={s.id} className={`animate-fade-in-up stagger-${(idx % 8) + 1} ${isHiddenOnMobile ? "hidden sm:block" : ""}`}>
                <StatCard
                  value={s.value}
                  label={s.label}
                  badge={s.badge}
                  color={s.color}
                  badgeBg={bc.bg}
                  badgeText={bc.text}
                  icon={s.icon}
                  onClick={handleCardClick}
                />
              </div>
            );
          })
        )}
      </div>

      {/* Hero Sponsor Banner - Only shown when real sponsors exist in database */}
      {sponsors.length > 0 && (
        <TournamentSponsorBanner
          sponsors={sponsors}
          tournamentName={featuredTournamentName || "Community Tournament"}
          variant="hero"
          onExploreClick={() => {
            const el = document.getElementById("sponsors-showcase");
            if (el) {
              el.scrollIntoView({ behavior: "smooth" });
            } else {
              toast.info("Discover our esteemed partners & sponsors below!");
            }
          }}
        />
      )}

      {/* Quick Actions Grid - Hidden temporarily
      {false && (
        <div className="grid grid-cols-4 sm:grid-cols-4 gap-2 sm:gap-2.5">
          {[
            { label: "Tournaments", emoji: "🏆", to: "/sports/tournaments", color: "#f59e0b" },
            { label: "Live Scores", emoji: "📡", to: "/sports/schedule", color: "#ef4444" },
            { label: "My Teams", emoji: "🛡️", to: "/sports/my-teams", color: "#6366f1" },
            { label: "Auction", emoji: "🔨", to: "/sports/auction", color: "#8b5cf6" },
            { label: "Badges", emoji: "🎖️", to: "/sports/badges", color: "#10b981" },
            { label: "Leaderboard", emoji: "📊", to: "/sports/leaderboard", color: "#0ea5e9" },
            ...(canAccessAdminSports ? [{ label: "My Sports", emoji: "🏅", to: "/sports/my-sports", color: "#ec4899" }] : []),
            ...(canAccessAdminSports ? [{ label: "Analytics", emoji: "📈", to: "/sports/analytics", color: "#14b8a6" }] : []),
          ].map(action => (
            <Link
              key={action.label}
              to={action.to}
              className="flex flex-col items-center gap-1 sm:gap-1.5 p-2 sm:p-3 rounded-xl bg-white border border-slate-100 hover:border-indigo-200 hover:shadow-md transition-all duration-200 hover:scale-[1.03] active:scale-[0.97] text-center no-underline"
            >
              <span className="text-[10px]">{action.emoji}</span>
              <span className="text-[10px] font-semibold text-slate-600 leading-tight">{action.label}</span>
            </Link>
          ))}
        </div>
      )}
      */}

      {/* Community Challenges - Only shown to Super Admin as of now */}
      {isSuperAdmin && (
        <div className="rounded-xl p-3 sm:p-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px]">🎯</span>
              <span className="text-[10px] font-bold text-amber-900">Community Challenges</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/60 text-amber-700 uppercase tracking-wider">Coming Soon</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { title: "Most Matches Played", desc: "Play the most matches this season", icon: "🏅" },
              { title: "Century Maker", desc: "Score 100+ runs in a single match", icon: "💯" },
              { title: "Hat-Trick Hero", desc: "Take 3 wickets in consecutive balls", icon: "🎩" },
            ].map(ch => (
              <div key={ch.title} className="bg-white/80 rounded-lg p-2.5 border border-amber-100/60 opacity-75">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px]">{ch.icon}</span>
                  <span className="text-[10px] font-bold text-slate-800">{ch.title}</span>
                </div>
                <div className="text-xs text-slate-500">{ch.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div className="lg:col-span-3 space-y-2">
          {/* Upcoming events */}
          <div className={`rounded-xl bg-white border border-slate-200/90 shadow-2xs transition-all ${
            filteredLiveEvents.length === 0 && !loading
              ? "p-2 sm:px-3 sm:py-2"
              : "p-2 sm:p-2.5"
          }`}>
            <div className={`flex items-center justify-between gap-2 flex-wrap ${
              filteredLiveEvents.length === 0 && !loading
                ? (familyMembersOnly.length > 0 ? "mb-1" : "")
                : "mb-1.5"
            }`}>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <CalendarDays className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Your Upcoming Matches</span>
                {filteredLiveEvents.length > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                    {filteredLiveEvents.length}
                  </span>
                )}
              </div>
              {/* Family Filter Dropdown */}
              {familyMembersOnly.length > 0 ? (
                <div className="flex items-center gap-1.5">
                  <label htmlFor="family-events-filter" className="text-xs text-slate-400 font-bold uppercase tracking-wider hidden sm:inline-block">Filter:</label>
                  <select
                    id="family-events-filter"
                    name="familyEventsFilter"
                    value={upcomingFamilyFilter}
                    onChange={(e) => setUpcomingFamilyFilter(e.target.value)}
                    className="text-xs font-semibold bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg px-2 py-0.5 sm:px-2.5 sm:py-1 outline-none focus:border-indigo-500 transition cursor-pointer"
                    title="Filter upcoming matches by family member"
                  >
                    <option value="ALL">👥 All Matches</option>
                    <option value="SELF">👤 {user?.fullName || "Self"}</option>
                    {familyMembersOnly.map(m => (
                      <option key={m.id} value={String(m.id)}>
                        👥 {m.name}
                      </option>
                    ))}
                  </select>
                  {upcomingMemberProfileStatus && (
                    upcomingMemberProfileStatus.isValid ? (
                      <span
                        className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        title={`Profile Ready (${upcomingTargetMember?.gender ? (upcomingTargetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : "Ready"}, ${upcomingTargetMember?.age}y)`}
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Ready ({upcomingTargetMember?.gender ? (upcomingTargetMember.gender.toLowerCase().startsWith("m") ? "Male" : "Female") : "Ready"}{upcomingTargetMember?.age ? `, ${upcomingTargetMember.age}y` : ""})</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>Missing {upcomingMemberProfileStatus.missingFields.join(" & ")}</span>
                      </span>
                    )
                  )}
                </div>
              ) : (filteredLiveEvents.length === 0 && !loading) ? (
                <div className="text-xs font-semibold text-slate-400">
                  No upcoming matches scheduled
                </div>
              ) : null}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 text-[#f97316] animate-spin" />
              </div>
            ) : filteredLiveEvents.length === 0 ? (
              <div className="text-center py-2.5 sm:py-3">
                <div className="text-xs font-semibold text-slate-500">
                  {upcomingFamilyFilter !== "ALL"
                    ? `No upcoming matches scheduled for ${selectedMemberDisplayName}`
                    : "No upcoming matches scheduled yet"}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  When tournament draws and match fixtures are published, they will appear here.
                </div>
              </div>
            ) : (
              <div className="max-h-[220px] sm:max-h-[240px] overflow-y-auto pr-1">
                {filteredLiveEvents.map((ev, idx) => {
                  const myReg = myRegistrations.find(r => {
                    if (!isEventMatch(r, ev as any)) return false;
                    if (ev.familyMemberId != null) return String(r.familyMemberId) === String(ev.familyMemberId);
                    if (ev.playerName) return r.playerName?.toLowerCase().trim() === ev.playerName.toLowerCase().trim();
                    if (upcomingFamilyFilter !== "ALL") return isRegistrationForMember(r, upcomingFamilyFilter);
                    return true;
                  }) || myRegistrations.find(r => isEventMatch(r, ev as any));

                  const isConfirmed = myReg?.status === "CONFIRMED";
                  const isNominated = myReg?.captainNomination;
                  const isTeamReg = myReg?.matchType === "TEAM";
                  const regPersonName = myReg?.playerName || user?.fullName || "You";
                  const isSelfNomination = isSelfRelationOrMember(myReg?.relation, myReg?.familyMemberId, myReg?.playerName, user?.fullName);

                  return (
                    <div key={ev.id} className={`mb-1 sm:mb-1.5 last:mb-0 animate-fade-in-up stagger-${(idx % 8) + 1}`}>
                      <EventRow
                        event={ev}
                        onShowInfo={(infoEv) => setActiveInfoEvent(infoEv)}
                        onClick={() => setActiveInfoEvent(ev)}
                      />
                      {isConfirmed && isTeamReg && !ev.isScheduledMatch && (() => {
                        const isCapNomOpen = Boolean(ev.captainNominationOpen || (ev as any)?.rawEvent?.captainNominationOpen);
                        const checkClosed = (st?: string | null) => {
                          if (!st) return false;
                          const s = String(st).toUpperCase().trim();
                          return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
                        };
                        const isEvClosed = checkClosed(ev.status) || checkClosed((ev as any)?.rawEvent?.status);
                        const isNomAllowed = isCapNomOpen && !isEvClosed;

                        return (
                          <div className="flex items-center justify-between px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-b-lg border-x border-b -mt-1 bg-indigo-50/25 border-indigo-100/80">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-500 font-medium">Captaincy Status:</span>
                              <span className={`text-[10px] font-semibold ${myReg?.captainConfirmation ? 'text-emerald-600' : isNominated ? 'text-[#f97316]' : 'text-slate-500'}`}>
                                {myReg?.captainConfirmation ? 'Confirmed Captain' : isNominated ? 'Nominated' : isNomAllowed ? 'Not Nominated' : 'Nominations Closed'}
                              </span>
                            </div>
                            {myReg?.captainConfirmation ? (
                              <span className="text-xs px-2 py-0.5 rounded border bg-emerald-50 text-emerald-600 border-emerald-200 font-semibold cursor-default">
                                Confirmed
                              </span>
                            ) : isNominated ? (
                              isNomAllowed ? (
                                <button
                                  type="button"
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try {
                                      await auctionService.nominateCaptain(ev.id, false);
                                      toast.success("Nomination withdrawn");
                                      fetchData();
                                    } catch {
                                      toast.error("Failed to update nomination");
                                    }
                                  }}
                                  className="text-xs px-2 py-0.5 rounded border bg-orange-50 text-[#f97316] border-orange-200 hover:bg-orange-100 cursor-pointer font-medium"
                                  title="Withdraw Captaincy Nomination"
                                >
                                  Withdraw Nomination
                                </button>
                              ) : (
                                <span className="text-xs px-2 py-0.5 rounded border bg-orange-50 text-[#f97316] border-orange-200 font-semibold cursor-default">
                                  Nominated
                                </span>
                              )
                            ) : isNomAllowed ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNominatingRegId(myReg?.id ?? null);
                                  setSelectedCaptainEventId(ev.id);
                                  setNominateTeamName(myReg?.proposedTeamName || myReg?.teamName || "");
                                  setIsAdminNomination(false);
                                  setIsNominateModalOpen(true);
                                }}
                                className="text-xs px-2 py-0.5 rounded border bg-slate-50 text-indigo-600 border-indigo-200 hover:bg-indigo-50 cursor-pointer font-medium"
                              >
                                {isSelfNomination ? 'Nominate Me as Captain' : `Nominate ${regPersonName} as Captain`}
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-medium italic">
                                Closed
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {/* Open registrations — grouped by tournament with rich sports group view */}
          <div
            id="open-registrations-section"
            className={`rounded-xl bg-white border border-slate-200/90 shadow-2xs transition-all ${
              openTournaments.length === 0 && openRegs.length === 0 && !loading
                ? "p-2 sm:px-3 sm:py-2"
                : "p-2 sm:p-2.5"
            }`}
          >
            <div className={`flex items-center justify-between ${
              openTournaments.length === 0 && openRegs.length === 0 && !loading
                ? "mb-1 pb-1"
                : "mb-2 pb-1.5"
            } border-b border-slate-100`}>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-2xs shrink-0">
                  <Trophy className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <div className="relative flex items-center gap-1.5">
                    <h3 className="text-xs font-bold text-slate-900 leading-tight m-0 mb-0">Open for Registration</h3>
                    <div className="relative inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => setShowOpenRegInfo(prev => !prev)}
                        className="p-1 rounded-full text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer flex items-center justify-center"
                        title="Select sports groups and categories to register yourself or family members"
                        aria-label="Registration Info"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                      {showOpenRegInfo && (
                        <div className="absolute left-0 sm:left-auto top-full mt-1.5 z-30 w-64 sm:w-72 p-2.5 bg-slate-900 text-white text-xs font-medium rounded-xl shadow-lg border border-slate-800 animate-in fade-in slide-in-from-top-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="leading-snug">Select sports groups and categories to register yourself or family members</p>
                            <button
                              type="button"
                              onClick={() => setShowOpenRegInfo(false)}
                              className="text-slate-400 hover:text-white p-0.5 shrink-0 cursor-pointer"
                              title="Close"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              {(openTournaments.length > 0 || openRegs.length > 0) && (
                <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  Active
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
              </div>
            ) : openTournaments.length === 0 && openRegs.length === 0 ? (
              <div className="text-center py-2.5 sm:py-3">
                <div className="text-xs font-semibold text-slate-500">
                  No events open for registration right now
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Check back later or ask your sports admin to open registrations
                </div>
              </div>
            ) : openTournaments.length > 0 ? (
              openTournaments.map((t, tIdx) => renderTournamentCard(t, tIdx, false))
            ) : (
              <div className="max-h-[290px] overflow-y-auto pr-1">
                {openRegs.filter(item => !isDraftSportEvent(item)).map((item, idx) => (
                  <div key={item.id} className={`animate-fade-in-up stagger-${(idx % 8) + 1}`}>
                    <RegCard
                       item={item}
                       onRegister={() => {
                         const isSelfTarget = !upcomingFamilyFilter || upcomingFamilyFilter === "ALL" || upcomingFamilyFilter === "SELF" || upcomingFamilyFilter === "self";
                         handleOpenRegistration(item.uuid ?? item.id, isSelfTarget ? "self" : "family", isSelfTarget ? undefined : upcomingFamilyFilter);
                       }}
                       onView={() => navigate("/sports/auction")}
                       onWithdraw={async (regItem) => {
                         if (!regItem.registrationId) return;
                         if (!(await confirmAction("Withdraw Registration", `Are you sure you want to withdraw your registration for ${regItem.name}?`))) return;
                         const regId = Number(regItem.registrationId);
                         setWithdrawnRegistrationIds(prev => new Set(prev).add(regId));
                         setMyRegistrations(prev => prev.map(r => Number(r.id) === regId ? { ...r, status: "WITHDRAWN" } : r));
                         setOpenTournaments(prev => prev.map(tourney => ({
                           ...tourney,
                           mappedEvents: tourney.mappedEvents.map(ev => {
                             if (Number(ev.registrationId) === regId || Number(ev.id) === Number(regItem.id) || isEventMatch(regItem as any, ev)) {
                               return {
                                 ...ev,
                                 registrationId: undefined,
                                 action: "Register",
                                 progress: 0,
                                 progressColor: "#e2e8f0",
                               };
                             }
                             return ev;
                           })
                         })));
                         setStats(prev => Array.isArray(prev) ? prev.map(s => s.id === 1 ? { ...s, value: Math.max(0, Number(s.value || 0) - 1) } : s) : prev);
                         try {
                           await sportsService.withdraw(regItem.registrationId);
                           toast.success(`Successfully withdrawn from ${regItem.name}`);
                           await fetchData();
                         } catch (err: any) {
                           toast.error(err?.message || "Failed to withdraw registration");
                           fetchData();
                         }
                       }}
                       isAdmin={isSportsAdminUser}
                       toggling={togglingId === item.id}
                       onToggleStatus={async (evt) => {
                         setTogglingId(evt.id);
                         try {
                           const newStatus = evt.status === "REGISTRATION_OPEN" ? "REGISTRATION_CLOSED" : "REGISTRATION_OPEN";
                           await sportsService.updateEventStatus(evt.id, newStatus);
                           toast.success(`Registration ${newStatus === "REGISTRATION_OPEN" ? "reopened" : "closed"} for ${evt.name}`);
                           fetchData();
                         } catch {
                           toast.error("Failed to update status");
                         } finally {
                           setTogglingId(null);
                         }
                       }}
                     />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Closed registrations */}
          {(closedTournaments.length > 0 || closedRegs.length > 0) && (
            <div className="rounded-xl p-2 sm:p-2.5 mt-2 bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Closed Registrations</div>
                <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-red-500/10 text-red-500">
                  {closedTournaments.length > 0
                    ? `${closedTournaments.length} tournament${closedTournaments.length !== 1 ? "s" : ""}`
                    : `${closedRegs.length} event${closedRegs.length !== 1 ? "s" : ""}`}
                </span>
              </div>
              {closedTournaments.length > 0 ? (
                closedTournaments.map((t, tIdx) => renderTournamentCard(t, tIdx, true))
              ) : (
                closedRegs.map((item, idx) => (
                  <div key={item.id} className={`animate-fade-in-up stagger-${(idx % 8) + 1}`}>
                    <RegCard
                      item={item}
                      onRegister={() => { }}
                      onView={() => navigate("/sports/auction")}
                      isAdmin={isSportsAdminUser}
                      toggling={togglingId === item.id}
                      onToggleStatus={async (evt) => {
                        setTogglingId(evt.id);
                        try {
                           const newStatus = evt.status === "REGISTRATION_OPEN" ? "REGISTRATION_CLOSED" : "REGISTRATION_OPEN";
                           await sportsService.updateEventStatus(evt.id, newStatus);
                           toast.success(`Registration ${newStatus === "REGISTRATION_OPEN" ? "reopened" : "closed"} for ${evt.name}`);
                           fetchData();
                         } catch {
                           toast.error("Failed to update status");
                         } finally {
                           setTogglingId(null);
                         }
                      }}
                      onStartAuction={async (evt) => {
                        try {
                          const configs = await auctionService.getAllCommunityConfigs();
                          const matchedConfig = configs.find((c) => c.eventId === evt.id);
                          if (matchedConfig?.id) {
                            if (matchedConfig.status === "DRAFT") {
                              await auctionService.updateStatus(matchedConfig.id, "ACTIVE");
                            }
                            if (matchedConfig.status !== "LIVE" && matchedConfig.status !== "COMPLETED") {
                              await auctionService.updateStatus(matchedConfig.id, "LIVE");
                            }
                          }
                          navigate(`/sports/auction/${evt.id}`);
                        } catch {
                          navigate(`/sports/auction/${evt.id}`);
                        }
                      }}
                      onScheduleMatches={(evt) => {
                        navigate(`/sports/schedule/${evt.id}`);
                      }}
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* Unified Captain Nominations Section — team sports only */}
          {((canManageCaptainNominations && adminTeamEvents.length > 0) || displayedConfirmedTeamRegs.length > 0) && (
            <div className="rounded-xl p-2 sm:p-2.5 mt-2 bg-white border border-slate-200/90 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Captain Nominations</div>
                <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-amber-500/10 text-amber-600">
                  {displayedConfirmedTeamRegs.length > 0 && canManageCaptainNominations && adminTeamEvents.length > 0
                    ? `${displayedConfirmedTeamRegs.length} Nominations · ${adminTeamEvents.length} Admin Events`
                    : canManageCaptainNominations && adminTeamEvents.length > 0
                    ? `${adminTeamEvents.length} Available`
                    : "Registration Confirmed ✓"}
                </span>
              </div>

              <div className="space-y-2">
                {/* User / Member View: Self & Family Nominations for confirmed team events */}
                {displayedConfirmedTeamRegs.length > 0 && (
                  <div className="space-y-1.5">
                    {canManageCaptainNominations && adminTeamEvents.length > 0 && (
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Your & Family Nominations
                      </div>
                    )}
                    {displayedConfirmedTeamRegs.map(reg => {
                      const targetEventId = Number(reg.eventId || reg.event?.id);
                      const capNom = captainRegistration.find(c => Number(c.eventId) === targetEventId);
                      const isNominated = Boolean(capNom?.captainNomination || reg.captainNomination);
                      const isCaptainConfirmed = Boolean(capNom?.captainConfirmation || reg.captainConfirmation);
                      const isSelf = isSelfRelationOrMember(reg.relation, reg.familyMemberId, reg.playerName, user?.fullName);
                      const regPersonName = reg.playerName || (isSelf ? (user?.fullName || "You") : "Member");
                      const actionLabel = isSelf ? "Nominate Me" : `Nominate ${regPersonName}`;

                      const matchingTeamEvent = adminTeamEvents.find(e => Number(e.id) === targetEventId)
                        || openTournaments.flatMap(t => t.mappedEvents || []).find(e => Number(e.id) === targetEventId)
                        || closedTournaments.flatMap(t => t.mappedEvents || []).find(e => Number(e.id) === targetEventId)
                        || openRegs.find(e => Number(e.id) === targetEventId)
                        || closedRegs.find(e => Number(e.id) === targetEventId);

                      const checkClosed = (st?: string | null) => {
                        if (!st) return false;
                        const s = String(st).toUpperCase().trim();
                        return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
                      };
                      const isEventClosed = checkClosed(matchingTeamEvent?.status)
                        || checkClosed((matchingTeamEvent?.rawEvent as any)?.registrationStatus)
                        || checkClosed((matchingTeamEvent?.rawEvent as any)?.status)
                        || checkClosed(reg.event?.registrationStatus)
                        || checkClosed(reg.event?.status)
                        || checkClosed(reg.eventRegistrationStatus);

                      const isCaptainNominationOpen = Boolean(
                        matchingTeamEvent?.captainNominationOpen ||
                        (matchingTeamEvent?.rawEvent as any)?.captainNominationOpen ||
                        reg.event?.captainNominationOpen ||
                        (reg.event as any)?.rawEvent?.captainNominationOpen ||
                        (reg as any).captainNominationOpen
                      ) && !isEventClosed;

                      const rawDate = reg.event?.eventDateStart || reg.eventDateStart;
                      const formattedDate = rawDate && !isNaN(new Date(rawDate).getTime())
                        ? new Date(rawDate).toLocaleDateString("en-IN", { month: "short", day: "numeric" })
                        : "TBD";

                      const teamDisplay = capNom?.teamName || reg.proposedTeamName || reg.teamName;

                      return (
                        <RegCard
                          key={reg.id}
                          item={{
                            id: reg.id,
                            name: reg.event?.name || reg.eventName || "Team Event",
                            date: formattedDate,
                            category: `${reg.event?.sport?.name ?? reg.sportName ?? "Sport"} · ${regPersonName}${!isSelf && reg.relation ? ` (${reg.relation})` : isSelf ? " (Self)" : ""}`,
                            categoryName: reg.category?.name || reg.categoryName,
                            sportEmoji: reg.event?.sportEmoji || reg.sportEmoji,
                            spots: isCaptainConfirmed
                              ? "Confirmed Captain 🏆"
                              : isNominated
                                ? (teamDisplay ? `Nominated: "${teamDisplay}"` : "Nomination Active")
                                : isCaptainNominationOpen
                                  ? "Available for Captaincy"
                                  : "Nominations Closed",
                            progress: isCaptainConfirmed ? 100 : (isNominated ? 50 : 0),
                            progressColor: isCaptainConfirmed ? "#10b981" : isNominated ? "#f97316" : isCaptainNominationOpen ? "#6366f1" : "#94a3b8",
                            dotColor: isCaptainConfirmed ? "#10b981" : isNominated ? "#f97316" : isCaptainNominationOpen ? "#6366f1" : "#94a3b8",
                            action: (isCaptainConfirmed
                              ? "Confirmed"
                              : isNominated
                                ? (isCaptainNominationOpen ? "Withdraw" : "Nominated")
                                : isCaptainNominationOpen
                                  ? actionLabel
                                  : "Nominations Closed") as any,
                            status: reg.event?.registrationStatus || reg.eventRegistrationStatus,
                          }}
                          onView={async () => {
                            if (isCaptainConfirmed) return;
                            if (isNominated) {
                              if (!isCaptainNominationOpen) {
                                toast.error("Captain nominations are closed for this event");
                                return;
                              }
                              try {
                                if (reg.id) {
                                  await sportsService.nominateCaptain(reg.id, false).catch(() => {});
                                }
                                if (targetEventId) {
                                  await auctionService.nominateCaptain(targetEventId, false).catch(() => {});
                                }
                                toast.success("Nomination withdrawn");
                                await fetchData();
                              } catch {
                                toast.error("Failed to withdraw nomination");
                              }
                            } else {
                              if (!isCaptainNominationOpen) {
                                toast.error("Captain nominations are currently closed for this event");
                                return;
                              }
                              setNominatingRegId(reg.id);
                              setSelectedCaptainEventId(targetEventId);
                              setSelectedCaptainEvent(reg.event || { id: targetEventId, name: reg.eventName || reg.event?.name });
                              setIsAdminNomination(false);
                              setNominateTeamName(reg.proposedTeamName || reg.teamName || "");
                              setIsNominateModalOpen(true);
                            }
                          }}
                          onRegister={() => {}}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Admin View: team events only */}
                {canManageCaptainNominations && adminTeamEvents.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {displayedConfirmedTeamRegs.length > 0 && (
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Admin Team Events ({adminTeamEvents.length})
                      </div>
                    )}
                    {adminTeamEvents.map(item => (
                      <div key={item.id}>
                        <RegCard
                          item={{ ...item, action: "Appoint Captain" as any }}
                          onRegister={() => { }}
                          onView={async () => {
                            setSelectedCaptainEventId(item.id);
                            setSelectedCaptainEvent(item);
                            setIsAdminNomination(true);
                            setIsNominateModalOpen(true);
                            setCaptainSearchQuery("");
                            setIsCaptainDropdownOpen(false);
                            await fetchCaptainRegs(item.id, item);
                          }}
                          isAdmin={false}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-2 lg:col-span-1">
          {/* Notifications */}
          <div className="rounded-xl p-2 sm:p-2.5 bg-white border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-indigo-500" />
                <span>Notifications</span>
              </div>
              {notifications.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100">
                  {notifications.length}
                </span>
              )}
            </div>
            <div>
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="w-4 h-4 text-[#f97316] animate-spin" />
                </div>
              ) : notifications.length === 0 ? (
                <p className="text-[11px] text-center py-2 text-slate-400">No new notifications</p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100/80 pr-0.5">
                  {notifications.map((n, i) => (
                    <div key={n.id} className={`flex items-start gap-2 py-1.5 first:pt-0 last:pb-0 animate-fade-in-up stagger-${(i % 8) + 1}`}>
                      <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs flex-shrink-0" style={{ background: n.iconBg, color: n.iconColor }}>
                        {n.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-semibold text-slate-800 leading-snug line-clamp-2">
                          {n.text}
                        </div>
                        {n.bold && n.bold !== n.text && !n.text.includes(n.bold) && (
                          <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                            {n.bold}
                          </div>
                        )}
                        <div className="text-[9px] sm:text-[10px] mt-0.5 font-medium text-slate-400">{n.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Timer */}
          <NextMatchTimer nextMatch={nextMatch} />

          {/* Season Stats */}
          <div className="rounded-xl p-2 sm:p-2.5 bg-white border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>Season Stats</span>
              </div>
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-4 h-4 text-[#f97316] animate-spin" />
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {(() => {
                  const total = activeMyRegistrations.length;
                  const confirmed = confirmedMyRegistrations.length;
                  const teamRegs = confirmedTeamRegistrations.length;
                  const seasonData: [string, string][] = [
                    ["Total Registrations", String(total)],
                    ["Confirmed", `${confirmed} / ${total}`],
                    ["Team Events", String(teamRegs)],
                    ["Upcoming", String(liveEvents.length)],
                  ];
                  return seasonData.map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center py-1 text-[11px]">
                      <span className="text-slate-500 font-medium">{k}</span>
                      <span className="font-bold text-slate-800 px-1.5 py-0.5 rounded bg-slate-50 border border-slate-100/80 tabular-nums text-[10px] sm:text-[11px]">{v}</span>
                    </div>
                  ));
                })()}
              </div>
            )}
          </div>

          {/* Franchises & Squads Quick Card (Hidden per user request) */}
          {/*
          <div className="rounded-xl p-2.5 sm:p-3 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white shadow-md border border-indigo-500/20 text-left relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-15 pointer-events-none">
              <Users className="w-16 h-16 text-indigo-400" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-300 px-2 py-0.5 rounded-md bg-white/10 inline-block">
                Tournament Hub
              </span>
              <h4 className="text-xs font-bold text-white">Teams & Squad Rosters</h4>
              <p className="text-xs text-indigo-200/80 leading-relaxed">
                Explore franchise owners, captains, purse utilization, and full squad player lists.
              </p>
              <Link
                to="/sports/schedule"
                onClick={() => {
                  // Navigate to schedule and activeTab will be ready
                }}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <span>View All Squads</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          */}
        </div>

        {/* Tournament Sponsor Showcase Section - Only shown when real sponsors exist */}
        {sponsors.length > 0 && (
          <div className="lg:col-span-4">
            <TournamentSponsorShowcase
              sponsors={sponsors}
              tournamentName={featuredTournamentName || "Community Tournament"}
            />
          </div>
        )}
        {/* Captain Nomination Modal */}
        {isNominateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-in zoom-in-95 duration-200 text-left">
              {(() => {
                const targetReg = myRegistrations.find(r => r.id === nominatingRegId);
                const targetPersonName = targetReg?.playerName || user?.fullName || "Player";
                const isTargetSelf = isSelfRelationOrMember(targetReg?.relation, targetReg?.familyMemberId, targetReg?.playerName, user?.fullName);
                const targetRelation = isTargetSelf ? "Self" : (targetReg?.relation || "Family Member");
                const selectedRegObject = selectedRegForNomination ? captainRegs.find(r => r.id === selectedRegForNomination) : null;

                return (
                  <>
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h3 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                          <Crown className="w-5 h-5 text-amber-500" />
                          {isAdminNomination
                            ? `Appoint Captain${selectedCaptainEvent?.name ? ` — ${selectedCaptainEvent.name}` : ""}`
                            : `Nominate Captain: ${targetPersonName}`}
                        </h3>
                        <p className="text-xs mt-1 text-slate-500">
                          {isAdminNomination
                            ? (selectedCaptainEvent?.name
                                ? `Select a confirmed registrant from ${selectedCaptainEvent.name} and assign a team name`
                                : "Select a confirmed registrant and assign a team name")
                            : `Propose team name for ${targetPersonName} (${targetRelation})`}
                        </p>
                      </div>
                      <button
                        onClick={handleCloseNominateModal}
                        className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                            {isAdminNomination ? "Select Registrant" : "Nominated Person"}
                          </label>
                          {isAdminNomination && selectedCaptainEvent?.name && (
                            <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 max-w-[210px] truncate">
                              {selectedCaptainEvent.name}
                            </span>
                          )}
                        </div>

                        {isAdminNomination ? (
                          <div className="relative" ref={captainDropdownRef}>
                            {/* Search Input & Dropdown Toggle */}
                            <div className="relative flex items-center">
                              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                              <input
                                id="nomination-registrant-search"
                                type="text"
                                placeholder={
                                  selectedRegObject
                                    ? `${selectedRegObject.playerName || (selectedRegObject as any).user?.fullName} selected — Type to search other players...`
                                    : "Search registered player by name, flat, phone..."
                                }
                                value={captainSearchQuery}
                                onChange={(e) => {
                                  setCaptainSearchQuery(e.target.value);
                                  if (!isCaptainDropdownOpen) setIsCaptainDropdownOpen(true);
                                }}
                                onFocus={() => setIsCaptainDropdownOpen(true)}
                                className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl pl-10 pr-10 py-2.5 outline-none focus:border-indigo-500 focus:bg-white text-xs font-semibold transition-all shadow-2xs"
                              />
                              {captainSearchQuery ? (
                                <button
                                  type="button"
                                  onClick={() => setCaptainSearchQuery("")}
                                  className="absolute right-3 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                                  title="Clear search"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setIsCaptainDropdownOpen(prev => !prev)}
                                  className="absolute right-3 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                                  title="Toggle player list"
                                >
                                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isCaptainDropdownOpen ? "rotate-180" : ""}`} />
                                </button>
                              )}
                            </div>

                            {/* Selected Registrant Card Preview (shown when a registrant is picked and dropdown is closed) */}
                            {selectedRegObject && !isCaptainDropdownOpen && (
                              <div className="mt-2 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100/90 flex items-center justify-between gap-2.5 animate-in fade-in duration-150">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                                    👤
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                      <span>{selectedRegObject.playerName || (selectedRegObject as any).user?.fullName || "Player"}</span>
                                      {selectedRegObject.relation && (
                                        <span className="text-[10px] font-normal text-slate-500">
                                          ({selectedRegObject.relation})
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-2">
                                      {(selectedRegObject.flatNumber || (selectedRegObject as any).flatNo) && (
                                        <span>{formatFlatLabel(selectedRegObject.flatNumber || (selectedRegObject as any).flatNo, (selectedRegObject as any).user?.block || (selectedRegObject as any).block)}</span>
                                      )}
                                      {selectedRegObject.phone && <span>· Ph: {selectedRegObject.phone}</span>}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {selectedRegObject.captainConfirmation ? (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                      Confirmed 🏆
                                    </span>
                                  ) : selectedRegObject.captainNomination ? (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                      Nominated
                                    </span>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRegForNomination(null);
                                      setIsCaptainDropdownOpen(true);
                                    }}
                                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold px-1.5 py-0.5 rounded hover:bg-indigo-100 transition-colors cursor-pointer"
                                  >
                                    Change
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Dropdown Menu */}
                            {isCaptainDropdownOpen && (
                              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
                                <div className="p-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-500">
                                  <span className="font-semibold">
                                    {filteredCaptainRegs.length} registered player{filteredCaptainRegs.length !== 1 ? "s" : ""}
                                  </span>
                                  {selectedCaptainEvent?.name && (
                                    <span className="text-slate-400 truncate max-w-[180px] font-medium">{selectedCaptainEvent.name}</span>
                                  )}
                                </div>

                                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-0.5">
                                  {loadingCaptains ? (
                                    <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-400">
                                      <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                                      <span className="text-xs font-medium">Loading registered players...</span>
                                    </div>
                                  ) : filteredCaptainRegs.length === 0 ? (
                                    <div className="py-6 text-center text-slate-400 px-4">
                                      <p className="text-xs font-semibold text-slate-600">No matching players found</p>
                                      <p className="text-[11px] text-slate-400 mt-0.5">
                                        {captainSearchQuery
                                          ? `No player matches "${captainSearchQuery}"`
                                          : `No confirmed registrations found for ${selectedCaptainEvent?.name || "this event"}`}
                                      </p>
                                    </div>
                                  ) : (
                                    filteredCaptainRegs.map(reg => {
                                      const isSelected = selectedRegForNomination === reg.id;
                                      const pName = reg.playerName || (reg as any).user?.fullName || "Member";
                                      const flat = reg.flatNumber || (reg as any).flatNo;
                                      const rel = reg.relation;

                                      return (
                                        <button
                                          type="button"
                                          key={reg.id}
                                          onClick={() => {
                                            setSelectedRegForNomination(reg.id);
                                            if (reg.proposedTeamName && !nominateTeamName) {
                                              setNominateTeamName(reg.proposedTeamName);
                                            }
                                            setIsCaptainDropdownOpen(false);
                                            setCaptainSearchQuery("");
                                          }}
                                          className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                            isSelected ? "bg-indigo-50/80 hover:bg-indigo-50" : "hover:bg-slate-50"
                                          }`}
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                              isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
                                            }`}>
                                              {rel && rel.toLowerCase() !== "self" ? "👥" : "👤"}
                                            </div>
                                            <div className="min-w-0">
                                              <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                                <span className={isSelected ? "text-indigo-900" : ""}>{pName}</span>
                                                {rel && (
                                                  <span className="text-[10px] font-normal text-slate-500">({rel})</span>
                                                )}
                                              </div>
                                              <div className="text-[11px] text-slate-500 font-medium truncate flex items-center gap-1.5 mt-0.5">
                                                {flat && <span>{formatFlatLabel(flat, (reg as any).user?.block || (reg as any).block)}</span>}
                                                {reg.phone && <span>· {reg.phone}</span>}
                                                {reg.proposedTeamName && (
                                                  <span className="text-amber-700 font-semibold truncate">
                                                    · Team: "{reg.proposedTeamName}"
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          </div>

                                          <div className="flex items-center gap-1.5 shrink-0">
                                            {reg.captainConfirmation ? (
                                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                                Confirmed 🏆
                                              </span>
                                            ) : reg.captainNomination ? (
                                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                                Nominated
                                              </span>
                                            ) : null}
                                            {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                                          </div>
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                                {isTargetSelf ? "👤" : "👥"}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 truncate">
                                  {targetPersonName}
                                </div>
                                <div className="text-xs text-slate-500 font-medium truncate">
                                  {targetRelation} {targetReg?.event?.name ? `· ${targetReg.event.name}` : ""}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 whitespace-nowrap shrink-0">
                              {isTargetSelf ? "Self" : "Family Member"}
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <label htmlFor="nominate-team-name-input" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                          {isAdminNomination ? "Assigned Team Name" : "Proposed Team Name"}
                        </label>
                        <input
                          id="nominate-team-name-input"
                          name="nominateTeamName"
                          type="text"
                          autoFocus={!isAdminNomination}
                          placeholder={`e.g. ${targetPersonName.split(' ')[0]}'s Warriors`}
                          className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 transition-all text-xs font-medium"
                          value={nominateTeamName}
                          onChange={(e) => setNominateTeamName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleNominateSubmit()}
                        />
                      </div>

                      <div className="pt-2 flex gap-3">
                        <button
                          onClick={handleCloseNominateModal}
                          className="flex-1 px-4 py-2.5 bg-slate-100 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-200 transition-all border border-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleNominateSubmit}
                          disabled={isSubmittingNomination || !nominateTeamName.trim() || (isAdminNomination && !selectedRegForNomination)}
                          className="flex-1 px-4 py-2.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-orange-500/20 disabled:opacity-50 disabled:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {isSubmittingNomination ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            isAdminNomination ? "Confirm Appointment" : "Nominate"
                          )}
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* ── Tournament Details & Rules Modal ── */}
        {isDetailsModalOpen && (
          <Suspense fallback={null}>
            <TournamentDetailsModal
              isOpen={isDetailsModalOpen}
              onClose={() => setIsDetailsModalOpen(false)}
              tournament={detailsModalTournament}
              onRegisterEvent={(eventIdOrUuid) => {
                const memberVal = selectedMemberByTournament[detailsModalTournament?.id] ?? (detailsModalTournament?.id ? selectedMemberByTournament[String(detailsModalTournament.id)] : undefined) ?? "self";
                const isSelf = memberVal === "self";
                const memberId = isSelf ? undefined : memberVal;
                handleOpenRegistration(eventIdOrUuid, isSelf ? "self" : "family", memberId);
              }}
              onViewSchedule={(tournamentId) => {
                navigate(`/sports/schedule/${tournamentId}`);
              }}
            />
          </Suspense>
        )}

        {/* ── Mobile Registration Modal Popup ── */}
        {regModalState.open && regModalState.eventUuid && (
          <Suspense fallback={null}>
            <SportsRegister
              isModal={true}
              eventUuid={regModalState.eventUuid}
              initialFor={regModalState.forType}
              initialMemberId={regModalState.memberId}
              familyMembers={familyMembers}
              onClose={() => setRegModalState({ open: false, forType: "self" })}
              onSuccess={() => {
                setRegModalState({ open: false, forType: "self" });
                window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
              }}
            />
          </Suspense>
        )}

        {/* ── Your Registrations Modal ── */}
        {activeStatsModal === "registrations" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-2xl w-full p-4 sm:p-6 space-y-4 max-h-[88vh] overflow-hidden flex flex-col text-left">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-[#f97316]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900 m-0 mb-0">
                        Your Registrations
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">
                        {activeMyRegistrations.length} Registered
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 m-0">
                      Sports tournaments & events you and your family are registered for
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStatsModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body - Registration List */}
              <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
                {activeMyRegistrations.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-800">No active registrations found</p>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                      You haven&apos;t registered for any sports events yet. Browse open registrations below to join!
                    </p>
                  </div>
                ) : (
                  activeMyRegistrations.map((reg) => {
                    const isConfirmed = reg.status === "CONFIRMED";
                    const isPending = reg.status === "PENDING" || reg.status === "REGISTERED";
                    const statusColor = isConfirmed
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : isPending
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-slate-50 text-slate-600 border-slate-200";

                    return (
                      <div
                        key={reg.id}
                        className="p-3 sm:p-3.5 rounded-xl border border-slate-100 hover:border-indigo-100 bg-slate-50/50 hover:bg-white transition-all space-y-2 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-bold text-slate-900">
                                {reg.event?.name || "Sports Event"}
                              </span>
                              {reg.event?.sport?.name && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  {reg.event.sport.name}
                                </span>
                              )}
                            </div>
                            {reg.category?.name && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                Category: <strong className="text-slate-700">{reg.category.name}</strong>
                              </p>
                            )}
                          </div>

                          <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase tracking-wider ${statusColor}`}>
                            {reg.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            {reg.playerName && (
                              <span className="text-[10px] font-semibold text-slate-700 inline-flex items-center gap-1">
                                👤 <span>{reg.playerName}</span>
                                {reg.relation && !isSelfRelationOrMember(reg.relation) && (
                                  <span className="text-[10px] text-slate-400">({reg.relation})</span>
                                )}
                              </span>
                            )}
                            {reg.matchType && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                                {reg.matchType.replace(/_/g, " ")}
                              </span>
                            )}
                            {reg.captainNomination && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                👑 {reg.captainConfirmation ? "Confirmed Captain" : "Captain Nominee"}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {["PENDING", "REGISTERED", "CONFIRMED"].includes(String(reg.status || "").toUpperCase().trim()) && (() => {
                              const checkClosed = (st?: string | null) => {
                                if (!st) return false;
                                const s = String(st).toUpperCase().trim();
                                return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
                              };
                              const isClosed = checkClosed(reg.eventRegistrationStatus)
                                || checkClosed((reg.event as any)?.registrationStatus)
                                || checkClosed((reg.event as any)?.status);

                              if (isClosed && !canAccessAdminSports) {
                                return (
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shadow-2xs">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      <span>Registered</span>
                                    </span>
                                    <span
                                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200 inline-flex items-center gap-1"
                                      title="Registration is closed for this event"
                                    >
                                      <Lock className="w-2.5 h-2.5 text-slate-400" />
                                      <span>Registration Closed</span>
                                    </span>
                                  </div>
                                );
                              }

                              return (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const evName = reg.event?.name || reg.eventName || "this event";
                                    if (!(await confirmAction("Unregister", `Are you sure you want to unregister ${reg.playerName || "yourself"} from ${evName}? You will lose your reserved spot.`))) return;
                                    const regId = Number(reg.id);
                                    if (!isNaN(regId) && regId > 0) {
                                      setWithdrawnRegistrationIds(prev => new Set(prev).add(regId));
                                      setMyRegistrations(prev => prev.map(r => Number(r.id) === regId ? { ...r, status: "WITHDRAWN" } : r));
                                      setOpenTournaments(prev => prev.map(tourney => ({
                                        ...tourney,
                                        mappedEvents: tourney.mappedEvents.map(ev => {
                                          if (Number(ev.registrationId) === regId || Number(ev.id) === Number(reg.eventId) || isEventMatch(reg, ev)) {
                                            return {
                                              ...ev,
                                              registrationId: undefined,
                                              action: "Register",
                                              progress: 0,
                                              progressColor: "#e2e8f0",
                                              rawEvent: {
                                                ...ev.rawEvent,
                                                myRegistrationId: null,
                                                myRegistrationStatus: "WITHDRAWN",
                                              },
                                            };
                                          }
                                          return ev;
                                        })
                                      })));
                                      setStats(prev => Array.isArray(prev) ? prev.map(s => s.id === 1 ? { ...s, value: Math.max(0, Number(s.value || 0) - 1) } : s) : prev);
                                      try {
                                        try {
                                          await sportsService.withdraw(regId);
                                        } catch (withdrawErr: any) {
                                          const msg = String(withdrawErr?.message || withdrawErr?.response?.data?.message || "");
                                          if (canAccessAdminSports && (msg.toLowerCase().includes("started") || msg.toLowerCase().includes("organizer"))) {
                                            await sportsService.rejectRegistration(regId, "Withdrawn by Admin");
                                          } else {
                                            throw withdrawErr;
                                          }
                                        }
                                        toast.success(`Unregistered from ${evName}`);
                                        window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
                                      } catch (err: any) {
                                        const msg = err?.message || err?.response?.data?.message || "Failed to unregister";
                                        toast.error(msg);
                                        fetchData();
                                      }
                                    }
                                  }}
                                  className="text-[10px] font-bold px-2 py-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer transition-colors inline-flex items-center gap-1"
                                  title="Unregister from this event"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Unregister</span>
                                </button>
                              );
                            })()}
                            {canAccessAdminSports && (
                              <Link
                                to="/sports/my-sports"
                                onClick={() => setActiveStatsModal(null)}
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-1"
                              >
                                Manage →
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-shrink-0">
                {canAccessAdminSports ? (
                  <Link
                    to="/sports/my-sports"
                    onClick={() => setActiveStatsModal(null)}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
                  >
                    Go to My Sports Dashboard →
                  </Link>
                ) : <span />}
                <button
                  type="button"
                  onClick={() => setActiveStatsModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Live Events Modal ── */}
        {activeStatsModal === "live_events" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-2xl w-full p-4 sm:p-6 space-y-4 max-h-[88vh] overflow-hidden flex flex-col text-left">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 flex-shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-[#10b981]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold text-slate-900 m-0 mb-0">
                        Live & Running Events
                      </h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                        {liveEvents.filter(e => e.status === "LIVE").length} Active
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 m-0">
                      Live sports matches and upcoming event schedules
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStatsModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body - Live Events List */}
              <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
                {liveEvents.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-3">
                      <Zap className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-800">No events running right now</p>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                      Check the tournaments schedule to see upcoming draws and fixtures.
                    </p>
                  </div>
                ) : (
                  liveEvents.map((ev) => {
                    const isLive = ev.status === "LIVE";
                    return (
                      <div
                        key={ev.id}
                        className={`p-3.5 rounded-xl border transition-all space-y-2 shadow-2xs ${
                          isLive
                            ? "bg-emerald-50/40 border-emerald-200 hover:border-emerald-300"
                            : "bg-slate-50/50 border-slate-100 hover:bg-white hover:border-indigo-100"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-bold text-slate-900">{ev.name}</span>
                              {ev.roundName && (() => {
                                const stageKey = getMatchStage({ roundName: ev.roundName, groupName: ev.matchData?.groupName });
                                const stageMeta = getStageMeta(stageKey);
                                return (
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${stageMeta.badgeClass}`}>
                                    {formatRoundStageLabel(ev.roundName, ev.matchData?.groupName, stageKey)}
                                  </span>
                                );
                              })()}
                              {ev.subtitle && (
                                <span className="text-[10px] text-slate-500 font-medium">{ev.subtitle}</span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                              <span>📍 {ev.venue || "Community Arena"}</span>
                              {ev.category && <span>· Category: {ev.category}</span>}
                            </p>
                          </div>

                          <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase tracking-wider inline-flex items-center gap-1 ${ isLive ? "bg-emerald-100 text-emerald-800 border-emerald-300 animate-pulse" : "bg-orange-50 text-[#f97316] border-orange-200" }`}>
                            {isLive && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-ping" />}
                            {ev.statusText || (isLive ? "LIVE NOW" : "UPCOMING")}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs flex-wrap">
                          <div className="text-xs text-slate-500">
                            {ev.statusSub ? `Status: ${ev.statusSub}` : "Scheduled Match"}
                          </div>
                          <Link
                            to="/sports/schedule"
                            onClick={() => setActiveStatsModal(null)}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline inline-flex items-center gap-1"
                          >
                            View Draws & Schedule →
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-shrink-0">
                <Link
                  to="/sports/schedule"
                  onClick={() => setActiveStatsModal(null)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
                >
                  View Full Schedule & Fixtures →
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveStatsModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Match & Event Fixture Details Modal ── */}
        {activeInfoEvent && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setActiveInfoEvent(null)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto text-left animate-in zoom-in-95 duration-200 relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                    {activeInfoEvent.isScheduledMatch ? (
                      <Swords className="w-5 h-5 text-indigo-600" />
                    ) : (
                      <Trophy className="w-5 h-5 text-amber-500" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 m-0 leading-tight">
                        {activeInfoEvent.isScheduledMatch ? "Match Fixture Details" : "Tournament Event Details"}
                      </h3>
                      {activeInfoEvent.status === "LIVE" ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          LIVE NOW
                        </span>
                      ) : activeInfoEvent.status === "COMPLETED" ? (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          COMPLETED
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          UPCOMING
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 m-0 line-clamp-1">
                      {activeInfoEvent.subtitle || `${activeInfoEvent.tournamentName || "Tournament"} · ${activeInfoEvent.category || "Match"}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveInfoEvent(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Matchup Versus Card (for scheduled matches) */}
              {activeInfoEvent.isScheduledMatch && (
                <div className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-br from-slate-50 via-indigo-50/25 to-slate-50 border border-slate-200/90 text-center relative overflow-hidden">
                  <div className="grid grid-cols-11 items-center gap-2">
                    {/* Team / Side A */}
                    <div className="col-span-5 text-left min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Home / Side A</span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 block truncate" title={activeInfoEvent.teamAName || activeInfoEvent.userSideName || "Team A"}>
                        {activeInfoEvent.teamAName || activeInfoEvent.userSideName || "Team A"}
                      </span>
                      {activeInfoEvent.scoreTeamA != null && (
                        <span className="text-base sm:text-lg font-black text-indigo-700 block mt-0.5">
                          {activeInfoEvent.scoreTeamA}
                        </span>
                      )}
                    </div>

                    {/* VS Badge */}
                    <div className="col-span-1 flex items-center justify-center">
                      <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-extrabold flex items-center justify-center border border-indigo-200 shadow-2xs">
                        VS
                      </span>
                    </div>

                    {/* Team / Side B */}
                    <div className="col-span-5 text-right min-w-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Away / Side B</span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 block truncate" title={activeInfoEvent.teamBName || activeInfoEvent.opponentSideName || "Team B"}>
                        {activeInfoEvent.teamBName || activeInfoEvent.opponentSideName || "Team B"}
                      </span>
                      {activeInfoEvent.scoreTeamB != null && (
                        <span className="text-base sm:text-lg font-black text-indigo-700 block mt-0.5">
                          {activeInfoEvent.scoreTeamB}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Match / Event Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                {/* Tournament */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1 text-[11px]">
                    <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Tournament</span>
                  </div>
                  <div className="font-bold text-slate-900 line-clamp-1">
                    {activeInfoEvent.tournamentName || "Community Sports Championship"}
                  </div>
                </div>

                {/* Championship / Category */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1 text-[11px]">
                    <Medal className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>Championship / Event</span>
                  </div>
                  <div className="font-bold text-slate-900 line-clamp-1">
                    {activeInfoEvent.eventName || activeInfoEvent.category || "Main Draw"}
                  </div>
                </div>

                {/* Fixture Round / Stage */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1 text-[11px]">
                    <Swords className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>Round / Stage</span>
                  </div>
                  <div className="font-bold text-slate-900">
                    {activeInfoEvent.roundName || (activeInfoEvent.matchData?.roundName || activeInfoEvent.matchData?.round?.replace(/_/g, " ") || "Fixture Scheduled")}
                    {activeInfoEvent.matchNumber ? ` · Match #${activeInfoEvent.matchNumber}` : ""}
                  </div>
                </div>

                {/* Schedule Date & Time */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1 text-[11px]">
                    <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>Schedule & Timing</span>
                  </div>
                  <div className="font-bold text-slate-900">
                    {activeInfoEvent.targetDate
                      ? format(activeInfoEvent.targetDate, "EEE, MMM d, yyyy · h:mm a")
                      : (activeInfoEvent.statusText || "Fixture Scheduled")}
                  </div>
                  {activeInfoEvent.targetDate && activeInfoEvent.targetDate.getTime() > Date.now() && (
                    <div className="mt-1">
                      <CompactMatchBadge targetDate={activeInfoEvent.targetDate} />
                    </div>
                  )}
                </div>

                {/* Venue & Location */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 sm:col-span-2">
                  <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1 text-[11px]">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Venue & Court Location</span>
                  </div>
                  <div className="font-bold text-slate-900">
                    {activeInfoEvent.venue || activeInfoEvent.venueName || "Community Sports Arena"}
                  </div>
                  {activeInfoEvent.courtName && (
                    <div className="text-slate-500 text-[11px] mt-0.5">
                      Court / Table: <span className="font-semibold text-slate-700">{activeInfoEvent.courtName}</span>
                    </div>
                  )}
                </div>

                {/* Registered Participant */}
                <div className="p-2.5 rounded-xl bg-indigo-50/50 border border-indigo-100 sm:col-span-2 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">👤</span>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-indigo-600">Registered Participant</div>
                      <div className="text-xs font-bold text-slate-900">
                        {activeInfoEvent.playerName || user?.fullName || "You"}
                        {activeInfoEvent.relation && !isSelfRelationOrMember(activeInfoEvent.relation) && (
                          <span className="text-slate-500 font-medium ml-1">({activeInfoEvent.relation})</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white text-indigo-700 border border-indigo-200 shadow-2xs">
                    {activeInfoEvent.isScheduledMatch ? "⚔️ Official Fixture" : "Confirmed Registration"}
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 flex-wrap">
                <Link
                  to="/sports/schedule"
                  onClick={() => setActiveInfoEvent(null)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition"
                >
                  View Tournament Draws & Brackets →
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveInfoEvent(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════ PARTNER NOMINATION MODAL ════════════════════ */}
        {partnerModalState.open && partnerModalState.registration && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full p-3.5 sm:p-5 space-y-3 sm:space-y-4 max-h-[85vh] sm:max-h-[90vh] overflow-y-auto safe-area-bottom text-left">
              <div className="flex items-start justify-between gap-2 sm:gap-3 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-slate-900 truncate m-0 mb-0">
                      {partnerModalState.registration.partnerUserId ? "Change Partner" : "Nominate Partner"}
                    </h3>
                    <p className="text-xs text-slate-500 truncate m-0">
                      {partnerModalState.registration.eventName || partnerModalState.registration.event?.name}
                      {partnerModalState.registration.categoryName || partnerModalState.registration.category?.name ? ` · ${partnerModalState.registration.categoryName || partnerModalState.registration.category?.name}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPartnerModalState({ open: false, registration: null, selectedPartner: null, saving: false })}
                  className="p-2 sm:p-1.5 min-h-[40px] sm:min-h-0 min-w-[40px] sm:min-w-0 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5 sm:w-4 sm:h-4" />
                </button>
              </div>

              <Suspense fallback={<div className="h-24 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin text-indigo-600" /></div>}>
                <SportsPartnerSelector
                  selectedPartner={partnerModalState.selectedPartner}
                  onChange={(partner) => {
                    setPartnerModalState(prev => ({
                      ...prev,
                      selectedPartner: partner,
                    }));
                  }}
                  matchType={partnerModalState.registration.matchType || "DOUBLES"}
                  currentGender={(partnerModalState.registration as any)?.gender || (user as any)?.gender}
                  currentUserId={user?.userId || (user as any)?.id}
                  currentFamilyMemberId={(partnerModalState.registration as any)?.familyMemberId}
                  currentUserName={(partnerModalState.registration as any)?.playerName || user?.fullName}
                  communityId={user?.communityId}
                  familyMembers={familyMembers}
                  disabled={partnerModalState.saving}
                  eventId={partnerModalState.registration?.eventId || (partnerModalState.registration as any)?.event?.id}
                />
              </Suspense>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPartnerModalState({ open: false, registration: null, selectedPartner: null, saving: false })}
                  disabled={partnerModalState.saving}
                  className="px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl border border-slate-200 text-[13px] sm:text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePartner}
                  disabled={partnerModalState.saving}
                  className="px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-[13px] sm:text-xs font-bold text-white transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {partnerModalState.saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {partnerModalState.selectedPartner?.userId ? "Send Partner Invite" : "Save as Open Pool"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
