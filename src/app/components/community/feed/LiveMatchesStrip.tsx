import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { Radio, X, Trophy, Play, Activity, ExternalLink, Search, ChevronRight, ChevronLeft, Flame, CheckCircle2, RotateCw, Loader2, Calendar, Clock, Sliders, Sparkles, Info, Phone, Mail, UserRound, Edit3 } from "lucide-react";
import { toast } from "sonner";
import { tournamentService, type FeedLiveMatch, type LiveMatchStateData, type GenericMatchState, type ScoringConfig, type TossDecision } from "../../../../services/sports/tournamentService";
import { sportsEventService } from "../../../../services/sports/sportsEventService";
import { isByeMatch, isPlaceholderOrTbd, propagateByeAdvancements } from "../../../../utils/sportsValidationUtils";
import { stompClient } from "../../../../services/chat/stompClient";
import { apiClient, getStoredUser } from "../../../../services/common/apiClient";
import { useAuth } from "../../../../contexts/AuthContext";
import { isModuleEnabledForUser } from "../../../../constants/modules";
import { CREATE_EDIT_SPORTS_MAIN } from "../../../../constants/permissions";
import { LiveMatchView } from "../../sports/LiveMatchView";
import { GenericLiveMatchView } from "../../sports/GenericLiveMatchView";
import { LiveScoringPanel } from "../../sports/LiveScoringPanel";
import { GenericLiveScoringPanel, isIndividualSport } from "../../sports/GenericLiveScoringPanel";
import { RaceScoringPanel } from "../../sports/RaceScoringPanel";
import { MatchScoringRulesModal } from "../../sports/MatchScoringRulesModal";
import { MatchScoringSetupModal } from "../../sports/MatchScoringSetupModal";
import type { HouseRulesConfig } from "../../sports/utils/cricketUtils";
import { clearSetupDraft, hasCricketLiveOrTossProgress } from "../../sports/utils/cricketResume";
import { getSportType, isCricketSport, isTimeSport } from "../../sports/utils/sportScoringConstants";
import { TeamLogoBadge } from "../../sports/teams/TeamLogoBadge";
import { compareMatchesByStageOrder } from "../../../../utils/sportsStageUtils";

const POLL_MS = 60_000;
const MAX_CARDS = 3;
const DISMISS_KEY = "feedLiveStripDismissed";

interface LiveStripCache {
  matches: FeedLiveMatch[];
  timestamp: number;
}
let stripCache: LiveStripCache | null = null;
const STRIP_CACHE_TTL_MS = 60_000;

function loadDismissed(): number[] {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

function getSportEmoji(sport?: string): string {
  if (!sport) return "🏆";
  const s = sport.toLowerCase();
  if (s.includes("cricket")) return "🏏";
  if (s.includes("badminton")) return "🏸";
  if (s.includes("football") || s.includes("soccer")) return "⚽";
  if (s.includes("tennis")) return "🎾";
  if (s.includes("table tennis") || s.includes("tt") || s.includes("ping pong")) return "🏓";
  if (s.includes("basketball")) return "🏀";
  if (s.includes("volleyball")) return "🏐";
  if (s.includes("carrom")) return "🎯";
  if (s.includes("chess")) return "♟️";
  if (s.includes("pickleball")) return "🏓";
  if (s.includes("swimming")) return "🏊";
  return "🏆";
}

interface MatchSideContact {
  sideName: string;
  contactName?: string;
  phone?: string;
  email?: string;
  role?: string;
}

function normalizeContactMatch(value: unknown): string {
  return String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function firstContactValue(...values: unknown[]): string | undefined {
  const value = values.find((candidate) => typeof candidate === "string" && candidate.trim());
  return typeof value === "string" ? value.trim() : undefined;
}

function getMatchSideContact(
  match: FeedLiveMatch,
  side: "A" | "B",
  registrations: any[],
  teams: any[]
): MatchSideContact {
  const sideName = side === "A" ? match.teamAName : match.teamBName;
  const sideId = side === "A" ? match.teamAId : match.teamBId;
  const normalizedName = normalizeContactMatch(sideName);
  const matchingTeam = teams.find((team) => {
    const teamNames = [team.teamName, team.name, team.displayName].map(normalizeContactMatch).filter(Boolean);
    const nameMatch = Boolean(normalizedName && teamNames.includes(normalizedName));
    const idMatch = sideId != null && Number(team.id ?? team.teamId) === Number(sideId);
    return nameMatch || (idMatch && teamNames.length === 0);
  });

  const registration = registrations.find((entry) => {
    const participantIds = [entry.id, entry.playerId, entry.participantUserId, entry.user?.id, entry.familyMember?.id];
    const idMatch = !matchingTeam && sideId != null && participantIds.some((id) => id != null && Number(id) === Number(sideId));
    const participantNames = [entry.playerName, entry.name, entry.user?.fullName, entry.familyMember?.name, entry.participant?.name];
    const nameMatch = participantNames.some((name) => {
      const normalizedParticipant = normalizeContactMatch(name);
      return normalizedParticipant && normalizedName && (normalizedParticipant === normalizedName || normalizedParticipant.includes(normalizedName) || normalizedName.includes(normalizedParticipant));
    });
    return idMatch || nameMatch;
  });

  if (registration) {
    const player = registration.player || registration.familyMember || registration.participant || {};
    const playerPhone = firstContactValue(
      player.phone,
      registration.playerPhone,
      registration.phone,
      registration.partner?.phone,
      registration.partnerPhone
    );
    const familyHeadPhone = firstContactValue(
      registration.user?.phone,
      registration.familyMember?.user?.phone,
      registration.parent?.phone,
      registration.familyHead?.phone
    );
    const phone = playerPhone || familyHeadPhone;
    if (phone) {
      return {
        sideName,
        contactName: firstContactValue(player.fullName, player.name, registration.playerName, registration.user?.fullName, sideName),
        phone,
        email: firstContactValue(player.email, registration.email, registration.user?.email),
        role: playerPhone ? "Player" : "Family head",
      };
    }
  }

  if (matchingTeam) {
    const captain = matchingTeam.captainUser || matchingTeam.captain || matchingTeam.ownerUser || matchingTeam.owner || {};
    const teamCaptainPhone = firstContactValue(
      matchingTeam.captainPhone,
      captain.phone,
      captain.mobile,
      matchingTeam.ownerUser?.phone,
      matchingTeam.ownerPhone
    );
    if (teamCaptainPhone) {
      return {
        sideName,
        contactName: firstContactValue(captain.fullName, captain.name, matchingTeam.captainName, matchingTeam.ownerName),
        phone: teamCaptainPhone,
        email: firstContactValue(captain.email, matchingTeam.captainEmail),
        role: "Team captain",
      };
    }
  }

  // Team schedules can expose a captain registration even when the teams endpoint omits its user object.
  const captainRegistration = registrations.find((entry) => {
    const teamName = normalizeContactMatch(entry.proposedTeamName || entry.teamName);
    return (entry.captainConfirmation || entry.isCaptain) && teamName && normalizedName && teamName === normalizedName;
  });
  const captainPhone = firstContactValue(captainRegistration?.phone, captainRegistration?.user?.phone);
  return {
    sideName,
    contactName: firstContactValue(captainRegistration?.playerName, captainRegistration?.user?.fullName),
    phone: captainPhone,
    email: firstContactValue(captainRegistration?.email, captainRegistration?.user?.email),
    role: captainPhone ? "Team captain" : undefined,
  };
}

function getRoundStageLabel(roundName?: string | null): string | null {
  if (!roundName?.trim()) return null;
  const value = roundName.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (/THIRD_PLACE|3RD_PLACE/.test(value)) return "3RD PLACE";
  if (/(^|_)GRAND_FINAL($|_)/.test(value)) return "GRAND FINAL";
  if (/(^|_)SUPER_FINAL($|_)/.test(value)) return "SUPER FINAL";
  if (/(^|_)ELIMINATOR($|_)/.test(value)) return "ELIMINATOR";
  const qualifierMatch = value.match(/(^|_)QUALIFIER_?(\d)?($|_)/);
  if (qualifierMatch) return qualifierMatch[2] ? `QUALIFIER ${qualifierMatch[2]}` : "QUALIFIER";
  if (/SEMI.?FINAL|(^|_)SF($|_)/.test(value)) return "SEMI-FINAL";
  if (/QUARTER.?FINAL|(^|_)QF($|_)/.test(value)) return "QUARTER-FINAL";
  if (/(^|_)FINAL($|_)/.test(value) || value === "F") return "FINAL";
  const roundMatch = value.match(/ROUND_OF_(\d+)|^R(\d+)$/);
  if (roundMatch) return `ROUND OF ${roundMatch[1] || roundMatch[2]}`;
  return null;
}

function formatCompletedTime(iso?: string | null): string {
  if (!iso) return "Completed";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "Completed";
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24 && d.getDate() === now.getDate()) {
      return `Today, ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    }
    if (diffHours < 48) {
      return `Yesterday, ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    }
    return d.toLocaleDateString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch {
    return "Completed";
  }
}

const isLiveStatus = (status?: string, hasScores?: boolean) => {
  const s = String(status || "").toUpperCase().trim();
  if (
    s === "LIVE" ||
    s === "IN_PROGRESS" ||
    s === "INPROGRESS" ||
    s === "ACTIVE" ||
    s === "ONGOING" ||
    s === "STARTED" ||
    s === "MATCHES_RUNNING"
  ) {
    return true;
  }
  // Matches with recorded points/scores that haven't concluded or been cancelled
  if (hasScores && s !== "COMPLETED" && s !== "CANCELLED" && s !== "DRAFT" && s !== "BYE") {
    return true;
  }
  return false;
};

const isUpcomingStatus = (status?: string, hasScores?: boolean) => {
  if (isLiveStatus(status, hasScores)) return false;
  const s = String(status || "").toUpperCase().trim();
  if (s === "COMPLETED" || s === "CANCELLED" || s === "BYE" || s === "AUTO_ADVANCED") {
    return false;
  }
  return true;
};

function formatScheduledDateTime(iso?: string | null): string {
  if (!iso) return "Upcoming";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "Upcoming";
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow = d.toDateString() === tomorrow.toDateString();

    const timeStr = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (isToday) return `Today, ${timeStr}`;
    if (isTomorrow) return `Tomorrow, ${timeStr}`;
    return d.toLocaleDateString([], { month: "short", day: "numeric" }) + `, ${timeStr}`;
  } catch {
    return "Upcoming";
  }
}

