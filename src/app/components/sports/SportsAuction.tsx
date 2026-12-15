import { useState, useEffect, useCallback, useRef } from "react";
import { safeStorage } from "../../../utils/storage";
import { useParams, useSearchParams, useNavigate as useRouterNavigate } from "react-router";
import { toast } from "sonner";
import { Gavel, TrendingUp, CheckCircle, Trophy, LayoutDashboard, Activity, Settings, Users, Search, FileText, CalendarDays, ExternalLink, Timer, Download, Volume2, VolumeX, Sparkles, Lock, Plus, Edit3, Sliders, Tag, IndianRupee, Filter, ArrowRight, Clock, Shield, RotateCcw, Maximize2, Minimize2, X, UserPlus, History } from "lucide-react";
import {
  auctionAudio,
  PlayerSkillRadarChart,
  AuctionSoldCelebrationModal,
  PlayerAvatar,
  AuctionRtmModal,
  AuctionCaptainManager,
  applyBidToPlayer,
  applyBidToTeams,
  createSpreadRefresh,
  listsToLoad,
  AuctionTeamExport,
  AuctionBidLedger,
  AuctionHighlightsBoard,
  buildAuctionResults,
  exportResultsImage,
  exportResultsPdf,
  type RtmPromptData,
} from "./auction";
import { AuctionConfigModal, parseDisputeCommitteeIds } from "./AuctionConfigModal";
import { SportsSquadAppearanceGrid } from "./SportsSquadAppearanceGrid";
import { TeamImageUploader } from "./teams/TeamImageUploader";
import { setCachedTeamLogo, getCachedTeamLogo } from "./teams/teamImageUtils";
import { auctionService } from "../../../services/sports/auctionService";
import { sportsService } from "../../../services/sports/sportsService";
import { userService } from "../../../services/common/userService";
import { stompClient } from "../../../services/chat/stompClient";
import { useAuth } from "../../../contexts/AuthContext";
import {
  VIEW_SPORTS_MENU, CREATE_EDIT_SPORTS_MENU,
  VIEW_AUCTION_CONFIG, CREATE_EDIT_AUCTION_CONFIG,
  VIEW_LIVE_AUCTION, CREATE_EDIT_LIVE_AUCTION,
  VIEW_TEAMS_DASHBOARD, CREATE_EDIT_TEAMS_DASHBOARD,
  VIEW_PLAYER_POOL, CREATE_EDIT_PLAYER_POOL,
  VIEW_EVENT_REGISTRATIONS, CREATE_EDIT_EVENT_REGISTRATIONS,
  VIEW_AUCTION_RESULTS, CREATE_EDIT_AUCTION_RESULTS,
  CREATE_EDIT_SPORTS_MAIN,
} from "../../../constants/permissions";
import type { AuctionPlayer, AuctionTeam, PlayerWithBidResponse, AuctionStatsResponse, EventRegistration, AuctionEvent, AuctionConfigResponse, AuctionUndoResponse } from "../../../types/api";
import type { CricHeroesPlayerProfile, FormatScope } from "../../../types/sportsCricheroes";
import { sportsCricHeroesService } from "../../../services/sports/sportsCricHeroesService";
import { SportsCricHeroesProfileCard } from "./SportsCricHeroesProfileCard";
import { SportsPlayerComparisonModal } from "./SportsPlayerComparisonModal";
import { SportsTeamBalanceRadar } from "./SportsTeamBalanceRadar";
import { SportsPlayerProfileCard } from "./SportsPlayerProfileCard";
import { SportsAuctionDiscovery } from "./SportsAuctionDiscovery";
import { validateAuctionBid, validateSelfBidding } from "./sportsValidation";
import { formatFlatLabel } from "../../../utils/sportsValidationUtils";
import { sanitizeHref } from "../../../utils/sanitize";
import "./SportsAuction.css";

// ─── Fallback Data ─────────────────────────────────────────────
const FALLBACK_COLORS = ["#f97316", "#16a085", "#2e86de", "#e67e22", "#e03e3e", "#27ae60", "#d4a017", "#8a9ab0"];
const FALLBACK_EMOJIS = ["🔥", "👑", "🦅", "⚔️", "🛡️", "🔥", "👑", "⚡"];

const mapTeamData = (summary: any, idx: number): AuctionTeam => {
  const budgetVal = summary.totalBudget ?? summary.budget ?? 0;
  const spentVal = summary.spent ?? 0;
  const nameVal = summary.teamName || summary.name || `Team ${idx + 1}`;
  return {
    ...summary,
    id: summary.id,
    name: nameVal,
    teamName: nameVal,
    ownerName: summary.ownerName || summary.captain || summary.captainName || summary.ownerUser?.fullName || summary.ownerUser?.name || 'Not Assigned',
    color: summary.colorHex || summary.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    colorHex: summary.colorHex || summary.color || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    logoUrl: (summary as any).logoUrl || getCachedTeamLogo(nameVal) || undefined,
    emoji: summary.emoji || FALLBACK_EMOJIS[idx % FALLBACK_EMOJIS.length],
    budget: budgetVal,
    totalBudget: budgetVal,
    remainingBudget: summary.remainingBudget ?? (budgetVal - spentVal),
    reservedBudget: summary.reservedBudget ?? 0,
    availableBudget: summary.availableBudget ?? Math.max(0, (summary.remainingBudget ?? (budgetVal - spentVal)) - (summary.reservedBudget ?? 0)),
    spent: spentVal,
    rtmCardsRemaining: summary.rtmCardsRemaining ?? 2,
    players: summary.players || [],
  };
};

/** Longest a viewer waits before reloading after a sale or a reconnect. */
const VIEWER_REFRESH_SPREAD_MS = 8000;

export { parseDisputeCommitteeIds };

