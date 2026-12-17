import { useState, useMemo, useEffect, useCallback, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { SportsInsuranceBanner } from "./SportsInsuranceBanner";
import {
  Users,
  Zap,
  UserCheck,
  MapPin,
  Star,
  Clock,
  ChevronRight,
  Search,
  SlidersHorizontal,
  MessageCircle,
  UserPlus,
  UserMinus,
  Trophy,
  Sparkles,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { sportsSocialService } from "../../../services/sports/sportsSocialService";
import { commService, type CommConversationView } from "../../../services/chat/commService";
import { useAuth } from "../../../contexts/AuthContext";
import type {
  MatchmakingProfile,
  MatchmakingResult,
  MatchmakingSkillLevel,
  MatchmakingSport,
} from "../../../types/sportsSocial";

// ─── constants ────────────────────────────────────────────────────────────────

const SPORTS = ["CRICKET", "FOOTBALL", "BADMINTON", "TABLE_TENNIS", "VOLLEYBALL"];
const SKILL_LEVELS: MatchmakingSkillLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRO"];
type PreferredTime = MatchmakingProfile["preferredTime"];
const TIMES: PreferredTime[] = ["MORNING", "AFTERNOON", "EVENING", "FLEXIBLE"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface MyProfile {
  playerName: string;
  sport: string;
  skillLevel: MatchmakingSkillLevel;
  preferredTime: PreferredTime;
  availability: string[];
  location: string;
  bio: string;
}

type AuthUserLike = {
  fullName?: string;
  name?: string;
  flatNo?: string;
  flatNumber?: string;
  block?: string;
} | null;

const SKILL_COLOR: Record<MatchmakingSkillLevel, string> = {
  BEGINNER:     "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  INTERMEDIATE: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  ADVANCED:     "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  PRO:          "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
};

// ─── helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso?: string) {
  if (!iso) return "recently";
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "recently";
  const diff = Date.now() - time;
  if (diff < 60000) return "just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatChatTime(iso?: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function matchScoreColor(score: number) {
  if (score >= 75) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 55) return "text-amber-600 dark:text-amber-400";
  return "text-slate-500";
}

function matchScoreLabel(score: number) {
  if (score >= 80) return "Excellent match";
  if (score >= 65) return "Good match";
  if (score >= 50) return "Fair match";
  return "Possible match";
}

function defaultMyProfile(user: AuthUserLike): MyProfile {
  const flat = user?.flatNo || user?.flatNumber || "";
  const location = flat ? (user?.block ? `Block ${user.block}, ${flat}` : flat) : "";
  return {
    playerName: user?.fullName || user?.name || "Community Player",
    sport: "CRICKET",
    skillLevel: "INTERMEDIATE",
    preferredTime: "EVENING",
    availability: [],
    location,
    bio: "",
  };
}

function profileToForm(profile: MatchmakingProfile): MyProfile {
  const primary = profile.sports?.[0];
  return {
    playerName: profile.playerName || "Community Player",
    sport: primary?.sport || "CRICKET",
    skillLevel: primary?.skillLevel || "INTERMEDIATE",
    preferredTime: profile.preferredTime || "FLEXIBLE",
    availability: profile.availability || [],
    location: profile.location && profile.location !== "Community" ? profile.location : "",
    bio: profile.bio || "",
  };
}

function rankMatches(profiles: MatchmakingProfile[], myProfile: MyProfile): MatchmakingResult[] {
  const levels: MatchmakingSkillLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRO"];
  const myIdx = levels.indexOf(myProfile.skillLevel);
  const now = Date.now();

  return profiles
    .map((profile) => {
      const sportMatch = profile.sports.find((s) => s.sport === myProfile.sport);
      if (!sportMatch) return null;

      const theirIdx = levels.indexOf(sportMatch.skillLevel);
      const skillDiff = Math.abs(myIdx - theirIdx);
      const skillScore = skillDiff === 0 ? 100 : skillDiff === 1 ? 75 : skillDiff === 2 ? 40 : 20;
      const ratingScore = profile.rating > 0 ? Math.min(100, profile.rating * 20) : 60;

      const lastActiveMs = profile.lastActive ? new Date(profile.lastActive).getTime() : NaN;
      const activeDays = Number.isFinite(lastActiveMs) ? (now - lastActiveMs) / 86400000 : Infinity;
      const activeScore = activeDays <= 7 ? 100 : activeDays <= 30 ? 70 : activeDays <= 90 ? 40 : 15;

      const timeScore = profile.preferredTime === myProfile.preferredTime
        ? 100
        : profile.preferredTime === "FLEXIBLE" || myProfile.preferredTime === "FLEXIBLE"
          ? 65
          : 25;

      const sharedDays = profile.availability.filter((d) => myProfile.availability.includes(d));
      const availScore = myProfile.availability.length === 0 ? 60 : sharedDays.length > 0 ? 100 : 30;

      const matchScore = Math.round(
        skillScore * 0.45 + ratingScore * 0.2 + activeScore * 0.15 + timeScore * 0.1 + availScore * 0.1,
      );

      const reasons: string[] = [];
      if (skillDiff === 0) reasons.push("Same skill level");
      else if (skillDiff === 1) reasons.push("Close skill level");
      if (profile.rating >= 4.5) reasons.push("Highly rated");
      if (profile.preferredTime === myProfile.preferredTime) reasons.push("Prefers same time");
      if (sharedDays.length > 0) reasons.push(`Free ${sharedDays[0]}`);
      else if (profile.availability.includes("Saturday") || profile.availability.includes("Sunday")) {
        reasons.push("Weekend available");
      }
      if (activeDays <= 7) reasons.push("Recently active");

      return {
        player: profile,
        matchScore,
        matchReasons: reasons.slice(0, 3),
        distanceKm: 0,
      };
    })
    .filter((result): result is MatchmakingResult => result !== null)
    .sort((a, b) => b.matchScore - a.matchScore);
}

function LoadingBlock({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
      <Loader2 className="w-6 h-6 animate-spin mb-2" />
      <p className="text-xs font-medium">{label}</p>
    </div>
  );
}

function EmptyBlock({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="text-center py-8 px-4 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
      <div className="flex justify-center mb-2 text-slate-300">{icon}</div>
      <p className="text-sm font-bold text-slate-700 dark:text-slate-200">{title}</p>
      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// ─── player card ──────────────────────────────────────────────────────────────

function PlayerCard({
  profile,
  matchScore,
  matchReasons,
  distanceKm,
  palStatus,
  palBusy,
  onConnect,
  onRemove,
  onMessage,
  compact,
}: {
  profile: MatchmakingProfile;
  matchScore?: number;
  matchReasons?: string[];
  distanceKm?: number;
  palStatus?: "connected" | null;
  palBusy?: boolean;
  onConnect: (p: MatchmakingProfile) => void;
  onRemove: (id: string) => void;
  onMessage: (p: MatchmakingProfile) => void;
  compact?: boolean;
}) {
  const name = profile.playerName?.trim() || "Community Player";
  const initials = name.split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";

  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 ${compact ? "" : "hover:border-indigo-200 dark:hover:border-indigo-800 transition-colors"}`}>
      <div className="flex gap-3">
        {/* Avatar */}
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-sm font-black flex-shrink-0">
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{name}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5" />
                {profile.location || "Community"}
                {distanceKm !== undefined && distanceKm > 0 && (
                  <span className="text-indigo-500 font-semibold ml-1">{distanceKm} km</span>
                )}
              </p>
            </div>
            {matchScore !== undefined && (
              <div className="text-right flex-shrink-0">
                <p className={`text-base font-black tabular-nums ${matchScoreColor(matchScore)}`}>{matchScore}%</p>
                <p className="text-[9px] text-slate-400">{matchScoreLabel(matchScore)}</p>
              </div>
            )}
          </div>

          {/* Sports badges */}
          <div className="flex flex-wrap gap-1 mt-2">
            {profile.sports.map((s) => (
              <span key={`${s.sport}-${s.skillLevel}`} className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${SKILL_COLOR[s.skillLevel]}`}>
                {s.sport.charAt(0) + s.sport.slice(1).toLowerCase().replace("_", " ")} · {s.skillLevel.charAt(0) + s.skillLevel.slice(1).toLowerCase()}
                {s.preferredPosition && <span className="font-normal opacity-70"> ({s.preferredPosition})</span>}
              </span>
            ))}
          </div>

          {profile.bio && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{profile.bio}</p>
          )}

          {/* Match reasons */}
          {matchReasons && matchReasons.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {matchReasons.map((r) => (
                <span key={r} className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-medium">
                  ✓ {r}
                </span>
              ))}
            </div>
          )}

          {/* Stats row */}
          <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-500">
            <span className="flex items-center gap-0.5">
              <Trophy className="w-2.5 h-2.5 text-amber-500" />
              {profile.matchesPlayed} {profile.matchesPlayed === 1 ? "match" : "matches"}
            </span>
            {profile.rating > 0 && (
              <span className="flex items-center gap-0.5"><Star className="w-2.5 h-2.5 text-amber-500" />{profile.rating.toFixed(1)}</span>
            )}
            <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />Active {timeAgo(profile.lastActive)}</span>
          </div>

          {/* Availability */}
          <div className="flex flex-wrap gap-1 mt-2">
            {profile.availability.map((d) => (
              <span key={d} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">{d.slice(0, 3)}</span>
            ))}
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
              {profile.preferredTime.charAt(0) + profile.preferredTime.slice(1).toLowerCase()}
            </span>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mt-3">
            {palStatus === "connected" ? (
              <button
                type="button"
                disabled={palBusy}
                onClick={() => onRemove(profile.playerId)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px] font-bold hover:bg-slate-200 transition cursor-pointer disabled:opacity-50"
              >
                <UserCheck className="w-3 h-3 text-emerald-500" />
                PlayPal
              </button>
            ) : (
              <button
                type="button"
                disabled={palBusy}
                onClick={() => onConnect(profile)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 transition cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-3 h-3" />
                Add PlayPal
              </button>
            )}
            <button
              type="button"
              onClick={() => onMessage(profile)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <MessageCircle className="w-3 h-3" />
              Message
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

type MMTab = "discover" | "matches" | "playpals" | "messages";

export function SportsMatchmaking() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<MMTab>("matches");

  // Server-backed matchmaking data
  const [profiles, setProfiles] = useState<MatchmakingProfile[]>([]);
  const [myBackendProfile, setMyBackendProfile] = useState<MatchmakingProfile | null>(null);
  const [palIds, setPalIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [profileSaving, setProfileSaving] = useState(false);
  const [playpalBusyId, setPlaypalBusyId] = useState<string | null>(null);

  // Existing unified Communication Engine chats (/chat)
  const [chats, setChats] = useState<CommConversationView[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [chatsError, setChatsError] = useState<string | null>(null);

  const [showFilters, setShowFilters] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [filterSport, setFilterSport] = useState("");
  const [filterSkill, setFilterSkill] = useState<MatchmakingSkillLevel | "">("");
  const [filterTime, setFilterTime] = useState("");

  const [myProfile, setMyProfile] = useState<MyProfile>(() => defaultMyProfile(user));
  const [editingProfile, setEditingProfile] = useState(false);

  // Load profiles, my profile and PlayPals
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    sportsSocialService
      .fetchMatchmakingProfiles()
      .then((res) => {
        if (cancelled) return;
        setProfiles(res.profiles);
        setPalIds(res.playpals);
        setMyBackendProfile(res.myProfile);
        setMyProfile(res.myProfile ? profileToForm(res.myProfile) : defaultMyProfile(user));
      })
      .catch(() => {
        if (!cancelled) setLoadError("Could not load matchmaking profiles. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    user?.userId,
    user?.fullName,
    user?.name,
    user?.flatNo,
    user?.flatNumber,
    user?.block,
    reloadToken,
  ]);

  const loadChats = useCallback(async () => {
    setChatsLoading(true);
    setChatsError(null);
    try {
      const list = await commService.listConversations("ALL");
      setChats(Array.isArray(list) ? list : []);
    } catch {
      setChats([]);
      setChatsError("Could not load conversations. Please try again.");
    } finally {
      setChatsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadChats();
  }, [loadChats]);

  async function saveMyProfile(p: MyProfile) {
    if (profileSaving) return;
    setProfileSaving(true);
    try {
      const existingSports = myBackendProfile?.sports ?? [];
      const existingForSport = existingSports.find((s) => s.sport === p.sport);
      const primarySport: MatchmakingSport = {
        sport: p.sport.toUpperCase(),
        skillLevel: p.skillLevel,
        yearsPlaying: existingForSport?.yearsPlaying ?? 0,
        preferredPosition: existingForSport?.preferredPosition,
      };
      const sports = [primarySport, ...existingSports.filter((s) => s.sport !== p.sport)];

      const saved = await sportsSocialService.saveMatchmakingProfile({
        playerName: p.playerName.trim() || user?.fullName || user?.name || "Community Player",
        sports,
        availability: p.availability,
        preferredTime: p.preferredTime,
        location: p.location.trim(),
        bio: p.bio.trim(),
      });

      if (saved) {
        setMyBackendProfile(saved);
        setMyProfile(profileToForm(saved));
      } else {
        setMyProfile(p);
      }
      setEditingProfile(false);
      toast.success("Profile updated");
    } catch {
      toast.error("Could not save your match profile. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  }

  const hasSavedProfile = Boolean(myBackendProfile && myBackendProfile.sports.length > 0);

  // ── PlayPal helpers ───────────────────────────────────────────────────────
  const profilesById = useMemo(
    () => new Map(profiles.map((p) => [p.playerId, p])),
    [profiles],
  );

  async function updatePlaypal(profile: MatchmakingProfile, connect: boolean) {
    if (playpalBusyId) return;
    if (palIds.includes(profile.playerId) === connect) return;
    setPlaypalBusyId(profile.playerId);
    try {
      const res = await sportsSocialService.togglePlaypal(profile.playerId);
      if (res.playpals) {
        setPalIds(res.playpals);
      } else {
        const refreshed = await sportsSocialService.fetchMatchmakingProfiles();
        setPalIds(refreshed.playpals);
      }
      toast.success(
        res.added
          ? `Added ${profile.playerName} to PlayPals`
          : `Removed ${profile.playerName} from PlayPals`,
      );
    } catch {
      toast.error(connect ? "Could not add PlayPal" : "Could not remove PlayPal");
    } finally {
      setPlaypalBusyId(null);
    }
  }

  function handleConnect(profile: MatchmakingProfile) {
    void updatePlaypal(profile, true);
  }

  function handleRemove(playerId: string) {
    const existing = profilesById.get(playerId);
    const profile: MatchmakingProfile = existing ?? {
      playerId,
      playerName: `Player #${playerId}`,
      sports: [],
      location: "Community",
      matchesPlayed: 0,
      rating: 0,
      availability: [],
      preferredTime: "FLEXIBLE",
      lastActive: "",
    };
    void updatePlaypal(profile, false);
  }

  const palStatus = (playerId: string): "connected" | null =>
    palIds.includes(playerId) ? "connected" : null;

  const connectedPals = useMemo(
    () => palIds.map((id) => {
      const profile = profilesById.get(id) ?? null;
      return {
        playerId: id,
        playerName: profile?.playerName || `Player #${id}`,
        profile,
      };
    }),
    [palIds, profilesById],
  );

  // ── Messaging: use the existing unified chat (/chat) ──────────────────────
  async function openChatWithId(playerId: string) {
    const numericId = Number(String(playerId).replace(/\D/g, ""));
    if (!numericId) {
      toast.error("Could not open chat for this player");
      return;
    }
    try {
      const conv = await commService.startDirect(numericId);
      if (conv?.id) {
        navigate(`/chat/${conv.id}`);
      } else {
        navigate(`/chat?userId=${numericId}`);
      }
    } catch {
      toast.error("Could not open chat");
    }
  }

  function openConvoWith(profile: MatchmakingProfile) {
    void openChatWithId(profile.playerId);
  }

  // ── Derived data ──────────────────────────────────────────────────────────
  const allProfiles = useMemo(() => profiles.filter((p) => {
    if (filterSport && !p.sports.some((s) => s.sport === filterSport)) return false;
    if (filterSkill && !p.sports.some((s) => s.skillLevel === filterSkill)) return false;
    if (filterTime && p.preferredTime !== filterTime && p.preferredTime !== "FLEXIBLE") return false;
    return true;
  }), [profiles, filterSport, filterSkill, filterTime]);

  const filteredProfiles = useMemo(() => {
    if (!searchQ) return allProfiles;
    const q = searchQ.toLowerCase();
    return allProfiles.filter((p) =>
      p.playerName.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.sports.some((s) => s.sport.toLowerCase().includes(q) || (s.preferredPosition?.toLowerCase().includes(q) ?? false)),
    );
  }, [allProfiles, searchQ]);

  const smartMatches: MatchmakingResult[] = useMemo(
    () => (hasSavedProfile ? rankMatches(profiles, myProfile) : []),
    [profiles, myProfile, hasSavedProfile],
  );

  const totalUnread = chats.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 sm:space-y-5 p-3 sm:p-5 max-w-3xl mx-auto">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">PlayPals &amp; Matchmaking</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Smart skill-based player discovery</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-0.5">
        {([
          { id: "matches"  as const, label: "Smart Matches", icon: Zap,         badge: 0            },
          { id: "discover" as const, label: "Discover",      icon: Search,      badge: 0            },
          { id: "playpals" as const, label: "PlayPals",      icon: UserCheck,   badge: 0            },
          { id: "messages" as const, label: "Messages",      icon: MessageCircle, badge: totalUnread },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTab(t.id);
              if (t.id === "messages") void loadChats();
            }}
            className={`relative flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              activeTab === t.id
                ? "bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.label}</span>
            {t.badge > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-[9px] text-white font-black flex items-center justify-center">
                {t.badge > 99 ? "99+" : t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {loadError && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setReloadToken((t) => t + 1)}
            className="flex-shrink-0 font-bold hover:underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ════ SMART MATCHES ════ */}
      {activeTab === "matches" && (
        <div className="space-y-4">
          {/* My profile card */}
          <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/30 dark:to-violet-950/30 border border-indigo-100 dark:border-indigo-900 rounded-2xl p-4">
            {editingProfile ? (
              <div className="space-y-3">
                <p className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">Your Match Profile</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">My Sport</label>
                    <select value={myProfile.sport} onChange={e => setMyProfile(p => ({ ...p, sport: e.target.value }))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                      {SPORTS.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Skill Level</label>
                    <select value={myProfile.skillLevel} onChange={e => setMyProfile(p => ({ ...p, skillLevel: e.target.value as MatchmakingSkillLevel }))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                      {SKILL_LEVELS.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Preferred Time</label>
                    <select value={myProfile.preferredTime} onChange={e => setMyProfile(p => ({ ...p, preferredTime: e.target.value as PreferredTime }))}
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                      {TIMES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Location</label>
                    <input value={myProfile.location} maxLength={200} onChange={e => setMyProfile(p => ({ ...p, location: e.target.value }))}
                      placeholder="Flat / block / area"
                      className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none" />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Bio</label>
                  <textarea value={myProfile.bio} onChange={e => setMyProfile(p => ({ ...p, bio: e.target.value }))}
                    rows={2}
                    placeholder="Tell players a little about your game..."
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none resize-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Availability</label>
                  <div className="flex flex-wrap gap-1">
                    {DAYS.map(d => (
                      <button key={d} type="button" onClick={() => setMyProfile(p => ({ ...p, availability: p.availability.includes(d) ? p.availability.filter(x => x !== d) : [...p.availability, d] }))}
                        className={`text-[10px] px-2 py-1 rounded-lg font-bold cursor-pointer transition ${myProfile.availability.includes(d) ? "bg-indigo-600 text-white" : "bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700"}`}>
                        {d.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={profileSaving} onClick={() => { void saveMyProfile(myProfile); }}
                    className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer disabled:opacity-60">
                    {profileSaving ? "Saving..." : "Save Profile"}
                  </button>
                  <button type="button" disabled={profileSaving} onClick={() => {
                    setMyProfile(myBackendProfile ? profileToForm(myBackendProfile) : defaultMyProfile(user));
                    setEditingProfile(false);
                  }}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500 cursor-pointer disabled:opacity-60">Cancel</button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-1">
                      {hasSavedProfile ? "Matching you as" : "Your Match Profile"}
                    </p>
                    {hasSavedProfile ? (
                      <div className="flex flex-wrap gap-1.5">
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${SKILL_COLOR[myProfile.skillLevel]}`}>
                          {myProfile.sport.charAt(0) + myProfile.sport.slice(1).toLowerCase().replace("_", " ")} · {myProfile.skillLevel.charAt(0) + myProfile.skillLevel.slice(1).toLowerCase()}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {myProfile.preferredTime.charAt(0) + myProfile.preferredTime.slice(1).toLowerCase()}
                        </span>
                        {myProfile.location && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center gap-0.5">
                            <MapPin className="w-2.5 h-2.5" />{myProfile.location.split(",")[0]}
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Complete your profile to see compatibility matches with players in your community.
                      </p>
                    )}
                  </div>
                  <button type="button" onClick={() => setEditingProfile(true)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex-shrink-0">
                    {hasSavedProfile ? "Edit" : "Set up"}
                  </button>
                </div>
                {hasSavedProfile && myProfile.bio && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">{myProfile.bio}</p>
                )}
              </div>
            )}
          </div>

          {/* Match results */}
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
              {hasSavedProfile
                ? `${smartMatches.length} players ranked by compatibility`
                : "Set up your profile to get smart matches"}
            </p>
          </div>

          {loading ? (
            <LoadingBlock label="Loading players..." />
          ) : !hasSavedProfile ? (
            <EmptyBlock
              icon={<Sparkles className="w-8 h-8" />}
              title="Create your match profile"
              description="Add your sport, skill level and availability so we can rank compatible players from your community."
              actionLabel="Set up profile"
              onAction={() => setEditingProfile(true)}
            />
          ) : smartMatches.length === 0 ? (
            <EmptyBlock
              icon={<Users className="w-8 h-8" />}
              title="No compatible players yet"
              description={`No other players in your community have listed ${myProfile.sport.charAt(0) + myProfile.sport.slice(1).toLowerCase().replace("_", " ")} yet. Check back later or try Discover.`}
            />
          ) : (
            <div className="space-y-3">
              {smartMatches.map(result => (
                <PlayerCard
                  key={result.player.playerId}
                  profile={result.player}
                  matchScore={result.matchScore}
                  matchReasons={result.matchReasons}
                  distanceKm={result.distanceKm}
                  palStatus={palStatus(result.player.playerId)}
                  palBusy={playpalBusyId === result.player.playerId}
                  onConnect={handleConnect}
                  onRemove={handleRemove}
                  onMessage={openConvoWith}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════ DISCOVER ════ */}
      {activeTab === "discover" && (
        <div className="space-y-3">
          {/* Team cover nudge — shown at top of discover */}
          <SportsInsuranceBanner variant="team" compact />

          {/* Search + filter bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                placeholder="Search players, locations, sports..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
            <button type="button" onClick={() => setShowFilters(f => !f)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${showFilters ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-600" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"}`}>
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>

          {/* Filter panel */}
          {showFilters && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-1">Sport</label>
                  <select value={filterSport} onChange={e => setFilterSport(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                    <option value="">All Sports</option>
                    {SPORTS.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-1">Skill</label>
                  <select value={filterSkill} onChange={e => setFilterSkill(e.target.value as MatchmakingSkillLevel | "")}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                    <option value="">Any Level</option>
                    {SKILL_LEVELS.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-1">Time</label>
                  <select value={filterTime} onChange={e => setFilterTime(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-white outline-none">
                    <option value="">Anytime</option>
                    {TIMES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
              </div>
              {(filterSport || filterSkill || filterTime) && (
                <button type="button" onClick={() => { setFilterSport(""); setFilterSkill(""); setFilterTime(""); }}
                  className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline">
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* Results count */}
          <p className="text-[11px] text-slate-400">{filteredProfiles.length} players found</p>

          {loading ? (
            <LoadingBlock label="Loading players..." />
          ) : filteredProfiles.length === 0 ? (
            <EmptyBlock
              icon={<Users className="w-8 h-8" />}
              title="No players found"
              description={profiles.length === 0
                ? "No other community members have created a matchmaking profile yet."
                : "No players match your filters. Try clearing filters or searching for another sport."}
            />
          ) : (
            <div className="space-y-3">
              {filteredProfiles.map(profile => (
                <PlayerCard
                  key={profile.playerId}
                  profile={profile}
                  palStatus={palStatus(profile.playerId)}
                  palBusy={playpalBusyId === profile.playerId}
                  onConnect={handleConnect}
                  onRemove={handleRemove}
                  onMessage={openConvoWith}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ════ PLAYPALS ════ */}
      {activeTab === "playpals" && (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-2 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              My PlayPals ({connectedPals.length})
            </p>
            {loading ? (
              <LoadingBlock label="Loading PlayPals..." />
            ) : connectedPals.length === 0 ? (
              <EmptyBlock
                icon={<Users className="w-8 h-8" />}
                title="No PlayPals yet"
                description="Go to Smart Matches or Discover to add players to your PlayPals."
                actionLabel="Find players"
                onAction={() => setActiveTab("discover")}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {connectedPals.map(pal => {
                  const profile = pal.profile;
                  return (
                    <div key={pal.playerId} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {pal.playerName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{pal.playerName}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {profile?.sports[0]
                            ? `${profile.sports[0].sport.charAt(0) + profile.sports[0].sport.slice(1).toLowerCase().replace("_", " ")}${profile.location ? ` · ${profile.location.split(",")[0]}` : ""}`
                            : "PlayPal"}
                        </p>
                      </div>
                      <button type="button" onClick={() => void openChatWithId(pal.playerId)}
                        className="p-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950 cursor-pointer text-indigo-500"
                        title="Message in Chat">
                        <MessageCircle className="w-4 h-4" />
                      </button>
                      <button type="button" disabled={playpalBusyId === pal.playerId} onClick={() => handleRemove(pal.playerId)}
                        className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-slate-400 disabled:opacity-50"
                        title="Remove PlayPal">
                        <UserMinus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════ MESSAGES — existing unified chat ════ */}
      {activeTab === "messages" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-400">{chats.length} conversations</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadChats()}
                disabled={chatsLoading}
                className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 cursor-pointer disabled:opacity-50"
              >
                {chatsLoading ? "Refreshing..." : "Refresh"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/chat")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 cursor-pointer"
              >
                <MessageCircle className="w-3 h-3" />
                Open Chat
              </button>
            </div>
          </div>

          {chatsError ? (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300">
              <span>{chatsError}</span>
              <button
                type="button"
                onClick={() => void loadChats()}
                className="flex-shrink-0 font-bold hover:underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : chatsLoading && chats.length === 0 ? (
            <LoadingBlock label="Loading conversations..." />
          ) : chats.length === 0 ? (
            <EmptyBlock
              icon={<MessageCircle className="w-8 h-8" />}
              title="No conversations yet"
              description="Message a player from Smart Matches, Discover or PlayPals to start a chat in the community Chat."
              actionLabel="Open Chat"
              onAction={() => navigate("/chat")}
            />
          ) : (
            <div className="space-y-2">
              {chats.map(conv => {
                const title = conv.title || conv.directPeer?.fullName || "Direct Chat";
                const isOnline = !conv.isGroup && conv.directPeer?.isOnline;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => navigate(`/chat/${conv.id}`)}
                    className="w-full flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-indigo-200 transition text-left cursor-pointer"
                  >
                    <div className="relative flex-shrink-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-xs font-bold">
                        {conv.isGroup ? <Users className="w-4 h-4" /> : title.charAt(0).toUpperCase()}
                      </div>
                      {isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{title}</p>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-slate-400 flex-shrink-0">{formatChatTime(conv.lastMessageAt)}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                        {conv.lastMessagePreview || String(conv.type || "CHAT").replace(/_/g, " ")}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {conv.unreadCount > 0 && (
                        <span className="min-w-4 h-4 px-1 rounded-full bg-indigo-600 text-[9px] text-white font-black flex items-center justify-center">
                          {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                        </span>
                      )}
                      <ChevronRight className="w-3 h-3 text-slate-300" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