/**
 * "Live Now" strip for the community feed.
 * Placed at the top of FeedPage (above posts) as a live widget.
 * Shows matches flagged for the feed while LIVE (and during the post-match grace window).
 * Subscribes to /topic/match/{id}/state and /topic/sports/live for real-time score updates,
 * and re-fetches every 30s so cards are added and removed dynamically without stale feed posts.
 */
// ── Cricbuzz-Style Format Helpers ──────────────────────────────────────────

export function isPendingCricketScore(score?: string | null): boolean {
  const s = String(score ?? "").trim().toLowerCase();
  return !s || s === "0" || s === "—" || s === "-" || s === "pending" || s === "yet to bat" || s === "tbd";
}

export function formatCricketScore(score?: string | null, liveMatch = false): string {
  if (isPendingCricketScore(score)) {
    return liveMatch ? "Yet to bat" : "—";
  }
  const s = String(score).trim();
  // If already formatted like "142/3 (18.2 ov)" or "142/3"
  if (s.includes("/") || s.includes("ov")) return s;
  return s;
}

function extractCricketScores(state: LiveMatchStateData, match: FeedLiveMatch): { scoreA: string; scoreB: string; isWicket: boolean } {
  let isWicket = false;
  if (state.recentBalls && state.recentBalls.length > 0) {
    isWicket = Boolean(state.recentBalls[0]?.isWicket);
  }

  const inn1 = state.innings1;
  const inn2 = state.innings2;

  let scoreA = match.scoreTeamA || "";
  let scoreB = match.scoreTeamB || "";

  const inn1ScoreStr = inn1 && inn1.totalRuns != null
    ? `${inn1.totalRuns}/${inn1.totalWickets ?? 0} (${inn1.totalOvers || "0.0"} ov)`
    : "";
  const inn2ScoreStr = inn2 && inn2.totalRuns != null && (inn2.totalRuns > 0 || inn2.totalWickets > 0 || (inn2.totalOvers && inn2.totalOvers !== "0.0"))
    ? `${inn2.totalRuns}/${inn2.totalWickets ?? 0} (${inn2.totalOvers || "0.0"} ov)`
    : "";

  const teamAId = state.teamAId ?? match.teamAId;
  const battingName = inn1?.battingTeamName?.toLowerCase();
  const isTeamABattingFirst = inn1?.battingTeamId != null && teamAId != null
    ? inn1.battingTeamId === teamAId
    : Boolean(battingName && [match.teamAName, state.teamAName].some((name) => name?.toLowerCase() === battingName));

  if (isTeamABattingFirst) {
    if (inn1ScoreStr) scoreA = inn1ScoreStr;
    if (inn2ScoreStr) scoreB = inn2ScoreStr;
  } else {
    if (inn1ScoreStr) scoreB = inn1ScoreStr;
    if (inn2ScoreStr) scoreA = inn2ScoreStr;
  }

  return { scoreA, scoreB, isWicket };
}

/** The short update published for each scoring action in a cricket match. */
export interface ScoreDelta {
  eventType?: string;
  matchStatus?: string;
  score?: { teamAScore?: string | null; teamBScore?: string | null };
  lastBall?: { isWicket?: boolean };
}

export function applyScoreDelta(match: FeedLiveMatch, delta: ScoreDelta): FeedLiveMatch {
  return {
    ...match,
    scoreTeamA: delta.score?.teamAScore ?? match.scoreTeamA,
    scoreTeamB: delta.score?.teamBScore ?? match.scoreTeamB,
    status: delta.matchStatus || match.status,
  };
}

function extractGenericScores(state: GenericMatchState, match: FeedLiveMatch): { scoreA: string; scoreB: string } {
  const isSetSport = /badminton|tennis|table|volleyball|squash/i.test(state.sportType || match.sportName || "");
  if (isSetSport && (state.periodsWonA > 0 || state.periodsWonB > 0)) {
    const scoreA = `${state.periodsWonA} (${state.scoreTeamA ?? 0})`;
    const scoreB = `${state.periodsWonB} (${state.scoreTeamB ?? 0})`;
    return { scoreA, scoreB };
  }

  const scoreA = state.scoreTeamA != null ? String(state.scoreTeamA) : (match.scoreTeamA || "0");
  const scoreB = state.scoreTeamB != null ? String(state.scoreTeamB) : (match.scoreTeamB || "0");
  return { scoreA, scoreB };
}

export function getMatchContextNarrative(m: FeedLiveMatch, isLive: boolean): { text: string; highlight?: boolean } {
  if (!isLive) {
    if (m.winnerName) {
      return { text: `Winner: ${m.winnerName}`, highlight: true };
    }
    return { text: "Match Concluded", highlight: false };
  }

  const isCricket = /cricket/i.test(m.sportName || "");
  if (isCricket) {
    const aHasScore = !isPendingCricketScore(m.scoreTeamA);
    const bHasScore = !isPendingCricketScore(m.scoreTeamB);
    if (aHasScore && bHasScore) {
      return { text: "2nd Innings in progress · Chase on", highlight: true };
    }
    if (aHasScore || bHasScore) {
      return { text: "1st Innings in progress", highlight: false };
    }
    return { text: "Live Action · In Progress", highlight: false };
  }

  // Badminton / Tennis / Table Tennis / Pickleball
  if (/badminton|tennis|pickleball|table|squash/i.test(m.sportName || "")) {
    return { text: "", highlight: false };
  }

  // Football / Basketball / Volleyball
  return { text: "", highlight: false };
}