export function SportsAuction() {
  const {
    user,
    hasPermission,
    hasAnyPermission,
    isAdmin: isContextAdmin,
    isSuperAdmin,
    isSportsAdmin,
  } = useAuth();

  const userRolesUpper = (
    user?.roles && user.roles.length > 0
      ? user.roles
      : (user?.role ?? "").split(",")
  ).map((r) => r.trim().toUpperCase()).filter(Boolean);

  const isRoleAdminOrSportsAdmin = Boolean(
    isContextAdmin ||
    isSportsAdmin ||
    isSuperAdmin ||
    userRolesUpper.some((r) =>
      [
        "ADMIN",
        "SPORTS_ADMIN",
        "COMMUNITY_ADMIN",
        "COMMUNITYADMIN",
        "COMMUNITY_ADMINISTRATOR",
        "SUPER_ADMIN",
        "SUPERADMIN",
      ].includes(r)
    )
  );

  const canAccessAuctionConfig = Boolean(
    isRoleAdminOrSportsAdmin ||
    hasAnyPermission(VIEW_AUCTION_CONFIG, CREATE_EDIT_AUCTION_CONFIG)
  );

  const canAccessSportsMenu = isRoleAdminOrSportsAdmin;

  // Granular permission flags — each maps to a specific sidebar section / tab
  const canViewSportsMenu    = canAccessSportsMenu;
  const canViewAuctionConfig = canAccessAuctionConfig;
  const canEditAuctionConfig = Boolean(isRoleAdminOrSportsAdmin || hasPermission(CREATE_EDIT_AUCTION_CONFIG));
  const canViewLiveAuction   = Boolean(isRoleAdminOrSportsAdmin || hasAnyPermission(VIEW_LIVE_AUCTION, CREATE_EDIT_LIVE_AUCTION));
  const canEditLiveAuction   = Boolean(isRoleAdminOrSportsAdmin || hasPermission(CREATE_EDIT_LIVE_AUCTION));
  const canViewTeams         = Boolean(isRoleAdminOrSportsAdmin || hasAnyPermission(VIEW_TEAMS_DASHBOARD, CREATE_EDIT_TEAMS_DASHBOARD));
  const canEditTeams         = Boolean(isRoleAdminOrSportsAdmin || hasPermission(CREATE_EDIT_TEAMS_DASHBOARD));
  const canViewPlayerPool    = Boolean(isRoleAdminOrSportsAdmin || hasAnyPermission(VIEW_PLAYER_POOL, CREATE_EDIT_PLAYER_POOL));
  const canEditPlayerPool    = Boolean(isRoleAdminOrSportsAdmin || hasPermission(CREATE_EDIT_PLAYER_POOL));
  const canViewRegistrations = hasAnyPermission(VIEW_EVENT_REGISTRATIONS,  CREATE_EDIT_EVENT_REGISTRATIONS);
  const canViewResults       = Boolean(isRoleAdminOrSportsAdmin || hasAnyPermission(VIEW_AUCTION_RESULTS, CREATE_EDIT_AUCTION_RESULTS));
  // Flats and phone numbers are for organisers.
  const canExportContacts    = Boolean(canEditTeams || hasPermission(CREATE_EDIT_AUCTION_RESULTS));
  const isAdmin              = Boolean(isRoleAdminOrSportsAdmin || hasPermission(CREATE_EDIT_SPORTS_MAIN));

  // People who run or set up the auction, as opposed to people watching it.
  const managesAuction       = Boolean(canViewAuctionConfig || canEditLiveAuction || canEditTeams || canEditPlayerPool || isAdmin);

  // Kept for backward compat with any code that still references isAuctionAdmin
  const isAuctionAdmin = canEditAuctionConfig || canEditLiveAuction || isRoleAdminOrSportsAdmin;
  const { eventId } = useParams();
  const routerNavigate = useRouterNavigate();

  // Navigation State
  type TabType = 'overview' | 'config' | 'live' | 'teams' | 'players' | 'registrations' | 'results' | 'badminton' | 'football' | 'volleyball' | string;
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") as TabType) || (eventId ? "live" : "overview");
  const setActiveTab = (tab: TabType) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", tab);
      return next;
    }, { replace: true });
  };

  const { eventDetails: needsEventDetails, registrations: needsRegistrations, members: needsMembers } = listsToLoad(managesAuction, activeTab);

  // Config State
  const [sport, setSport] = useState("cricket");
  const [committee, setCommittee] = useState<Array<{ id: number, name: string }>>([]);
  const [newMember, setNewMember] = useState("");
  const [categories, setCategories] = useState(["Batsmen", "Bowlers", "All-rounders"]);
  const [basePrice, setBasePrice] = useState(1000);
  const [bidIncrementDefault, setBidIncrementDefault] = useState(1000);
  const [bidIncrementThreshold, setBidIncrementThreshold] = useState(10000);
  const [bidIncrementAbove, setBidIncrementAbove] = useState(5000);
  const [totalTeamsConfig, setTotalTeamsConfig] = useState(8);
  const [totalPlayersConfig, setTotalPlayersConfig] = useState(43);
  const [budgetPerTeamConfig, setBudgetPerTeamConfig] = useState(100000);
  const [unsoldRule, setUnsoldRule] = useState("ROTATION_AUCTION");
  const [auctionStatus, setAuctionStatus] = useState("DRAFT");
  const [seasonName, setSeasonName] = useState("Season 2026");
  const [auctionFormat, setAuctionFormat] = useState("OPEN_AUCTION");
  const [bidTimerSeconds, setBidTimerSeconds] = useState(30);
  const [squadLimitConfig, setSquadLimitConfig] = useState(0);
  const [rtmEnabledConfig, setRtmEnabledConfig] = useState(true);

  // Event Selection & Config Management State
  const [availableConfigs, setAvailableConfigs] = useState<AuctionConfigResponse[]>([]);
  const urlConfigIdParam = searchParams.get("configId");
  const parsedUrlConfigId = urlConfigIdParam && !isNaN(Number(urlConfigIdParam)) ? Number(urlConfigIdParam) : null;
  const [selectedConfigId, setSelectedConfigId] = useState<number | null>(parsedUrlConfigId);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [editingAuctionConfig, setEditingAuctionConfig] = useState<AuctionConfigResponse | null>(null);
  const [configFilterSport, setConfigFilterSport] = useState<string>("ALL");
  const [configFilterStatus, setConfigFilterStatus] = useState<string>("ALL");
  const [configSearchQuery, setConfigSearchQuery] = useState<string>("");

  // Live Auction State
  const [isLiveExpanded, setIsLiveExpanded] = useState(false);
  const [players, setPlayers] = useState<AuctionPlayer[]>([]);
  const playersRef = useRef<AuctionPlayer[]>(players);
  playersRef.current = players;
  const [teams, setTeams] = useState<AuctionTeam[]>([]);
  const [loading, setLoading] = useState(true);

  // Live Auction — dynamic state
  const [livePlayer, setLivePlayer] = useState<PlayerWithBidResponse | null>(null);
  const livePlayerRef = useRef<PlayerWithBidResponse | null>(livePlayer);
  livePlayerRef.current = livePlayer;
  const [liveBidHistory, setLiveBidHistory] = useState<Array<{ team: string; amount: number; time: string }>>([]);
  const [biddingTeamId, setBiddingTeamId] = useState<number | null>(null);
  const [configExistsForCommunity, setConfigExistsForCommunity] = useState<boolean | null>(null);
  const [auctionStats, setAuctionStats] = useState<AuctionStatsResponse | null>(null);
  const [registrationCount, setRegistrationCount] = useState<number>(0);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [communityEvents, setCommunityEvents] = useState<any[]>([]);
  const [eventMap, setEventMap] = useState<Array<{ id: number, name: string }>>([]);
  // Confirmed players only, trimmed to {id, name, role} for the player pool and committee.
  const [eventRegistrations, setEventRegistrations] = useState<any[]>([]);
  // Full registration records, as listed on the Registrations tab.
  const [registrationRows, setRegistrationRows] = useState<any[]>([]);
  const [communityUsers, setCommunityUsers] = useState<any[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(false);
  const [showAddTeam, setShowAddTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamLogoUrl, setNewTeamLogoUrl] = useState<string | undefined>();
  const [newTeamColorHex, setNewTeamColorHex] = useState("#D4A017");
  const [selectedOwnerId, setSelectedOwnerId] = useState<number | null>(null);
  const [newTeamBudget, setNewTeamBudget] = useState(100000);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [userSearchResults, setUserSearchResults] = useState<any[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);

  // Search / Filter State
  const [playerSearchQuery, setPlayerSearchQuery] = useState("");
  const [playerStatusFilter, setPlayerStatusFilter] = useState<string>("ALL");
  const [teamsTournamentFilter, setTeamsTournamentFilter] = useState<string>("");
  const [teamsCategoryFilter, setTeamsCategoryFilter] = useState<string>("ALL");
  const [isResettingAuction, setIsResettingAuction] = useState(false);
  const [isUndoingAuctionAction, setIsUndoingAuctionAction] = useState(false);
  const [isSettlingPlayer, setIsSettlingPlayer] = useState(false);
  // Assign the player on the block straight to a team at an entered amount
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTeamId, setAssignTeamId] = useState<number | ''>('');
  const [assignAmount, setAssignAmount] = useState('');
  const [assignError, setAssignError] = useState('');
  // "Reset for testing" asks for a code first
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSquadsModal, setShowSquadsModal] = useState(false);
  const [resetCode, setResetCode] = useState('');
  const [resetCodeError, setResetCodeError] = useState('');
  const [withdrawingPlayerId, setWithdrawingPlayerId] = useState<number | null>(null);
  const [registrationSearchQuery, setRegistrationSearchQuery] = useState("");

  // Bid Timer State
  const [bidTimeLeft, setBidTimeLeft] = useState<number | null>(null);
  const bidTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [auctionHistory, setAuctionHistory] = useState<import("../../../types/api").AuctionActionHistoryEntry[]>([]);

  // Audio, Radar & Celebration States
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [spotlightViewMode, setSpotlightViewMode] = useState<"stats" | "radar">("stats");
  const [soldCelebration, setSoldCelebration] = useState<{
    playerName: string;
    playerRole?: string;
    category?: string;
    playerPhotoUrl?: string | null;
    soldPrice: number;
    teamName: string;
    teamEmoji?: string;
    teamColor?: string;
  } | null>(null);

  // Right To Match (RTM) State
  const [rtmModalData, setRtmModalData] = useState<RtmPromptData | null>(null);

  // CricHeroes Integration State
  const [cricHeroesProfiles, setCricHeroesProfiles] = useState<Record<number, CricHeroesPlayerProfile>>({});
  const [showComparison, setShowComparison] = useState(false);
  const [expandedPoolCricHeroesId, setExpandedPoolCricHeroesId] = useState<number | null>(null);
  const [bulkLinkingCricHeroes, setBulkLinkingCricHeroes] = useState(false);
  const [bulkCricHeroesScope, setBulkCricHeroesScope] = useState<FormatScope>("OVERALL");
  const [familyRelationMap, setFamilyRelationMap] = useState<Record<string, string>>({});

  // Fetch available configs on mount — scoped to user's community
  useEffect(() => {
    let isMounted = true;

    // Check if any auction config exists for this community (no sportId filter)
    auctionService.checkConfigExists().then(result => {
      if (isMounted) setConfigExistsForCommunity(result.configExists);
    }).catch(() => {
      if (isMounted) setConfigExistsForCommunity(false);
    });

    // Fetch all community configs
    auctionService.getAllCommunityConfigs().then(configs => {
      if (!isMounted) return;
      const configList = Array.isArray(configs) ? configs : [];
      setAvailableConfigs(configList);
      if (configList.length > 0) {
        const paramEventId = eventId && !isNaN(Number(eventId)) ? Number(eventId) : null;
        if (parsedUrlConfigId && configList.some(c => c.id === parsedUrlConfigId)) {
          setSelectedConfigId(parsedUrlConfigId);
        } else if (paramEventId) {
          const matchedByEvent = configList.find(c => c.eventId === paramEventId);
          const matchedById = configList.find(c => c.id === paramEventId);
          const target = matchedByEvent || matchedById;
          if (target) {
            setSelectedConfigId(target.id);
            if (target.eventId) setSelectedEventId(target.eventId);
          } else {
            setSelectedEventId(paramEventId);
            setSelectedConfigId(configList[0].id);
          }
        } else if (!selectedConfigId) {
          const liveOrActive = configList.find(c => c.status === 'LIVE' || c.status === 'ACTIVE');
          const completed = configList.filter(c => c.status === 'COMPLETED');
          if (liveOrActive) {
            setSelectedConfigId(liveOrActive.id);
          } else if (completed.length > 0) {
            setSelectedConfigId(completed[0].id);
          } else {
            setSelectedConfigId(configList[0].id);
          }
        }
      } else {
        // No configs available — stop initial loading spinner
        setLoading(false);
      }
    }).catch(err => {
      console.error("Failed to fetch configs", err);
      if (isMounted) {
        setAvailableConfigs([]);
        setLoading(false);
      }
    });

    // Safety fallback: ensure loading spinner is never stuck indefinitely
    const fallbackTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 3500);

    return () => {
      isMounted = false;
      clearTimeout(fallbackTimer);
    };
  }, []);

  const loadCommunityConfigs = useCallback(() => {
    auctionService.getAllCommunityConfigs().then(configs => {
      const configList = Array.isArray(configs) ? configs : [];
      setAvailableConfigs(configList);
    }).catch(err => {
      console.error("Failed to refresh configs", err);
    });
  }, []);

  const handleConfigSaved = (savedConfig: AuctionConfigResponse) => {
    loadCommunityConfigs();
    setSelectedConfigId(savedConfig.id);
    setSelectedEventId(savedConfig.eventId || null);
    setAuctionStatus(savedConfig.status);
    setSport(savedConfig.sportName?.toLowerCase() || 'cricket');
    setSeasonName(savedConfig.seasonName);
    setBudgetPerTeamConfig(savedConfig.budgetPerTeam);
    setTotalTeamsConfig(savedConfig.totalTeams);
    setTotalPlayersConfig(savedConfig.totalPlayers);
    setBasePrice(savedConfig.basePrice);
    setBidIncrementDefault(savedConfig.bidIncrementDefault);
    setBidIncrementThreshold(savedConfig.bidIncrementThreshold);
    setBidIncrementAbove(savedConfig.bidIncrementAbove);
    setBidTimerSeconds(savedConfig.bidTimerSeconds || 30);
    setSquadLimitConfig(savedConfig.squadLimit || 0);
    setRtmEnabledConfig(Boolean(savedConfig.rtmEnabled));
    setUnsoldRule(savedConfig.unsoldRule);
    if (savedConfig.categories?.length) setCategories(savedConfig.categories);
    setNewTeamBudget(savedConfig.budgetPerTeam || 100000);
    setNewPlayer(prev => ({
      ...prev,
      basePrice: savedConfig.basePrice || 1000,
      category: savedConfig.categories?.[0] || prev.category,
    }));
  };

  const handleStatusChangeForConfig = async (configId: number, targetStatus: string) => {
    try {
      await auctionService.updateStatus(configId, targetStatus);
      toast.success(`Auction status changed to ${targetStatus}`);
      loadCommunityConfigs();
      if (selectedConfigId === configId) {
        setAuctionStatus(targetStatus);
      }
    } catch (err: any) {
      toast.error(err?.message || `Failed to change status to ${targetStatus}`);
    }
  };

  // Fetch from backend when selectedConfigId changes
  useEffect(() => {
    if (!selectedConfigId) {
      setLoading(false);
      return;
    }
    const configIdToFetch = selectedConfigId;

    Promise.all([
      auctionService.getConfig(configIdToFetch).catch(() => null),
      auctionService.getPlayers(configIdToFetch).catch(() => []),
      auctionService.getTeamsSummary(configIdToFetch).catch(() => []),
      auctionService.getAuctionStats(configIdToFetch).catch(() => null),
      auctionService.getRegistrationCount(configIdToFetch).catch(() => 0),
    ]).then(([config, p, t, stats, regCount]) => {
      let hydratedTeams: AuctionTeam[] = [];
      if (t && t.length) {
        hydratedTeams = t.map((summary: any, idx: number) => {
          const teamObj = mapTeamData(summary, idx);
          const teamPlayers = (p || []).filter((player: any) => player.assignedTeam?.id === summary.id || (player as any).assignedTeamId === summary.id).map((pl: any) => ({
            name: pl.name || (pl as any).playerName || 'Player',
            soldPrice: pl.soldPrice || pl.basePrice || 0,
            category: pl.category || pl.role || 'Player'
          }));
          return {
            ...teamObj,
            players: teamPlayers.length > 0 ? teamPlayers : teamObj.players
          };
        });
        setTeams(hydratedTeams);
      } else {
        setTeams([]);
      }

      if (config) {
        setAuctionStatus(config.status);
        setSport(config.sportName?.toLowerCase() || 'cricket');
        setSeasonName(config.seasonName || 'Season 2026');
        setAuctionFormat(config.auctionFormat || 'OPEN_AUCTION');
        setSelectedEventId(config.eventId || null);
        setBasePrice(config.basePrice);
        setBidIncrementDefault(config.bidIncrementDefault);
        setBidIncrementThreshold(config.bidIncrementThreshold);
        setBidIncrementAbove(config.bidIncrementAbove);
        setBidTimerSeconds(config.bidTimerSeconds || 30);
        setSquadLimitConfig(config.squadLimit || 0);
        setRtmEnabledConfig(Boolean(config.rtmEnabled));
        setTotalTeamsConfig(config.totalTeams);
        setTotalPlayersConfig(config.totalPlayers);
        setBudgetPerTeamConfig(config.budgetPerTeam);
        setNewTeamBudget(config.budgetPerTeam || 100000);
        setUnsoldRule(config.unsoldRule);
        if (config.categories?.length) setCategories(config.categories);
        setNewPlayer(prev => ({
          ...prev,
          basePrice: config.basePrice || 1000,
          category: config.categories?.[0] || prev.category,
        }));
        if (config.committeeMembers?.length) {
          setCommittee((config.committeeMembers as string[]).map((name) => {
            const matchedUser = communityUsers.find(u => u.name?.toLowerCase().trim() === String(name).toLowerCase().trim());
            return { id: matchedUser?.id ?? 0, name };
          }));
        } else if (!managesAuction) {
          setCommittee([]);
        }

        if (config.status === "LIVE" || config.status === "ACTIVE") {
          auctionService.getCurrentPlayer(configIdToFetch)
            .then(async (player) => {
              // With nobody on the block the server only previews the next queued player. That
              // player cannot be bid on, sold or passed until they are picked, so do not show them as live.
              if (player.status !== 'SELLING') {
                setLivePlayer(null);
                setBiddingTeamId(null);
                setLiveBidHistory([]);
                return;
              }
              setLivePlayer(player);
              if (player.currentBidTeamName) {
                const matchedTeam = hydratedTeams.find(
                  tm => (tm.teamName || tm.name || '').toLowerCase() === player.currentBidTeamName.toLowerCase()
                );
                setBiddingTeamId(matchedTeam?.id ?? null);
              } else {
                setBiddingTeamId(null);
              }
              try {
                const bids = await auctionService.getBidHistory(player.playerId);
                if (Array.isArray(bids) && bids.length > 0) {
                  setLiveBidHistory(bids.map(b => ({
                    team: b.teamName || 'Team',
                    amount: b.bidAmount,
                    time: b.bidAt ? new Date(b.bidAt).toLocaleTimeString() : ''
                  })));
                } else {
                  setLiveBidHistory([{ team: "Base Price", amount: player.basePrice, time: new Date().toLocaleTimeString() }]);
                }
              } catch {
                setLiveBidHistory([{
                  team: player.currentBidTeamName || "Base Price",
                  amount: player.currentBid > 0 ? player.currentBid : player.basePrice,
                  time: new Date().toLocaleTimeString()
                }]);
              }
            })
            .catch(() => {
              setLivePlayer(null);
              setBiddingTeamId(null);
              setLiveBidHistory([]);
            });
        } else {
          setLivePlayer(null);
          setBiddingTeamId(null);
          setLiveBidHistory([]);
        }
      }

      if (regCount !== undefined) setRegistrationCount(regCount);
      if (stats) setAuctionStats(stats);
      setPlayers(p && p.length ? p : []);
    }).catch((err) => {
      console.error("Failed to load auction data:", err);
    }).finally(() => setLoading(false));
  }, [selectedConfigId]);

  // Fetch CricHeroes linked profiles when config loads
  useEffect(() => {
    if (!selectedConfigId) return;
    sportsCricHeroesService.getLinkedProfiles(selectedConfigId)
      .then(profiles => setCricHeroesProfiles(profiles))
      .catch(() => setCricHeroesProfiles({}));
  }, [selectedConfigId]);

  // When switching to a sport-specific setup tab (cricket/badminton/football/volleyball),
  // make sure the selected config actually belongs to that sport instead of leaving
  // whichever config happened to be selected before.
  const SPORT_TABS = ['cricket', 'badminton', 'football', 'volleyball'];
  useEffect(() => {
    if (!SPORT_TABS.includes(activeTab) || availableConfigs.length === 0) return;
    const current = availableConfigs.find(c => c.id === selectedConfigId);
    if (current?.sportName?.toLowerCase().includes(activeTab)) return;
    const match = availableConfigs.find(c => c.sportName?.toLowerCase().includes(activeTab));
    if (match) setSelectedConfigId(match.id);
  }, [activeTab, availableConfigs, selectedConfigId]);

  // Fetch event names, and the events themselves where they are shown, only when a tab needs them
  const eventsLoadedRef = useRef(false);
  const eventDetailsLoadedRef = useRef(false);
  const needsEvents = activeTab === 'overview' || activeTab === 'config' || activeTab === 'teams' || activeTab === 'live' || activeTab === 'registrations' || activeTab === 'results';
  useEffect(() => {
    if (eventsLoadedRef.current || !needsEvents) return;
    eventsLoadedRef.current = true;
    const communityId = user?.communityId || undefined;
    if (communityId || user?.role === 'SUPER_ADMIN') {
      sportsService.getEventMap(communityId).then(map => setEventMap(map)).catch(err => console.error("Failed to fetch event map", err));
    }
  }, [user?.communityId, user?.role, needsEvents]);

  useEffect(() => {
    if (eventDetailsLoadedRef.current || !needsEvents || !needsEventDetails) return;
    eventDetailsLoadedRef.current = true;
    const communityId = user?.communityId || undefined;
    if (!communityId && user?.role !== 'SUPER_ADMIN') return;
    const fetchEvents = communityId ? sportsService.getCommunityEvents(communityId) : sportsService.getAllTournaments();
    fetchEvents.then(events => setCommunityEvents(events)).catch(err => console.error("Failed to fetch community events", err));
  }, [user?.communityId, user?.role, needsEvents, needsEventDetails]);

  // Fetch confirmed player count when the selected event changes
  useEffect(() => {
    setRegistrationRows([]);
    setEventRegistrations([]);
    setFamilyRelationMap({});
    if (selectedEventId) {
      sportsService.getConfirmedCount(selectedEventId)
        .then(count => setRegistrationCount(count))
        .catch(err => console.error("Failed to fetch registration count", err));
    } else {
      setRegistrationCount(0);
    }
  }, [selectedEventId]);

  // The registrations and, for organisers, the committee
  useEffect(() => {
    if (!selectedEventId || !needsRegistrations) {
      setLoadingRegistrations(false);
      return;
    }
    let isCurrent = true;
    const registrations = sportsService.getEventRegistrations(selectedEventId);
    setLoadingRegistrations(true);
    registrations
      .then(regs => {
        if (!isCurrent) return;
        setRegistrationRows(regs);
        setEventRegistrations(regs.filter(r => r.status === 'CONFIRMED').map(r => {
          const isFamilyReg = Boolean((r as any).familyMemberId || (r as any).familyMember) ||
            Boolean(r.relation && !r.relation.toLowerCase().includes('self'));
          const famAvatar = (r as any).familyMember?.photoUrl || (r as any).familyMember?.avatar;
          const famPhoto = typeof famAvatar === 'string' && /^(https?:\/\/|\/)/.test(famAvatar.trim()) ? famAvatar.trim() : null;
          const resolvedPhoto = (r as any).profilePicUrl || (isFamilyReg ? famPhoto : (r.user as any)?.profilePicUrl || null);
          return {
            id: r.user?.id || r.id,
            name: r.playerName || r.user?.fullName || 'Unknown',
            role: r.role || r.category?.name || 'Player',
            profilePicUrl: resolvedPhoto,
          };
        }));
        const relMap: Record<string, string> = {};
        for (const r of regs) {
          if (r.relation && r.relation !== 'Self') {
            const name = (r.playerName || r.user?.fullName || '').toLowerCase();
            if (name) relMap[name] = r.relation;
          }
        }
        setFamilyRelationMap(relMap);
      })
      .catch(() => {})
      .finally(() => { if (isCurrent) setLoadingRegistrations(false); });

    if (needsMembers) {
      Promise.all([
        registrations,
        sportsService.getEventById(selectedEventId)
      ]).then(([regs, event]) => {
        const confirmed = regs.filter(r => r.status === 'CONFIRMED').map(r => ({
          id: r.user?.id || r.id,
          name: r.playerName || r.user?.fullName || 'Unknown',
          role: r.role || r.category?.name || 'Player'
        }));

        // Hydrate committee safely regardless of whether backend returns array, string, or number
        const ids = parseDisputeCommitteeIds(event.disputeCommitteeIds);
        if (ids.length > 0) {
          setCommittee(confirmed.filter(r => ids.includes(Number(r.id))));
        } else {
          setCommittee([]);
        }

        // Fetch all community users for this event's community
        if (event.community?.id) {
          userService.getCommunityUsers(event.community.id)
            .then(users => {
              const mappedUsers = users.map(u => ({ id: u.id, name: u.fullName || 'Unnamed User' }));
              setCommunityUsers(mappedUsers);
              // Fallback: if committee wasn't found in confirmed registrations, check community users
              if (ids.length > 0) {
                setCommittee(prev => {
                  if (prev.length > 0) return prev;
                  return mappedUsers.filter(u => ids.includes(Number(u.id)));
                });
              }
            })
            .catch(() => setCommunityUsers([]));
        }
      }).catch(err => console.error("Failed to fetch event data", err));
    }
    return () => { isCurrent = false; };
  }, [selectedEventId, needsRegistrations, needsMembers]);

  // With no event selected, organisers still pick captains and committee from the community
  useEffect(() => {
    if (selectedEventId || !needsMembers) return;
    let isCurrent = true;
    if (user?.communityId) {
      userService.getCommunityUsers(user.communityId)
        .then(users => {
          if (isCurrent) {
            setCommunityUsers(users.map(u => ({ id: u.id, name: u.fullName || 'Unnamed User' })));
          }
        })
        .catch(() => { if (isCurrent) setCommunityUsers([]); });
    } else {
      setCommunityUsers([]);
    }
    return () => { isCurrent = false; };
  }, [selectedEventId, needsMembers, user?.communityId]);

  // Keep latest teams & timer callbacks in refs for STOMP handler without re-subscribing
  const teamsRef = useRef<AuctionTeam[]>([]);
  useEffect(() => { teamsRef.current = teams; }, [teams]);

  // ─── Bid Timer ─────────────────────────────────────────────────────────
  const startBidTimer = useCallback(() => {
    if (!bidTimerSeconds || bidTimerSeconds <= 0) return;
    if (bidTimerRef.current) clearInterval(bidTimerRef.current);
    setBidTimeLeft(bidTimerSeconds);
    bidTimerRef.current = setInterval(() => {
      setBidTimeLeft(prev => {
        if (prev === null || prev <= 1) {
          if (bidTimerRef.current) clearInterval(bidTimerRef.current);
          bidTimerRef.current = null;
          if (prev === 1) auctionAudio.playGong();
          return 0;
        }
        const next = prev - 1;
        if (next <= 5 && next > 0) {
          auctionAudio.playWarningBeep(next);
        }
        return next;
      });
    }, 1000);
  }, [bidTimerSeconds]);

  const resetBidTimer = useCallback(() => {
    startBidTimer();
  }, [startBidTimer]);

  const stopBidTimer = useCallback(() => {
    if (bidTimerRef.current) { clearInterval(bidTimerRef.current); bidTimerRef.current = null; }
    setBidTimeLeft(null);
  }, []);

  useEffect(() => { return () => stopBidTimer(); }, [stopBidTimer]);

  const handledUndoIdsRef = useRef<Set<number>>(new Set());
  const applyAuctionUndo = useCallback(async (result: AuctionUndoResponse): Promise<boolean> => {
    if (!selectedConfigId) return false;
    if (result.undoLogId && handledUndoIdsRef.current.has(result.undoLogId)) return false;
    if (result.undoLogId) {
      handledUndoIdsRef.current.add(result.undoLogId);
      if (handledUndoIdsRef.current.size > 50) {
        const oldestId = handledUndoIdsRef.current.values().next().value;
        if (oldestId != null) handledUndoIdsRef.current.delete(oldestId);
      }
    }

    const currentPlayer = result.currentPlayer ?? null;
    setLivePlayer(currentPlayer);
    setSoldCelebration(null);
    setRtmModalData(null);

    const [nextPlayers, nextTeams, nextStats] = await Promise.all([
      auctionService.getPlayers(selectedConfigId),
      auctionService.getTeamsSummary(selectedConfigId),
      auctionService.getAuctionStats(selectedConfigId),
    ]);
    const mappedTeams = nextTeams.map((team: any, index: number) => mapTeamData(team, index));
    setPlayers(nextPlayers);
    setTeams(mappedTeams);
    setAuctionStats(nextStats);
    auctionService.getActionHistory(selectedConfigId).then(setAuctionHistory).catch(() => {});

    if (currentPlayer) {
      const leader = mappedTeams.find(team =>
        (team.teamName || team.name || '').toLowerCase() === (currentPlayer.currentBidTeamName || '').toLowerCase()
      );
      setBiddingTeamId(leader?.id ?? null);
      try {
        const bids = await auctionService.getBidHistory(currentPlayer.playerId);
        setLiveBidHistory(bids.length > 0
          ? bids.map(bid => ({
            team: bid.teamName || 'Team',
            amount: bid.bidAmount,
            time: bid.bidAt ? new Date(bid.bidAt).toLocaleTimeString() : '',
          }))
          : [{ team: 'Base Price', amount: currentPlayer.basePrice, time: new Date().toLocaleTimeString() }]);
      } catch {
        setLiveBidHistory([{ team: currentPlayer.currentBidTeamName || 'Base Price', amount: currentPlayer.currentBid || currentPlayer.basePrice, time: new Date().toLocaleTimeString() }]);
      }
      startBidTimer();
    } else {
      setBiddingTeamId(null);
      setLiveBidHistory([]);
      stopBidTimer();
    }
    return true;
  }, [selectedConfigId, startBidTimer, stopBidTimer]);

  // Viewers follow the auction from the pushed events; see auction/viewerUpdates.
  const biddingTeamIdRef = useRef<number | null>(biddingTeamId);
  biddingTeamIdRef.current = biddingTeamId;
  const incrementRulesRef = useRef({ threshold: bidIncrementThreshold, below: bidIncrementDefault, above: bidIncrementAbove });
  incrementRulesRef.current = { threshold: bidIncrementThreshold, below: bidIncrementDefault, above: bidIncrementAbove };

  // ─── WebSocket: subscribe to live auction events ───────────────────────
  useEffect(() => {
    if (!selectedConfigId) return;
    const spread = createSpreadRefresh(VIEWER_REFRESH_SPREAD_MS);
    // The organiser reloads at once. Everyone else takes turns.
    const reload = (kind: string, run: () => void) => (canEditLiveAuction ? run() : spread.schedule(kind, run));
    const reloadTeams = () => reload('teams', () => {
      auctionService.getTeamsSummary(selectedConfigId).then(t => setTeams(t.map((s: any, i: number) => mapTeamData(s, i)))).catch(() => {});
    });
    const reloadStats = () => reload('stats', () => {
      auctionService.getAuctionStats(selectedConfigId).then(s => setAuctionStats(s)).catch(() => {});
    });

    const unsub = stompClient.subscribe(`/topic/sports-auction/${selectedConfigId}`, (data: unknown) => {
      const event = data as AuctionEvent;
      switch (event.type) {
        case 'BID_PLACED': {
          const bid = event.payload;
          const bidAmt = Number(bid.bidAmount ?? 0);
          setBiddingTeamId(bid.teamId);
          setLiveBidHistory(prev => {
            const filtered = prev.filter(e => e.team !== 'Base Price');
            if (filtered[0]?.team === bid.teamName && filtered[0]?.amount === bidAmt) {
              return prev;
            }
            return [
              { team: bid.teamName, amount: bidAmt, time: new Date(bid.bidAt || event.timestamp).toLocaleTimeString() },
              ...filtered
            ];
          });
          const onBlock = livePlayerRef.current;
          if (!onBlock || onBlock.playerId !== bid.playerId) {
            // A viewer or organiser lands here only after missing the event that put this player up.
            reload('player', () => {
              auctionService.getCurrentPlayer(selectedConfigId).then(p => setLivePlayer(p)).catch(() => {});
            });
            reloadTeams();
          } else {
            const leader = biddingTeamIdRef.current;
            const previous = leader != null && onBlock.currentBid > 0 ? { teamId: leader, amount: onBlock.currentBid } : null;
            const updated = applyBidToPlayer(onBlock, bid, incrementRulesRef.current);
            // Set the refs too: the next bid may arrive before React has re-rendered.
            livePlayerRef.current = updated;
            biddingTeamIdRef.current = bid.teamId;
            setLivePlayer(updated);
            setTeams(prev => applyBidToTeams(prev, bid, previous));
          }
          auctionAudio.playBidDing();
          resetBidTimer();
          break;
        }
        case 'PLAYER_PICKED': {
          const rawPlayer = event.payload as PlayerWithBidResponse;
          const fallbackPhoto = playersRef.current.find(pl => pl.id === rawPlayer.playerId)?.profilePicUrl;
          const player = rawPlayer.profilePicUrl ? rawPlayer : { ...rawPlayer, profilePicUrl: fallbackPhoto ?? null };
          setLivePlayer(player);
          setLiveBidHistory([{ team: "Base Price", amount: player.basePrice, time: new Date(event.timestamp).toLocaleTimeString() }]);
          setBiddingTeamId(null);
          auctionAudio.playGong();
          startBidTimer();
          toast.info(`🏏 ${player.playerName} is up for auction!`);
          break;
        }
        case 'PLAYER_SOLD': {
          const sold = event.payload;
          const soldTeamObj = teamsRef.current.find(t => t.id === sold.teamId);
          const soldPhoto =
            sold.profilePicUrl ||
            (livePlayerRef.current?.playerId === sold.playerId ? livePlayerRef.current?.profilePicUrl : null) ||
            playersRef.current.find(p => p.id === sold.playerId)?.profilePicUrl ||
            null;
          setSoldCelebration({
            playerName: sold.playerName,
            playerRole: sold.playerRole || 'Player',
            category: sold.category,
            playerPhotoUrl: soldPhoto,
            soldPrice: sold.soldPrice,
            teamName: sold.teamName || soldTeamObj?.name || 'Team',
            teamEmoji: soldTeamObj?.emoji || '🏆',
            teamColor: soldTeamObj?.colorHex || soldTeamObj?.color || '#f59e0b',
          });
          toast.success(`🎉 ${sold.playerName} SOLD to ${sold.teamName} for ₹${sold.soldPrice?.toLocaleString('en-IN')}!`);
          setBiddingTeamId(null);
          reloadTeams();
          setPlayers(prev => prev.map(p =>
            p.id === sold.playerId
              ? { ...p, status: 'SOLD', soldPrice: sold.soldPrice, assignedTeam: { id: sold.teamId, teamName: sold.teamName } as any }
              : p
          ));
          stopBidTimer();
          reloadStats();
          break;
        }
        case 'PLAYER_PASSED': {
          const passed = event.payload;
          const nextStatus = passed.newStatus || 'PASSED';
          toast.info(`${passed.playerName} ${nextStatus === 'QUEUED' ? 'returned to queue' : 'marked unsold'}`);
          setBiddingTeamId(null);
          setPlayers(prev => prev.map(p =>
            p.id === passed.playerId ? { ...p, status: nextStatus } : p
          ));
          reloadTeams();
          stopBidTimer();
          reloadStats();
          break;
        }
        case 'PLAYER_WITHDRAWN': {
          const withdrawn = event.payload;
          const wasCurrentPlayer = livePlayerRef.current?.playerId === withdrawn.playerId;
          setPlayers(prev => prev.map(p => p.id === withdrawn.playerId
            ? { ...p, status: 'WITHDRAWN', assignedTeam: undefined, soldPrice: undefined }
            : p));
          setBiddingTeamId(null);
          if (wasCurrentPlayer) {
            setLivePlayer(null);
            setLiveBidHistory([]);
            stopBidTimer();
          }
          toast.info(withdrawn.refundAmount > 0
            ? `${withdrawn.playerName} withdrawn — ₹${withdrawn.refundAmount.toLocaleString('en-IN')} refunded to ${withdrawn.teamName}`
            : `${withdrawn.playerName} withdrawn from the auction`);
          reloadTeams();
          reloadStats();
          break;
        }
        case 'PLAYER_UNDONE': {
          const undone = event.payload as AuctionUndoResponse;
          reload(`undo-${undone.undoLogId}`, () => {
            void applyAuctionUndo(undone).then((applied) => {
              if (applied) toast.info(`Undid ${undone.playerName}'s last auction ${undone.undoneAction === 'BID_PLACED' ? 'bid' : undone.undoneAction === 'PLAYER_SOLD' ? 'sale' : 'pass'}`);
            }).catch(() => toast.error('Auction state was reverted, but this screen could not refresh. Reload the auction.'));
          });
          break;
        }
        case 'AUCTION_RESET': {
          setAuctionStatus('DRAFT');
          setLivePlayer(null);
          setLiveBidHistory([]);
          setBiddingTeamId(null);
          stopBidTimer();
          reload('players', () => { auctionService.getPlayers(selectedConfigId).then(setPlayers).catch(() => {}); });
          reloadTeams();
          reloadStats();
          toast.success('Auction reset — player pool and team budgets restored');
          break;
        }
        case 'STATUS_CHANGED': {
          const { newStatus } = event.payload;
          setAuctionStatus(newStatus);
          if (newStatus === 'COMPLETED') { stopBidTimer(); toast.success('🏆 Auction completed!'); }
          break;
        }
      }
    });

    const unsubConnect = stompClient.onConnect(() => {
      setWsConnected(true);
      // A disconnected tab may have missed sold/pass/withdraw/bid events. Rehydrate
      // from server state before allowing further organizer actions.
      reload('reconnect', () => void Promise.all([
        auctionService.getPlayers(selectedConfigId),
        auctionService.getTeamsSummary(selectedConfigId),
        auctionService.getAuctionStats(selectedConfigId),
        auctionService.getCurrentPlayer(selectedConfigId),
        auctionService.getConfig(selectedConfigId),
      ]).then(async ([nextPlayers, nextTeams, nextStats, current, config]) => {
        setPlayers(nextPlayers);
        setTeams(nextTeams.map((team: any, index: number) => mapTeamData(team, index)));
        setAuctionStats(nextStats);
        setAuctionStatus(config.status);
        const player = current && current.status === 'SELLING' ? current : null;
        setLivePlayer(player);
        if (!player) {
          setBiddingTeamId(null);
          setLiveBidHistory([]);
          stopBidTimer();
          return;
        }
        const leader = nextTeams.find((team: any) =>
          (team.teamName || team.name || '').toLowerCase() === (player.currentBidTeamName || '').toLowerCase()
        );
        setBiddingTeamId(leader?.id ?? null);
        try {
          const bids = await auctionService.getBidHistory(player.playerId);
          setLiveBidHistory(bids.length
            ? bids.map(bid => ({ team: bid.teamName || 'Team', amount: bid.bidAmount, time: bid.bidAt ? new Date(bid.bidAt).toLocaleTimeString() : '' }))
            : [{ team: 'Base Price', amount: player.basePrice, time: new Date().toLocaleTimeString() }]);
        } catch {
          setLiveBidHistory([{ team: player.currentBidTeamName || 'Base Price', amount: player.currentBid || player.basePrice, time: new Date().toLocaleTimeString() }]);
        }
        if (config.status === 'LIVE') startBidTimer();
        else stopBidTimer();
      }).catch(() => {
        toast.error('Reconnected, but auction state could not be refreshed. Reload before continuing.');
      }));
    });
    const unsubDisconnect = stompClient.onDisconnect(() => setWsConnected(false));
    setWsConnected(stompClient.connected);

    return () => { spread.cancel(); unsub(); unsubConnect(); unsubDisconnect(); };
  }, [selectedConfigId, startBidTimer, resetBidTimer, stopBidTimer, applyAuctionUndo, canEditLiveAuction]);

  // ─── Handlers ─────────────────────────────────────────────────────────
  const nav = (tab: string) => setActiveTab(tab);
  const configId = selectedConfigId ?? 0;

  useEffect(() => {
    if (!selectedConfigId || activeTab !== 'live') return;
    auctionService.getActionHistory(selectedConfigId).then(setAuctionHistory).catch(() => setAuctionHistory([]));
  }, [selectedConfigId, activeTab]);


  const toggleCat = (cat: string) => {
    if (categories.includes(cat)) setCategories(categories.filter(c => c !== cat));
    else setCategories([...categories, cat]);
  };

  const handleSaveConfig = async () => {
    if (!canEditAuctionConfig) {
      toast.error("Access denied: Only administrators and sports administrators can configure auctions.");
      return;
    }
    const resolvedSportId = selectedEventId
      ? (communityEvents.find(e => e.id === selectedEventId)?.sport?.id ?? 1)
      : (sport.includes('badminton') ? 2 : sport.includes('football') ? 3 : sport.includes('volleyball') ? 4 : 1);
    const payload = {
      sportId: resolvedSportId,
      eventId: selectedEventId || undefined,
      seasonName,
      auctionFormat,
      totalTeams: totalTeamsConfig,
      totalPlayers: totalPlayersConfig,
      budgetPerTeam: budgetPerTeamConfig,
      basePrice,
      bidIncrementDefault,
      bidIncrementThreshold,
      bidIncrementAbove,
      bidTimerSeconds,
      squadLimit: squadLimitConfig,
      rtmEnabled: rtmEnabledConfig,
      unsoldRule,
      categories,
      committeeMembers: committee.map(c => c.name),
    };

    try {
      if (selectedConfigId) {
        await auctionService.updateConfig(selectedConfigId, payload);
      } else {
        const created = await auctionService.createConfig(payload);
        setSelectedConfigId(created.id);
      }

      // Save committee to sports event table only when real community user IDs are resolved
      const validIds = committee.map(c => Number(c.id)).filter(id => !isNaN(id) && id > 0);
      if (selectedEventId && validIds.length > 0) {
        await sportsService.updateCommittee(selectedEventId, validIds);
      }

      toast.success('Auction configuration saved!');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save config');
    }
  };

  const handleCreateTeam = async () => {
    if (!canEditTeams) {
      toast.error("Access denied: You do not have permission to create or manage auction teams.");
      return;
    }
    if (!selectedConfigId) {
      toast.error("Please select an auction configuration first.");
      return;
    }
    if (!newTeamName.trim() || !selectedOwnerId) {
      toast.error("Please provide team name and select a captain.");
      return;
    }

    const owner = communityUsers.find(u => u.id === selectedOwnerId);
    
    setIsCreatingTeam(true);
    try {
      if (newTeamLogoUrl) {
        setCachedTeamLogo(newTeamName.trim(), newTeamLogoUrl);
      }
      await auctionService.createTeam({
        configId: selectedConfigId,
        teamName: newTeamName,
        ownerName: owner?.name || "Unknown",
        ownerUserId: selectedOwnerId,
        totalBudget: newTeamBudget,
        colorHex: newTeamColorHex || '#D4A017'
      });
      toast.success("Team created successfully!");
      // The new captain leaves the player pool.
      auctionService.getPlayers(selectedConfigId).then(setPlayers).catch(() => {});
      setShowAddTeam(false);
      setNewTeamName("");
      setNewTeamLogoUrl(undefined);
      setSelectedOwnerId(null);
      // Refresh teams list
      const updatedTeams = await auctionService.getTeamsSummary(selectedConfigId);
      setTeams(updatedTeams.map((summary, idx) => mapTeamData(summary, idx)));
    } catch (err: any) {
      toast.error(err?.message || "Failed to create team");
    } finally {
      setIsCreatingTeam(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedConfigId) return;

    if (newStatus === 'LIVE' || newStatus === 'ACTIVE') {
      if (teams.length < 2) {
        toast.error("Cannot start auction: At least 2 teams must be configured.");
        return;
      }
      if (players.length === 0) {
        toast.error("Cannot start auction: Player pool is empty.");
        return;
      }
    }

    try {
      if (newStatus === 'LIVE' && auctionStatus === 'DRAFT') {
        await auctionService.updateStatus(selectedConfigId, 'ACTIVE');
      }
      await auctionService.updateStatus(selectedConfigId, newStatus);
      setAuctionStatus(newStatus);
      if (newStatus === 'LIVE') {
        fetchNextPlayer();
      }
      toast.success(`Auction is now ${newStatus}`);
    } catch (err: any) {
      let msg = err?.message || `Failed to change status to ${newStatus}`;
      if (msg.startsWith("{")) {
        try { msg = JSON.parse(msg).message || msg; } catch { }
      }
      toast.error(msg);
    }
  };

  const RESET_CODE = '1234';

  const requestReset = () => {
    if (!selectedConfigId || isResettingAuction || auctionStatus === 'LIVE') return;
    setResetCode('');
    setResetCodeError('');
    setShowResetModal(true);
  };

  const confirmReset = async () => {
    if (resetCode.trim() !== RESET_CODE) {
      setResetCodeError('Incorrect code. The auction was not reset.');
      return;
    }
    setShowResetModal(false);
    await handleResetAuction();
  };

  const handleResetAuction = async () => {
    if (!selectedConfigId || isResettingAuction || auctionStatus === 'LIVE') return;
    setIsResettingAuction(true);
    try {
      const result = await auctionService.resetAuction(selectedConfigId);
      setAuctionStatus('DRAFT');
      setLivePlayer(null);
      setLiveBidHistory([]);
      setBiddingTeamId(null);
      stopBidTimer();
      const [nextPlayers, nextTeams, nextStats] = await Promise.all([
        auctionService.getPlayers(selectedConfigId),
        auctionService.getTeamsSummary(selectedConfigId),
        auctionService.getAuctionStats(selectedConfigId),
      ]);
      setPlayers(nextPlayers);
      setTeams(nextTeams.map((team: any, idx: number) => mapTeamData(team, idx)));
      setAuctionStats(nextStats);
      toast.success(`Reset complete: ${result.playersReset} players, ${result.bidsCleared} bids cleared, ${result.teamsReset} team budgets restored`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reset auction');
    } finally {
      setIsResettingAuction(false);
    }
  };

  // A captain change moves teams on and off the auction and takes the new captain out of the pool.
  const reloadTeamsAndPlayers = async () => {
    if (!selectedConfigId) return;
    const [nextPlayers, nextTeams, nextStats] = await Promise.allSettled([
      auctionService.getPlayers(selectedConfigId),
      auctionService.getTeamsSummary(selectedConfigId),
      auctionService.getAuctionStats(selectedConfigId, true),
    ]);
    if (nextPlayers.status === 'fulfilled') setPlayers(nextPlayers.value);
    if (nextTeams.status === 'fulfilled') setTeams(nextTeams.value.map((team: any, idx: number) => mapTeamData(team, idx)));
    if (nextStats.status === 'fulfilled') setAuctionStats(nextStats.value);
  };

  const handleWithdrawPlayer = async (player: AuctionPlayer) => {
    if (!canEditLiveAuction || withdrawingPlayerId != null) return;
    const refund = player.status === 'SOLD' ? Number(player.soldPrice || 0) : 0;
    const teamName = player.assignedTeam?.teamName || player.assignedTeam?.name || 'the team';
    const detail = refund > 0
      ? ` The ₹${refund.toLocaleString('en-IN')} sale amount will be refunded to ${teamName}.`
      : player.status === 'SELLING'
        ? ' Any leading bid reservation will be released.'
        : '';
    if (!window.confirm(`Withdraw ${player.name} from this auction?${detail} The player will be excluded from future rounds.`)) return;
    setWithdrawingPlayerId(player.id);
    try {
      await auctionService.withdrawPlayer(player.id);
      setPlayers(prev => prev.map(p => p.id === player.id
        ? { ...p, status: 'WITHDRAWN', assignedTeam: undefined, soldPrice: undefined }
        : p));
      if (livePlayer?.playerId === player.id) {
        setLivePlayer(null);
        setLiveBidHistory([]);
        setBiddingTeamId(null);
        stopBidTimer();
      }
      const [nextTeams, nextStats] = await Promise.all([
        auctionService.getTeamsSummary(configId),
        auctionService.getAuctionStats(configId),
      ]);
      setTeams(nextTeams.map((team: any, idx: number) => mapTeamData(team, idx)));
      setAuctionStats(nextStats);
      toast.success(refund > 0
        ? `${player.name} withdrawn; ₹${refund.toLocaleString('en-IN')} refunded to ${teamName}`
        : `${player.name} withdrawn from the auction`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to withdraw player');
    } finally {
      setWithdrawingPlayerId(null);
    }
  };

  // ── Live Auction Handlers ──────────────────────────────────────────
  const fetchNextPlayer = useCallback(async () => {
    try {
      const player = await auctionService.getRandomPlayer(configId);
      setLivePlayer(player);
      setLiveBidHistory([
        { team: "Base Price", amount: player.basePrice, time: new Date().toLocaleTimeString() }
      ]);
      setBiddingTeamId(null);
      startBidTimer();
      // The player just picked is no longer in the queue, so the counts need another look.
      auctionService.getAuctionStats(configId, true).then(setAuctionStats).catch(() => {});
      toast.success(`🏏 ${player.playerName} is up for auction!`);
    } catch (err: any) {
      const msg = err?.message || "";
      if (msg.includes("No more players") || msg.includes("empty")) {
        toast.info("🏁 All players have been auctioned!");
        setLivePlayer(null);
      } else {
        toast.error("Failed to pick next player");
      }
    }
  }, [configId, startBidTimer]);

  // Squad limit: a team that has reached it waits until every other team has too.
  const squadSize = (t: AuctionTeam) => (t as any).playerCount ?? t.players?.length ?? 0;
  const teamsBelowSquadLimit = squadLimitConfig > 0 ? teams.filter(t => squadSize(t) < squadLimitConfig).length : 0;
  const mustWaitForSquadLimit = (team: AuctionTeam) =>
    squadLimitConfig > 0 && squadSize(team) >= squadLimitConfig && teams.some(t => t.id !== team.id && squadSize(t) < squadLimitConfig);

  const handleTeamBid = async (team: AuctionTeam) => {
    if (!livePlayer) return;

    if (mustWaitForSquadLimit(team)) {
      toast.error(`${team.name} has ${squadLimitConfig} players. Every team needs ${squadLimitConfig} before extra players are auctioned.`);
      return;
    }

    // Negativity Guard 1: Prevent self-bidding against own team
    const selfBidCheck = validateSelfBidding(biddingTeamId, team.id);
    if (!selfBidCheck.valid) {
      toast.error(selfBidCheck.error);
      return;
    }

    const bidAmount = livePlayer.nextBid;
    const remaining = team.availableBudget ?? Math.max(0, (team.remainingBudget ?? (team.budget - team.spent)) - (team.reservedBudget ?? 0));

    // Negativity Guard 2: Comprehensive purse & squad capacity validation
    const maxSquadCount = totalTeamsConfig > 0 && totalPlayersConfig > 0
      ? Math.ceil(totalPlayersConfig / totalTeamsConfig)
      : 15;
    const currentSquadCount = (team as any).playerCount ?? team.players?.length ?? 0;
    const currentBid = livePlayer.currentBid ?? 0;
    const minIncrement = currentBid > 0
      ? (currentBid >= bidIncrementThreshold ? bidIncrementAbove : bidIncrementDefault)
      : 0;

    const bidCheck = validateAuctionBid(
      currentBid,
      bidAmount,
      remaining,
      currentSquadCount,
      maxSquadCount,
      minIncrement
    );

    if (!bidCheck.valid) {
      toast.error(bidCheck.error);
      return;
    }
    try {
      const bidRes = await auctionService.placeBid({
        configId,
        playerId: livePlayer.playerId,
        teamId: team.id,
        bidAmount
      });
      const teamDisplayName = team.teamName || team.name || '';
      const nextInc = bidAmount >= bidIncrementThreshold ? bidIncrementAbove : bidIncrementDefault;
      setBiddingTeamId(team.id);
      setLiveBidHistory(prev => {
        const filtered = prev.filter(e => e.team !== 'Base Price');
        if (filtered[0]?.team === teamDisplayName && filtered[0]?.amount === bidAmount) {
          return prev;
        }
        return [
          { team: teamDisplayName, amount: bidAmount, time: new Date().toLocaleTimeString() },
          ...filtered
        ];
      });
      setAuctionHistory(prev => [
        {
          id: bidRes?.id || Date.now(),
          action: 'BID_PLACED',
          playerId: livePlayer.playerId,
          playerName: livePlayer.playerName,
          teamId: team.id,
          teamName: teamDisplayName,
          amount: bidAmount,
          loggedAt: bidRes?.createdAt || new Date().toISOString(),
        },
        ...prev,
      ]);
      setLivePlayer(prev => prev ? {
        ...prev,
        currentBid: bidAmount,
        nextIncrement: nextInc,
        nextBid: bidAmount + nextInc,
        currentBidTeamName: teamDisplayName,
      } : prev);
      auctionAudio.playBidDing();
      resetBidTimer();
      toast.success(`${team.name} bids ₹${bidAmount.toLocaleString('en-IN')}!`);
    } catch (err: any) {
      toast.error(err?.message || 'Bid failed');
    }
  };

  const handleExportTeams = () => {
    if (teams.length === 0) { toast.error('No teams to export'); return; }
    const headers = ['#', 'Team Name', 'Owner', 'Budget', 'Spent', 'Remaining', 'Players'];
    const rows = teams.map((t, i) => [
      i + 1, t.teamName || t.name || '', t.ownerName || t.ownerUser?.fullName || (t.ownerUser as any)?.name || '',
      t.totalBudget ?? t.budget ?? 0, t.spent ?? 0, t.remainingBudget ?? ((t.budget ?? 0) - (t.spent ?? 0)),
      (t as any).playerCount ?? t.players?.length ?? ''
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `teams-${seasonName.replace(/\s+/g, '-')}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Teams CSV downloaded');
  };

  const handleExportResults = () => {
    if (teams.length === 0) { toast.error('No results to export'); return; }
    const headers = ['Team', 'Player', 'Role', 'Sold Price', 'Category'];
    const rows: string[][] = [];
    teams.forEach(team => {
      const teamPlayers = players.filter(p => p.status === 'SOLD' && (p.assignedTeam?.id === team.id || (p as any).assignedTeamId === team.id));
      if (teamPlayers.length === 0) {
        rows.push([team.teamName || team.name || '', '(no players)', '', '', '']);
      } else {
        teamPlayers.forEach(p => {
          rows.push([
            team.teamName || team.name || '',
            (p as any).playerName || p.name || '',
            (p as any).playerRole || p.role || '',
            String(p.soldPrice || 0),
            p.category || ''
          ]);
        });
      }
    });
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `auction-results-${seasonName.replace(/\s+/g, '-')}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Auction results CSV downloaded');
  };

  const [isExportingResults, setIsExportingResults] = useState(false);

  const handleExportPoster = async (format: 'image' | 'pdf') => {
    if (teams.length === 0) { toast.error('No results to export'); return; }
    const results = buildAuctionResults(seasonName, teams, players);
    // Until the auction is closed, players still waiting are not "unsold".
    if (auctionStatus !== 'COMPLETED') results.unsold = [];
    setIsExportingResults(true);
    try {
      await (format === 'pdf' ? exportResultsPdf(results) : exportResultsImage(results));
      toast.success(`Auction results ${format === 'pdf' ? 'PDF' : 'image'} downloaded`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to export the auction results');
    } finally {
      setIsExportingResults(false);
    }
  };

  const finalizeSold = async (targetTeamId: number, isRtmMatch: boolean = false, assignAmount?: number): Promise<boolean> => {
    if (!livePlayer || isSettlingPlayer) return false;
    const soldTeam = teams.find(t => t.id === targetTeamId);
    const soldFor = assignAmount ?? livePlayer.currentBid;
    setIsSettlingPlayer(true);
    try {
      if (assignAmount != null) {
        await auctionService.assignPlayer(livePlayer.playerId, targetTeamId, assignAmount);
      } else {
        await auctionService.soldPlayer(livePlayer.playerId, targetTeamId, isRtmMatch);
      }
      auctionService.getActionHistory(configId).then(setAuctionHistory).catch(() => {});
      // Trigger celebration modal + audio effects
      setSoldCelebration({
        playerName: livePlayer.playerName,
        playerRole: (isRtmMatch ? '⚡ RTM MATCHED • ' : '') + (livePlayer.playerRole || livePlayer.category || 'Player'),
        category: livePlayer.category,
        playerPhotoUrl: livePlayer.profilePicUrl || players.find(p => p.id === livePlayer.playerId)?.profilePicUrl || null,
        soldPrice: soldFor,
        teamName: soldTeam?.name || soldTeam?.teamName || 'Team',
        teamEmoji: soldTeam?.emoji || '🏆',
        teamColor: soldTeam?.colorHex || soldTeam?.color || '#f59e0b',
      });
      toast.success(`🎉 ${livePlayer.playerName} ${isRtmMatch ? 'RTM MATCHED &' : ''} SOLD to ${soldTeam?.name} for ₹${soldFor.toLocaleString('en-IN')}!`);
      setBiddingTeamId(null);
      stopBidTimer();
      // Sync authoritative team purse/reservations, players, and live stats from server
      const [teamsRes, playersRes, statsRes] = await Promise.allSettled([
        auctionService.getTeamsSummary(configId),
        auctionService.getPlayers(configId),
        auctionService.getAuctionStats(configId),
      ]);
      if (teamsRes.status === 'fulfilled' && teamsRes.value.length) {
        setTeams(teamsRes.value.map((s: any, idx: number) => mapTeamData(s, idx)));
      }
      if (playersRes.status === 'fulfilled' && playersRes.value.length) {
        setPlayers(playersRes.value);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setAuctionStats(statsRes.value);
      }
      setLivePlayer(null);
      const freshQueuedCount =
        statsRes.status === 'fulfilled' && statsRes.value?.queuedPlayers != null
          ? statsRes.value.queuedPlayers
          : playersRes.status === 'fulfilled'
            ? playersRes.value.filter((p: AuctionPlayer) => (p.status === 'QUEUED' || p.status === 'queue') && p.role?.toLowerCase() !== 'captain' && p.category?.toLowerCase() !== 'captain').length
            : queuedCount;
      if (freshQueuedCount > 0) {
        await fetchNextPlayer();
      }
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Failed to mark player as sold');
      return false;
    } finally {
      setIsSettlingPlayer(false);
    }
  };

  const openAssign = () => {
    if (!livePlayer) return;
    setAssignTeamId(biddingTeamId ?? '');
    setAssignAmount(String(livePlayer.currentBid > 0 ? livePlayer.currentBid : livePlayer.basePrice));
    setAssignError('');
    setAssignOpen(true);
  };

  const largestSquad = totalTeamsConfig > 0 && totalPlayersConfig > 0 ? Math.ceil(totalPlayersConfig / totalTeamsConfig) : 15;

  // What a team can spend on the assigned player: the budget the leading bid is holding is released.
  const assignBudgetOf = (team: AuctionTeam) => {
    const remaining = team.availableBudget ?? Math.max(0, (team.remainingBudget ?? (team.budget - team.spent)) - (team.reservedBudget ?? 0));
    return remaining + (livePlayer && team.id === biddingTeamId ? livePlayer.currentBid : 0);
  };

  // Why a team cannot be given the player, if it cannot.
  const assignBlockedReason = (team: AuctionTeam): string => {
    if (squadSize(team) >= largestSquad) return 'squad full';
    if (mustWaitForSquadLimit(team)) return `waiting for other teams (limit ${squadLimitConfig})`;
    return '';
  };

  const submitAssign = async () => {
    if (!livePlayer) return;
    const team = teams.find(t => t.id === Number(assignTeamId));
    const amount = Number(assignAmount);
    if (!team) { setAssignError('Choose a team.'); return; }
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isInteger(amount)) { setAssignError('Enter the amount as a whole number.'); return; }
    if (amount < livePlayer.basePrice) { setAssignError(`The amount must be at least the base price of ₹${livePlayer.basePrice.toLocaleString('en-IN')}.`); return; }
    const blocked = assignBlockedReason(team);
    if (blocked) { setAssignError(`${team.name} cannot take the player: ${blocked}.`); return; }
    const budget = assignBudgetOf(team);
    if (amount > budget) { setAssignError(`${team.name} has only ₹${budget.toLocaleString('en-IN')} available.`); return; }
    setAssignError('');
    if (await finalizeSold(team.id, false, amount)) setAssignOpen(false);
  };

  const handleSoldPlayer = async () => {
    if (!livePlayer || !biddingTeamId) {
      toast.error("No bid has been placed yet!");
      return;
    }

    const soldTeam = teams.find(t => t.id === biddingTeamId);
    
    // Check if player has an assigned previous franchise eligible for RTM (when RTM enabled)
    const prevTeamId = (livePlayer as any).previousTeamId || (livePlayer as any).retainedTeamId;
    const eligibleTeam = rtmEnabledConfig ? teams.find(t => t.id === prevTeamId) : undefined;
    const eligibleAvail = eligibleTeam ? (eligibleTeam.availableBudget ?? Math.max(0, (eligibleTeam.remainingBudget ?? (eligibleTeam.budget - eligibleTeam.spent)) - (eligibleTeam.reservedBudget ?? 0))) : 0;

    if (
      eligibleTeam &&
      eligibleTeam.id !== biddingTeamId &&
      (eligibleTeam.rtmCardsRemaining ?? 2) > 0 &&
      eligibleAvail >= livePlayer.currentBid
    ) {
      // Prompt RTM Modal
      setRtmModalData({
        playerId: livePlayer.playerId,
        playerName: livePlayer.playerName,
        playerRole: livePlayer.playerRole || livePlayer.category,
        category: livePlayer.category,
        bidAmount: livePlayer.currentBid,
        highestBidderTeam: {
          id: soldTeam?.id || biddingTeamId,
          name: soldTeam?.name || soldTeam?.teamName || 'Winning Bidder',
          emoji: soldTeam?.emoji,
          color: soldTeam?.colorHex || soldTeam?.color,
        },
        rtmEligibleTeam: {
          id: eligibleTeam.id,
          name: eligibleTeam.name || eligibleTeam.teamName,
          emoji: eligibleTeam.emoji,
          color: eligibleTeam.colorHex || eligibleTeam.color,
          budget: eligibleTeam.budget,
          spent: eligibleTeam.spent,
          remainingBudget: eligibleAvail,
          rtmCardsLeft: eligibleTeam.rtmCardsRemaining ?? 2,
        },
      });
      return;
    }

    await finalizeSold(biddingTeamId, false);
  };

  const handleExerciseRtm = async (rtmTeamId: number, matchAmount: number) => {
    setRtmModalData(null);
    await finalizeSold(rtmTeamId, true);
  };

  const handleDeclineRtm = async () => {
    const fallbackTeamId = rtmModalData?.highestBidderTeam.id || biddingTeamId;
    setRtmModalData(null);
    if (fallbackTeamId) {
      await finalizeSold(fallbackTeamId, false);
    }
  };

  const handlePassPlayer = async () => {
    if (!livePlayer || isSettlingPlayer) return;
    setIsSettlingPlayer(true);
    try {
      await auctionService.passPlayer(livePlayer.playerId);
      auctionService.getActionHistory(configId).then(setAuctionHistory).catch(() => {});
      setBiddingTeamId(null);
      stopBidTimer();
      const returnedToQueue = unsoldRule === 'ROTATION_AUCTION';
      toast.info(`${livePlayer.playerName} ${returnedToQueue ? 'passed — back to queue' : 'marked unsold'}`);
      const [teamsRes, playersRes, statsRes] = await Promise.allSettled([
        auctionService.getTeamsSummary(configId),
        auctionService.getPlayers(configId),
        auctionService.getAuctionStats(configId),
      ]);
      if (teamsRes.status === 'fulfilled' && teamsRes.value.length) {
        setTeams(teamsRes.value.map((s: any, idx: number) => mapTeamData(s, idx)));
      }
      if (playersRes.status === 'fulfilled' && playersRes.value.length) {
        setPlayers(playersRes.value);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setAuctionStats(statsRes.value);
      }
      setLivePlayer(null);
      await fetchNextPlayer();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to pass player');
    } finally {
      setIsSettlingPlayer(false);
    }
  };

  const handleUndoLastAuctionAction = async () => {
    if (!selectedConfigId || isUndoingAuctionAction) return;
    const accepted = window.confirm(
      'Undo the latest bid, sale, or pass? Team budgets and live bid reservations will be restored. If a sale notification was already sent, it cannot be recalled. Withdrawals, resets, and re-queue actions are not reversible here.'
    );
    if (!accepted) return;

    setIsUndoingAuctionAction(true);
    let undoApplied = false;
    try {
      const result = await auctionService.undoLastAction(selectedConfigId);
      undoApplied = true;
      try {
        await applyAuctionUndo(result);
      } catch {
        toast.warning('The undo was applied, but some auction data did not refresh. Reload the auction.');
      }
      const actionLabel = result.undoneAction === 'BID_PLACED'
        ? 'bid'
        : result.undoneAction === 'PLAYER_SOLD' ? 'sale' : 'pass';
      toast.success(`Undid ${result.playerName}'s last auction ${actionLabel}`);
    } catch (err: any) {
      let message = err?.message || 'Failed to undo the latest auction action';
      if (message.startsWith('{')) {
        try { message = JSON.parse(message).message || message; } catch { }
      }
      toast.error(undoApplied ? 'The undo was applied, but the auction screen could not refresh. Reload the auction.' : message);
    } finally {
      setIsUndoingAuctionAction(false);
    }
  };

  // Creation States
  const [newPlayer, setNewPlayer] = useState({
    name: "", category: "BATSMEN", role: "Right-Hand Bat", age: 25,
    basePrice: 1000, matches: 0, runs: 0, wickets: 0, strikeRate: 0, economy: 0,
    cricHeroesUrl: ""
  });

  const handleCreatePlayer = async () => {
    if (!canEditPlayerPool) {
      toast.error("Access denied: You do not have permission to add players to the pool.");
      return;
    }
    if (!newPlayer.name) { toast.error("Player name is required"); return; }
    if (!selectedConfigId) { toast.error("Please select an auction configuration first."); return; }
    try {
      const created = await auctionService.createPlayer(selectedConfigId, {
        playerName: newPlayer.name, category: newPlayer.category, playerRole: newPlayer.role,
        age: newPlayer.age, basePrice: newPlayer.basePrice, matches: newPlayer.matches,
        runs: newPlayer.runs, wickets: newPlayer.wickets, strikeRate: newPlayer.strikeRate, economy: newPlayer.economy,
        cricHeroesUrl: newPlayer.cricHeroesUrl || undefined
      });
      toast.success('Player added to pool!');
      const newPObj: AuctionPlayer = {
        id: created.id, name: created.name || newPlayer.name,
        initials: (newPlayer.name.match(/\b\w/g) || []).join('').substring(0, 2).toUpperCase(),
        role: newPlayer.role, age: newPlayer.age, basePrice: newPlayer.basePrice, status: "QUEUED"
      };
      setPlayers([...players, newPObj]);
      setNewPlayer({ ...newPlayer, name: "", matches: 0, runs: 0, wickets: 0, cricHeroesUrl: "" });
    } catch (err) {
      toast.error('Failed to create player');
    }
  };

  // Add-player form for non-cricket sports: category comes from the config's own
  // categories (set when the auction was configured) instead of a cricket preset,
  // and stats are a single free-text field instead of cricket-only numbers.
  const [newGenericPlayer, setNewGenericPlayer] = useState({
    name: "", category: "", role: "", age: 25, basePrice: 1000, notes: ""
  });

  const handleCreateGenericPlayer = async () => {
    if (!canEditPlayerPool) {
      toast.error("Access denied: You do not have permission to add players to the pool.");
      return;
    }
    if (!newGenericPlayer.name) { toast.error("Player name is required"); return; }
    if (!selectedConfigId) { toast.error("Please select an auction configuration first."); return; }
    const category = newGenericPlayer.category || categories[0] || "General";
    try {
      const created = await auctionService.createPlayer(selectedConfigId, {
        playerName: newGenericPlayer.name, category, playerRole: newGenericPlayer.role,
        age: newGenericPlayer.age, basePrice: newGenericPlayer.basePrice,
        notes: newGenericPlayer.notes || undefined
      });
      toast.success('Player added to pool!');
      const newPObj: AuctionPlayer = {
        id: created.id, name: created.name || newGenericPlayer.name,
        initials: (newGenericPlayer.name.match(/\b\w/g) || []).join('').substring(0, 2).toUpperCase(),
        role: newGenericPlayer.role, age: newGenericPlayer.age, basePrice: newGenericPlayer.basePrice, status: "QUEUED"
      };
      setPlayers([...players, newPObj]);
      setNewGenericPlayer({ ...newGenericPlayer, name: "", notes: "" });
    } catch (err) {
      toast.error('Failed to create player');
    }
  };

  // ─── Render Helpers ───────────────────────────────────────────────────
  const NavItem = ({ id, label, icon: Icon, isLive }: { id: string, label: string, icon: any, isLive?: boolean }) => (
    <button
      className={`nav-item ${activeTab === id ? 'active' : ''} ${isLive ? 'live-dot' : ''}`}
      onClick={() => nav(id)}
    >
      {Icon && <Icon className="nav-icon" size={16} />}
      <span className="nav-text">{label}</span>
      <div className="active-indicator" />
    </button>
  );
  /** "General" is what a player gets when the auction has no categories set up, so it says nothing. */
  const isPlaceholderCategory = (category?: string | null) => !category || category.trim().toLowerCase() === 'general';
  const bidAmountText = livePlayer ? '₹' + (livePlayer.currentBid > 0 ? livePlayer.currentBid : livePlayer.basePrice).toLocaleString('en-IN') : '';
  useEffect(() => {
    if (!showSquadsModal) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShowSquadsModal(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSquadsModal]);

  /** One team's squad. `detailed` adds the budget figures, for the expanded view. */
  const renderTeamSquad = (team: any, detailed: boolean) => {
    const teamPlayers = players.filter(p => p.status === 'SOLD' && (p.assignedTeam?.id === team.id || (p as any).assignedTeamId === team.id));
    const roleMap: Record<string, number> = {};
    for (const p of teamPlayers) {
      const role = (p as any).playerRole || p.role || p.category || 'Unknown';
      const normalized = role.toLowerCase().includes('bat') ? 'Batter'
        : role.toLowerCase().includes('bowl') ? 'Bowler'
        : role.toLowerCase().includes('all') ? 'All-Rounder'
        : role.toLowerCase().includes('keep') || role.toLowerCase().includes('wk') ? 'W. Keeper'
        : role;
      roleMap[normalized] = (roleMap[normalized] || 0) + 1;
    }
    const roleColors: Record<string, string> = { 'Batter': '#2563eb', 'Bowler': '#dc2626', 'All-Rounder': '#7c3aed', 'W. Keeper': '#d97706' };
    // Batters, bowlers and keepers only mean something in cricket.
    const allRoles = sport.includes('cricket') ? ['Batter', 'Bowler', 'All-Rounder', 'W. Keeper'] : [];
    const spentOnSquad = teamPlayers.reduce((sum, p) => sum + (p.soldPrice || 0), 0);
    const filled = squadLimitConfig > 0 ? Math.min(100, Math.round((teamPlayers.length / squadLimitConfig) * 100)) : 0;
    const totalBudget = team.budget || 0;
    const spent = team.spent || 0;
    const reserved = team.reservedBudget ?? 0;
    const remaining = team.availableBudget ?? Math.max(0, (team.remainingBudget ?? (totalBudget - spent)) - reserved);
    const spentPct = totalBudget > 0 ? Math.min(100, Math.round((spent / totalBudget) * 100)) : 0;
    return (
      <section key={team.id} className="squad" data-testid="team-squad" data-team={team.name} aria-label={`${team.name} squad`}>
        <header className="squad__head">
          <div className="squad__team">
            <div className="squad__emoji" aria-hidden="true">{team.emoji}</div>
            <div className="squad__name">{team.name}</div>
          </div>
          <div className="squad__count">
            <strong>{teamPlayers.length}{squadLimitConfig > 0 ? ` / ${squadLimitConfig}` : ''}</strong> {teamPlayers.length === 1 && squadLimitConfig <= 0 ? 'player' : 'players'}
          </div>
        </header>
        {detailed && (
          <div className="squad__budget" data-testid="squad-budget">
            <div className="squad__fig"><div className="squad__fig-lbl">Budget</div><div className="squad__fig-val">₹{totalBudget.toLocaleString('en-IN')}</div></div>
            <div className="squad__fig"><div className="squad__fig-lbl">Spent</div><div className="squad__fig-val squad__fig-val--spent">₹{spent.toLocaleString('en-IN')}</div></div>
            <div className="squad__fig"><div className="squad__fig-lbl">Remaining</div><div className="squad__fig-val squad__fig-val--left">₹{remaining.toLocaleString('en-IN')}</div></div>
            <div className="squad__budget-bar" role="progressbar" aria-label={`${team.name} budget used`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={spentPct}><div style={{ width: `${spentPct}%` }} /></div>
            {reserved > 0 && <div className="squad__reserved">₹{reserved.toLocaleString('en-IN')} is reserved for the players this team still needs</div>}
          </div>
        )}
        {squadLimitConfig > 0 && (
          <div className="squad__meter" role="progressbar" aria-valuemin={0} aria-valuemax={squadLimitConfig} aria-valuenow={teamPlayers.length} aria-label={`${team.name} squad filled`}>
            <span style={{ width: `${filled}%` }} className={filled >= 100 ? 'is-full' : ''} />
          </div>
        )}
        {teamPlayers.length > 0 ? (
          <ul className="squad__players">
            {teamPlayers.map(p => {
              const name = (p as any).playerName || p.name || '';
              const role = (p as any).playerRole || p.role;
              return (
                <li key={p.id} className="squad__player" data-testid="squad-player">
                  <PlayerAvatar className="squad__avatar" imageUrl={p.profilePicUrl} name={name}>{(name.match(/\b\w/g) || []).join('').substring(0, 2).toUpperCase()}</PlayerAvatar>
                  <div className="squad__who">
                    <div className="squad__pname">{name}</div>
                    <div className="squad__sub">
                      {role && <div className="squad__prole">{role}</div>}
                      <div className="squad__price">₹{(p.soldPrice || 0).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="squad__empty">No players bought yet</div>
        )}
        {(teamPlayers.length > 0 || allRoles.length > 0) && (
          <footer className="squad__foot">
            {allRoles.length > 0 && (
              <div className="squad__roles">
                {allRoles.map(role => {
                  const count = roleMap[role] || 0;
                  return (
                    <div key={role} className={`squad__role${count > 0 ? ' has' : ''}`} style={count > 0 ? { color: roleColors[role], background: `${roleColors[role]}14`, borderColor: `${roleColors[role]}33` } : undefined}>
                      {count} {role}{count !== 1 ? 's' : ''}
                    </div>
                  );
                })}
              </div>
            )}
            {!detailed && teamPlayers.length > 0 && <div className="squad__spent">Spent <strong>₹{spentOnSquad.toLocaleString('en-IN')}</strong></div>}
          </footer>
        )}
      </section>
    );
  };

  const queuedPlayersList = players.filter(p => p.status === 'QUEUED' || p.status === 'queue');
  const frontendQueuedCount = queuedPlayersList.filter(p => p.role?.toLowerCase() !== 'captain' && p.category?.toLowerCase() !== 'captain').length;
  const queuedCount = auctionStats?.queuedPlayers ?? frontendQueuedCount;

  // Filter sports events to only include those configured or flagged for auction
  const auctionEvents = communityEvents.filter(ev =>
    Boolean(ev.auctionEnabled) ||
    availableConfigs.some(c => c.eventId === ev.id) ||
    Boolean(ev.auctionStatus)
  );
  const auctionEventMap = auctionEvents.length > 0
    ? auctionEvents.map(ev => ({ id: ev.id, name: ev.name }))
    : eventMap.filter(em => availableConfigs.some(c => c.eventId === em.id));

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
        <div style={{ textAlign: 'center', color: '#6b7094' }}>
          <div className="spinner" style={{ width: 32, height: 32, border: '3px solid #e2e8f0', borderTopColor: '#4f46e5', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
          Loading Auction Hub...
        </div>
      </div>
    );
  }

  return (
    <div className="auction-hub-wrapper">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon-wrapper">
            <Gavel className="brand-icon" />
          </div>
          <div className="brand-title">Auction Hub</div>
        </div>
        <div className="nav-section">
          <div className="nav-label">Main</div>
          <NavItem id="overview" label="Overview" icon={LayoutDashboard} />
        </div>
        {canViewSportsMenu && (
          <div className="nav-section">
            <div className="nav-label">Sports Menu</div>
            <NavItem id="cricket" label="Cricket" icon={Activity} />
            <NavItem id="badminton" label="Badminton" icon={Activity} />
            <NavItem id="football" label="Football" icon={Activity} />
            <NavItem id="volleyball" label="Volleyball" icon={Activity} />
          </div>
        )}
        <div className="nav-section">
          <div className="nav-label">Auction</div>
          {canViewAuctionConfig   && <NavItem id="config"        label="Auction Config" icon={Settings} />}
          {canViewLiveAuction     && <NavItem id="live"          label="Live Auction" isLive icon={Gavel} />}
          {canViewTeams           && <NavItem id="teams"         label="Teams" icon={Users} />}
          {canViewPlayerPool      && <NavItem id="players"       label="Player Pool" icon={Search} />}
          {canViewRegistrations   && <NavItem id="registrations" label="Registrations" icon={FileText} />}
          {canViewResults         && <NavItem id="results"       label="Auction Results" icon={Trophy} />}
          {(canViewLiveAuction || canViewResults) && <NavItem id="ledger" label="Bid Ledger" icon={History} />}
        </div>
        <div className="nav-section" style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12, marginTop: 8 }}>
          <div className="nav-label">Quick Links</div>
          <button className="nav-item" onClick={() => routerNavigate('/sports/schedule')} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '8px 12px', borderRadius: 8, fontSize: 13 }}>
            <CalendarDays size={16} /> Schedule <ExternalLink size={12} style={{ marginLeft: 'auto', opacity: 0.5 }} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Auction Hub</div><div className="page-sub">Select a sport to configure its auction rules</div></div>
            </div>

            {/* Quick stats grid */}
            {(() => {
              const activeAuctionsCount = availableConfigs.filter(c => c.status === 'LIVE' || c.status === 'ACTIVE').length;
              
              // Find if user is captain/owner of any team
              const myTeam = teams.find(t => t.ownerUser?.id === Number(user?.userId));
              // Count user's active bids
              const myActiveBidsCount = (livePlayer && biddingTeamId && myTeam && biddingTeamId === myTeam.id) ? 1 : 0;
              
              const soldPlayersCount = auctionStats?.soldPlayers ?? players.filter(p => p.status === 'SOLD').length;
              const totalPoolValue = "₹" + teams.reduce((acc, t) => acc + (t.budget || 0), 0).toLocaleString('en-IN');

              return (
                <div className="grid4 mb-4 sm:mb-[18px]">
                  {[
                    { label: "Active Auctions", value: activeAuctionsCount.toString(), icon: Gavel, color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
                    { label: "My Active Bids", value: myActiveBidsCount.toString(), icon: TrendingUp, color: "#4f46e5", bg: "rgba(99,102,241,0.12)" },
                    { label: "Players Sold", value: soldPlayersCount.toString(), icon: CheckCircle, color: "#10b981", bg: "rgba(16,185,129,0.12)" },
                    { label: "Total Pool", value: totalPoolValue, icon: Trophy, color: "#8b5cf6", bg: "rgba(139,92,246,0.12)" },
                  ].map((s) => (
                    <div key={s.label} className="stat-card flex items-center gap-2.5 p-2.5 sm:p-[12px_14px] rounded-xl bg-white border border-indigo-500/[0.12] shadow-[0_2px_8px_rgba(99,102,241,0.03)]">
                      <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: s.bg }}>
                        <s.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: s.color }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[16px] sm:text-lg font-extrabold text-slate-900 leading-tight m-0">{s.value}</p>
                        <p className="text-xs font-bold text-[var(--muted)] mt-0.5 sm:mt-[3px] mb-0 uppercase tracking-wide">{s.label}</p>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
              <div className="flex gap-2">
                <button className="btn btn-outline text-xs py-1.5 px-3 min-h-0" onClick={() => routerNavigate('/sports/my-auctions')}>
                  My Auctions &amp; Bids
                </button>
                <button className="btn btn-outline text-xs py-1.5 px-3 min-h-0" onClick={() => routerNavigate('/sports/my-teams')}>
                  My Teams
                </button>
              </div>
              {canEditAuctionConfig && (
                <button
                  className="btn btn-gold text-xs py-1.5 px-3.5 min-h-0 flex items-center gap-1.5 font-bold shadow-sm cursor-pointer"
                  onClick={() => {
                    setEditingAuctionConfig(null);
                    setIsConfigModalOpen(true);
                  }}
                >
                  <Plus size={14} /> + New Auction Configuration
                </button>
              )}
            </div>

            <div className="grid3 mb-3 sm:mb-4">
              {auctionEvents.length > 0 ? auctionEvents.map(ev => {
                // Find if an auction config exists for this event
                const auctionConfig = availableConfigs.find(c => c.eventId === ev.id);
                const isLive = auctionConfig?.status === 'LIVE';
                const emoji = ev.sport?.name.toLowerCase().includes('cricket') ? '🏏' :
                  ev.sport?.name.toLowerCase().includes('badminton') ? '🏸' :
                    ev.sport?.name.toLowerCase().includes('football') ? '⚽' : '🏆';

                return (
                  <div
                    key={ev.id}
                    className={`card ${auctionConfig ? 'card-gold' : ''} relative overflow-hidden flex flex-col justify-between min-h-[140px] sm:min-h-[160px] p-3.5 sm:p-[18px_20px] ${(auctionConfig || canEditAuctionConfig) ? 'cursor-pointer' : 'cursor-default'} ${auctionConfig ? '' : 'opacity-[0.88]'}`}
                    onClick={() => {
                      if (auctionConfig) {
                        setSelectedConfigId(auctionConfig.id);
                        nav('live');
                      } else if (canEditAuctionConfig) {
                        setSport(ev.sport?.name.toLowerCase() || 'cricket');
                        setSelectedEventId(ev.id);
                        setEditingAuctionConfig(null);
                        setIsConfigModalOpen(true);
                      }
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2.5 sm:mb-3">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-indigo-500/[0.08] flex items-center justify-center text-xl sm:text-[22px]">
                          {emoji}
                        </div>
                        <div>
                          {auctionConfig ? (
                            <span className={`tag ${isLive ? 'tag-live' : 'tag-green'}`}>
                              {isLive ? '● Live Now' : 'Auction Active'}
                            </span>
                          ) : (
                            <span className="tag tag-blue">Setup Pending</span>
                          )}
                        </div>
                      </div>

                      <div className="text-[15px] sm:text-base font-extrabold text-slate-900">{ev.name}</div>
                      <div className="text-xs text-[var(--muted)] mt-1 font-medium">
                        {ev.sport?.name} · {ev.status}
                      </div>
                    </div>

                    <div className="mt-3 sm:mt-3.5 pt-2.5 border-t border-indigo-500/[0.08] flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-indigo-500">
                        {auctionConfig ? 'Enter Auction Room' : 'Configure Rules'}
                      </span>
                      <span className="text-[13px] text-indigo-500">→</span>
                    </div>
                  </div>
                );
              }) : (
                <div className="col-span-full text-center p-8 sm:p-10 text-[var(--muted)] bg-white rounded-2xl border border-dashed border-slate-300">
                  <div className="text-3xl sm:text-[32px] mb-2">🏆</div>
                  <div className="font-bold text-slate-900 text-sm sm:text-[15px]">No Auction Events Found</div>
                  <div className="text-xs mt-1">No auction sports events configured for your community yet.</div>
                </div>
              )}
            </div>

            {/* Auction Discovery — browse all auctions with status tabs */}
            <div className="card p-3.5 sm:p-5 mt-3 sm:mt-4">
              <SportsAuctionDiscovery onSelectAuction={(configId) => {
                setSelectedConfigId(configId);
                nav('live');
              }} />
            </div>
          </div>
        )}

        {/* CONFIG */}
        {activeTab === 'config' && (
          !canAccessAuctionConfig ? (
            <div className="page active">
              <div className="card text-center p-8 sm:p-12 max-w-lg mx-auto space-y-4 my-8">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
                  <Lock size={32} />
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 m-0">Access Restricted</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed m-0">
                  Auction Configuration is restricted to Community Administrators and Sports Administrators only.
                </p>
                <div className="pt-2">
                  <button
                    className="btn btn-gold text-xs px-6 py-2.5 font-bold"
                    onClick={() => nav('overview')}
                  >
                    Return to Auction Overview
                  </button>
                </div>
              </div>
            </div>
          ) : (
          <div className="page active">
            {/* Header */}
            <div className="page-hdr">
              <div>
                <div className="page-title flex items-center gap-2">
                  Auction Configurations
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                    {availableConfigs.length} configured
                  </span>
                </div>
                <div className="page-sub">
                  Dynamic rules, participating teams, budgets, and bidding parameters across sports tournaments
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch sm:items-center w-full sm:w-auto">
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center sm:mr-2">
                  <span className="text-[10px] sm:text-[13px] text-[var(--muted)]">Filter Event:</span>
                  <select
                    className="fselect w-full sm:w-auto sm:min-w-[180px] py-1.5 px-3 text-xs"
                    value={selectedEventId || ''}
                    onChange={e => {
                      const eid = e.target.value ? Number(e.target.value) : null;
                      setSelectedEventId(eid);
                      if (eid) {
                        const firstConfig = availableConfigs.find(c => c.eventId === eid);
                        if (firstConfig) setSelectedConfigId(firstConfig.id);
                        else setSelectedConfigId(null);
                      }
                    }}
                  >
                    <option value="">All Events</option>
                    {auctionEventMap.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.name}</option>
                    ))}
                  </select>
                </div>

                {canEditAuctionConfig && (
                  <button
                    className="btn btn-gold flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl font-bold text-xs sm:text-sm min-h-[40px] shadow-sm cursor-pointer whitespace-nowrap"
                    onClick={() => {
                      setEditingAuctionConfig(null);
                      setIsConfigModalOpen(true);
                    }}
                  >
                    <Plus size={16} /> + New Auction Configuration
                  </button>
                )}
              </div>
            </div>

            {/* KPI Metric Summary Row */}
            {(() => {
              const liveOrActive = availableConfigs.filter(c => c.status === 'LIVE' || c.status === 'ACTIVE').length;
              const completed = availableConfigs.filter(c => c.status === 'COMPLETED').length;
              const totalBudgetPool = availableConfigs.reduce((acc, c) => acc + (c.totalTeams * c.budgetPerTeam), 0);

              return (
                <div className="grid4 mb-4 sm:mb-5">
                  <div className="stat-card flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-amber-500/10 text-amber-600 flex-shrink-0">
                      <Gavel size={16} />
                    </div>
                    <div>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight m-0">{availableConfigs.length}</p>
                      <p className="text-[10px] sm:text-xs font-bold text-[var(--muted)] uppercase tracking-wide m-0">Total Configs</p>
                    </div>
                  </div>

                  <div className="stat-card flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-red-500/10 text-red-600 flex-shrink-0">
                      <Activity size={16} />
                    </div>
                    <div>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight m-0">{liveOrActive}</p>
                      <p className="text-[10px] sm:text-xs font-bold text-[var(--muted)] uppercase tracking-wide m-0">Live / Active</p>
                    </div>
                  </div>

                  <div className="stat-card flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-600 flex-shrink-0">
                      <CheckCircle size={16} />
                    </div>
                    <div>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight m-0">{completed}</p>
                      <p className="text-[10px] sm:text-xs font-bold text-[var(--muted)] uppercase tracking-wide m-0">Completed</p>
                    </div>
                  </div>

                  <div className="stat-card flex items-center gap-2.5 p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                    <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-indigo-500/10 text-indigo-600 flex-shrink-0">
                      <IndianRupee size={16} />
                    </div>
                    <div>
                      <p className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight m-0">
                        ₹{(totalBudgetPool / 100000).toFixed(1)}L
                      </p>
                      <p className="text-[10px] sm:text-xs font-bold text-[var(--muted)] uppercase tracking-wide m-0">Combined Purse</p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Filter & Search Bar */}
            <div className="card p-3 sm:p-4 mb-4 sm:mb-5 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search configs by season, sport, or tournament..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500"
                    value={configSearchQuery}
                    onChange={e => setConfigSearchQuery(e.target.value)}
                  />
                  {configSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setConfigSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Status Filter */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 mr-1 flex-shrink-0">
                    <Filter size={12} /> Status:
                  </span>
                  {["ALL", "DRAFT", "ACTIVE", "LIVE", "COMPLETED"].map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setConfigFilterStatus(st)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer border ${
                        configFilterStatus === st
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-700"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sport Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
                <span className="text-[11px] text-slate-400 mr-1 flex-shrink-0">Sport:</span>
                {["ALL", "Cricket", "Cricket (Tennis Ball)", "Badminton", "Football", "Volleyball"].map(sp => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setConfigFilterSport(sp)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                      configFilterSport.toLowerCase() === sp.toLowerCase()
                        ? "bg-slate-800 text-white border-slate-800"
                        : "bg-slate-100 text-slate-600 border-transparent hover:bg-slate-200"
                    }`}
                  >
                    {sp === "Cricket"
                      ? "🏏 Cricket"
                      : sp === "Cricket (Tennis Ball)"
                      ? "🏏 Cricket (Tennis Ball)"
                      : sp === "Badminton"
                      ? "🏸 Badminton"
                      : sp === "Football"
                      ? "⚽ Football"
                      : sp === "Volleyball"
                      ? "🏐 Volleyball"
                      : "🌐 All Sports"}
                  </button>
                ))}
              </div>
            </div>

            {/* List of Configurations */}
            {(() => {
              const filteredList = availableConfigs.filter(c => {
                if (selectedEventId && c.eventId && c.eventId !== selectedEventId) return false;
                if (configFilterSport !== "ALL") {
                  const sName = (c.sportName || "").toLowerCase();
                  const fName = configFilterSport.toLowerCase();
                  if (fName === "cricket (tennis ball)") {
                    if (!sName.includes("tennis ball")) return false;
                  } else if (fName === "cricket") {
                    if (!sName.includes("cricket") || sName.includes("tennis ball")) return false;
                  } else if (sName !== fName) {
                    return false;
                  }
                }
                if (configFilterStatus !== "ALL" && c.status !== configFilterStatus) return false;
                if (configSearchQuery.trim()) {
                  const q = configSearchQuery.toLowerCase();
                  const matchesSeason = (c.seasonName || "").toLowerCase().includes(q);
                  const matchesEvent = (c.eventName || "").toLowerCase().includes(q);
                  const matchesSport = (c.sportName || "").toLowerCase().includes(q);
                  if (!matchesSeason && !matchesEvent && !matchesSport) return false;
                }
                return true;
              });

              if (filteredList.length === 0) {
                return (
                  <div className="card text-center p-8 sm:p-12 space-y-3 bg-white rounded-2xl border border-dashed border-slate-300">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto text-2xl">
                      <Gavel size={28} />
                    </div>
                    <div className="text-base font-bold text-slate-900">No Auction Configurations Found</div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto m-0 leading-relaxed">
                      {configSearchQuery || configFilterSport !== "ALL" || configFilterStatus !== "ALL"
                        ? "No auction configurations match your selected filters. Try clearing your search or filters."
                        : "No auction configurations have been created for your community yet. Create one to begin organizing team bidding."}
                    </p>
                    {canEditAuctionConfig && (
                      <div className="pt-2">
                        <button
                          type="button"
                          className="btn btn-gold text-xs px-4 py-2 font-bold cursor-pointer inline-flex items-center gap-1.5"
                          onClick={() => {
                            setEditingAuctionConfig(null);
                            setIsConfigModalOpen(true);
                          }}
                        >
                          <Plus size={14} /> + Create Auction Configuration
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  {filteredList.map(c => {
                    const isSelected = selectedConfigId === c.id;
                    const isLive = c.status === "LIVE";
                    const isDraft = c.status === "DRAFT";
                    const isActive = c.status === "ACTIVE";
                    const isCompleted = c.status === "COMPLETED";
                    const emoji = (c.sportName || "").toLowerCase().includes("cricket") ? "🏏" :
                      (c.sportName || "").toLowerCase().includes("badminton") ? "🏸" :
                        (c.sportName || "").toLowerCase().includes("football") ? "⚽" : "🏆";

                    return (
                      <div
                        key={c.id}
                        className={`card relative p-4 sm:p-5 transition-all border ${
                          isSelected
                            ? "border-amber-400 shadow-[0_4px_20px_rgba(245,158,11,0.12)] bg-gradient-to-br from-white via-white to-amber-500/[0.02]"
                            : "border-slate-200 hover:border-slate-300 hover:shadow-sm bg-white"
                        }`}
                      >
                        {/* Top Row */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 flex items-center justify-center text-xl flex-shrink-0">
                              {emoji}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 m-0">
                                  {c.seasonName}
                                </h3>
                                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                  {c.sportName}
                                </span>
                                {c.eventName ? (
                                  <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <Trophy size={11} /> {c.eventName}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
                                    Standalone Config
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Format: <span className="font-semibold text-slate-600">{c.auctionFormat}</span> · Config #{c.id}
                              </div>
                            </div>
                          </div>

                          {/* Status Badge */}
                          <div className="flex items-center gap-2 self-start sm:self-center">
                            {isLive && (
                              <span className="tag tag-live flex items-center gap-1.5 px-3 py-1 font-bold text-xs animate-pulse">
                                <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" /> ● Live Now
                              </span>
                            )}
                            {isActive && (
                              <span className="tag tag-blue px-3 py-1 font-bold text-xs">
                                ⚡ Active &amp; Ready
                              </span>
                            )}
                            {isDraft && (
                              <span className="tag tag-amber px-3 py-1 font-bold text-xs">
                                📝 Draft Setup
                              </span>
                            )}
                            {isCompleted && (
                              <span className="tag tag-green px-3 py-1 font-bold text-xs">
                                🏆 Completed
                              </span>
                            )}
                            {c.status === "CANCELLED" && (
                              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 font-bold uppercase">
                                Cancelled
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Rules Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3 py-3 border-b border-slate-100 text-xs">
                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Teams</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Users size={12} className="text-amber-600" /> {c.totalTeams} Teams
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Player Pool</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Users size={12} className="text-indigo-600" /> {c.totalPlayers} Players
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Team Purse</span>
                            <span className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
                              ₹{(c.budgetPerTeam / 100000).toFixed(1)}L
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Base Price</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              ₹{c.basePrice.toLocaleString('en-IN')}
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Increment</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              +₹{c.bidIncrementDefault}
                            </span>
                          </div>

                          <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Timer</span>
                            <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                              <Clock size={12} className="text-amber-600" /> {c.bidTimerSeconds}s
                            </span>
                          </div>
                        </div>

                        {/* Badges / Category Pills */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {c.categories && c.categories.length > 0 ? (
                              c.categories.map((cat, idx) => (
                                <span key={idx} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100">
                                  {cat}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400">No categories specified</span>
                            )}
                            {c.rtmEnabled && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100 flex items-center gap-1">
                                <Shield size={10} /> RTM Enabled
                              </span>
                            )}
                            <span className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                              Unsold: {c.unsoldRule === 'ROTATION_AUCTION' ? 'Rotation' : c.unsoldRule === 'RESERVE_POOL' ? 'Reserve Pool' : 'Re-Auction'}
                            </span>
                          </div>

                          {/* Committee Summary */}
                          {c.committeeMembers && c.committeeMembers.length > 0 && (
                            <div className="text-[11px] text-slate-500 flex items-center gap-1">
                              <Shield size={12} className="text-amber-600" />
                              <span className="font-semibold text-slate-700">{c.committeeMembers.length}</span> Committee Members
                            </div>
                          )}
                        </div>

                        {/* Bottom Actions Toolbar */}
                        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {canEditAuctionConfig && (
                              <button
                                type="button"
                                className="btn btn-outline text-xs py-1.5 px-3 min-h-0 flex items-center gap-1.5 font-semibold cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingAuctionConfig(c);
                                  setIsConfigModalOpen(true);
                                }}
                              >
                                <Edit3 size={13} /> Edit Rules
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn btn-outline text-xs py-1.5 px-3 min-h-0 flex items-center gap-1.5 cursor-pointer"
                              onClick={() => {
                                setSelectedConfigId(c.id);
                                setSelectedEventId(c.eventId || null);
                                nav('teams');
                              }}
                            >
                              <Users size={13} /> Teams
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline text-xs py-1.5 px-3 min-h-0 flex items-center gap-1.5 cursor-pointer"
                              onClick={() => {
                                setSelectedConfigId(c.id);
                                setSelectedEventId(c.eventId || null);
                                nav('players');
                              }}
                            >
                              <Search size={13} /> Player Pool
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Status Transition Action Buttons */}
                            {canEditLiveAuction && isDraft && (
                              <button
                                type="button"
                                className="btn btn-outline text-xs py-1.5 px-3 min-h-0 text-blue-600 border-blue-300 hover:bg-blue-50 font-bold cursor-pointer"
                                onClick={() => handleStatusChangeForConfig(c.id, 'ACTIVE')}
                              >
                                Activate Auction →
                              </button>
                            )}

                            {canEditLiveAuction && isActive && (
                              <button
                                type="button"
                                className="btn btn-gold text-xs py-1.5 px-3 min-h-0 font-bold cursor-pointer flex items-center gap-1"
                                onClick={() => handleStatusChangeForConfig(c.id, 'LIVE')}
                              >
                                ▶ Start Live Auction
                              </button>
                            )}

                            {/* Enter Room / View Results */}
                            <button
                              type="button"
                              className="btn btn-gold text-xs py-1.5 px-3.5 min-h-0 flex items-center gap-1.5 font-bold cursor-pointer"
                              onClick={() => {
                                setSelectedConfigId(c.id);
                                setSelectedEventId(c.eventId || null);
                                nav(isCompleted ? 'results' : 'live');
                              }}
                            >
                              <Gavel size={13} /> {isCompleted ? 'View Results' : 'Enter Auction Room'} →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
          )
        )}

        {/* LIVE AUCTION */}
        {activeTab === 'live' && (
          <div
            className={isLiveExpanded ? "fixed inset-0 z-[100] overflow-y-auto bg-[var(--bg,#0f172a)]" : ""}
            style={isLiveExpanded ? { scrollbarGutter: 'stable' } : undefined}
          >
            <div className={isLiveExpanded ? "p-4 sm:p-6" : ""}>
          <div className="page active">
          <div className="page-hdr">
              <div>
                <div className="page-title">Live Auction</div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center w-full sm:w-auto">
                <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-3 items-stretch sm:items-center">
                  <span className="text-[10px] text-[var(--muted)]">Select Event:</span>
                  <select className="fselect w-full sm:w-auto sm:min-w-[150px] py-1 px-2 text-xs" value={selectedEventId || ''} onChange={e => { const eid = e.target.value ? Number(e.target.value) : null; setSelectedEventId(eid); if (eid) { const firstConfig = availableConfigs.find(c => c.eventId === eid); if (firstConfig) setSelectedConfigId(firstConfig.id); else setSelectedConfigId(null); } }}>
                    <option value="">All Events</option>
                    {auctionEventMap.map(ev => (<option key={ev.id} value={ev.id}>{ev.name}</option>))}
                  </select>
                </div>
                <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-3 items-stretch sm:items-center sm:ml-2">
                  <span className="text-[10px] text-[var(--muted)]">Auction:</span>
                  <select className="fselect w-full sm:w-auto sm:min-w-[150px] py-1 px-2 text-xs sm:mr-2" value={selectedConfigId || ''} onChange={e => setSelectedConfigId(Number(e.target.value))}>
                    {availableConfigs.filter(c => !selectedEventId || c.eventId === selectedEventId).map(c => (<option key={c.id} value={c.id}>{c.seasonName} ({c.status})</option>))}
                    {availableConfigs.filter(c => !selectedEventId || c.eventId === selectedEventId).length === 0 && (<option value="">No Auction Found</option>)}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-center">
                {auctionStatus === 'LIVE' && <span className="tag tag-live">● Auction Live</span>}
                {(auctionStatus === 'LIVE' || auctionStatus === 'ACTIVE') && (
                  <span className={`tag ${wsConnected ? 'tag-green' : 'tag-amber'}`} style={{ fontSize: 10, padding: '2px 8px' }}>
                    {wsConnected ? '⚡ Real-time' : '📡 Polling'}
                  </span>
                )}
                {(auctionStatus === 'PAUSED' || auctionStatus === 'ACTIVE') && <span className="tag tag-blue">⏸ Paused</span>}
                {auctionStatus === 'COMPLETED' && <span className="tag tag-green">🏆 Completed</span>}
                {canEditLiveAuction && auctionStatus !== 'LIVE' && auctionStatus !== 'COMPLETED' && (<button className="btn btn-gold btn-sm" onClick={() => handleStatusChange('LIVE')}>▶ Start</button>)}
                {canEditLiveAuction && auctionStatus === 'LIVE' && (<button className="btn btn-outline btn-sm" onClick={() => handleStatusChange('ACTIVE')}>⏸ Pause</button>)}
                {canEditLiveAuction && auctionStatus === 'LIVE' && queuedCount === 0 && (
                  <button className="btn btn-gold btn-sm !bg-[var(--green)] !border-[var(--green)] text-white min-h-[36px] sm:min-h-0" onClick={() => handleStatusChange('COMPLETED')} disabled={isSettlingPlayer} title="Every player is done: close the auction and see the results">Close Auction</button>
                )}
                {canEditLiveAuction && auctionStatus === 'LIVE' && selectedConfigId && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm min-h-[36px] inline-flex items-center justify-center gap-1.5"
                    onClick={handleUndoLastAuctionAction}
                    disabled={isUndoingAuctionAction}
                    title="Undo the latest bid, sale, or pass and restore team accounting"
                  >
                    <RotateCcw size={13} className={isUndoingAuctionAction ? 'animate-spin' : ''} />
                    {isUndoingAuctionAction ? 'Undoing…' : 'Undo last action'}
                  </button>
                )}
                {canEditLiveAuction && (auctionStatus === 'LIVE' || auctionStatus === 'ACTIVE') && (<button className="btn btn-outline btn-sm text-[var(--red)] border-[var(--red)] min-h-[36px] sm:min-h-0" onClick={() => { if (window.confirm("Are you sure you want to stop the auction? This cannot be undone.")) { handleStatusChange('COMPLETED'); } }}>⏹ Stop</button>)}
                {canEditLiveAuction && selectedConfigId && auctionStatus !== 'LIVE' && (<button className="btn btn-outline btn-sm text-[var(--red)] border-[var(--red)]" onClick={requestReset} disabled={isResettingAuction}>{isResettingAuction ? 'Resetting…' : '↺ Reset for testing'}</button>)}
                {canEditAuctionConfig && (
                  <button
                    className={`btn btn-sm inline-flex items-center gap-1.5 ${auctionStatus === 'ACTIVE' ? 'btn-gold' : 'btn-outline'} ${auctionStatus === 'LIVE' ? 'opacity-40 cursor-not-allowed' : ''}`}
                    disabled={auctionStatus === 'LIVE'}
                    title={auctionStatus === 'LIVE' ? 'Pause the auction to edit rules' : 'Edit auction rules'}
                    onClick={() => {
                      if (auctionStatus === 'ACTIVE' && selectedConfigId) {
                        const cfg = availableConfigs.find(c => c.id === selectedConfigId);
                        if (cfg) { setEditingAuctionConfig(cfg); setIsConfigModalOpen(true); }
                      } else {
                        nav('config');
                      }
                    }}
                  >
                    <Edit3 size={13} /> Edit Rules
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsLiveExpanded(v => !v)}
                  className="btn btn-outline btn-sm inline-flex items-center gap-1.5 ml-1"
                  title={isLiveExpanded ? "Exit full screen" : "Expand to full screen"}
                >
                  {isLiveExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  {isLiveExpanded ? "Exit Full Screen" : "Full Screen"}
                </button>
              </div>
            </div>

            {/* Configured Auction Rules Strip */}
            {selectedConfigId && configExistsForCommunity !== false && (
              <div className="mb-3 sm:mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-700">
                <span className="font-bold text-amber-800 flex items-center gap-1">
                  <Sliders size={12} /> Active Rules:
                </span>
                <span><strong>Purse/Team:</strong> ₹{budgetPerTeamConfig.toLocaleString('en-IN')}</span>
                <span><strong>Base:</strong> ₹{basePrice.toLocaleString('en-IN')}</span>
                <span><strong>Increment:</strong> +₹{bidIncrementDefault.toLocaleString('en-IN')} (≥ ₹{bidIncrementThreshold.toLocaleString('en-IN')} → +₹{bidIncrementAbove.toLocaleString('en-IN')})</span>
                <span><strong>Timer:</strong> {bidTimerSeconds}s</span>
                <span><strong>Squad Limit:</strong> {squadLimitConfig > 0 ? `${squadLimitConfig} each, then extras` : 'None'}</span>
                <span><strong>Teams:</strong> {teams.length}/{totalTeamsConfig}</span>
                <span><strong>Max Squad:</strong> {totalTeamsConfig > 0 && totalPlayersConfig > 0 ? Math.ceil(totalPlayersConfig / totalTeamsConfig) : 15}</span>
                <span><strong>RTM:</strong> {rtmEnabledConfig ? 'Enabled' : 'Disabled'}</span>
                <span><strong>Unsold:</strong> {unsoldRule === 'ROTATION_AUCTION' ? 'Rotation' : unsoldRule === 'RESERVE_POOL' ? 'Reserve Pool' : 'Re-Auction at Base'}</span>
              </div>
            )}

            {/* Stats Row */}
            {(() => {
              // Captains lead their teams and are not auctioned; only teams with a confirmed captain are
              // listed. The counts leave out both, so they match the teams and players on this page.
              const auctionablePlayers = players.filter(p => p.status !== 'WITHDRAWN' && p.role?.toLowerCase() !== 'captain' && p.category?.toLowerCase() !== 'captain');
              const totalPlayers = auctionStats?.totalPlayers ?? (auctionablePlayers.length || registrationCount);
              const soldCount = auctionStats?.soldPlayers ?? players.filter(p => p.status === 'SOLD').length;
              const totalSpent = teams.reduce((s, t) => s + (t.spent || 0), 0);
              const totalTeams = teams.length;
              const totalBudget = teams.reduce((s, t) => s + (t.budget || 0), 0);
              return (
                <div className="stat-grid">
                  <div className="stat-card"><div className="stat-val">{totalPlayers}</div><div className="stat-label">Confirmed Players</div><div className="stat-sub"><span className="text-[var(--green)]">{soldCount} sold</span></div></div>
                  <div className="stat-card"><div className="stat-val text-[var(--green)]">{soldCount}</div><div className="stat-label">Players Sold</div><div className="stat-sub"><span className="text-[var(--muted)]">₹{totalSpent.toLocaleString('en-IN')} spent</span></div></div>
                  <div className="stat-card"><div className="stat-val text-[var(--amber)]">{totalTeams}</div><div className="stat-label">Teams</div><div className="stat-sub"><span className="text-[var(--muted)]">₹{totalBudget.toLocaleString('en-IN')} budget</span></div></div>
                  {queuedCount > 0 && (
                    <div className="stat-card"><div className="stat-val text-[var(--blue)]">{queuedCount}</div><div className="stat-label">In Queue</div><div className="stat-sub"><span className="text-[var(--gold)]">Waiting</span></div></div>
                  )}
                </div>
              );
            })()}

            {/* Main Content */}
            {(!selectedConfigId || configExistsForCommunity === false) ? (
              <div className="auction-stage text-center py-10 sm:py-[60px] px-4 sm:px-6">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">⚙️</div>
                <div className="player-name-big mb-2">No Auction Configured</div>
                <div className="text-[12px] sm:text-[13px] text-[var(--muted)] max-w-[440px] mx-auto mb-5 sm:mb-6 leading-relaxed">No auction configuration has been created for your community's open registration events yet. Create one to define teams, player pools, and bidding rules.</div>
                {canEditAuctionConfig && (<button className="btn btn-gold py-3 sm:py-3.5 px-8 sm:px-10 text-sm sm:text-base min-h-[48px] sm:min-h-0" onClick={() => nav('config')}>⚙️ Create Auction Config</button>)}
              </div>
            ) : (auctionStatus === 'DRAFT' || auctionStatus === 'ACTIVE') && !livePlayer ? (
              <div className="auction-stage text-center py-10 sm:py-[60px] px-4 sm:px-6">
                {(() => {
                  const hasTeams = teams.length >= 2;
                  const playerCount = registrationCount || eventRegistrations.length || players.length;
                  const hasPlayers = playerCount > 0;
                  const isReady = hasTeams && hasPlayers;
                  return isReady ? (
                    <>
                      <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🏏</div>
                      <div className="player-name-big mb-2">Ready to Start?</div>
                      <div className="text-[12px] sm:text-[13px] text-[var(--muted)] max-w-[400px] mx-auto mb-5 sm:mb-6">{canEditLiveAuction ? "Everything looks good! Click below to begin the auction. Teams can bid by clicking their card." : "The auction has not started yet. Please wait for an administrator to begin."}</div>
                      {canEditLiveAuction ? (<button className="btn btn-gold py-3 sm:py-3.5 px-8 sm:px-10 text-sm sm:text-base min-h-[48px] sm:min-h-0" onClick={() => handleStatusChange('LIVE')}>🚀 Start Auction</button>) : (<div className="tag tag-gold py-2 px-4">Waiting for Admin</div>)}
                    </>
                  ) : (
                    <>
                      <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">⚙️</div>
                      <div className="player-name-big mb-2">Setup Incomplete</div>
                      <div className="text-[12px] sm:text-[13px] text-[var(--muted)] max-w-[420px] mx-auto mb-3 sm:mb-4">Complete the following before starting the auction:</div>
                      <div className="inline-flex flex-col gap-2.5 text-left mb-5 sm:mb-6">
                        <div className="flex items-center gap-2 text-[13px]"><span className={`text-[10px] ${hasTeams ? 'text-[var(--green)]' : 'text-[var(--red)]'}`}>{hasTeams ? '✅' : '❌'}</span><span className={hasTeams ? 'text-[var(--green)]' : 'text-slate-100'}>Teams — {teams.length} configured {!hasTeams && '(minimum 2 required)'}</span></div>
                        <div className="flex items-center gap-2 text-[13px]"><span className={`text-[10px] ${hasPlayers ? 'text-[var(--green)]' : 'text-[var(--red)]'}`}>{hasPlayers ? '✅' : '❌'}</span><span className={hasPlayers ? 'text-[var(--green)]' : 'text-slate-100'}>Player Pool — {playerCount} players {!hasPlayers && '(at least 1 required)'}</span></div>
                      </div>
                      {(canEditAuctionConfig || canEditTeams || canEditPlayerPool) && (
                        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-center">
                          {canEditAuctionConfig && (<button className="btn btn-gold py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-[15px] min-h-[48px] sm:min-h-0" onClick={() => nav('config')}>⚙️ Configure Auction</button>)}
                          {canEditTeams && !hasTeams && (<button className="btn btn-outline py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-[15px] min-h-[48px] sm:min-h-0" onClick={() => nav('teams')}>+ Add Teams</button>)}
                          {canEditPlayerPool && hasTeams && !hasPlayers && (<button className="btn btn-outline py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-[15px] min-h-[48px] sm:min-h-0" onClick={() => nav('players')}>+ Add Players</button>)}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : auctionStatus === 'COMPLETED' ? (
              <div className="auction-stage text-center py-10 sm:py-[60px] px-4 sm:px-6">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🏆</div>
                <div className="player-name-big mb-2">Auction Complete!</div>
                <div className="text-[12px] sm:text-[13px] text-[var(--muted)] mb-4">The auction has concluded. Check the Results tab for final rosters and highlights.</div>
                {/* Mini highlights preview */}
                {(() => {
                  const sold = players.filter(p => p.status === 'SOLD' && p.soldPrice).sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0));
                  if (sold.length === 0) return null;
                  const top = sold[0];
                  return (
                    <div style={{ display: 'inline-flex', gap: 14, marginBottom: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
                      <div style={{ padding: '10px 16px', borderRadius: 10, background: 'rgba(212,160,23,0.08)', border: '1px solid rgba(212,160,23,0.15)', textAlign: 'center' }}>
                        <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1 }}>Top Buy</div>
                        <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{(top as any).playerName || top.name}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--gold)' }}>₹{(top.soldPrice || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div style={{ padding: '10px 16px', borderRadius: 10, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.15)', textAlign: 'center' }}>
                        <div style={{ fontSize: 9, fontWeight: 700, color: '#22c55e', textTransform: 'uppercase', letterSpacing: 1 }}>Total Sold</div>
                        <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)', marginTop: 4 }}>{sold.length}</div>
                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>₹{sold.reduce((s, p) => s + (p.soldPrice || 0), 0).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  );
                })()}
                <div><button className="btn btn-gold min-h-[44px] sm:min-h-0" onClick={() => nav('results')}>View Full Results & Highlights ↗</button></div>
              </div>
            ) : auctionStatus === 'LIVE' && !livePlayer ? (
              <div className="auction-stage text-center py-10 sm:py-[60px] px-4 sm:px-6">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4">🏁</div>
                <div className="player-name-big mb-2">{queuedCount > 0 ? 'Ready for the Next Player' : 'Auction Queue Empty'}</div>
                <div className="text-[12px] sm:text-[13px] text-[var(--muted)] mb-5 sm:mb-6">{queuedCount > 0 ? 'Players are waiting in the queue. Pick one to continue the live auction.' : 'All players from the queue have been auctioned. Re-queue unsold players or close the auction.'}</div>
                {canEditLiveAuction && (
                  <div className="flex flex-wrap gap-3 justify-center">
                    <button className="btn btn-outline py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-base min-h-[48px] sm:min-h-0" onClick={handleUndoLastAuctionAction} disabled={isUndoingAuctionAction} title="Go back one step: undo the latest bid, sale or pass"><RotateCcw size={16} aria-hidden="true" className="mr-1.5" />Back</button>
                    {players.some(p => p.status === 'PASSED') && (
                      <button
                        className="btn btn-outline py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-base min-h-[48px] sm:min-h-0"
                        onClick={async () => {
                          try {
                            const res = await auctionService.requeueUnsold(configId);
                            toast.success(`Re-queued ${res.requeuedCount} unsold player(s)`);
                            auctionService.getPlayers(configId).then(p => { if (p.length) setPlayers(p); }).catch(() => {});
                            await fetchNextPlayer();
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to re-queue unsold players');
                          }
                        }}
                      >
                        🔄 Bring Unsold Players Back ({players.filter(p => p.status === 'PASSED').length})
                      </button>
                    )}
                    {players.some(p => p.status === 'QUEUED' || p.status === 'queue') && (
                      <button className="btn btn-gold py-3 sm:py-3.5 px-6 sm:px-8 text-sm sm:text-base min-h-[48px] sm:min-h-0" onClick={fetchNextPlayer}>Pick Next Player ({players.filter(p => p.status === 'QUEUED' || p.status === 'queue').length})</button>
                    )}
                    <button className="btn btn-gold btn-green py-3 sm:py-3.5 px-8 sm:px-10 text-sm sm:text-base min-h-[48px] sm:min-h-0 !bg-[var(--green)] !border-[var(--green)] text-white" onClick={() => handleStatusChange('COMPLETED')}>Close Auction</button>
                  </div>
                )}
              </div>
            ) : livePlayer ? (
              <div className="grid2 live-grid">
                <div>
                  <div className="auction-stage">
                    <div className="flex justify-between items-center mb-3 sm:mb-4">
                      <div className="flex items-center gap-2">
                        {!isPlaceholderCategory(livePlayer.category) && <span className="tag tag-gold">{livePlayer.category}</span>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const enabled = auctionAudio.toggleSound();
                            setSoundEnabled(enabled);
                            toast.info(enabled ? "🔊 Sound Effects Enabled" : "🔇 Sound Effects Muted");
                          }}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${
                            soundEnabled
                              ? "bg-indigo-500/20 text-indigo-400 border-indigo-500/30"
                              : "bg-slate-800 text-slate-500 border-slate-700"
                          }`}
                          title={soundEnabled ? "Mute Sound Effects" : "Enable Sound Effects"}
                        >
                          {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                        </button>
                        <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700">
                          <button
                            type="button"
                            onClick={() => setSpotlightViewMode("stats")}
                            className={`px-2 py-0.5 rounded text-xs font-bold transition cursor-pointer ${
                              spotlightViewMode === "stats"
                                ? "bg-indigo-600 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            Stats
                          </button>
                          <button
                            type="button"
                            onClick={() => setSpotlightViewMode("radar")}
                            className={`px-2 py-0.5 rounded text-xs font-bold transition cursor-pointer flex items-center gap-0.5 ${
                              spotlightViewMode === "radar"
                                ? "bg-indigo-600 text-white"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                            Radar
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="player-spotlight">
                      <div className="player-hero">
                      <div className="player-portrait">
                        <PlayerAvatar className="player-ring" portrait imageUrl={livePlayer.profilePicUrl || players.find(p => p.id === livePlayer.playerId)?.profilePicUrl} name={livePlayer.playerName}>{(livePlayer.playerName.match(/\b\w/g) || []).join('').substring(0, 2).toUpperCase()}</PlayerAvatar>
                        <div className="player-portrait__live" data-testid="on-the-block"><span className="player-portrait__dot" />On the block</div>
                        <div className="player-portrait__caption">
                          <div className="player-name-big">{livePlayer.playerName}</div>
                          {(livePlayer.playerRole || !isPlaceholderCategory(livePlayer.category)) && (
                            <div className="player-role">{livePlayer.playerRole || livePlayer.category}</div>
                          )}
                          {livePlayer.flatNumber && (
                            <div className="player-flat" data-testid="player-flat">🏠 {livePlayer.flatNumber}</div>
                          )}
                        </div>
                      </div>
                        <div className="player-side">
                          <div className="bid-box">
                            <div className="bid-box__main">
                              <div className="bid-lbl">{livePlayer.currentBid > 0 ? 'Current bid' : 'Base price'}</div>
                              <div className="bid-amount" style={{ '--chars': bidAmountText.length } as React.CSSProperties}>{bidAmountText}</div>
                              <div className="bid-team">{livePlayer.currentBidTeamName || 'No bids yet — click a team to open at base price'}</div>
                            </div>
                            <div className="bid-box__foot">
                              {bidTimeLeft !== null && (
                                <div className={`bid-timer ${bidTimeLeft <= 5 ? 'bid-timer--urgent' : bidTimeLeft <= 10 ? 'bid-timer--warn' : ''}`} title="Time left to bid">
                                  <Timer size={16} aria-hidden="true" />
                                  <div className="bid-timer__secs">{bidTimeLeft}s</div>
                                </div>
                              )}
                              <div className="bid-next">
                                <div className="bid-next__lbl">Next bid</div>
                                <div className="bid-next__row">
                                  <div className="bid-next__amt">₹{livePlayer.nextBid.toLocaleString('en-IN')}</div>
                                  <div className="bid-next__inc">+₹{livePlayer.nextIncrement.toLocaleString('en-IN')}</div>
                                </div>
                              </div>
                              {bidTimeLeft === 0 && (
                                <div className="bid-expired" role="status">{biddingTeamId ? 'Time is up. Click SOLD!' : 'Time is up. Click PASS'}</div>
                              )}
                            </div>
                          </div>
                        {isAuctionAdmin ? (
                        <div className="bid-controls">
                          <div className="bid-actions">
                            <button className="bid-sold" onClick={handleSoldPlayer} disabled={!biddingTeamId || isSettlingPlayer}>SOLD!</button>
                            <button className="bid-pass" onClick={handlePassPlayer} disabled={isSettlingPlayer}>PASS</button>
                            <button className="bid-ghost" onClick={handlePassPlayer} disabled={isSettlingPlayer || queuedCount === 0} title={queuedCount === 0 ? 'No more players in the queue' : 'Skip to the next player'}>NEXT ↻</button>
                          </div>
                          <div className="bid-actions-secondary">
                            <button className="bid-ghost" onClick={handleUndoLastAuctionAction} disabled={isSettlingPlayer || isUndoingAuctionAction} title="Go back one step: undo the latest bid, sale or pass"><RotateCcw size={15} aria-hidden="true" />Back</button>
                            <button className="bid-ghost" onClick={openAssign} disabled={isSettlingPlayer} title="Give this player to a team at an amount you enter, without bidding"><UserPlus size={15} aria-hidden="true" />Assign to team</button>
                          </div>
                        </div>
                        ) : (
                          <div className="mt-2"><span className="tag tag-blue py-2 px-5 tracking-wider">VIEW ONLY MODE</span></div>
                        )}
                        </div>
                      </div>
                      {spotlightViewMode === "radar" ? (
                        <div className="my-2 py-1 flex justify-center bg-slate-950/40 rounded-xl border border-indigo-500/10">
                          <PlayerSkillRadarChart
                            role={livePlayer.playerRole || livePlayer.category}
                            category={livePlayer.category}
                            customStats={(() => {
                              const ch = cricHeroesProfiles[livePlayer.playerId];
                              if (ch) {
                                return {
                                  runs: ch.batting?.runs,
                                  wickets: ch.bowling?.wickets,
                                  strikeRate: ch.batting?.strikeRate,
                                  economy: ch.bowling?.economy,
                                };
                              }
                              try { return livePlayer.statsJson ? JSON.parse(livePlayer.statsJson) : {}; } catch { return {}; }
                            })()}
                            size={185}
                            primaryColor="#f59e0b"
                          />
                        </div>
                      ) : (
                        /* ── CricHeroes-aware stats + scope badge + verified + profile link ── */
                        (() => {
                          const chProfile = cricHeroesProfiles[livePlayer.playerId];
                          if (chProfile) {
                            return (
                              <>
                                {/* Scope badge + verified timestamp + profile link */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, margin: '6px 0 8px', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: 'rgba(34,197,94,0.12)', color: '#22c55e', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                                    Stats Scope: CricHeroes Career
                                  </span>
                                  {chProfile.verifiedAt && (
                                    <span style={{ fontSize: 9, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                                      <CheckCircle size={10} style={{ color: '#22c55e' }} />
                                      Verified {new Date(chProfile.verifiedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </span>
                                  )}
                                  {chProfile.shareUrl && (
                                    <a href={sanitizeHref(chProfile.shareUrl)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 9, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                                      <ExternalLink size={10} /> CricHeroes Profile
                                    </a>
                                  )}
                                </div>
                                {/* Structured Batting Stats */}
                                <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, textAlign: 'left', paddingLeft: 4 }}>Batting</div>
                                <div className="stats-row" style={{ marginBottom: 6 }}>
                                  <div className="pstat"><div className="pstat-val">{chProfile.batting?.innings ?? '-'}</div><div className="pstat-lbl">Inn</div></div>
                                  <div className="pstat"><div className="pstat-val" style={{ color: 'var(--gold)' }}>{chProfile.batting?.runs ?? '-'}</div><div className="pstat-lbl">Runs</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.batting?.average != null ? chProfile.batting.average.toFixed(1) : '-'}</div><div className="pstat-lbl">Avg</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.batting?.strikeRate != null ? chProfile.batting.strikeRate.toFixed(1) : '-'}</div><div className="pstat-lbl">SR</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.batting?.highestScore ?? '-'}</div><div className="pstat-lbl">HS</div></div>
                                </div>
                                {/* Structured Bowling Stats */}
                                <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4, textAlign: 'left', paddingLeft: 4 }}>Bowling</div>
                                <div className="stats-row" style={{ marginBottom: 4 }}>
                                  <div className="pstat"><div className="pstat-val">{chProfile.bowling?.wickets ?? '-'}</div><div className="pstat-lbl">Wkts</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.bowling?.economy != null ? chProfile.bowling.economy.toFixed(1) : '-'}</div><div className="pstat-lbl">Econ</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.bowling?.average != null ? chProfile.bowling.average.toFixed(1) : '-'}</div><div className="pstat-lbl">Avg</div></div>
                                  <div className="pstat"><div className="pstat-val">{chProfile.bowling?.bestFigures ?? '-'}</div><div className="pstat-lbl">Best</div></div>
                                </div>
                              </>
                            );
                          }
                          // Fallback: generic statsJson display
                          let stats: any = {};
                          try { stats = livePlayer.statsJson ? JSON.parse(livePlayer.statsJson) : {}; } catch { }
                          if (Object.keys(stats).length === 0) return null;
                          return (
                            <div className="stats-row">
                              {Object.entries(stats).slice(0, 3).map(([key, val]) => (
                                <div className="pstat" key={key}><div className="pstat-val">{String(val) || '-'}</div><div className="pstat-lbl">{key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</div></div>
                              ))}
                            </div>
                          );
                        })()
                      )}
                      {/* CricHeroes Profile Card (link/unlink + expandable details): cricket only */}
                      {sport.includes('cricket') && (
                        <SportsCricHeroesProfileCard
                          playerId={livePlayer.playerId}
                          playerName={livePlayer.playerName}
                          canEdit={isAuctionAdmin}
                          onProfileLinked={(profile) => {
                            setCricHeroesProfiles(prev => ({ ...prev, [livePlayer.playerId]: profile }));
                          }}
                          onProfileUnlinked={() => {
                            setCricHeroesProfiles(prev => {
                              const next = { ...prev };
                              delete next[livePlayer.playerId];
                              return next;
                            });
                          }}
                        />
                      )}
                    </div>
                  </div>
                  <div className="card mt-3 sm:mt-3.5">
                    <div className="sec-title">Bid History — {livePlayer.playerName}</div>
                    <div className="bid-history">
                      {liveBidHistory.map((b, i) => (
                        <div className="bid-entry" key={i}>
                          <span className="text-[var(--muted)]">{b.team} <span className="text-[10px]">{b.time}</span></span>
                          <span className={i === 0 ? 'text-[var(--gold)]' : 'text-[var(--text)]'}>₹{b.amount.toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                    {Object.keys(cricHeroesProfiles).length >= 2 && (
                      <button
                        className="btn btn-outline btn-sm mt-3 w-full"
                        style={{ fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                        onClick={() => setShowComparison(true)}
                      >
                        <span style={{ fontSize: 14 }}>⚔️</span> Compare Players
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <div className="mb-3"><div className="sec-title !m-0">🏆 Click a team to place their bid</div></div>
                  {squadLimitConfig > 0 && (
                    <div className="mb-3 px-3 py-2 rounded-lg bg-violet-50 border border-violet-200 text-[11px] text-violet-900" data-testid="squad-limit-banner">
                      {teamsBelowSquadLimit > 0
                        ? <>Squad limit <strong>{squadLimitConfig}</strong>: {teams.length - teamsBelowSquadLimit} of {teams.length} teams are full. Extra players are auctioned once every team has {squadLimitConfig}.</>
                        : <>All teams have {squadLimitConfig} players. <strong>Extra players are open</strong> to every team.</>}
                    </div>
                  )}
                  <div className="team-bid-grid grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(() => {
                      const maxSquadSize = totalTeamsConfig > 0 && totalPlayersConfig > 0 ? Math.ceil(totalPlayersConfig / totalTeamsConfig) : 15;
                      return teams.map(team => {
                      const remaining = team.availableBudget ?? Math.max(0, (team.remainingBudget ?? (team.budget - team.spent)) - (team.reservedBudget ?? 0));
                      const reserved = team.reservedBudget ?? 0;
                      const currentSquad = (team as any).playerCount ?? team.players?.length ?? 0;
                      const isSquadFull = currentSquad >= maxSquadSize;
                      const isBidding = team.id === biddingTeamId;
                      const waitsForOthers = mustWaitForSquadLimit(team);
                      const canBid = !isBidding && !isSquadFull && !waitsForOthers && remaining >= livePlayer.nextBid;
                      const pct = Math.round((remaining / (team.budget || 1)) * 100) || 0;
                      return (
                        <div key={team.id} className={`team-bid-card ${isBidding ? 'highest' : ''} ${(!canBid || !isAuctionAdmin) ? 'disabled' : ''} ${(isAuctionAdmin && canBid) ? 'cursor-pointer' : 'cursor-not-allowed'}`} onClick={() => isAuctionAdmin && canBid && handleTeamBid(team)}>
                          <div className="flex justify-between items-center mb-2">
                            <div className={`team-name flex items-center gap-1.5 ${isBidding ? 'text-[var(--green)]' : 'text-[var(--text)]'}`}>
                              <div className="team-emoji">{team.emoji}</div>
                              <div className="team-label">{team.name}</div>
                              {rtmEnabledConfig && (
                                <div className="team-rtm" title="Right to Match Cards Remaining">
                                  ⚡ {team.rtmCardsRemaining ?? 2} RTM
                                </div>
                              )}
                            </div>
                            {isBidding && <div className="team-tag tag tag-green">Highest ({currentSquad}/{maxSquadSize})</div>}
                            {!isBidding && <div className="team-count">{currentSquad}/{maxSquadSize}</div>}
                          </div>
                          <div className="team-budget">
                            Available: <div className="team-avail">₹{remaining.toLocaleString('en-IN')}</div>
                            {reserved > 0 && (
                              <div className="team-reserved">(Reserved ₹{reserved.toLocaleString('en-IN')})</div>
                            )}
                          </div>
                          <div className="prog-bar my-1.5"><div className="prog-fill" style={{ width: `${pct}%`, background: isBidding ? 'var(--green)' : team.color || 'var(--amber)' }}></div></div>
                          <div className="flex justify-between items-center mt-1.5 gap-1">
                            <div className="team-players">Spent: ₹{team.spent.toLocaleString('en-IN')}</div>
                            <div className="flex items-center gap-1">
                              {rtmEnabledConfig && !isBidding && (team.rtmCardsRemaining ?? 2) > 0 && livePlayer && biddingTeamId && isAuctionAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const highestTeam = teams.find(t => t.id === biddingTeamId);
                                    setRtmModalData({
                                      playerId: livePlayer.playerId,
                                      playerName: livePlayer.playerName,
                                      playerRole: livePlayer.playerRole || livePlayer.category,
                                      category: livePlayer.category,
                                      bidAmount: livePlayer.currentBid,
                                      highestBidderTeam: {
                                        id: highestTeam?.id || biddingTeamId,
                                        name: highestTeam?.name || highestTeam?.teamName || 'Winning Bidder',
                                        emoji: highestTeam?.emoji,
                                        color: highestTeam?.colorHex || highestTeam?.color,
                                      },
                                      rtmEligibleTeam: {
                                        id: team.id,
                                        name: team.name || team.teamName,
                                        emoji: team.emoji,
                                        color: team.colorHex || team.color,
                                        budget: team.budget,
                                        spent: team.spent,
                                        remainingBudget: remaining,
                                        rtmCardsLeft: team.rtmCardsRemaining ?? 2,
                                      },
                                    });
                                  }}
                                  className="px-1.5 py-0.5 rounded text-xs font-black bg-amber-500 text-slate-950 hover:bg-amber-400 transition cursor-pointer"
                                  title="Trigger Right to Match (RTM) Inquiry"
                                >
                                  ⚡ RTM
                                </button>
                              )}
                              {isBidding ? (
                                <div className="team-tag tag tag-green">Holding Bid</div>
                              ) : isSquadFull ? (
                                <div className="team-tag tag tag-red">Squad Full</div>
                              ) : waitsForOthers ? (
                                <div className="team-tag tag tag-amber" title={`Every team needs ${squadLimitConfig} players before extras are auctioned`}>⏳ Waiting for other teams</div>
                              ) : canBid ? (
                                <div className="team-tag tag tag-gold">BID ₹{livePlayer.nextBid.toLocaleString('en-IN')}</div>
                              ) : (
                                <div className="team-tag tag tag-red">No Budget</div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    });
                    })()}
                  </div>

                  {/* ── Live squads: players bought so far, with role counts for cricket ── */}
                  <div className="card mt-3 sm:mt-3.5 squads-card">
                    <div className="squads-title">
                      <Users size={22} aria-hidden="true" />
                      <div>{sport.includes('cricket') ? 'Squad Role Quotas' : 'Team Squads'}</div>
                      <button type="button" className="squads-expand" onClick={() => setShowSquadsModal(true)} title="Open the squads with each team's spent and remaining budget" aria-label="Expand team squads">
                        <Maximize2 size={16} aria-hidden="true" />
                        <div>Expand</div>
                      </button>
                    </div>
                    <div className="squads-list">
                      {teams.map(team => renderTeamSquad(team, false))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
            <section className="card mt-4" aria-label="Recent auction actions">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <div className="sec-title">Auction Action History</div>
                  <div className="text-xs text-[var(--muted)]">Latest 50 recorded bids, results, and organizer actions</div>
                </div>
                <button className="btn btn-outline py-2 px-3 text-xs min-h-[40px]" onClick={() => auctionService.getActionHistory(configId).then(setAuctionHistory).catch(() => toast.error('Could not refresh auction history'))}>Refresh</button>
              </div>
              {auctionHistory.length === 0 ? (
                <div className="text-sm text-[var(--muted)] py-3">No auction actions recorded yet.</div>
              ) : (
                <ol className="divide-y divide-[var(--border)] max-h-80 overflow-y-auto">
                  {auctionHistory.map(item => (
                    <li key={item.id} className="py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                      <span className="min-w-0"><strong>{item.action.replaceAll('_', ' ')}</strong>{item.playerName ? ` · ${item.playerName}` : ''}{item.teamName ? ` · ${item.teamName}` : ''}{item.amount != null ? ` · ₹${item.amount.toLocaleString('en-IN')}` : ''}</span>
                      <time className="text-xs text-[var(--muted)]" dateTime={item.loggedAt}>{new Date(item.loggedAt).toLocaleString()}</time>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
            </div>
          </div>
        )}

        {/* TEAMS */}
        {activeTab === 'teams' && (() => {
          const eventTournaments = Array.from(new Set(
            auctionEvents
              .map(ev => (ev.tournament?.name || (ev as any).tournamentName || '').trim())
              .filter(Boolean)
          ));
          const tournamentOptions = eventTournaments.length > 0
            ? eventTournaments
            : Array.from(new Set(availableConfigs.map(c => (c.seasonName || '').trim()).filter(Boolean)));

          const filteredTeamEvents = teamsTournamentFilter
            ? auctionEventMap.filter(ev => {
                const fullEv = auctionEvents.find(ae => ae.id === ev.id);
                const tName = (fullEv?.tournament?.name || (fullEv as any)?.tournamentName || '').trim();
                if (tName) return tName === teamsTournamentFilter;
                return availableConfigs.some(c => c.eventId === ev.id && (c.seasonName || '').trim() === teamsTournamentFilter);
              })
            : auctionEventMap;

          const eventCategoryNames = Array.from(new Set(
            auctionEvents.map(ev => (ev.categoryName || '').trim()).filter(Boolean)
          ));
          const playerCategories = Array.from(new Set([
            ...categories,
            ...teams.flatMap(t => (t.players || []).map(pl => (pl.category || '').trim()).filter(Boolean)),
          ]));
          const categoryOptions = Array.from(new Set([...playerCategories, ...eventCategoryNames]));

          return (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Teams Dashboard</div><div className="page-sub">{teams.length} / {totalTeamsConfig} teams configured · Configured purse: ₹{budgetPerTeamConfig.toLocaleString('en-IN')} / team</div></div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                {canEditTeams && (
                  <button className="btn btn-gold min-h-[44px] sm:min-h-0" onClick={() => setShowAddTeam(!showAddTeam)}>
                    {showAddTeam ? '✕ Cancel' : '+ Create Team'}
                  </button>
                )}
                <button className="btn btn-outline min-h-[44px] sm:min-h-0" onClick={() => handleExportPoster('image')} disabled={isExportingResults}>Export Image ↗</button>
                <button className="btn btn-outline min-h-[44px] sm:min-h-0" onClick={() => handleExportPoster('pdf')} disabled={isExportingResults}>Export PDF ↗</button>
                <button className="btn btn-outline min-h-[44px] sm:min-h-0" onClick={handleExportTeams}>Export CSV ↗</button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] sm:text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Tournament</span>
                <select
                  aria-label="Tournament"
                  className="fselect w-full py-1.5 px-3 text-xs"
                  value={teamsTournamentFilter}
                  onChange={e => {
                    const val = e.target.value;
                    setTeamsTournamentFilter(val);
                    setTeamsCategoryFilter("ALL");
                    if (val) {
                      const matchingEv = auctionEvents.find(ev => (ev.tournament?.name || (ev as any).tournamentName || '').trim() === val);
                      if (matchingEv) {
                        setSelectedEventId(matchingEv.id);
                        const cfg = availableConfigs.find(c => c.eventId === matchingEv.id);
                        if (cfg) setSelectedConfigId(cfg.id);
                      } else {
                        const cfg = availableConfigs.find(c => (c.seasonName || '').trim() === val);
                        if (cfg) {
                          setSelectedConfigId(cfg.id);
                          if (cfg.eventId) setSelectedEventId(cfg.eventId);
                        }
                      }
                    }
                  }}
                >
                  <option value="">All Tournaments</option>
                  {tournamentOptions.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] sm:text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Category</span>
                <select
                  aria-label="Category"
                  className="fselect w-full py-1.5 px-3 text-xs"
                  value={teamsCategoryFilter}
                  onChange={e => {
                    const val = e.target.value;
                    setTeamsCategoryFilter(val);
                    if (val !== 'ALL' && !playerCategories.some(c => c.toLowerCase() === val.toLowerCase())) {
                      const matchingEv = auctionEvents.find(ev => (ev.categoryName || '').trim().toLowerCase() === val.toLowerCase());
                      if (matchingEv) {
                        setSelectedEventId(matchingEv.id);
                        const cfg = availableConfigs.find(c => c.eventId === matchingEv.id);
                        if (cfg) setSelectedConfigId(cfg.id);
                      }
                    }
                  }}
                >
                  <option value="ALL">All Categories</option>
                  {categoryOptions.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] sm:text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Sports Event</span>
                <select
                  aria-label="Sports Event"
                  className="fselect w-full py-1.5 px-3 text-xs"
                  value={selectedEventId || ''}
                  onChange={e => {
                    const eid = e.target.value ? Number(e.target.value) : null;
                    setSelectedEventId(eid);
                    setTeamsCategoryFilter("ALL");
                    if (eid) {
                      const firstConfig = availableConfigs.find(c => c.eventId === eid);
                      if (firstConfig) setSelectedConfigId(firstConfig.id);
                    }
                  }}
                >
                  <option value="">All Events</option>
                  {filteredTeamEvents.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {showAddTeam && (
              <div className="card card-gold mb-4 sm:mb-6 p-4 sm:p-6 space-y-4">
                <div className="sec-title">Create New Team</div>
                <div className="max-w-md">
                  <TeamImageUploader
                    imageUrl={newTeamLogoUrl}
                    colorHex={newTeamColorHex}
                    teamName={newTeamName}
                    communityId={communityUsers[0]?.communityId}
                    onChange={(meta) => {
                      setNewTeamLogoUrl(meta.imageUrl);
                      if (meta.colorHex) setNewTeamColorHex(meta.colorHex);
                    }}
                  />
                </div>
                <div className="create-team-grid grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 sm:gap-4 items-end">
                  <div className="fgrp">
                    <div className="flabel">Team Name</div>
                    <input className="finput" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder="e.g. Royal Challengers" />
                  </div>
                  <div className="fgrp">
                    <div className="flabel">Captain / Owner</div>
                    <select className="fselect" value={selectedOwnerId || ''} onChange={e => setSelectedOwnerId(Number(e.target.value))}>
                      <option value="">Select Captain...</option>
                      {communityUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="fgrp">
                    <div className="flabel">Auction Budget (₹) <span className="text-[10px] font-normal text-[var(--muted)]">(Config: ₹{budgetPerTeamConfig.toLocaleString('en-IN')})</span></div>
                    <input className="finput" type="number" value={newTeamBudget} onChange={e => setNewTeamBudget(Number(e.target.value))} />
                  </div>
                  <button className="btn btn-gold h-[42px] min-h-[44px] sm:min-h-[42px] w-full sm:w-auto" onClick={handleCreateTeam} disabled={isCreatingTeam}>
                    {isCreatingTeam ? 'Creating...' : 'Confirm Team'}
                  </button>
                </div>
              </div>
            )}

            <div className="grid4 mb-4 sm:mb-5">
              <div className="stat-card"><div className="stat-val">{teams.length}</div><div className="stat-label">Total Teams</div></div>
              <div className="stat-card"><div className="stat-val text-[var(--gold)]">₹{(teams.reduce((acc, t) => acc + (t.budget || 0), 0) / 100000).toFixed(1)}L</div><div className="stat-label">Total Budget</div></div>
              <div className="stat-card"><div className="stat-val text-[var(--green)]">{teams.reduce((acc, t) => acc + (t.players?.length || 0), 0)}</div><div className="stat-label">Players Assigned</div></div>
              <div className="stat-card"><div className="stat-val text-[var(--amber)]">₹{(teams.reduce((acc, t) => acc + (t.spent || 0), 0) / 100000).toFixed(1)}L</div><div className="stat-label">Total Spent</div></div>
            </div>

            <div className="grid2">
              <div className="grid grid-cols-1 gap-3 sm:gap-4">
                {teams.length > 0 ? teams.map((team, idx) => {
                  const budget = team.budget || 0;
                  const spent = team.spent || 0;
                  const rem = team.availableBudget ?? Math.max(0, (team.remainingBudget ?? (budget - spent)) - (team.reservedBudget ?? 0));
                  const pct = budget > 0 ? Math.round((rem / budget) * 100) : 0;
                  return (
                    <div key={team.id} className="card !mb-0 bg-white rounded-[14px]" style={{ borderLeft: `4px solid ${team.color || 'var(--gold)'}` }}>
                      <div className="flex justify-between items-center mb-2.5 sm:mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center font-bold text-white shadow-xs shrink-0"
                            style={{ background: team.color || 'var(--gold)' }}
                          >
                            {(team as any).logoUrl ? (
                              <img src={(team as any).logoUrl} alt={team.name} className="w-full h-full object-cover" />
                            ) : (
                              (team as any).emoji || (team.name || 'T')[0].toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-extrabold text-[15px] sm:text-base text-slate-900 truncate">{team.name}</div>
                            <div className="text-xs text-[var(--muted)] mt-0.5 font-medium truncate">Captain: {team.ownerName || 'Not Assigned'}</div>
                          </div>
                        </div>
                        <div className="tag tag-gold h-fit shrink-0">Team #{idx + 1}</div>
                      </div>
                      <div className="flex flex-wrap gap-3 sm:gap-5 mb-2.5">
                        <div><div className="font-extrabold text-base sm:text-lg text-slate-900">₹{(rem || 0).toLocaleString('en-IN')}</div><div className="text-xs text-[var(--muted)] uppercase font-bold">Remaining</div></div>
                        <div><div className="font-extrabold text-base sm:text-lg text-amber-600">₹{(spent || 0).toLocaleString('en-IN')}</div><div className="text-xs text-[var(--muted)] uppercase font-bold">Spent</div></div>
                        <div className="ml-auto text-right"><div className="font-extrabold text-base sm:text-lg text-emerald-600">{team.players?.length || 0}</div><div className="text-xs text-[var(--muted)] uppercase font-bold">Squad</div></div>
                      </div>
                      <div className="prog-bar mb-3"><div className="prog-fill" style={{ width: `${pct}%`, background: team.color || 'var(--gold)' }}></div></div>
                      {canExportContacts && (
                        <AuctionTeamExport teamId={team.id} teamName={team.teamName || team.name || 'Team'} color={team.colorHex || team.color} seasonName={seasonName} />
                      )}

                      {(() => {
                        const isPlayerCatFilter = teamsCategoryFilter !== 'ALL' && playerCategories.some(c => c.toLowerCase() === teamsCategoryFilter.toLowerCase());
                        const visiblePlayers = isPlayerCatFilter
                          ? (team.players || []).filter(pl => (pl.category || '').trim().toLowerCase() === teamsCategoryFilter.toLowerCase())
                          : (team.players || []);
                        return visiblePlayers.length > 0 ? (
                          <div className="mt-3 pt-3 border-t border-slate-100">
                            <div className="text-xs font-bold text-[var(--muted)] uppercase mb-2 tracking-wide">Purchased Squad ({visiblePlayers.length})</div>
                            <div className="flex flex-wrap gap-1.5">
                              {visiblePlayers.map((pl, pIdx) => (
                                <div key={pIdx} className="flex items-center gap-1.5 bg-slate-50 py-1 px-2 rounded-lg border border-slate-200 text-xs">
                                  <span className="text-slate-900 font-semibold">{pl.name}</span>
                                  {(pl as any).id && cricHeroesProfiles[(pl as any).id] && <CheckCircle size={10} style={{ color: '#22c55e', flexShrink: 0 }} />}
                                  {pl.category && <span className="text-[10px] text-[var(--muted)] bg-slate-200 py-px px-1.5 rounded font-semibold">{pl.category}</span>}
                                  <span className="text-emerald-600 font-bold text-[10px]">₹{(pl.soldPrice || 0).toLocaleString('en-IN')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-[var(--muted)] italic text-center">
                            {isPlayerCatFilter && (team.players?.length || 0) > 0
                              ? `No players in ${teamsCategoryFilter} category`
                              : 'No players purchased yet'}
                          </div>
                        );
                      })()}
                    </div>
                  );
                }) : (
                  <div className="text-center py-10 sm:py-[60px] px-5 text-[var(--muted)] bg-white/[0.02] rounded-xl border border-dashed border-[#333]">
                    <div className="text-4xl mb-3 sm:mb-4">🛡️</div>
                    <div className="text-base sm:text-lg font-medium text-[var(--text)]">No Teams Found</div>
                    <div className="text-[12px] sm:text-[13px] mt-2">Start by creating your first team for the auction.</div>
                  </div>
                )}
              </div>
              {/* Captain management */}
              <div>
                {canEditTeams && selectedConfigId ? (
                  <AuctionCaptainManager
                    key={selectedConfigId}
                    configId={selectedConfigId}
                    auctionStatus={auctionStatus}
                    users={communityUsers}
                    refreshKey={teams.map(t => t.id).join(',')}
                    onAddCaptain={() => { setShowAddTeam(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    onChanged={() => { void reloadTeamsAndPlayers(); }}
                  />
                ) : (
                  <div className="card">
                    <div className="sec-title" style={{ color: 'var(--green)' }}>✅ Captains</div>
                    <div style={{ display: 'grid', gap: 8 }}>
                      {teams.map(team => (
                        <div key={team.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                          <span style={{ fontWeight: 600 }}>{team.ownerName}</span>
                          <span style={{ color: 'var(--muted)' }}>{team.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Team Balance Analytics (CricHeroes) */}
              {selectedConfigId && Object.keys(cricHeroesProfiles).length > 0 && (
                <div className="card mt-3">
                  <div className="sec-title">📊 Team Balance Analytics</div>
                  <SportsTeamBalanceRadar configId={selectedConfigId} teams={teams} />
                </div>
              )}
            </div>
          </div>
          );
        })()}

        {activeTab === 'players' && (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Player Pool</div><div className="page-sub">{eventRegistrations.length} Confirmed Participants from Registration</div></div>
              <div className="flex flex-wrap gap-2 items-center">
                 <span className="text-[10px] sm:text-[13px] text-[var(--muted)]">Pool for Event ID: {selectedEventId || 'None'}</span>
                 {canEditPlayerPool && selectedConfigId && sport.includes('cricket') && (
                   <div className="flex items-center gap-1.5">
                     <select
                       aria-label="Bulk Link Format Scope"
                       className="fselect py-1 px-2 text-xs"
                       value={bulkCricHeroesScope}
                       onChange={e => setBulkCricHeroesScope(e.target.value as FormatScope)}
                     >
                       <option value="OVERALL">Overall</option>
                       <option value="TENNIS">Tennis Ball</option>
                       <option value="LEATHER">Leather Ball</option>
                     </select>
                     <button
                       type="button"
                       className="btn btn-outline btn-sm flex items-center gap-1.5"
                       disabled={bulkLinkingCricHeroes || players.length === 0}
                       onClick={async () => {
                         if (!selectedConfigId) return;
                         setBulkLinkingCricHeroes(true);
                         try {
                           const res = await sportsCricHeroesService.bulkLink(selectedConfigId, bulkCricHeroesScope);
                           toast.success(`Linked ${res.linked} player(s)${res.failed ? ` (${res.failed} unmatched)` : ''}`);
                           const refreshed = await sportsCricHeroesService.getLinkedProfiles(selectedConfigId);
                           setCricHeroesProfiles(refreshed);
                         } catch (err: any) {
                           toast.error(err?.message || 'Bulk link failed');
                         } finally {
                           setBulkLinkingCricHeroes(false);
                         }
                       }}
                     >
                       {bulkLinkingCricHeroes ? 'Linking...' : '🏏 Bulk Link CricHeroes'}
                     </button>
                   </div>
                 )}
                 {canEditPlayerPool && selectedConfigId && (
                   <label className="btn btn-outline btn-sm cursor-pointer flex items-center gap-1.5">
                     <Download size={14} style={{ transform: 'rotate(180deg)' }} /> Upload CSV
                     <input type="file" accept=".csv" style={{ display: 'none' }} onChange={async (e) => {
                       const file = e.target.files?.[0];
                       if (!file || !selectedConfigId) return;
                       try {
                         await auctionService.uploadPlayers(selectedConfigId, file);
                         toast.success(`Players uploaded from ${file.name}`);
                         const refreshed = await auctionService.getPlayers(selectedConfigId);
                         if (refreshed.length) setPlayers(refreshed);
                       } catch (err: any) {
                         toast.error(err?.message || 'Upload failed');
                       }
                       e.target.value = '';
                     }} />
                   </label>
                 )}
              </div>
            </div>

            {/* Player Pool Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10, marginBottom: 16 }}>
              {[
                { label: 'Registered', value: eventRegistrations.length, color: 'var(--gold)' },
                { label: 'In Pool', value: players.length, color: 'var(--blue)' },
                { label: 'Sold', value: players.filter(p => p.status === 'SOLD').length, color: 'var(--green)' },
                { label: 'Queued', value: players.filter(p => p.status === 'QUEUED' || p.status === 'queue').length, color: 'var(--amber)' },
                { label: 'Unsold', value: players.filter(p => p.status === 'PASSED').length, color: 'var(--red)' },
              ].map(s => (
                <div key={s.label} className="card" style={{ textAlign: 'center', padding: '12px 8px' }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div className="grid2">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="relative flex-1">
                    <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                    <input className="finput" placeholder="Search registered players..." value={playerSearchQuery} onChange={e => setPlayerSearchQuery(e.target.value)} style={{ paddingLeft: 32, fontSize: 12 }} />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {(() => {
                    const filtered = eventRegistrations.filter(p =>
                      !playerSearchQuery || p.name?.toLowerCase().includes(playerSearchQuery.toLowerCase()) || p.role?.toLowerCase().includes(playerSearchQuery.toLowerCase())
                    );
                    return filtered.length > 0 ? filtered.map(p => (
                      <div key={p.id} className="player-row bg-[rgba(212,160,23,0.05)] border border-[rgba(212,160,23,0.1)] min-h-[48px] sm:min-h-0">
                        <PlayerAvatar className="player-avatar av-bat !bg-[var(--gold)] !text-black overflow-hidden" imageUrl={p.profilePicUrl || players.find(pl => (pl.name || '').toLowerCase() === (p.name || '').toLowerCase())?.profilePicUrl} name={p.name}>{p.name[0].toUpperCase()}</PlayerAvatar>
                        <div className="flex-1">
                          <div className="text-[12px] sm:text-[13px] font-semibold text-[var(--text)]">{p.name}</div>
                          <div className="text-xs text-[var(--muted)]">Role: {p.role}</div>
                        </div>
                        <div className="text-right">
                          <span className="tag tag-green">Confirmed</span>
                        </div>
                      </div>
                    )) : (
                      <div className="text-center p-8 sm:p-10 text-[var(--muted)] bg-white/[0.02] rounded-lg">
                        <div className="text-3xl mb-3">📋</div>
                        <div>{playerSearchQuery ? 'No players match your search.' : 'No confirmed players found for this event.'}</div>
                        <div className="text-xs mt-1">Players appear here after their registration is confirmed.</div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="sec-title" style={{ margin: 0 }}>Auction Player Pool ({players.length})</div>
                  <div className="flex flex-wrap gap-1">
                    {['ALL', 'QUEUED', 'SELLING', 'SOLD', 'PASSED', 'WITHDRAWN'].map(s => (
                      <button key={s} className={`tag ${playerStatusFilter === s ? 'tag-gold' : ''}`} style={{ cursor: 'pointer', fontSize: 9 }} onClick={() => setPlayerStatusFilter(s)}>{s}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                  {(() => {
                    const filtered = players.filter(p =>
                      (playerStatusFilter === 'ALL' || p.status === playerStatusFilter || (playerStatusFilter === 'QUEUED' && p.status === 'queue')) &&
                      (!playerSearchQuery || p.name?.toLowerCase().includes(playerSearchQuery.toLowerCase()))
                    );
                    return filtered.length > 0 ? filtered.map(p => (
                      <div key={p.id} className="relative">
                        <SportsPlayerProfileCard
                          player={p}
                          team={p.assignedTeam ? teams.find(t => t.id === p.assignedTeam?.id) : undefined}
                          cricHeroesProfile={cricHeroesProfiles[p.id]}
                          familyRelation={familyRelationMap[(p.name || '').toLowerCase()]}
                          kycVerified={!!p.verifiedAt}
                        />
                        <div className="flex flex-wrap gap-2 items-center mt-1">
                          {canEditPlayerPool && sport.includes('cricket') && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm min-h-[36px]"
                              onClick={() => setExpandedPoolCricHeroesId(expandedPoolCricHeroesId === p.id ? null : p.id)}
                            >
                              {expandedPoolCricHeroesId === p.id
                                ? 'Hide CricHeroes'
                                : cricHeroesProfiles[p.id]
                                  ? '🏏 Manage CricHeroes'
                                  : '🔗 Link CricHeroes'}
                            </button>
                          )}
                          {canEditLiveAuction && p.status !== 'WITHDRAWN' && (
                            <button className="btn btn-outline btn-sm text-[var(--red)] border-[var(--red)] min-h-[36px]" onClick={() => handleWithdrawPlayer(p)} disabled={withdrawingPlayerId === p.id || isResettingAuction}>
                              {withdrawingPlayerId === p.id ? 'Withdrawing…' : p.status === 'SOLD' ? `Withdraw & refund ₹${Number(p.soldPrice || 0).toLocaleString('en-IN')}` : 'Withdraw from auction'}
                            </button>
                          )}
                        </div>
                        {canEditPlayerPool && sport.includes('cricket') && expandedPoolCricHeroesId === p.id && (
                          <SportsCricHeroesProfileCard
                            playerId={p.id}
                            playerName={p.name}
                            canEdit
                            onProfileLinked={(profile) => {
                              setCricHeroesProfiles(prev => ({ ...prev, [p.id]: profile }));
                            }}
                            onProfileUnlinked={() => {
                              setCricHeroesProfiles(prev => {
                                const next = { ...prev };
                                delete next[p.id];
                                return next;
                              });
                            }}
                          />
                        )}
                      </div>
                    )) : (
                      <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
                        <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
                        <div>{playerStatusFilter !== 'ALL' ? `No ${playerStatusFilter} players.` : 'No players in auction pool yet.'}</div>
                        <div style={{ fontSize: 11, marginTop: 4 }}>Upload a CSV or add players manually.</div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}
        {/* REGISTRATIONS */}
        {activeTab === 'registrations' && (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Event Registrations</div><div className="page-sub">View confirmed participants from registration database</div></div>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center w-full sm:w-auto">
                <span className="text-[10px] sm:text-[13px] text-[var(--muted)]">Select Event:</span>
                <select
                  className="fselect w-full sm:w-auto sm:min-w-[250px] py-1.5 px-3"
                  value={selectedEventId || ""}
                  onChange={e => setSelectedEventId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Select Sports Event...</option>
                  {auctionEventMap.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {registrationRows.length > 0 && (
              <div className="flex items-center gap-3 mb-3">
                <div className="relative flex-1" style={{ maxWidth: 320 }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input className="finput" placeholder="Search by name, role, flat..." value={registrationSearchQuery} onChange={e => setRegistrationSearchQuery(e.target.value)} style={{ paddingLeft: 32, fontSize: 12 }} />
                </div>
                <span className="text-[10px] text-[var(--muted)]">{registrationRows.filter(r => !registrationSearchQuery || [r.playerName, r.user?.name, r.role, r.flatNumber, r.category?.name].some(f => f?.toLowerCase().includes(registrationSearchQuery.toLowerCase()))).length} of {registrationRows.length}</span>
              </div>
            )}

            <div className="card card-gold">
              {loadingRegistrations ? (
                <div className="p-8 sm:p-10 text-center text-[var(--muted)]">Loading registrations...</div>
              ) : registrationRows.length > 0 ? (
                <div className="overflow-x-auto -mx-2 sm:mx-0">
                  <table className="w-full border-collapse min-w-[480px]">
                    <thead>
                      <tr className="border-b border-white/10 text-left">
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-[var(--gold)] uppercase">Player</th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-[var(--gold)] uppercase hidden sm:table-cell">Role/Category</th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-[var(--gold)] uppercase">Status</th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-xs text-[var(--gold)] uppercase">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrationRows.filter(r => !registrationSearchQuery || [r.playerName, r.user?.name, r.role, r.flatNumber, r.category?.name].some(f => f?.toLowerCase().includes(registrationSearchQuery.toLowerCase()))).map(reg => {
                        const cleanFlat = formatFlatLabel(reg.flatNumber, (reg as any).user?.block || (reg as any).block);
                        return (
                        <tr key={reg.id} className="border-b border-white/5">
                          <td className="py-2.5 sm:py-3 px-3 sm:px-4">
                            <div className="font-semibold text-[13px]">{reg.playerName || reg.user?.name}</div>
                            <div className="text-xs text-[var(--muted)]">{cleanFlat || 'External'}</div>
                          </td>
                          <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-[13px] hidden sm:table-cell">
                            {reg.role || 'All-rounder'}
                            <div className="text-xs text-[var(--muted)]">{reg.category?.name || 'General'}</div>
                          </td>
                          <td className="py-2.5 sm:py-3 px-3 sm:px-4">
                            <span className={`tag ${reg.status === 'CONFIRMED' ? 'tag-green' : 'tag-blue'}`}>
                              {reg.status}
                            </span>
                          </td>
                          <td className="py-2.5 sm:py-3 px-3 sm:px-4">
                            <button className="btn btn-outline btn-sm py-1 px-2.5 text-xs min-h-[36px] sm:min-h-0" onClick={() => toast.info(`${reg.playerName || reg.user?.name || 'Player'} · Role: ${reg.role || 'All-rounder'} · ${cleanFlat || 'External'} · Status: ${reg.status}`)}>
                              View Profile
                            </button>
                          </td>
                        </tr>
                      );})}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-10 sm:py-[60px] text-center text-[var(--muted)]">
                  {selectedEventId ? 'No registrations found for this event.' : 'Please select a sports event to view registrations.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* RESULTS */}
        {activeTab === 'results' && (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Auction Results</div><div className="page-sub">Final Team Rosters & Budgets</div></div>
              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-4 items-stretch sm:items-center w-full sm:w-auto">
                <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-3 items-stretch sm:items-center">
                  <span className="text-[10px] sm:text-[13px] text-[var(--muted)]">Sports Event:</span>
                  <select
                    className="fselect w-full sm:w-auto sm:min-w-[200px] py-1.5 px-3"
                    value={selectedEventId || ''}
                    onChange={e => {
                      const eid = e.target.value ? Number(e.target.value) : null;
                      setSelectedEventId(eid);
                      if (eid) {
                        const firstConfig = availableConfigs.find(c => c.eventId === eid);
                        if (firstConfig) setSelectedConfigId(firstConfig.id);
                      }
                    }}
                  >
                    <option value="">All Events</option>
                    {auctionEventMap.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-3 items-stretch sm:items-center">
                  <span className="text-[10px] sm:text-[13px] text-[var(--muted)]">Auction:</span>
                  <select
                    className="fselect w-full sm:w-auto sm:min-w-[200px] py-1.5 px-3"
                    value={selectedConfigId || ''}
                    onChange={e => setSelectedConfigId(Number(e.target.value))}
                  >
                    {availableConfigs
                      .filter(c => !selectedEventId || c.eventId === selectedEventId)
                      .map(c => (
                        <option key={c.id} value={c.id}>
                          {c.seasonName} {c.status === 'COMPLETED' ? '(Completed)' : ''}
                        </option>
                      ))}
                    {availableConfigs.filter(c => !selectedEventId || c.eventId === selectedEventId).length === 0 && (
                      <option value="">No Auctions Found</option>
                    )}
                  </select>
                </div>
                {auctionStatus === 'COMPLETED' && (
                  <div className="flex flex-wrap gap-2">
                    <button className="btn btn-gold btn-sm flex items-center gap-1.5 min-h-[36px]" onClick={() => handleExportPoster('image')} disabled={isExportingResults}>
                      <Download size={14} /> Image
                    </button>
                    <button className="btn btn-gold btn-sm flex items-center gap-1.5 min-h-[36px]" onClick={() => handleExportPoster('pdf')} disabled={isExportingResults}>
                      <Download size={14} /> PDF
                    </button>
                    <button className="btn btn-outline btn-sm flex items-center gap-1.5 min-h-[36px]" onClick={handleExportResults}>
                      <Download size={14} /> CSV
                    </button>
                  </div>
                )}
              </div>
            </div>
            {auctionStatus !== 'COMPLETED' ? (
              <div className="auction-stage animate-fade-in text-center py-12 sm:py-20 px-4 sm:px-6 bg-white/[0.02] rounded-2xl border border-dashed border-white/10 mt-4 sm:mt-6 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                <div className="text-5xl sm:text-6xl mb-4 sm:mb-5">⏳</div>
                <div className="player-name-big mb-3 text-2xl sm:text-[28px] tracking-wide">Auction In Progress</div>
                <div className="text-[13px] sm:text-sm text-[var(--muted)] max-w-[460px] mx-auto mb-5 sm:mb-6 leading-relaxed">
                  This auction configuration is currently in <strong className="text-[var(--gold)]">{auctionStatus}</strong> status. Roster results will be finalized and rendered once the administrator completes the live bidding.
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-center">
                  <button className="btn btn-gold py-2.5 px-5 sm:px-6 min-h-[44px] sm:min-h-0" onClick={() => nav('live')}>📺 View Live Auction</button>
                  <button className="btn btn-outline py-2.5 px-5 sm:px-6 min-h-[44px] sm:min-h-0" onClick={() => nav('teams')}>🛡️ Teams Dashboard</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 16 }}>
                  <AuctionHighlightsBoard players={players} teams={teams} />
                </div>
                {/* Summary Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 16 }}>
                  <div className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--gold)' }}>{teams.length}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Teams</div>
                  </div>
                  <div className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--green)' }}>{players.filter(p => p.status === 'SOLD').length}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Players Sold</div>
                  </div>
                  <div className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--red)' }}>{buildAuctionResults(seasonName, teams, players).unsold.length}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Unsold</div>
                  </div>
                  <div className="card" style={{ textAlign: 'center', padding: '16px 12px' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--gold)' }}>₹{teams.reduce((s, t) => s + (t.spent || 0), 0).toLocaleString('en-IN')}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 1 }}>Total Spent</div>
                  </div>
                </div>

                {/* ── Post-Auction Highlights ── */}
                {(() => {
                  const soldPlayers = players
                    .filter(p => p.status === 'SOLD' && p.soldPrice)
                    .sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0));

                  if (soldPlayers.length === 0) return null;

                  const mostExpensive = soldPlayers[0];
                  const cheapestPick = [...soldPlayers].sort((a, b) => (a.soldPrice || 0) - (b.soldPrice || 0))[0];
                  const bestValue = [...soldPlayers].sort((a, b) => {
                    const ratioA = (a.soldPrice || 0) / Math.max(a.basePrice || 1, 1);
                    const ratioB = (b.soldPrice || 0) / Math.max(b.basePrice || 1, 1);
                    return ratioA - ratioB;
                  })[0];
                  const biggestBidWar = [...soldPlayers].sort((a, b) => {
                    const multA = (a.soldPrice || 0) / Math.max(a.basePrice || 1, 1);
                    const multB = (b.soldPrice || 0) / Math.max(b.basePrice || 1, 1);
                    return multB - multA;
                  })[0];

                  const topBuys = soldPlayers.slice(0, 5);

                  const roleDistribution: Record<string, { count: number; totalSpent: number }> = {};
                  for (const p of soldPlayers) {
                    const role = (p as any).playerRole || p.role || p.category || 'Unknown';
                    const normalized = role.toLowerCase().includes('bat') ? 'Batter'
                      : role.toLowerCase().includes('bowl') ? 'Bowler'
                      : role.toLowerCase().includes('all') ? 'All-Rounder'
                      : role.toLowerCase().includes('keep') || role.toLowerCase().includes('wk') ? 'W. Keeper'
                      : role;
                    if (!roleDistribution[normalized]) roleDistribution[normalized] = { count: 0, totalSpent: 0 };
                    roleDistribution[normalized].count++;
                    roleDistribution[normalized].totalSpent += p.soldPrice || 0;
                  }

                  const getTeamName = (p: AuctionPlayer) => {
                    if (p.assignedTeam?.name) return p.assignedTeam.name;
                    const team = teams.find(t => t.id === (p.assignedTeam?.id || (p as any).assignedTeamId));
                    return team?.name || team?.teamName || '';
                  };

                  return (
                    <div className="card card-gold mb-3 sm:mb-4" style={{ padding: '16px 18px' }}>
                      <div className="sec-title" style={{ margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Trophy size={15} style={{ color: 'var(--gold)' }} /> Auction Highlights
                      </div>

                      {/* Spotlight: the costliest buy */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 via-amber-50 to-orange-100 px-4 sm:px-6 py-4 mb-4 shadow-md">
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold uppercase tracking-widest text-amber-700">⭐ Top buy of the auction</div>
                          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 break-words">{(mostExpensive as any).playerName || mostExpensive.name}</div>
                          <div className="text-sm font-semibold text-slate-600">{getTeamName(mostExpensive)}</div>
                        </div>
                        <div className="text-3xl sm:text-4xl font-extrabold text-amber-700">₹{(mostExpensive.soldPrice || 0).toLocaleString('en-IN')}</div>
                      </div>

                      {/* Highlight Cards */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 16 }}>
                        <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.12)' }}>
                          <div style={{ fontSize: 9, fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Most Expensive</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{(mostExpensive as any).playerName || mostExpensive.name}</div>
                          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--gold)', marginTop: 2 }}>₹{(mostExpensive.soldPrice || 0).toLocaleString('en-IN')}</div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{getTeamName(mostExpensive)}</div>
                        </div>

                        <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.12)' }}>
                          <div style={{ fontSize: 9, fontWeight: 700, color: '#22c55e', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Best Value</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{(bestValue as any).playerName || bestValue.name}</div>
                          <div style={{ fontSize: 13, color: 'var(--green)', marginTop: 2 }}>₹{(bestValue.soldPrice || 0).toLocaleString('en-IN')}</div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>Base ₹{(bestValue.basePrice || 0).toLocaleString('en-IN')} ({((bestValue.soldPrice || 0) / Math.max(bestValue.basePrice || 1, 1)).toFixed(1)}x)</div>
                        </div>

                        <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.12)' }}>
                          <div style={{ fontSize: 9, fontWeight: 700, color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Biggest Bid War</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{(biggestBidWar as any).playerName || biggestBidWar.name}</div>
                          <div style={{ fontSize: 13, color: '#8b5cf6', marginTop: 2 }}>{((biggestBidWar.soldPrice || 0) / Math.max(biggestBidWar.basePrice || 1, 1)).toFixed(1)}x base price</div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>₹{(biggestBidWar.basePrice || 0).toLocaleString('en-IN')} → ₹{(biggestBidWar.soldPrice || 0).toLocaleString('en-IN')}</div>
                        </div>

                        <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.12)' }}>
                          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Cheapest Pick</div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{(cheapestPick as any).playerName || cheapestPick.name}</div>
                          <div style={{ fontSize: 13, color: '#3b82f6', marginTop: 2 }}>₹{(cheapestPick.soldPrice || 0).toLocaleString('en-IN')}</div>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>{getTeamName(cheapestPick)}</div>
                        </div>
                      </div>

                      {/* Top 5 Buys */}
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <TrendingUp size={11} /> Top {Math.min(topBuys.length, 5)} Buys
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {topBuys.map((p, i) => {
                            const playerName = (p as any).playerName || p.name;
                            const playerRole = (p as any).playerRole || p.role || p.category || '';
                            return (
                              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 6, background: i === 0 ? 'rgba(212,160,23,0.08)' : 'rgba(148,163,184,0.04)' }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: i === 0 ? 'var(--gold)' : 'var(--muted)', width: 18, textAlign: 'center' }}>#{i + 1}</span>
                                <div style={{ flex: 1 }}>
                                  <span style={{ fontSize: 12, fontWeight: 600 }}>{playerName}</span>
                                  <span style={{ fontSize: 10, color: 'var(--muted)', marginLeft: 6 }}>{playerRole}</span>
                                </div>
                                <span style={{ fontSize: 10, color: 'var(--muted)' }}>{getTeamName(p)}</span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', minWidth: 70, textAlign: 'right' }}>₹{(p.soldPrice || 0).toLocaleString('en-IN')}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Role-wise Spend Distribution */}
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Users size={11} /> Spend by Role
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
                          {Object.entries(roleDistribution).sort((a, b) => b[1].totalSpent - a[1].totalSpent).map(([role, data]) => {
                            const roleColors: Record<string, string> = { 'Batter': '#3b82f6', 'Bowler': '#ef4444', 'All-Rounder': '#8b5cf6', 'W. Keeper': '#f59e0b' };
                            const c = roleColors[role] || 'var(--gold)';
                            return (
                              <div key={role} style={{ padding: '8px 10px', borderRadius: 8, background: `${c}08`, border: `1px solid ${c}18`, textAlign: 'center' }}>
                                <div style={{ fontSize: 16, fontWeight: 700, color: c }}>{data.count}</div>
                                <div style={{ fontSize: 10, fontWeight: 600, color: c, marginBottom: 2 }}>{role}{data.count !== 1 ? 's' : ''}</div>
                                <div style={{ fontSize: 10, color: 'var(--muted)' }}>₹{data.totalSpent.toLocaleString('en-IN')}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="card card-gold" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div className="sec-title" style={{ margin: 0 }}>⚖️ Dispute Resolution Committee</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6, lineHeight: 1.6 }}>
                        Any disputes arising from the auction process should be referred to the committee below. All decisions are final and binding.
                      </div>
                    </div>
                  </div>
                  {committee.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                      {committee.map((m: any, i: number) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: 'rgba(234,179,8,0.06)', borderRadius: 8, border: '1px solid rgba(234,179,8,0.12)' }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#000' }}>
                            {(m.name || '?').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
                            <div style={{ fontSize: 10, color: 'var(--muted)' }}>{m.role || 'Committee Member'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--muted)', fontSize: 12 }}>No committee members assigned.</div>
                  )}
                </div>
                <div className="grid2 results-grid mt-3 sm:mt-4">
                  {teams.map(team => {
                    const teamPlayers = players.filter(p => p.status === 'SOLD' && (p.assignedTeam?.id === team.id || (p as any).assignedTeamId === team.id));
                    const budget = team.budget || 0;
                    const spent = team.spent || 0;
                    const remaining = budget - spent;

                    return (
                      <div key={team.id} className="card card-gold mb-3 sm:mb-4 p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3 sm:mb-4">
                          <div>
                            <div className="sec-title !m-0 text-base sm:text-xl">{team.emoji} {team.name}</div>
                            <div className="text-xs text-[var(--muted)] mt-1">Spent: ₹{spent.toLocaleString('en-IN')}</div>
                          </div>
                          <div className="text-left sm:text-right">
                            <div className="text-lg sm:text-xl font-bold text-[var(--green)]">₹{remaining.toLocaleString('en-IN')}</div>
                            <div className="text-xs text-[var(--muted)] uppercase tracking-wider">Remaining</div>
                          </div>
                        </div>

                        {canExportContacts && (
                          <AuctionTeamExport teamId={team.id} teamName={team.teamName || team.name || 'Team'} color={team.colorHex || team.color} seasonName={seasonName} />
                        )}

                        <div className="bg-black/20 rounded-lg p-2">
                          <div className="text-xs text-[var(--gold)] mb-2 pl-1 font-semibold">
                            Players ({teamPlayers.length})
                          </div>
                          {teamPlayers.length > 0 ? [...teamPlayers].sort((a, b) => (b.soldPrice || 0) - (a.soldPrice || 0)).map((p, index) => {
                            return (
                              <div key={p.id} className={index === 0 ? 'rounded-xl ring-2 ring-amber-400 bg-amber-50 mb-1' : ''}>
                                {index === 0 && (
                                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 px-2 pt-1">⭐ Top pick</div>
                                )}
                                <SportsPlayerProfileCard
                                  player={p}
                                  cricHeroesProfile={cricHeroesProfiles[p.id]}
                                  kycVerified={!!p.verifiedAt}
                                  compact
                                />
                              </div>
                            );
                          }) : (
                            <div className="text-xs text-[var(--muted)] text-center py-5">No players assigned yet.</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4">
                  <AuctionBidLedger
                    entries={auctionHistory}
                    seasonName={seasonName}
                    onRefresh={() => auctionService.getActionHistory(configId).then(setAuctionHistory).catch(() => toast.error('Could not refresh bid ledger'))}
                  />
                </div>
                {selectedConfigId && sport.includes('cricket') && (
                  <div className="mt-4">
                    <SportsSquadAppearanceGrid configId={selectedConfigId} />
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* BID LEDGER (Read-only) */}
        {activeTab === 'ledger' && (
          <div className="page active">
            <div className="page-hdr">
              <div>
                <div className="page-title">Bid &amp; Action Ledger</div>
                <div className="page-sub">Read-only record of all bids, sales, and auction actions for {seasonName}</div>
              </div>
            </div>
            <AuctionBidLedger
              entries={auctionHistory}
              seasonName={seasonName}
              onRefresh={() => auctionService.getActionHistory(configId).then(setAuctionHistory).catch(() => toast.error('Could not refresh bid ledger'))}
            />
          </div>
        )}

        {/* CRICKET (Setup Menu) */}
        {activeTab === 'cricket' && (
          !canAccessSportsMenu ? (
            <div className="page active">
              <div className="card text-center p-8 sm:p-12 max-w-lg mx-auto space-y-4 my-8">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
                  <Lock size={32} />
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 m-0">Access Restricted</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed m-0">
                  Sports Menu and setup configurations are restricted to Community Administrators and Sports Administrators only.
                </p>
                <div className="pt-2">
                  <button
                    className="btn btn-gold text-xs px-6 py-2.5 font-bold"
                    onClick={() => nav('overview')}
                  >
                    Return to Auction Overview
                  </button>
                </div>
              </div>
            </div>
          ) : (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title">Cricket Setup</div><div className="page-sub">Manage Players & Teams</div></div>
              {canEditAuctionConfig && <button className="btn btn-outline" onClick={() => nav('config')}>Auction Rules ↗</button>}
            </div>

            <div className="grid2">
              {canEditTeams && (
                <div className="card card-gold">
                  <div className="sec-title">Add / Edit Team</div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Team Name</div>
                    <input className="finput" placeholder="e.g. Team Warriors"
                      value={newTeamName} onChange={e => setNewTeamName(e.target.value)} />
                  </div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Captain / Owner</div>
                    <select className="fselect" value={selectedOwnerId || ''} onChange={e => setSelectedOwnerId(Number(e.target.value))}>
                      <option value="">Select Captain...</option>
                      {communityUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Starting Budget (₹) <span className="text-[10px] font-normal text-[var(--muted)]">(Config: ₹{budgetPerTeamConfig.toLocaleString('en-IN')})</span></div>
                    <input className="finput" type="number"
                      value={newTeamBudget} onChange={e => setNewTeamBudget(Number(e.target.value))} />
                  </div>
                  <button className="btn btn-gold w-full min-h-[44px] sm:min-h-0" onClick={handleCreateTeam} disabled={isCreatingTeam}>
                    {isCreatingTeam ? 'Saving...' : 'Save Team ↗'}
                  </button>
                </div>
              )}

              {canEditPlayerPool && (
                <div className="card card-gold">
                  <div className="sec-title">Add New Player</div>
                  <div className="form-row">
                    <div className="fgrp mb-2.5 flex-[2]">
                      <div className="flabel">Player Name</div>
                      <input className="finput" placeholder="e.g. Virat K."
                        value={newPlayer.name} onChange={e => setNewPlayer({ ...newPlayer, name: e.target.value })} />
                    </div>
                    <div className="fgrp mb-2.5 flex-1">
                      <div className="flabel">Age</div>
                      <input className="finput" type="number"
                        value={newPlayer.age} onChange={e => setNewPlayer({ ...newPlayer, age: Number(e.target.value) })} />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="fgrp mb-2.5">
                      <div className="flabel">Category</div>
                      <select className="fselect" value={newPlayer.category} onChange={e => setNewPlayer({ ...newPlayer, category: e.target.value })}>
                        {(categories.length > 0 ? categories : ["BATSMEN", "BOWLERS", "ALL_ROUNDERS", "WICKET_KEEPERS"]).map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div className="fgrp mb-2.5">
                      <div className="flabel">Role</div>
                      <input className="finput" placeholder="e.g. Right-Hand Bat"
                        value={newPlayer.role} onChange={e => setNewPlayer({ ...newPlayer, role: e.target.value })} />
                    </div>
                  </div>

                  <div className="fgrp mb-3.5">
                    <div className="flabel">Base Price (₹) <span className="text-[10px] font-normal text-[var(--muted)]">(Config: ₹{basePrice.toLocaleString('en-IN')})</span></div>
                    <input className="finput" type="number"
                      value={newPlayer.basePrice} onChange={e => setNewPlayer({ ...newPlayer, basePrice: Number(e.target.value) })} />
                  </div>

                  <div className="fgrp mb-3.5">
                    <div className="flabel">CricHeroes Profile URL <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 400 }}>(optional)</span></div>
                    <input className="finput" placeholder="https://cricheroes.com/player-profile/..."
                      value={newPlayer.cricHeroesUrl} onChange={e => setNewPlayer({ ...newPlayer, cricHeroesUrl: e.target.value })} />
                  </div>

                  <div className="sec-title text-sm">Player Statistics</div>
                  <div className="form-row">
                    <div className="fgrp mb-2.5"><div className="flabel">Matches</div><input className="finput" type="number" value={newPlayer.matches} onChange={e => setNewPlayer({ ...newPlayer, matches: Number(e.target.value) })} /></div>
                    <div className="fgrp mb-2.5"><div className="flabel">Runs</div><input className="finput" type="number" value={newPlayer.runs} onChange={e => setNewPlayer({ ...newPlayer, runs: Number(e.target.value) })} /></div>
                    <div className="fgrp mb-2.5"><div className="flabel">Wickets</div><input className="finput" type="number" value={newPlayer.wickets} onChange={e => setNewPlayer({ ...newPlayer, wickets: Number(e.target.value) })} /></div>
                  </div>

                  <button className="btn btn-gold w-full mt-2.5 min-h-[44px] sm:min-h-0" onClick={handleCreatePlayer}>Add Player ↗</button>
                </div>
              )}
            </div>
          </div>
          )
        )}

        {/* Other Sports — redirect to config */}
        {['badminton', 'football', 'volleyball'].includes(activeTab) && (
          !canAccessSportsMenu ? (
            <div className="page active">
              <div className="card text-center p-8 sm:p-12 max-w-lg mx-auto space-y-4 my-8">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
                  <Lock size={32} />
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 m-0">Access Restricted</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed m-0">
                  Sports Menu and setup configurations are restricted to Community Administrators and Sports Administrators only.
                </p>
                <div className="pt-2">
                  <button
                    className="btn btn-gold text-xs px-6 py-2.5 font-bold"
                    onClick={() => nav('overview')}
                  >
                    Return to Auction Overview
                  </button>
                </div>
              </div>
            </div>
          ) : (
          <div className="page active">
            <div className="page-hdr">
              <div><div className="page-title capitalize">{activeTab}</div><div className="page-sub">Auction for {activeTab}</div></div>
              {canEditAuctionConfig && <button className="btn btn-outline min-h-[44px] sm:min-h-0" onClick={() => nav('config')}>Setup Auction ↗</button>}
            </div>
            {!availableConfigs.some(c => c.sportName?.toLowerCase().includes(activeTab)) ? (
              <div className="card">
                <div className="text-center py-6 sm:py-[30px] text-[var(--muted)]">
                  <div style={{ fontSize: 32, marginBottom: 8 }}>{activeTab === 'badminton' ? '🏸' : activeTab === 'football' ? '⚽' : '🏐'}</div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>No auction configured for {activeTab} yet</div>
                  {canEditAuctionConfig && <div style={{ fontSize: 12 }}>Use "Setup Auction" above to create one</div>}
                </div>
              </div>
            ) : (
            <div className="grid2">
              {canEditTeams && (
                <div className="card card-gold">
                  <div className="sec-title">Add / Edit Team</div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Team Name</div>
                    <input className="finput" placeholder="e.g. Team Warriors"
                      value={newTeamName} onChange={e => setNewTeamName(e.target.value)} />
                  </div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Captain / Owner</div>
                    <select className="fselect" value={selectedOwnerId || ''} onChange={e => setSelectedOwnerId(Number(e.target.value))}>
                      <option value="">Select Captain...</option>
                      {communityUsers.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="fgrp mb-2.5">
                    <div className="flabel">Starting Budget (₹) <span className="text-[10px] font-normal text-[var(--muted)]">(Config: ₹{budgetPerTeamConfig.toLocaleString('en-IN')})</span></div>
                    <input className="finput" type="number"
                      value={newTeamBudget} onChange={e => setNewTeamBudget(Number(e.target.value))} />
                  </div>
                  <button className="btn btn-gold w-full min-h-[44px] sm:min-h-0" onClick={handleCreateTeam} disabled={isCreatingTeam}>
                    {isCreatingTeam ? 'Saving...' : 'Save Team ↗'}
                  </button>
                </div>
              )}

              {canEditPlayerPool && (
                <div className="card card-gold">
                  <div className="sec-title">Add New Player</div>
                  <div className="form-row">
                    <div className="fgrp mb-2.5 flex-[2]">
                      <div className="flabel">Player Name</div>
                      <input className="finput" placeholder="e.g. Jane D."
                        value={newGenericPlayer.name} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, name: e.target.value })} />
                    </div>
                    <div className="fgrp mb-2.5 flex-1">
                      <div className="flabel">Age</div>
                      <input className="finput" type="number"
                        value={newGenericPlayer.age} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, age: Number(e.target.value) })} />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="fgrp mb-2.5">
                      <div className="flabel">Category</div>
                      <select className="fselect" value={newGenericPlayer.category || categories[0] || ''} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, category: e.target.value })}>
                        {(categories.length > 0 ? categories : ["General"]).map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div className="fgrp mb-2.5">
                      <div className="flabel">Role</div>
                      <input className="finput" placeholder="e.g. Setter"
                        value={newGenericPlayer.role} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, role: e.target.value })} />
                    </div>
                  </div>

                  <div className="fgrp mb-3.5">
                    <div className="flabel">Base Price (₹) <span className="text-[10px] font-normal text-[var(--muted)]">(Config: ₹{basePrice.toLocaleString('en-IN')})</span></div>
                    <input className="finput" type="number"
                      value={newGenericPlayer.basePrice} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, basePrice: Number(e.target.value) })} />
                  </div>

                  <div className="fgrp mb-3.5">
                    <div className="flabel">Stats / Notes <span style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 400 }}>(optional, free text)</span></div>
                    <input className="finput" placeholder="e.g. Spikes: 45, Blocks: 12"
                      value={newGenericPlayer.notes} onChange={e => setNewGenericPlayer({ ...newGenericPlayer, notes: e.target.value })} />
                  </div>

                  <button className="btn btn-gold w-full mt-2.5 min-h-[44px] sm:min-h-0" onClick={handleCreateGenericPlayer}>Add Player ↗</button>
                </div>
              )}
            </div>
            )}
          </div>
          )
        )}

      </main>

      {/* ── Right To Match (RTM) Modal Prompt ── */}
      {rtmModalData && (
        <AuctionRtmModal
          data={rtmModalData}
          onExerciseRtm={handleExerciseRtm}
          onDeclineRtm={handleDeclineRtm}
          onClose={() => setRtmModalData(null)}
        />
      )}

      {/* ── Assign to team, and reset-for-testing code ── */}
        {showSquadsModal && (
          <div className="squads-modal" onClick={() => setShowSquadsModal(false)}>
            <div role="dialog" aria-modal="true" aria-label="Team squads" className="squads-modal__panel" onClick={e => e.stopPropagation()}>
              <div className="squads-modal__head">
                <div className="squads-modal__title"><Users size={26} aria-hidden="true" /><div>{sport.includes('cricket') ? 'Squad Role Quotas' : 'Team Squads'}</div></div>
                <button type="button" className="squads-modal__close" onClick={() => setShowSquadsModal(false)} aria-label="Close team squads"><X size={22} aria-hidden="true" /></button>
              </div>
              {(() => {
                const totalBudget = teams.reduce((sum, t) => sum + (t.budget || 0), 0);
                const totalSpent = teams.reduce((sum, t) => sum + (t.spent || 0), 0);
                return (
                  <div className="squads-modal__total" data-testid="squads-total">
                    <div className="squad__fig"><div className="squad__fig-lbl">Total budget</div><div className="squad__fig-val">₹{totalBudget.toLocaleString('en-IN')}</div></div>
                    <div className="squad__fig"><div className="squad__fig-lbl">Total spent</div><div className="squad__fig-val squad__fig-val--spent">₹{totalSpent.toLocaleString('en-IN')}</div></div>
                    <div className="squad__fig"><div className="squad__fig-lbl">Total remaining</div><div className="squad__fig-val squad__fig-val--left">₹{Math.max(0, totalBudget - totalSpent).toLocaleString('en-IN')}</div></div>
                  </div>
                );
              })()}
              <div className="squads-modal__grid">
                {teams.map(team => renderTeamSquad(team, true))}
              </div>
            </div>
          </div>
        )}

        {assignOpen && livePlayer && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4" onClick={() => !isSettlingPlayer && setAssignOpen(false)}>
            <div role="dialog" aria-label="Assign player to a team" className="card w-full max-w-md space-y-3 p-5" onClick={e => e.stopPropagation()}>
              <div className="sec-title">Assign {livePlayer.playerName} to a team</div>
              <div className="text-[11px] text-[var(--muted)]">The player goes straight to the team at this amount. No bidding.</div>
              <div className="fgrp">
                <label className="flabel" htmlFor="assign-team">Team</label>
                <select id="assign-team" className="fselect" value={assignTeamId} onChange={e => setAssignTeamId(e.target.value ? Number(e.target.value) : '')}>
                  <option value="">Select team…</option>
                  {teams.map(t => {
                    const reason = assignBlockedReason(t);
                    return (
                      <option key={t.id} value={t.id} disabled={Boolean(reason)}>
                        {t.name} · ₹{assignBudgetOf(t).toLocaleString('en-IN')} left · {squadSize(t)}/{largestSquad}{reason ? ` · ${reason}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="fgrp">
                <label className="flabel" htmlFor="assign-amount">Amount (₹) · base ₹{livePlayer.basePrice.toLocaleString('en-IN')}</label>
                <input id="assign-amount" className="finput" type="number" min={livePlayer.basePrice} step={1} value={assignAmount} onChange={e => setAssignAmount(e.target.value)} />
              </div>
              {assignError && <div role="alert" className="text-xs text-[var(--red)]">{assignError}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button className="btn btn-outline btn-sm" onClick={() => setAssignOpen(false)} disabled={isSettlingPlayer}>Cancel</button>
                <button className="btn btn-gold btn-sm" onClick={submitAssign} disabled={isSettlingPlayer}>{isSettlingPlayer ? 'Assigning…' : 'Assign player'}</button>
              </div>
            </div>
          </div>
        )}

        {showResetModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4" onClick={() => setShowResetModal(false)}>
            <div role="dialog" aria-label="Reset for testing" className="card w-full max-w-sm space-y-3 p-5" onClick={e => e.stopPropagation()}>
              <div className="sec-title">Reset this auction for testing?</div>
              <div className="text-[12px] text-[var(--muted)]">All players return to the queue, bid history is cleared, team budgets are restored and the auction goes back to Draft. This cannot be undone.</div>
              <div className="fgrp">
                <label className="flabel" htmlFor="reset-code">Enter the code to continue</label>
                <input id="reset-code" className="finput" inputMode="numeric" autoComplete="off" autoFocus value={resetCode}
                  onChange={e => { setResetCode(e.target.value); setResetCodeError(''); }}
                  onKeyDown={e => { if (e.key === 'Enter') void confirmReset(); }} />
              </div>
              {resetCodeError && <div role="alert" className="text-xs text-[var(--red)]">{resetCodeError}</div>}
              <div className="flex justify-end gap-2 pt-1">
                <button className="btn btn-outline btn-sm" onClick={() => setShowResetModal(false)}>Cancel</button>
                <button className="btn btn-outline btn-sm text-[var(--red)] border-[var(--red)]" onClick={() => void confirmReset()}>Reset auction</button>
              </div>
            </div>
          </div>
        )}

      {/* ── Sold Celebration Modal Overlay ── */}
      {soldCelebration && (
        <AuctionSoldCelebrationModal
          playerName={soldCelebration.playerName}
          playerRole={soldCelebration.playerRole}
          category={soldCelebration.category}
          playerPhotoUrl={soldCelebration.playerPhotoUrl}
          soldPrice={soldCelebration.soldPrice}
          teamName={soldCelebration.teamName}
          teamEmoji={soldCelebration.teamEmoji}
          teamColor={soldCelebration.teamColor}
          onClose={() => setSoldCelebration(null)}
        />
      )}

      {/* CricHeroes Player Comparison Modal */}
      <SportsPlayerComparisonModal
        open={showComparison}
        onClose={() => setShowComparison(false)}
        players={players}
        profiles={cricHeroesProfiles}
      />

      {/* ── Auction Configuration Modal (Create & Edit) ── */}
      <AuctionConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => {
          setIsConfigModalOpen(false);
          setEditingAuctionConfig(null);
        }}
        onSaveSuccess={handleConfigSaved}
        editingConfig={editingAuctionConfig}
        defaultEventId={selectedEventId || undefined}
        communityEvents={auctionEvents}
        communityUsers={communityUsers}
      />
    </div>
  );
}