export function LiveMatchesStrip() {
  const navigate = useNavigate();
  const { user, hasPermission, isAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const sportsEnabled = (isSuperAdmin && !user?.communityId) || isModuleEnabledForUser(user?.enabledModules, "SPORTS");
  const canManageMatches = Boolean(isAdmin || isSuperAdmin || isSportsAdmin || hasPermission(CREATE_EDIT_SPORTS_MAIN));
  const [matches, setMatches] = useState<FeedLiveMatch[]>([]);
  const [dismissed, setDismissed] = useState<number[]>(loadDismissed);
  const [watching, setWatching] = useState<FeedLiveMatch | null>(null);
  const [contactInfoMatch, setContactInfoMatch] = useState<FeedLiveMatch | null>(null);
  const [contactInfoSides, setContactInfoSides] = useState<MatchSideContact[]>([]);
  const [contactInfoLoading, setContactInfoLoading] = useState(false);
  const [contactInfoError, setContactInfoError] = useState("");
  const [scoringMatch, setScoringMatch] = useState<FeedLiveMatch | null>(null);
  const [scoreSetupMatch, setScoreSetupMatch] = useState<FeedLiveMatch | null>(null);
  const [scoreSetupConfig, setScoreSetupConfig] = useState<ScoringConfig | null>(null);
  const [scoreSetupConfigSource, setScoreSetupConfigSource] = useState<"match" | "default" | null>(null);
  const [scoreSetupNeedsCricketConfig, setScoreSetupNeedsCricketConfig] = useState(false);
  const [scoreSetupToss, setScoreSetupToss] = useState<{
    winnerTeamId?: number | null;
    decision?: string | null;
  } | null>(null);
  const [showScoreRules, setShowScoreRules] = useState(false);
  const [startingMatchId, setStartingMatchId] = useState<number | null>(null);
  const [allMatchesModalOpen, setAllMatchesModalOpen] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [modalSportFilter, setModalSportFilter] = useState("ALL");
  const [modalStatusFilter, setModalStatusFilter] = useState<"ALL" | "LIVE_ONLY" | "UPCOMING_ONLY">("ALL");
  const [recentResultsModalOpen, setRecentResultsModalOpen] = useState(false);
  const [recentMatches, setRecentMatches] = useState<FeedLiveMatch[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  const [recentSearch, setRecentSearch] = useState("");
  const [recentSportFilter, setRecentSportFilter] = useState("ALL");
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isFetchingRef = useRef(false);
  const [flashingMatchIds, setFlashingMatchIds] = useState<Record<number, "score" | "wicket">>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [pausedIds, setPausedIds] = useState<Record<number, boolean>>({});

  const checkScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  const scrollByAmount = (amount: number) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  const promoteMatchToLive = async (match: FeedLiveMatch) => {
    if (!match.matchId) throw new Error("This fixture is not linked to a saved match record.");
    if (!isLiveStatus(match.status)) {
      await apiClient.put(`/sports/matches/${match.matchId}/status`, { status: "LIVE" });
      setMatches(previous => previous.map(item =>
        item.matchId === match.matchId ? { ...item, status: "LIVE" } : item
      ));
    }
  };

  const handleStartMatch = async (match: FeedLiveMatch) => {
    setStartingMatchId(match.matchId);
    try {
      await promoteMatchToLive(match);
      toast.success(`${match.teamAName} vs ${match.teamBName} is now live.`);
    } catch (error: any) {
      toast.error(error?.message || "Could not start this match.");
    } finally {
      setStartingMatchId(null);
    }
  };

  const handleOpenContactInfo = async (match: FeedLiveMatch) => {
    setContactInfoMatch(match);
    setContactInfoSides([]);
    setContactInfoError("");
    setContactInfoLoading(true);
    try {
      let configId = match.configId ? Number(match.configId) : undefined;
      let eventId = match.eventId ? Number(match.eventId) : undefined;
      const configs = await tournamentService.getConfigs();
      const config = configs.find((item) =>
        (configId && Number(item.id) === configId) ||
        (eventId && Number(item.eventId) === eventId) ||
        (!configId && !eventId && normalizeContactMatch(item.eventName) === normalizeContactMatch(match.eventName) &&
          normalizeContactMatch(item.sportName) === normalizeContactMatch(match.sportName))
      );
      configId ||= config?.id;
      eventId ||= config?.eventId;

      const [registrations, teams] = await Promise.all([
        eventId ? sportsEventService.getTournamentRegistrations(eventId).catch(() => []) : Promise.resolve([]),
        configId ? tournamentService.getConfigTeams(configId).catch(() => []) : Promise.resolve([]),
      ]);
      setContactInfoSides([
        getMatchSideContact(match, "A", registrations, teams),
        getMatchSideContact(match, "B", registrations, teams),
      ]);
    } catch {
      setContactInfoError("Could not load participant contact details.");
    } finally {
      setContactInfoLoading(false);
    }
  };

  const handleScoreMatch = async (match: FeedLiveMatch) => {
    setStartingMatchId(match.matchId);
    try {
      const sportName = match.sportName || match.eventName || "Sports";
      const sportType = getSportType(sportName) || "DEFAULT";
      const isCricketMatch = isCricketSport(sportName);
      const [matchConfig, defaultConfig, liveState] = await Promise.all([
        tournamentService.getMatchScoringConfig(match.matchId).catch(() => null),
        tournamentService.getDefaultScoringConfig(sportType).catch(() => null),
        isCricketMatch ? tournamentService.getLiveMatchState(match.matchId).catch(() => null) : Promise.resolve(null),
      ]);
      // The service's match-config endpoint returns a response even when it had to
      // construct an empty/default config. For cricket, an innings-over value is the
      // signal that a tournament or match format was actually configured.
      const effectiveConfig = isCricketMatch
        ? (matchConfig?.oversPerInnings && matchConfig.oversPerInnings > 0 ? matchConfig : null)
        : matchConfig || defaultConfig;
      const supportsScoringRules = isCricketSport(sportName) || isTimeSport(sportName) || [
        "BADMINTON", "TENNIS", "TABLE_TENNIS", "PICKLEBALL", "SQUASH", "VOLLEYBALL", "BEACH_VOLLEYBALL", "GRASS_VOLLEYBALL", "THROWBALL",
        "CARROM", "FOOSBALL", "DART", "POOL", "BILLIARDS", "SNOOKER",
      ].includes(sportType);

      // Sports with configurable rules must resolve an effective configuration before
      // scoring starts. Keep the fixture scheduled if configuration cannot be loaded.
      if (supportsScoringRules && !effectiveConfig && !isCricketMatch) {
        throw new Error("Scoring rules could not be loaded. The match has not been started.");
      }

      setScoreSetupConfig(effectiveConfig);
      setScoreSetupConfigSource(effectiveConfig ? (matchConfig ? "match" : "default") : null);
      setScoreSetupNeedsCricketConfig(isCricketMatch && !effectiveConfig);
      setScoreSetupToss(
        liveState?.tossWinnerTeamId || liveState?.tossDecision
          ? { winnerTeamId: liveState?.tossWinnerTeamId, decision: liveState?.tossDecision }
          : null
      );
      setShowScoreRules(false);

      const enrichedMatch: FeedLiveMatch = {
        ...match,
        teamAId: match.teamAId ?? liveState?.teamAId ?? null,
        teamBId: match.teamBId ?? liveState?.teamBId ?? null,
      };

      // Once toss is recorded or scoring has started, resume live console directly at the saved step;
      // otherwise open the setup wizard where the scorer left off.
      const hasLiveProgress = isCricketMatch
        ? hasCricketLiveOrTossProgress(liveState, match.scoreTeamA, match.scoreTeamB)
        : Boolean(match.scoreTeamA || match.scoreTeamB);
      const isCompletedMatch = String(match.status || "").toUpperCase() === "COMPLETED";
      if (isCompletedMatch || (hasLiveProgress && (isCricketMatch || isLiveStatus(match.status)))) {
        setAllMatchesModalOpen(false);
        setRecentResultsModalOpen(false);
        setScoreSetupMatch(null);
        setScoringMatch(enrichedMatch);
      } else {
        setAllMatchesModalOpen(false);
        setRecentResultsModalOpen(false);
        setScoreSetupMatch(enrichedMatch);
      }
    } catch (error: any) {
      toast.error(error?.message || "Could not load scoring rules. The match has not been started.");
    } finally {
      setStartingMatchId(null);
    }
  };

  const handleConfirmScoreSetup = async (params: {
    oversLimit?: number;
    ballsPerOver?: number;
    maxOversPerBowler?: number;
    houseRules?: HouseRulesConfig;
    tossWinnerTeamId?: number;
    tossDecision?: TossDecision;
  }) => {
    if (!scoreSetupMatch) return;
    const match = scoreSetupMatch;
    setStartingMatchId(match.matchId);
    try {
      const sportName = match.sportName || match.eventName || "Sports";
      if (isCricketSport(sportName)) {
        const overs = params.oversLimit || 20;
        const bowlerMax = params.maxOversPerBowler || Math.ceil(overs / 5);
        const balls = params.ballsPerOver || 6;

        // 1. Save match config override to backend
        const savedConfig = await tournamentService.updateMatchConfigOverride(match.matchId, {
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
        setScoreSetupConfig(savedConfig);
        setScoreSetupConfigSource("match");
        setScoreSetupNeedsCricketConfig(false);

        // 2. Save house rules to localStorage
        if (params.houseRules && typeof localStorage !== "undefined") {
          try {
            localStorage.setItem(
              `mc-match-${match.matchId}-house-rules`,
              JSON.stringify(params.houseRules)
            );
          } catch {}
        }
      }

      // 3. Record toss if selected
      let tossSavedLive = false;
      if (params.tossWinnerTeamId && params.tossDecision) {
        try {
          await tournamentService.recordMatchToss(match.matchId, {
            tossWinnerTeamId: params.tossWinnerTeamId,
            tossDecision: params.tossDecision,
          });
          tossSavedLive = true;
        } catch (error) {
          // The toss decides which side bats in cricket, so scoring must not start without it.
          if (isCricketSport(sportName)) throw error;
        }
      }

      // 4. Promote match to live (recordMatchToss already promotes SCHEDULED/PUBLISHED -> LIVE)
      if (!tossSavedLive) {
        await promoteMatchToLive(match);
      } else {
        setMatches(previous =>
          previous.map(item =>
            item.matchId === match.matchId ? { ...item, status: "LIVE" } : item
          )
        );
      }
      clearSetupDraft(match.matchId);
      setScoreSetupMatch(null);
      setScoreSetupToss(null);
      setShowScoreRules(false);
      setScoringMatch({ ...match, status: "LIVE" });
    } catch (error: any) {
      toast.error(error?.message || "Could not start scoring for this match.");
    } finally {
      setStartingMatchId(null);
    }
  };

  const load = useCallback(async (force = false) => {
    if (!sportsEnabled) {
      setMatches([]);
      return;
    }
    if (!force && stripCache && Date.now() - stripCache.timestamp < STRIP_CACHE_TTL_MS) {
      setMatches(stripCache.matches);
      return;
    }
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const user = getStoredUser();
      const communityId = user?.communityId != null ? Number(user.communityId) : undefined;
      const combinedMap = new Map<number, FeedLiveMatch>();

      // 1. Fetch from /sports/live-feed and /sports/upcoming-feed in parallel, strictly scoped to community
      const [feedMatches, upcomingFeed] = await Promise.all([
        tournamentService.getLiveFeedMatches(communityId).catch(() => []),
        tournamentService.getUpcomingFeedMatches(communityId).catch(() => []),
      ]);
      if (Array.isArray(feedMatches)) {
        feedMatches.forEach((m) => {
          if (m && m.matchId) combinedMap.set(m.matchId, m);
        });
      }
      if (Array.isArray(upcomingFeed)) {
        upcomingFeed.forEach((m) => {
          if (m && m.matchId && !combinedMap.has(m.matchId)) combinedMap.set(m.matchId, m);
        });
      }

      // Resolve bracket feeder placeholders from the saved schedule so upcoming cards
      // show the advancing player/team as soon as the previous match has a winner.
      const unresolvedBracketMatches = Array.from(combinedMap.values()).filter((match) =>
        isPlaceholderOrTbd(match.teamAName) || isPlaceholderOrTbd(match.teamBName)
      );
      if (unresolvedBracketMatches.length > 0) {
        const configs = await tournamentService.getConfigs().catch(() => []);
        const relevantConfigs = configs.filter((config) => unresolvedBracketMatches.some((match) => {
          if (match.configId != null) return Number(match.configId) === Number(config.id);
          if (match.eventId != null) return Number(match.eventId) === Number(config.eventId);
          const eventName = normalizeContactMatch(match.eventName);
          const sportName = normalizeContactMatch(match.sportName);
          return Boolean(eventName && normalizeContactMatch(config.eventName) === eventName &&
            (!sportName || normalizeContactMatch(config.sportName) === sportName));
        }));

        const schedulesByConfig = await Promise.all(relevantConfigs.map(async (config) => ({
          configId: Number(config.id),
          matches: await tournamentService.getMatchesByConfigId(config.id).catch(() => [] as any[]),
        })));
        const resolvedSchedules = new Map<number, Map<string, any>>();
        schedulesByConfig.forEach(({ configId, matches: scheduleMatches }) => {
          const resolved = propagateByeAdvancements(scheduleMatches);
          resolvedSchedules.set(configId, new Map(resolved.map((match: any) => [
            String(match.id ?? match.matchId),
            match,
          ])));
        });

        unresolvedBracketMatches.forEach((match) => {
          const config = relevantConfigs.find((item) =>
            (match.configId != null && Number(item.id) === Number(match.configId)) ||
            (match.eventId != null && Number(item.eventId) === Number(match.eventId)) ||
            (match.configId == null && match.eventId == null &&
              normalizeContactMatch(item.eventName) === normalizeContactMatch(match.eventName) &&
              normalizeContactMatch(item.sportName) === normalizeContactMatch(match.sportName))
          );
          const resolved = config && resolvedSchedules.get(Number(config.id))?.get(String(match.matchId));
          if (!resolved) return;

          const resolvedName = (side: "A" | "B") => {
            const names = side === "A"
              ? [resolved.teamAName, resolved.homeName, resolved.team1, resolved.teamA?.name, resolved.home?.name]
              : [resolved.teamBName, resolved.awayName, resolved.team2, resolved.teamB?.name, resolved.away?.name];
            return names.find((name) => !isPlaceholderOrTbd(name));
          };
          const teamAName = resolvedName("A");
          const teamBName = resolvedName("B");
          combinedMap.set(match.matchId, {
            ...match,
            ...(teamAName ? {
              teamAName,
              teamAId: resolved.teamAId ?? resolved.homeId ?? resolved.team1Id ?? resolved.teamA?.id ?? match.teamAId,
              teamAFlat: resolved.teamAFlat ?? resolved.homeFlat ?? resolved.team1Flat ?? match.teamAFlat,
              teamALogo: resolved.teamALogo ?? resolved.teamA?.logoUrl ?? match.teamALogo,
            } : {}),
            ...(teamBName ? {
              teamBName,
              teamBId: resolved.teamBId ?? resolved.awayId ?? resolved.team2Id ?? resolved.teamB?.id ?? match.teamBId,
              teamBFlat: resolved.teamBFlat ?? resolved.awayFlat ?? resolved.team2Flat ?? match.teamBFlat,
              teamBLogo: resolved.teamBLogo ?? resolved.teamB?.logoUrl ?? match.teamBLogo,
            } : {}),
          });
        });
      }

      const finalMatches = Array.from(combinedMap.values());
      stripCache = {
        matches: finalMatches,
        timestamp: Date.now(),
      };
      setMatches(finalMatches);
    } catch {
      // The strip is optional; fail silently and keep the last known state.
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  // 1. Initial load + periodic refresh (every 60s) to add new matches / drop finished ones
  useEffect(() => {
    if (!sportsEnabled) return;
    load();
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [load, sportsEnabled]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, matches]);

  // 2. Global live lifecycle topic: listen for tournament/event match start/finish broadcasts
  useEffect(() => {
    if (!sportsEnabled) return;
    const unsub = stompClient.subscribe("/topic/sports/live", () => {
      load(true);
    });
    return () => {
      unsub();
    };
  }, [load, sportsEnabled]);

  // Keeps the module cache in step, so a remount does not bring back an older score.
  const patchMatch = useCallback((matchId: number, update: (m: FeedLiveMatch) => FeedLiveMatch) => {
    const apply = (list: FeedLiveMatch[]) => list.map((m) => (m.matchId === matchId ? update(m) : m));
    if (stripCache) stripCache = { ...stripCache, matches: apply(stripCache.matches) };
    setMatches(apply);
  }, []);

  // Not cleared with the subscriptions below: completing a match changes them straight away.
  useEffect(() => () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
  }, []);

  // 3. Real-time score updates: per-match websocket subscriptions for active live matches
  const liveIdsKey = matches.filter((m) => isLiveStatus(m.status)).map((m) => m.matchId).join(",");
  useEffect(() => {
    if (!liveIdsKey) return;
    const matchIds = liveIdsKey.split(",");
    const unsubs: (() => void)[] = [];

    matchIds.forEach((id) => {
      // Cricket state updates: instantly patch score in local React state
      unsubs.push(
        stompClient.subscribe(`/topic/match/${id}/state`, (body: any) => {
          if (!body) return;
          // Scoring a ball publishes a delta; a recorded result or toss publishes the full
          // match state. The bare ball record also sent here is covered by the delta.
          const delta = body.score ? (body as ScoreDelta) : null;
          const fullState = body.innings1 ? (body as LiveMatchStateData) : null;
          if (!delta && !fullState) return;
          const matchNum = Number(id);

          // 1. Immediately patch the card in local state (0ms latency!)
          patchMatch(matchNum, (m) => {
            if (delta) return applyScoreDelta(m, delta);
            const { scoreA, scoreB } = extractCricketScores(fullState!, m);
            return {
              ...m,
              scoreTeamA: scoreA || m.scoreTeamA,
              scoreTeamB: scoreB || m.scoreTeamB,
              status: fullState!.status || m.status,
            };
          });

          const paused = delta
            ? delta.eventType === "MATCH_PAUSED" ? true : delta.eventType === "MATCH_RESUMED" ? false : undefined
            : fullState!.paused;
          if (paused !== undefined) setPausedIds((prev) => ({ ...prev, [matchNum]: paused }));

          // 2. Trigger instant visual flash indicator (not for a pause or an innings change)
          if (!delta || delta.eventType === "BALL_SCORED" || delta.eventType === "UNDO_BALL") {
            const isWicket = delta
              ? delta.eventType === "BALL_SCORED" && Boolean(delta.lastBall?.isWicket)
              : Boolean(fullState!.recentBalls?.[0]?.isWicket);
            setFlashingMatchIds((prev) => ({ ...prev, [matchNum]: isWicket ? "wicket" : "score" }));
            setTimeout(() => {
              setFlashingMatchIds((prev) => {
                const copy = { ...prev };
                delete copy[matchNum];
                return copy;
              });
            }, 1200);
          }

          // 3. Only if match completed or moved away from LIVE, reconcile structure in background
          if ((delta?.matchStatus ?? fullState?.status) === "COMPLETED") {
            if (refreshTimer.current) clearTimeout(refreshTimer.current);
            refreshTimer.current = setTimeout(() => load(true), 2000);
          }
        })
      );

      // Generic sports state updates (badminton, football, tennis, etc.)
      unsubs.push(
        stompClient.subscribe(`/topic/match/${id}/generic-state`, (body: any) => {
          // Without Redis, cricket ball messages are delivered on this topic too.
          if (!body || body.score !== undefined || body.inningsNumber !== undefined) return;
          const matchNum = Number(id);
          const stateData = body as GenericMatchState;

          // 1. Immediately patch the card in local state (0ms latency!)
          patchMatch(matchNum, (m) => {
            const { scoreA, scoreB } = extractGenericScores(stateData, m);
            return {
              ...m,
              scoreTeamA: scoreA || m.scoreTeamA,
              scoreTeamB: scoreB || m.scoreTeamB,
              status: stateData.status || "LIVE",
            };
          });

          // 2. Trigger instant visual flash indicator
          setFlashingMatchIds((prev) => ({ ...prev, [matchNum]: "score" }));
          setTimeout(() => {
            setFlashingMatchIds((prev) => {
              const copy = { ...prev };
              delete copy[matchNum];
              return copy;
            });
          }, 1200);

          // 3. Only if match completed, reconcile structure in background
          if (stateData.status === "COMPLETED") {
            if (refreshTimer.current) clearTimeout(refreshTimer.current);
            refreshTimer.current = setTimeout(() => load(true), 2000);
          }
        })
      );
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [liveIdsKey, load, patchMatch]);

  const dismiss = (matchId: number) => {
    const next = [...dismissed, matchId];
    setDismissed(next);
    try {
      window.localStorage.setItem(DISMISS_KEY, JSON.stringify(next.slice(-100)));
    } catch {
      /* ignore storage errors */
    }
  };

  const visible = useMemo(() => {
    return matches.filter((m) => !isByeMatch(m) && !dismissed.includes(m.matchId));
  }, [matches, dismissed]);

  const liveMatches = useMemo(() => {
    return visible.filter((m) => isLiveStatus(m.status)).sort(compareMatchesByStageOrder);
  }, [visible]);

  const upcomingMatches = useMemo(() => {
    return visible
      .filter((m) => isUpcomingStatus(m.status))
      .sort(compareMatchesByStageOrder);
  }, [visible]);

  const completedMatches = useMemo(() => {
    return visible.filter((m) => m.status === "COMPLETED").sort(compareMatchesByStageOrder);
  }, [visible]);

  // Combined ordered matches:
  // 1. All LIVE matches come first.
  // 2. Next UPCOMING matches follow immediately (filling empty slots or in carousel).
  // 3. Recently COMPLETED matches come last.
  const orderedMatches = useMemo(() => {
    return [...liveMatches, ...upcomingMatches, ...completedMatches];
  }, [liveMatches, upcomingMatches, completedMatches]);

  const availableSports = useMemo(() => {
    const set = new Set<string>();
    matches.forEach((m) => {
      if (m.sportName?.trim()) set.add(m.sportName.trim());
    });
    return Array.from(set).sort();
  }, [matches]);

  const filteredModalMatches = useMemo(() => {
    return matches.filter((m) => {
      if (isByeMatch(m)) return false;
      if (modalStatusFilter === "LIVE_ONLY" && !isLiveStatus(m.status)) return false;
      if (modalStatusFilter === "UPCOMING_ONLY" && !isUpcomingStatus(m.status)) return false;
      if (modalSportFilter !== "ALL" && (m.sportName || "").toLowerCase() !== modalSportFilter.toLowerCase()) return false;
      if (modalSearch.trim()) {
        const q = modalSearch.toLowerCase().trim();
        const text = [
          m.teamAName,
          m.teamBName,
          m.teamAFlat,
          m.teamBFlat,
          m.sportName,
          m.tournamentName,
          m.eventName,
          m.roundName,
          m.venueName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      const aLive = isLiveStatus(a.status);
      const bLive = isLiveStatus(b.status);
      if (aLive && !bLive) return -1;
      if (!aLive && bLive) return 1;
      const aUpcoming = isUpcomingStatus(a.status);
      const bUpcoming = isUpcomingStatus(b.status);
      if (aUpcoming && !bUpcoming) return -1;
      if (!aUpcoming && bUpcoming) return 1;
      return compareMatchesByStageOrder(a, b);
    });
  }, [matches, modalStatusFilter, modalSportFilter, modalSearch]);

  const loadRecentMatches = useCallback(async () => {
    setLoadingRecent(true);
    try {
      const user = getStoredUser();
      const communityId = user?.communityId != null ? Number(user.communityId) : undefined;
      const data = await tournamentService.getRecentCompletedMatches(communityId, 40).catch(() => []);
      const combined = new Map<number, FeedLiveMatch>();
      if (Array.isArray(data)) {
        data.forEach((m) => {
          if (m && m.matchId) combined.set(m.matchId, m);
        });
      }
      matches.forEach((m) => {
        if (m && m.matchId && m.status === "COMPLETED" && !combined.has(m.matchId)) {
          combined.set(m.matchId, m);
        }
      });
      if (combined.size === 0) {
        try {
          const configs = await tournamentService.getConfigs().catch(() => []);
          const relevantConfigs = Array.isArray(configs)
            ? configs.filter((c) => {
                const st = String(c?.status || "").toUpperCase();
                return ["PUBLISHED", "ACTIVE", "COMPLETED"].includes(st);
              })
            : [];
          if (relevantConfigs.length > 0) {
            const nested = await Promise.all(
              relevantConfigs.map((cfg) =>
                tournamentService.getMatchesByConfigId(cfg.id).catch(() => [] as any[])
              )
            );
            nested.forEach((cfgMatches, idx) => {
              const cfg = relevantConfigs[idx];
              if (Array.isArray(cfgMatches)) {
                cfgMatches
                  .filter((m: any) => m && m.status === "COMPLETED")
                  .forEach((m: any) => {
                    const matchId = m.id || m.matchId;
                    if (matchId && !combined.has(matchId)) {
                      combined.set(matchId, {
                        matchId,
                        configId: cfg.id,
                        sportName: cfg.sportName || cfg.eventName || "Sports",
                        tournamentName: cfg.tournamentName || "Tournament",
                        eventName: cfg.eventName,
                        roundName: m.roundName || m.round,
                        teamAName: m.teamAName || m.homeName || "Team A",
                        teamBName: m.teamBName || m.awayName || "Team B",
                        teamAFlat: m.teamAFlat || m.homeFlat,
                        teamBFlat: m.teamBFlat || m.awayFlat,
                        scoreTeamA: m.scoreTeamA ?? m.score1 ?? "",
                        scoreTeamB: m.scoreTeamB ?? m.score2 ?? "",
                        status: "COMPLETED",
                        winnerName: m.winnerName,
                        scheduledAt: m.scheduledAt,
                        completedAt: m.completedAt,
                        venueName: m.venueName || m.courtName,
                      });
                    }
                  });
              }
            });
          }
        } catch {
          // Ignore fallback errors
        }
      }
      setRecentMatches(Array.from(combined.values()));
    } catch {
      // Keep existing matches if load fails
    } finally {
      setLoadingRecent(false);
    }
  }, [matches]);

  const openRecentResultsModal = () => {
    setRecentResultsModalOpen(true);
    loadRecentMatches();
  };

  const recentAvailableSports = useMemo(() => {
    const set = new Set<string>();
    recentMatches.forEach((m) => {
      if (m.sportName?.trim()) set.add(m.sportName.trim());
    });
    return Array.from(set).sort();
  }, [recentMatches]);

  const filteredRecentMatches = useMemo(() => {
    return recentMatches.filter((m) => {
      if (recentSportFilter !== "ALL" && (m.sportName || "").toLowerCase() !== recentSportFilter.toLowerCase()) return false;
      if (recentSearch.trim()) {
        const q = recentSearch.toLowerCase().trim();
        const text = [
          m.teamAName,
          m.teamBName,
          m.teamAFlat,
          m.teamBFlat,
          m.winnerName,
          m.sportName,
          m.tournamentName,
          m.eventName,
          m.roundName,
          m.venueName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [recentMatches, recentSportFilter, recentSearch]);

  if (!sportsEnabled) return null;

  if (visible.length === 0) {
    if (matches.length > 0) {
      return (
        <div className="flex items-center justify-between px-3.5 py-2.5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs text-xs animate-fade-in">
          <span className="text-slate-500 font-medium flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-indigo-500" />
            {matches.length} match{matches.length > 1 ? "es" : ""} currently hidden.
          </span>
          <button
            type="button"
            onClick={() => {
              setDismissed([]);
              try { window.localStorage.removeItem(DISMISS_KEY); } catch {}
            }}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
          >
            Show Matches
          </button>
        </div>
      );
    }
    return null;
  }

  const shown = orderedMatches.slice(0, MAX_CARDS);
  const liveCount = liveMatches.length;
  const isCricket = (m: FeedLiveMatch) => /cricket/i.test(m.sportName || "");

  return (
    <section aria-label="Live sports matches" className="space-y-2 font-sans text-left">
      {/* Strip Header */}
      <div className="flex items-center justify-between gap-1 px-0.5 sm:gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <h5 className="m-0 flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-black uppercase tracking-wider text-slate-800 sm:text-xs">
            {liveCount > 0 ? (
              <>
                <Radio className="w-3.5 h-3.5 text-red-600 animate-pulse" />
                Live Now
              </>
            ) : (
              <>
                <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                <span className="sm:hidden">Upcoming</span>
                <span className="hidden sm:inline">Upcoming Matches</span>
              </>
            )}
          </h5>

          {liveCount > 0 && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 animate-pulse">
              {liveCount}
            </span>
          )}

        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setAllMatchesModalOpen(true)}
            className="group inline-flex min-h-8 items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50/80 px-2 text-[10px] font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-100 hover:text-indigo-800 cursor-pointer sm:min-h-0 sm:px-2.5 sm:text-[11px]"
            title="View all matches in modal popup"
          >
            <span className="sm:hidden">Matches</span>
            <span className="hidden sm:inline">{liveCount > 0 ? "All Matches" : "All Upcoming Matches"}</span>
            <ExternalLink className="hidden h-3 w-3 transition-transform group-hover:translate-x-0.5 sm:block" />
          </button>

          <button
            type="button"
            onClick={openRecentResultsModal}
            className="group inline-flex min-h-8 items-center gap-1 rounded-lg border border-amber-100 bg-amber-50/80 px-2 text-[10px] font-bold text-amber-700 transition hover:border-amber-200 hover:bg-amber-100 hover:text-amber-800 cursor-pointer sm:min-h-0 sm:px-2.5 sm:text-[11px]"
            title="View recently completed matches and results"
          >
            <Trophy className="h-3 w-3 text-amber-500 transition-transform group-hover:scale-110" />
            <span className="sm:hidden">Results</span>
            <span className="hidden sm:inline">Recent Results</span>
            <ExternalLink className="hidden h-3 w-3 transition-transform group-hover:translate-x-0.5 sm:block" />
          </button>
        </div>
      </div>

      {/* Cards Horizontal Carousel with Cricbuzz Desktop Nav Chevrons */}
      <div className="relative group/carousel">
        {/* Left Floating Chevron (Desktop) */}
        {canScrollLeft && (
          <button
            type="button"
            aria-label="Scroll left"
            onClick={() => scrollByAmount(-300)}
            className="hidden sm:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-md border border-slate-200 items-center justify-center transition-all hover:scale-105 cursor-pointer backdrop-blur-xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Right Floating Chevron (Desktop) */}
        {canScrollRight && (
          <button
            type="button"
            aria-label="Scroll right"
            onClick={() => scrollByAmount(300)}
            className="hidden sm:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 hover:bg-white text-slate-700 shadow-md border border-slate-200 items-center justify-center transition-all hover:scale-105 cursor-pointer backdrop-blur-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollContainerRef}
          className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 pt-0.5 scrollbar-none scroll-smooth sm:gap-3 sm:snap-x sm:scrollbar-thin"
        >
          {shown.map((m) => {
            const live = isLiveStatus(m.status);
            const isCompleted = m.status === "COMPLETED";
            const isUpcoming = !live && !isCompleted;
            const isCricketMatch = isCricket(m);
            const narrative = live && pausedIds[m.matchId]
              ? { text: "Scoring paused", highlight: true }
              : getMatchContextNarrative(m, live);
            const flashType = flashingMatchIds[m.matchId];
            const roundStageLabel = getRoundStageLabel(m.roundName);

            const isTeamAWinner = Boolean(
              isCompleted &&
              m.winnerName &&
              (m.winnerName.toLowerCase() === m.teamAName.toLowerCase() ||
               m.winnerName.toLowerCase().includes(m.teamAName.toLowerCase()))
            );
            const isTeamBWinner = Boolean(
              isCompleted &&
              m.winnerName &&
              (m.winnerName.toLowerCase() === m.teamBName.toLowerCase() ||
               m.winnerName.toLowerCase().includes(m.teamBName.toLowerCase()))
            );

            return (
              <div
                key={m.matchId}
                onClick={() => {
                  if (isUpcoming) {
                    if (m.configId) {
                      navigate(`/sports/schedule?configId=${m.configId}`);
                    } else {
                      navigate("/sports/schedule");
                    }
                  } else {
                    setWatching(m);
                  }
                }}
                className={`group w-[min(86vw,290px)] shrink-0 snap-start rounded-xl border transition-all duration-300 flex flex-col justify-between cursor-pointer select-none relative overflow-hidden sm:w-[290px] sm:rounded-2xl ${
                  flashType === "wicket"
                    ? "border-rose-400 bg-rose-50/40 shadow-rose-100 ring-2 ring-rose-400"
                    : flashType === "score"
                    ? "border-emerald-400 bg-emerald-50/40 shadow-emerald-100 ring-2 ring-emerald-400"
                    : isCompleted
                    ? "border-amber-300/80 bg-gradient-to-br from-amber-50/40 via-white to-emerald-50/30 hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5"
                    : isUpcoming
                    ? "border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-md hover:-translate-y-0.5"
                    : "border-slate-200/90 bg-white hover:border-indigo-300 hover:shadow-md hover:-translate-y-0.5"
                } p-2 sm:p-3 shadow-2xs`}
              >
                <div>
                  {/* Top Line: Sport, Status Badge, Dismiss */}
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-50/90 px-2 py-0.5 rounded-md truncate max-w-[120px]">
                        <span>{getSportEmoji(m.sportName ?? undefined)}</span>
                        <span className="truncate">{m.sportName || "Sports"}</span>
                      </span>
                      {roundStageLabel && (
                        <span
                          title={roundStageLabel}
                          className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide ${
                            roundStageLabel === "FINAL"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-violet-200 bg-violet-50 text-violet-800"
                          }`}
                        >
                          {roundStageLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {live ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white bg-red-600 px-2 py-0.5 rounded-full shadow-2xs animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-white" /> LIVE
                        </span>
                      ) : isCompleted ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-900 bg-gradient-to-r from-amber-100 to-yellow-100 border border-amber-300/80 px-2 py-0.5 rounded-full shadow-2xs">
                          <Trophy className="w-2.5 h-2.5 text-amber-600 fill-amber-500" /> COMPLETED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-full">
                          <Clock className="w-2.5 h-2.5 text-blue-600" /> UPCOMING
                        </span>
                      )}

                      <button
                        type="button"
                        aria-label="Dismiss card"
                        title="Dismiss card"
                        onClick={(e) => {
                          e.stopPropagation();
                          dismiss(m.matchId);
                        }}
                        className="-mr-1 inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer sm:mr-0 sm:min-h-6 sm:min-w-6"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Tournament / Event subtitle */}
                  <p className="mb-1 truncate text-[10px] font-medium text-slate-500 sm:mb-1.5 sm:text-[11px]">
                    {[
                      m.tournamentName,
                      m.eventName,
                      roundStageLabel ? null : m.roundName?.replace(/_/g, " "),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>

                  {/* Teams & Scores (Broadcast Card Layout with Winner & Live Accent) */}
                  <div className="space-y-1 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2 group-hover:border-indigo-200/80 group-hover:bg-indigo-50/25 transition-colors sm:p-2.5">
                    {/* Team A */}
                    {(() => {
                      const teamAPending = !isUpcoming && isCricketMatch && isPendingCricketScore(m.scoreTeamA);
                      const teamAScoreLabel = isUpcoming
                        ? "—"
                        : isCricketMatch
                        ? formatCricketScore(m.scoreTeamA, live)
                        : (m.scoreTeamA || "0");
                      return (
                        <div className={`flex items-center justify-between gap-2 px-1 py-0.5 rounded-lg transition-colors ${
                          isTeamAWinner ? "bg-amber-100/70 border border-amber-300/60" : ""
                        }`}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamLogoBadge
                              name={m.teamAName}
                              logoUrl={m.teamALogo}
                              teamId={m.teamAId}
                              colorHex="#6366f1"
                              className="w-5 h-5"
                              textClassName="text-[8px] font-bold"
                              roundedClassName="rounded-md"
                            />
                            {isTeamAWinner && (
                              <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            )}
                            <span className={`text-xs truncate ${
                              isTeamAWinner ? "font-black text-slate-900" : "font-bold text-slate-900 group-hover:text-indigo-950"
                            }`}>
                              {m.teamAName}
                            </span>
                            {m.teamAFlat && (
                              <span className="text-[9px] font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.2 rounded shrink-0">
                                {m.teamAFlat}
                              </span>
                            )}
                          </div>
                          <span className={`text-xs sm:text-[13px] tracking-tight shrink-0 transition-colors ${
                            isTeamAWinner
                              ? "font-mono text-emerald-700 font-black scale-105"
                              : flashType
                              ? "font-mono text-emerald-600 font-extrabold scale-105"
                              : teamAPending
                              ? "font-sans italic text-slate-400 font-medium text-[11px]"
                              : isUpcoming
                              ? "font-mono text-slate-400 font-semibold"
                              : "font-mono tabular-nums text-slate-900 font-black"
                          }`}>
                            {teamAScoreLabel}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Team B */}
                    {(() => {
                      const teamBPending = !isUpcoming && isCricketMatch && isPendingCricketScore(m.scoreTeamB);
                      const teamBScoreLabel = isUpcoming
                        ? "—"
                        : isCricketMatch
                        ? formatCricketScore(m.scoreTeamB, live)
                        : (m.scoreTeamB || "0");
                      return (
                        <div className={`flex items-center justify-between gap-2 px-1 py-0.5 rounded-lg transition-colors ${
                          isTeamBWinner ? "bg-amber-100/70 border border-amber-300/60" : ""
                        }`}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <TeamLogoBadge
                              name={m.teamBName}
                              logoUrl={m.teamBLogo}
                              teamId={m.teamBId}
                              colorHex="#f97316"
                              className="w-5 h-5"
                              textClassName="text-[8px] font-bold"
                              roundedClassName="rounded-md"
                            />
                            {isTeamBWinner && (
                              <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            )}
                            <span className={`text-xs truncate ${
                              isTeamBWinner ? "font-black text-slate-900" : "font-bold text-slate-900 group-hover:text-indigo-950"
                            }`}>
                              {m.teamBName}
                            </span>
                            {m.teamBFlat && (
                              <span className="text-[9px] font-semibold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.2 rounded shrink-0">
                                {m.teamBFlat}
                              </span>
                            )}
                          </div>
                          <span className={`text-xs sm:text-[13px] tracking-tight shrink-0 transition-colors ${
                            isTeamBWinner
                              ? "font-mono text-emerald-700 font-black scale-105"
                              : flashType
                              ? "font-mono text-emerald-600 font-extrabold scale-105"
                              : teamBPending
                              ? "font-sans italic text-slate-400 font-medium text-[11px]"
                              : isUpcoming
                              ? "font-mono text-slate-400 font-semibold"
                              : "font-mono tabular-nums text-slate-900 font-black"
                          }`}>
                            {teamBScoreLabel}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Cricbuzz-Style Contextual Dynamic Narrative & Action CTA */}
                <div className="mt-1.5 border-t border-slate-100 pt-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[10px] font-medium sm:text-[11px] ${
                      isUpcoming
                        ? "text-blue-700 font-semibold"
                        : isCompleted
                        ? "text-emerald-700 font-black"
                        : (narrative.highlight ? "text-indigo-600 font-bold" : "text-slate-600")
                    }`}>
                      {isUpcoming ? `🗓️ ${formatScheduledDateTime(m.scheduledAt)}` : (isCompleted ? `🏆 ${narrative.text}` : narrative.text)}
                      {m.venueName && <span className="font-normal text-slate-400">{narrative.text ? " · " : ""}📍 {m.venueName}</span>}
                    </p>
                  </div>

                  {canManageMatches && m.matchId ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      {!isCompleted && isUpcoming && (
                        <button
                          type="button"
                          disabled={startingMatchId === m.matchId}
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleStartMatch(m);
                          }}
                          className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg bg-rose-600 px-2 text-[10px] font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60 sm:px-2.5 sm:text-[11px]"
                          title="Start this match and mark it live"
                        >
                          {startingMatchId === m.matchId ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 fill-current" />}
                          <span className="sm:hidden">Start</span>
                          <span className="hidden sm:inline">Start Match</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleOpenContactInfo(m);
                        }}
                        className="inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[10px] font-extrabold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 sm:px-2.5 sm:text-[11px]"
                        title="Show player or team contact details"
                        aria-label={`Contact details for ${m.teamAName} vs ${m.teamBName}`}
                      >
                        <Info className="h-3 w-3" />
                        Info
                      </button>
                      <button
                        type="button"
                        disabled={startingMatchId === m.matchId}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleScoreMatch(m);
                        }}
                        className={`inline-flex min-h-8 items-center justify-center gap-1 rounded-lg border px-2 text-[10px] font-extrabold transition disabled:cursor-wait disabled:opacity-60 sm:px-2.5 sm:text-[11px] ${
                          isCompleted
                            ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        }`}
                        title={isCompleted ? "Edit sets/balls or reopen this completed match" : "Open the scorer for this match"}
                      >
                        {startingMatchId === m.matchId ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isCompleted ? (
                          <Edit3 className="h-3 w-3" />
                        ) : (
                          <Activity className="h-3 w-3" />
                        )}
                        <span>{isCompleted ? "Edit Score" : "Score"}</span>
                      </button>
                    </div>
                  ) : (
                    <span className={`inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-lg border transition-colors shrink-0 ${
                      isUpcoming
                        ? "border-blue-200/80 text-blue-700 group-hover:text-white bg-blue-50 group-hover:bg-blue-600 group-hover:border-blue-600"
                        : "border-indigo-200/80 text-indigo-700 group-hover:text-white bg-indigo-50/90 group-hover:bg-indigo-600 group-hover:border-indigo-600"
                    }`}>
                      {isUpcoming ? (
                        <>
                          <Calendar className="w-2.5 h-2.5 transition-colors" />
                          <span>Fixture</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-2.5 h-2.5 fill-current transition-colors" />
                          <span>{live ? "Watch" : "Card"}</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live View Overlay / Modal */}
      {watching &&
        (isCricket(watching) ? (
          <LiveMatchView matchId={watching.matchId} onClose={() => setWatching(null)} />
        ) : (
          <GenericLiveMatchView matchId={watching.matchId} onClose={() => setWatching(null)} />
        ))}

      {contactInfoMatch && createPortal(
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm"
          onClick={(event) => { if (event.target === event.currentTarget) setContactInfoMatch(null); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="match-contact-info-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
              <div className="min-w-0">
                <h3 id="match-contact-info-title" className="m-0 text-sm font-black text-slate-900">Match contact details</h3>
                <p className="mb-0 mt-1 truncate text-xs text-slate-500">
                  {contactInfoMatch.teamAName} vs {contactInfoMatch.teamBName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactInfoMatch(null)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                aria-label="Close contact details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              {contactInfoLoading ? (
                <div className="col-span-full flex items-center justify-center gap-2 py-8 text-sm font-semibold text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading contacts…
                </div>
              ) : contactInfoError ? (
                <p className="col-span-full mb-0 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{contactInfoError}</p>
              ) : contactInfoSides.map((contact) => (
                <section key={contact.sideName} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                  <h4 className="m-0 truncate text-xs font-black text-slate-800">{contact.sideName}</h4>
                  {contact.contactName && (
                    <p className="mb-2 mt-1 flex items-center gap-1.5 truncate text-xs font-semibold text-slate-600">
                      <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{contact.contactName}</span>
                      {contact.role && <span className="shrink-0 text-[10px] font-bold text-slate-400">· {contact.role}</span>}
                    </p>
                  )}
                  {contact.phone ? (
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900">
                      <Phone className="h-3.5 w-3.5 shrink-0" /> {contact.phone}
                    </a>
                  ) : (
                    <p className="mb-0 mt-2 text-xs text-slate-400">No contact number available</p>
                  )}
                  {contact.email && (
                    <a href={`mailto:${contact.email}`} className="mt-2 flex min-w-0 items-center gap-2 text-xs font-medium text-slate-600 hover:text-indigo-700">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </a>
                  )}
                </section>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}

      {scoreSetupMatch && createPortal(
        <MatchScoringSetupModal
          isOpen={Boolean(scoreSetupMatch)}
          onClose={() => {
            setScoreSetupMatch(null);
            setShowScoreRules(false);
          }}
          match={scoreSetupMatch}
          initialConfig={scoreSetupConfig}
          configSource={scoreSetupConfigSource}
          initialTossWinnerTeamId={scoreSetupToss?.winnerTeamId}
          initialTossDecision={scoreSetupToss?.decision}
          isStarting={startingMatchId === scoreSetupMatch.matchId}
          onConfirmStart={handleConfirmScoreSetup}
          onTeamsUpdated={(updated) => {
            setScoreSetupMatch((prev) =>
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
          }}
          onOpenRulesModal={() => setShowScoreRules(true)}
        />,
        document.body
      )}

      {scoreSetupMatch && createPortal(
        <MatchScoringRulesModal
          isOpen={showScoreRules}
          onClose={() => setShowScoreRules(false)}
          matchId={scoreSetupMatch.matchId}
          sportType={getSportType(scoreSetupMatch.sportName || scoreSetupMatch.eventName || "Sports") || "DEFAULT"}
          matchName={`${scoreSetupMatch.teamAName} vs ${scoreSetupMatch.teamBName}`}
          onSaved={(updatedConfig) => {
            setScoreSetupConfig(updatedConfig);
            setScoreSetupConfigSource("match");
          }}
        />,
        document.body
      )}

      {scoringMatch && createPortal((() => {
        const sportName = scoringMatch.sportName || scoringMatch.eventName || "Sports";
        const sportType = getSportType(sportName) || "DEFAULT";
        const playerA = scoringMatch.teamAName || (isIndividualSport(sportType) ? "Player 1" : "Team A");
        const playerB = scoringMatch.teamBName || (isIndividualSport(sportType) ? "Player 2" : "Team B");
        const handleCloseScorer = () => {
          setScoringMatch(null);
          void load(true);
        };

        if (isCricketSport(sportName)) {
          return (
            <LiveScoringPanel
              matchId={scoringMatch.matchId}
              configId={scoringMatch.configId ?? undefined}
              teamAName={playerA}
              teamBName={playerB}
              roundName={scoringMatch.roundName ?? undefined}
              tournamentName={scoringMatch.tournamentName ?? undefined}
              eventName={scoringMatch.eventName ?? undefined}
              venueName={scoringMatch.venueName ?? undefined}
              onClose={handleCloseScorer}
            />
          );
        }
        if (isTimeSport(sportName)) {
          return <RaceScoringPanel matchId={scoringMatch.matchId} sportType={sportType} onClose={handleCloseScorer} />;
        }
        return (
          <GenericLiveScoringPanel
            matchId={scoringMatch.matchId}
            sportType={sportType}
            onClose={handleCloseScorer}
            teamA={{ id: scoringMatch.teamAId || 1, name: playerA, color: "#6366f1" }}
            teamB={{ id: scoringMatch.teamBId || 2, name: playerB, color: "#f97316" }}
          />
        );
      })(), document.body)}

      {/* All Live Matches Modal Popup */}
      {allMatchesModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 flex items-center justify-center p-2 sm:p-4 animate-fade-in"
          onClick={() => setAllMatchesModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                  <Radio className="w-4 h-4 text-red-600 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight m-0">
                      All Live Matches
                    </h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700">
                      {matches.length} Total
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 m-0">
                    Real-time match scores and spectator broadcasts across all sports
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAllMatchesModalOpen(false);
                    navigate("/sports/schedule");
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-all cursor-pointer"
                  title="Navigate to full sports schedule page"
                >
                  <span>Sports Schedule</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAllMatchesModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="p-3 sm:px-5 border-b border-slate-100 bg-white space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    placeholder="Search by team, sport, or tournament..."
                    className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                  {modalSearch && (
                    <button
                      type="button"
                      onClick={() => setModalSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Status Filter */}
                <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-[11px] font-bold shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalStatusFilter("ALL")}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      modalStatusFilter === "ALL" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    All ({matches.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStatusFilter("LIVE_ONLY")}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                      modalStatusFilter === "LIVE_ONLY" ? "bg-white text-red-600 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                    Live ({matches.filter((m) => isLiveStatus(m.status)).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStatusFilter("UPCOMING_ONLY")}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                      modalStatusFilter === "UPCOMING_ONLY" ? "bg-white text-blue-700 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Clock className="w-3 h-3 text-blue-600" />
                    Upcoming ({matches.filter((m) => isUpcomingStatus(m.status)).length})
                  </button>
                </div>
              </div>

              {/* Sport Category Pills */}
              {availableSports.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
                  <button
                    type="button"
                    onClick={() => setModalSportFilter("ALL")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                      modalSportFilter === "ALL"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    All Sports
                  </button>
                  {availableSports.map((sport) => {
                    const isSelected = modalSportFilter.toLowerCase() === sport.toLowerCase();
                    const count = matches.filter((m) => (m.sportName || "").toLowerCase() === sport.toLowerCase()).length;
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() => setModalSportFilter(sport)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                          isSelected
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span>{getSportEmoji(sport)}</span>
                        <span>{sport}</span>
                        <span className={`text-[10px] ml-0.5 ${isSelected ? "text-indigo-200" : "text-slate-400"}`}>
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Matches List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
              {filteredModalMatches.length === 0 ? (
                <div className="text-center py-12 px-4 space-y-2">
                  <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-700 m-0">No matches found</h4>
                  <p className="text-xs text-slate-400 m-0">
                    {modalSearch || modalSportFilter !== "ALL" || modalStatusFilter !== "ALL"
                      ? "Try adjusting your search query or sport filter."
                      : "There are currently no active live or scheduled matches in your community."}
                  </p>
                  {(modalSearch || modalSportFilter !== "ALL" || modalStatusFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalSearch("");
                        setModalSportFilter("ALL");
                        setModalStatusFilter("ALL");
                      }}
                      className="mt-2 text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredModalMatches.map((m) => {
                    const live = isLiveStatus(m.status);
                    const isCompleted = m.status === "COMPLETED";
                    const isUpcoming = !live && !isCompleted;
                    const isModalTeamAWinner = Boolean(
                      isCompleted &&
                      m.winnerName &&
                      (m.winnerName.toLowerCase() === m.teamAName.toLowerCase() ||
                       m.winnerName.toLowerCase().includes(m.teamAName.toLowerCase()))
                    );
                    const isModalTeamBWinner = Boolean(
                      isCompleted &&
                      m.winnerName &&
                      (m.winnerName.toLowerCase() === m.teamBName.toLowerCase() ||
                       m.winnerName.toLowerCase().includes(m.teamBName.toLowerCase()))
                    );

                    return (
                      <div
                        key={m.matchId}
                        className={`rounded-xl border p-3.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${
                          isCompleted
                            ? "border-amber-300/80 bg-gradient-to-br from-amber-50/40 via-white to-emerald-50/30"
                            : "border-slate-200/90 bg-white"
                        }`}
                      >
                        <div>
                          {/* Card Header: Sport, Status */}
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50/90 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                              <span>{getSportEmoji(m.sportName ?? undefined)}</span>
                              <span className="truncate">{m.sportName || "Sports"}</span>
                            </span>

                            {live ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-white bg-red-600 px-2 py-0.5 rounded-full shadow-2xs animate-pulse">
                                <span className="w-1.5 h-1.5 rounded-full bg-white" /> LIVE
                              </span>
                            ) : isCompleted ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shadow-2xs">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" /> COMPLETED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-full">
                                <Clock className="w-2.5 h-2.5 text-blue-600" /> UPCOMING
                              </span>
                            )}
                          </div>

                          {/* Tournament / Event subtitle */}
                          <p className="text-[11px] font-medium text-slate-400 truncate mb-2">
                            {[m.tournamentName, m.eventName, m.roundName].filter(Boolean).join(" · ")}
                          </p>

                          {/* Teams & Scores */}
                          <div className="space-y-1.5 bg-slate-50/80 rounded-xl p-2.5 border border-slate-100">
                            <div className={`flex items-center justify-between gap-2 p-1 rounded-lg transition-colors ${
                              isModalTeamAWinner ? "bg-amber-100/70 border border-amber-300/60" : ""
                            }`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={m.teamAName}
                                  logoUrl={m.teamALogo}
                                  teamId={m.teamAId}
                                  colorHex="#6366f1"
                                  className="w-5 h-5"
                                  textClassName="text-[8px] font-bold"
                                  roundedClassName="rounded-md"
                                />
                                {isModalTeamAWinner && (
                                  <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                                )}
                                <span className={`text-xs truncate ${
                                  isModalTeamAWinner ? "font-black text-slate-900" : "font-bold text-slate-900"
                                }`}>
                                  {m.teamAName}
                                </span>
                                {m.teamAFlat && (
                                  <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1 py-0.2 rounded shrink-0">
                                    {m.teamAFlat}
                                  </span>
                                )}
                              </div>
                              <span className={`text-xs sm:text-sm font-mono tracking-tight shrink-0 ${
                                isModalTeamAWinner ? "text-emerald-700 font-black scale-105" : "text-slate-900 font-bold"
                              }`}>
                                {isUpcoming ? "—" : (m.scoreTeamA || "0")}
                              </span>
                            </div>

                            <div className={`flex items-center justify-between gap-2 p-1 rounded-lg transition-colors ${
                              isModalTeamBWinner ? "bg-amber-100/70 border border-amber-300/60" : ""
                            }`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={m.teamBName}
                                  logoUrl={m.teamBLogo}
                                  teamId={m.teamBId}
                                  colorHex="#f97316"
                                  className="w-5 h-5"
                                  textClassName="text-[8px] font-bold"
                                  roundedClassName="rounded-md"
                                />
                                {isModalTeamBWinner && (
                                  <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                                )}
                                <span className={`text-xs truncate ${
                                  isModalTeamBWinner ? "font-black text-slate-900" : "font-bold text-slate-900"
                                }`}>
                                  {m.teamBName}
                                </span>
                                {m.teamBFlat && (
                                  <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1 py-0.2 rounded shrink-0">
                                    {m.teamBFlat}
                                  </span>
                                )}
                              </div>
                              <span className={`text-xs sm:text-sm font-mono tracking-tight shrink-0 ${
                                isModalTeamBWinner ? "text-emerald-700 font-black scale-105" : "text-slate-900 font-bold"
                              }`}>
                                {isUpcoming ? "—" : (m.scoreTeamB || "0")}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Bottom line: Watch Button */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          {!live && m.winnerName ? (
                            <span className="text-[11px] font-black text-emerald-700 flex items-center gap-1 truncate max-w-[150px]">
                              <Trophy className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                              <span className="truncate">{m.winnerName}</span>
                            </span>
                          ) : isUpcoming ? (
                            <span className="text-[11px] font-semibold text-blue-700 truncate max-w-[170px]">
                              🗓️ {formatScheduledDateTime(m.scheduledAt)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-400 truncate max-w-[150px]">
                              {m.roundName || m.venueName || "Live Action"}
                            </span>
                          )}

                          <div className="flex shrink-0 items-center gap-1.5">
                            {canManageMatches && m.matchId && (
                              <>
                                {!isCompleted && isUpcoming && (
                                  <button
                                    type="button"
                                    disabled={startingMatchId === m.matchId}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      void handleStartMatch(m);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60 cursor-pointer"
                                    title="Start this match and mark it live"
                                  >
                                    {startingMatchId === m.matchId ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 fill-current" />}
                                    <span>Start</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={startingMatchId === m.matchId}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleScoreMatch(m);
                                  }}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition disabled:cursor-wait disabled:opacity-60 cursor-pointer ${
                                    isCompleted
                                      ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                      : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                  }`}
                                  title={isCompleted ? "Edit scores or reopen this completed match" : "Open the scorer for this match"}
                                >
                                  {startingMatchId === m.matchId ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : isCompleted ? (
                                    <Edit3 className="h-3 w-3" />
                                  ) : (
                                    <Activity className="h-3 w-3" />
                                  )}
                                  <span>{isCompleted ? "Edit Score" : "Score"}</span>
                                </button>
                              </>
                            )}
                            {canManageMatches && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleOpenContactInfo(m);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                                title="Show player or team contact details"
                                aria-label={`Contact details for ${m.teamAName} vs ${m.teamBName}`}
                              >
                                <Info className="h-3 w-3" /> Info
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (isUpcoming) {
                                  setAllMatchesModalOpen(false);
                                  if (m.configId) {
                                    navigate(`/sports/schedule?configId=${m.configId}`);
                                  } else {
                                    navigate("/sports/schedule");
                                  }
                                } else {
                                  setWatching(m);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-600 hover:text-indigo-800 bg-indigo-50/90 hover:bg-indigo-100 active:scale-95 px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0"
                            >
                              {isUpcoming ? (
                                <>
                                  <Calendar className="w-3 h-3 text-indigo-600" />
                                  <span>Fixture →</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-indigo-600" />
                                  <span>{live ? "Watch Live →" : "Scorecard →"}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:px-5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing {filteredModalMatches.length} of {matches.length} matches
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAllMatchesModalOpen(false);
                    navigate("/sports/schedule");
                  }}
                  className="px-3 py-1.5 rounded-xl font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span>Go to Sports Schedule</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAllMatchesModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recently Completed Matches Modal Popup */}
      {recentResultsModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 flex items-center justify-center p-2 sm:p-4 animate-fade-in"
          onClick={() => setRecentResultsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-amber-50/40">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100/80 border border-amber-200/80 flex items-center justify-center">
                  <Trophy className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight m-0">
                      Recent Match Results
                    </h3>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                      {recentMatches.length} Completed
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 m-0">
                    Final scores, winning margins, and scorecards for finished matches
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={loadRecentMatches}
                  disabled={loadingRecent}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-50"
                  title="Refresh results"
                >
                  <RotateCw className={`w-4 h-4 ${loadingRecent ? "animate-spin text-amber-600" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecentResultsModalOpen(false);
                    navigate("/sports/schedule");
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-800 bg-amber-100/70 hover:bg-amber-100 border border-amber-200 transition-all cursor-pointer"
                  title="Navigate to sports schedule"
                >
                  <span>Sports Schedule</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRecentResultsModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="p-3 sm:px-5 border-b border-slate-100 bg-white space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={recentSearch}
                    onChange={(e) => setRecentSearch(e.target.value)}
                    placeholder="Search by team, player, winner, sport, or tournament..."
                    className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all"
                  />
                  {recentSearch && (
                    <button
                      type="button"
                      onClick={() => setRecentSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sport Category Pills */}
              {recentAvailableSports.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
                  <button
                    type="button"
                    onClick={() => setRecentSportFilter("ALL")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                      recentSportFilter === "ALL"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    All Sports
                  </button>
                  {recentAvailableSports.map((sport) => {
                    const isSelected = recentSportFilter.toLowerCase() === sport.toLowerCase();
                    const count = recentMatches.filter((m) => (m.sportName || "").toLowerCase() === sport.toLowerCase()).length;
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() => setRecentSportFilter(sport)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${
                          isSelected
                            ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span>{getSportEmoji(sport)}</span>
                        <span>{sport}</span>
                        <span className={`text-[10px] ml-0.5 ${isSelected ? "text-amber-200" : "text-slate-400"}`}>
                          ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Matches List */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
              {loadingRecent && recentMatches.length === 0 ? (
                <div className="text-center py-12 px-4 space-y-2">
                  <Loader2 className="w-8 h-8 text-amber-500 animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Loading recently completed matches...</p>
                </div>
              ) : filteredRecentMatches.length === 0 ? (
                <div className="text-center py-12 px-4 space-y-2">
                  <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-700 m-0">No completed matches found</h4>
                  <p className="text-xs text-slate-400 m-0">
                    {recentSearch || recentSportFilter !== "ALL"
                      ? "Try adjusting your search query or sport filter."
                      : "No recently completed match results are available yet."}
                  </p>
                  {(recentSearch || recentSportFilter !== "ALL") && (
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearch("");
                        setRecentSportFilter("ALL");
                      }}
                      className="mt-2 text-xs font-bold text-amber-600 hover:text-amber-800 underline cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredRecentMatches.map((m) => {
                    const isCricketMatch = isCricket(m);
                    const roundStageLabel = getRoundStageLabel(m.roundName);
                    const isChampionshipFinal = ["FINAL", "GRAND FINAL", "SUPER FINAL"].includes(roundStageLabel || "");
                    const isTeamAWinner = Boolean(
                      m.winnerName &&
                      (m.winnerName.toLowerCase() === m.teamAName.toLowerCase() ||
                        m.winnerName.toLowerCase().includes(m.teamAName.toLowerCase()))
                    );
                    const isTeamBWinner = Boolean(
                      m.winnerName &&
                      (m.winnerName.toLowerCase() === m.teamBName.toLowerCase() ||
                        m.winnerName.toLowerCase().includes(m.teamBName.toLowerCase()))
                    );

                    return (
                      <div
                        key={m.matchId}
                        className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Card Header: Sport, Completed Status, Time */}
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50/90 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                              <span>{getSportEmoji(m.sportName ?? undefined)}</span>
                              <span className="truncate">{m.sportName || "Sports"}</span>
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-medium text-slate-400">
                                {formatCompletedTime(m.completedAt || m.scheduledAt)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" /> COMPLETED
                              </span>
                            </div>
                          </div>

                          {/* Tournament / Event subtitle */}
                          <div className="mb-2 flex min-w-0 items-center gap-1.5">
                            <p className="m-0 min-w-0 flex-1 truncate text-[11px] font-medium text-slate-400">
                              {[m.tournamentName, m.eventName, isChampionshipFinal ? null : m.roundName].filter(Boolean).join(" · ")}
                            </p>
                            {isChampionshipFinal && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-100 px-2 py-0.5 text-[9px] font-black uppercase tracking-wide text-amber-800">
                                <Sparkles className="h-3 w-3 animate-pulse motion-reduce:animate-none" /> Championship Final
                              </span>
                            )}
                          </div>

                          {/* Teams & Scores */}
                          <div className="space-y-1.5 bg-slate-50/80 rounded-xl p-2.5 border border-slate-100">
                            {/* Team A */}
                            <div className={`flex items-center justify-between gap-2 p-1 rounded-lg transition-colors ${
                              isTeamAWinner ? "bg-emerald-50/80" : ""
                            }`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={m.teamAName}
                                  logoUrl={m.teamALogo}
                                  teamId={m.teamAId}
                                  colorHex="#6366f1"
                                  className="w-5 h-5"
                                  textClassName="text-[8px] font-bold"
                                  roundedClassName="rounded-md"
                                />
                                {isTeamAWinner && (isChampionshipFinal ? (
                                  <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center" aria-label="Final winner">
                                    <Trophy className="h-4 w-4 animate-[bounce_2.4s_ease-in-out_infinite] text-amber-500 motion-reduce:animate-none" />
                                    <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse text-yellow-400 motion-reduce:animate-none" />
                                  </span>
                                ) : (
                                  <Trophy className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ))}
                                <span className={`text-xs truncate ${
                                  isTeamAWinner ? "font-black text-slate-900" : "font-medium text-slate-600"
                                }`}>
                                  {m.teamAName}
                                </span>
                                {m.teamAFlat && (
                                  <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1 py-0.2 rounded shrink-0">
                                    {m.teamAFlat}
                                  </span>
                                )}
                              </div>
                              <span className={`text-xs sm:text-sm font-mono font-black tracking-tight shrink-0 ${
                                isTeamAWinner ? "text-emerald-700 font-extrabold" : "text-slate-700"
                              }`}>
                                {isCricketMatch ? formatCricketScore(m.scoreTeamA) : (m.scoreTeamA || "—")}
                              </span>
                            </div>

                            {/* Team B */}
                            <div className={`flex items-center justify-between gap-2 p-1 rounded-lg transition-colors ${
                              isTeamBWinner ? "bg-emerald-50/80" : ""
                            }`}>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <TeamLogoBadge
                                  name={m.teamBName}
                                  logoUrl={m.teamBLogo}
                                  teamId={m.teamBId}
                                  colorHex="#f97316"
                                  className="w-5 h-5"
                                  textClassName="text-[8px] font-bold"
                                  roundedClassName="rounded-md"
                                />
                                {isTeamBWinner && (isChampionshipFinal ? (
                                  <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center" aria-label="Final winner">
                                    <Trophy className="h-4 w-4 animate-[bounce_2.4s_ease-in-out_infinite] text-amber-500 motion-reduce:animate-none" />
                                    <Sparkles className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse text-yellow-400 motion-reduce:animate-none" />
                                  </span>
                                ) : (
                                  <Trophy className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ))}
                                <span className={`text-xs truncate ${
                                  isTeamBWinner ? "font-black text-slate-900" : "font-medium text-slate-600"
                                }`}>
                                  {m.teamBName}
                                </span>
                                {m.teamBFlat && (
                                  <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-1 py-0.2 rounded shrink-0">
                                    {m.teamBFlat}
                                  </span>
                                )}
                              </div>
                              <span className={`text-xs sm:text-sm font-mono font-black tracking-tight shrink-0 ${
                                isTeamBWinner ? "text-emerald-700 font-extrabold" : "text-slate-700"
                              }`}>
                                {isCricketMatch ? formatCricketScore(m.scoreTeamB) : (m.scoreTeamB || "—")}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Bottom line: Winner Badge & Scorecard CTA */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          {m.winnerName ? (
                            <span
                              className={`flex max-w-[170px] items-center gap-1 truncate text-[11px] font-extrabold ${isChampionshipFinal ? "text-amber-800" : "text-emerald-700"}`}
                              title={`Winner: ${m.winnerName}`}
                            >
                              <span className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${isChampionshipFinal ? "bg-amber-100 text-amber-900" : "bg-emerald-100/70 text-emerald-800"}`}>
                                {isChampionshipFinal ? "CHAMPION" : "WON"}
                              </span>
                              <span className="truncate">{m.winnerName}</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400 truncate max-w-[150px]">
                              {m.venueName || "Match Concluded"}
                            </span>
                          )}

                          <div className="flex shrink-0 items-center gap-1.5">
                            {canManageMatches && m.matchId && (
                              <button
                                type="button"
                                disabled={startingMatchId === m.matchId}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleScoreMatch(m);
                                }}
                                className="inline-flex items-center gap-1 text-xs font-extrabold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 active:scale-95 px-2.5 py-1 rounded-lg border border-indigo-200/80 transition-all cursor-pointer shrink-0 disabled:opacity-60"
                                title="Edit set/ball scores or reopen this completed match"
                              >
                                {startingMatchId === m.matchId ? <Loader2 className="w-3 h-3 animate-spin" /> : <Edit3 className="w-3 h-3" />}
                                <span>Edit Score</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setWatching(m)}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 active:scale-95 px-2.5 py-1 rounded-lg border border-amber-200/60 transition-all cursor-pointer shrink-0"
                            >
                              <Play className="w-3 h-3 fill-amber-700" />
                              <span>Scorecard →</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:px-5 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Showing {filteredRecentMatches.length} of {recentMatches.length} completed matches
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRecentResultsModalOpen(false);
                    navigate("/sports/schedule");
                  }}
                  className="px-3 py-1.5 rounded-xl font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span>Go to Sports Schedule</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRecentResultsModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default LiveMatchesStrip;
