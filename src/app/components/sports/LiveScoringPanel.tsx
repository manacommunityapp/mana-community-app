import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Loader2,
  AlertTriangle,
  Zap,
  RefreshCw,
  CheckCircle2,
  Edit3,
  Share2,
  ArrowLeftRight,
  Trophy,
  Coffee,
  Scale,
  Undo2,
  Maximize2,
  Pause,
  Play,
  Flag,
} from "lucide-react";
import {
  tournamentService,
  type LiveMatchStateData,
  type BallEventRequestData,
  type BallEventData,
} from "../../../services/sports/tournamentService";
import { stompClient } from "../../../services/chat/stompClient";
import {
  remainingBalls,
  requiredRunRate,
  vibrateScorer,
  getLegalBallsInCurrentOver,
  isFreeHitActive,
  type HouseRulesConfig,
} from "./utils/cricketUtils";
import {
  computeInnings1BreakPending,
  loadLiveUiCheckpoint,
  saveLiveUiCheckpoint,
} from "./utils/cricketResume";
import { toast } from "sonner";
import { SportsDisputeModal } from "./SportsDisputeModal";
import { EmergencyScoreModal } from "./EmergencyScoreModal";
import { MatchShareCardModal } from "./MatchShareCardModal";
import { InningsBreakDashboard } from "./InningsBreakDashboard";
import { HouseRulesModal } from "./HouseRulesModal";
import { TossSetupModal } from "./TossSetupModal";
import { ConfettiCanvas } from "./utils/ConfettiCanvas";
import { useCricketSounds } from "./utils/useCricketSounds";
import { useWakeLock } from "./hooks/useWakeLock";
import {
  calculateCurrentPartnership,
  calculateOverRuns,
  computeExtraImpact,
  mapTeamsToPlayerOptions,
  oversStringToBalls,
  type AuditLogEntry,
  type ConsoleTab,
  type EditDeliverySubmission,
  type ExtraFormSubmission,
  type OfflineBallQueueEntry,
  type PlayerOption,
  type SyncHealth,
  type WicketFormSubmission,
} from "./scoring/CricketScoringTypes";
import {
  BallKeypad,
  CurrentOverStrip,
  MatchLiveTabs,
  PlayerStatCards,
  ScoreboardHero,
  ScoringHeader,
} from "./scoring/ScoringConsoleSections";
import {
  EditDeliveryModal,
  ExtraRunsModal,
  NextBowlerModal,
  ReplaceBatterModal,
  WicketModal,
} from "./scoring/ScoringSubModals";
import { TeamLogoBadge } from "./teams/TeamLogoBadge";

interface LiveScoringPanelProps {
  matchId: number;
  configId?: number;
  teamAName?: string;
  teamBName?: string;
  roundName?: string;
  tournamentName?: string;
  eventName?: string;
  venueName?: string;
  scorerName?: string;
  onClose: () => void;
}

export function LiveScoringPanel({
  matchId,
  configId,
  teamAName,
  teamBName,
  roundName,
  tournamentName,
  eventName,
  venueName,
  scorerName = "Official Scorer",
  onClose,
}: LiveScoringPanelProps) {
  const { isLocked: isWakeLocked } = useWakeLock(true);
  const [fastMode, setFastMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("mc-scorer-fast-mode") === "1";
    } catch {
      return false;
    }
  });
  const [state, setState] = useState<LiveMatchStateData | null>(null);
  const isPaused = Boolean(state?.paused);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [players, setPlayers] = useState<PlayerOption[]>([]);

  const [inningsNumber, setInningsNumber] = useState(1);
  const [batsmanId, setBatsmanId] = useState<number>(0);
  const [nonStrikerId, setNonStrikerId] = useState<number>(0);
  const [bowlerId, setBowlerId] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  // Set before React re-renders, so a second tap cannot send a ball with a stale version.
  const scoringInFlightRef = useRef(false);
  const syncedDeliveryRef = useRef("");

  // Console modals & UI state
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeTab, setActiveTab] = useState<ConsoleTab>("commentary");
  const [lastBallToast, setLastBallToast] = useState<string | null>(null);

  const [showWicketModal, setShowWicketModal] = useState(false);
  const [extraModalType, setExtraModalType] = useState<ExtraFormSubmission["extrasType"] | null>(null);
  const [showNextBowlerModal, setShowNextBowlerModal] = useState(false);
  const [completedOverInfo, setCompletedOverInfo] = useState<{ overNum: number; runs: number }>({
    overNum: 1,
    runs: 0,
  });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBallId, setEditingBallId] = useState<number | undefined>(undefined);
  const [editInningsNumber, setEditInningsNumber] = useState<1 | 2>(1);
  const [editableInningsBalls, setEditableInningsBalls] = useState<BallEventData[]>([]);
  const [loadingEditBalls, setLoadingEditBalls] = useState(false);
  const [showReplaceBatterModal, setShowReplaceBatterModal] = useState(false);
  const [showDeclareInningsConfirm, setShowDeclareInningsConfirm] = useState(false);

  // Connection, Lease & Offline Queue
  const [wsConnected, setWsConnected] = useState(() => stompClient.connected);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const queueStorageKey = `mc-match-${matchId}-ball-queue`;
  const [queuedBalls, setQueuedBalls] = useState<OfflineBallQueueEntry[]>(() => {
    try {
      const raw = localStorage.getItem(queueStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [syncFailed, setSyncFailed] = useState(false);
  const [isSyncingQueue, setIsSyncingQueue] = useState(false);

  const auditStorageKey = `mc-match-${matchId}-audit-log`;
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(auditStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const fencingTokenRef = useRef<number | undefined>(undefined);
  const matchVersionRef = useRef<number | undefined>(undefined);
  const activeLeaseRef = useRef(false);
  const isMountedRef = useRef(true);
  const claimInFlightRef = useRef<Promise<void> | null>(null);
  const [leaseStatus, setLeaseStatus] = useState<"claiming" | "active" | "conflict" | "unavailable">(
    "claiming"
  );
  const [leaseMessage, setLeaseMessage] = useState<string | null>(null);

  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [showMatchActions, setShowMatchActions] = useState(false);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [completingMatch, setCompletingMatch] = useState(false);
  const [showTossModal, setShowTossModal] = useState(false);
  const [showShareCardModal, setShowShareCardModal] = useState(false);
  const [showInningsBreak, setShowInningsBreak] = useState(false);
  const [showResultDashboard, setShowResultDashboard] = useState(false);
  const { play: playSound } = useCricketSounds();

  const [tossWinnerSide, setTossWinnerSide] = useState<"A" | "B" | "">("");
  const [tossDecision, setTossDecision] = useState<"BAT" | "BOWL" | "">("");
  const [tossSaving, setTossSaving] = useState(false);
  const [isEditingToss, setIsEditingToss] = useState(false);

  const [showHouseRulesModal, setShowHouseRulesModal] = useState(false);
  const [houseRules, setHouseRules] = useState<HouseRulesConfig>(() => {
    try {
      const stored = localStorage.getItem(`mc-match-${matchId}-house-rules`);
      if (stored) return JSON.parse(stored);
    } catch {}
    return {
      enabled: true,
      noExtraRuns: false,
      noFreeHits: false,
      oversLimit: 20,
      ballsPerOver: 6,
    };
  });
  const houseRulesEnabled = houseRules.enabled !== false;

  const appendAuditLog = useCallback(
    (entry: Omit<AuditLogEntry, "id" | "timestamp">) => {
      const nextEntry: AuditLogEntry = {
        ...entry,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        scorerName,
      };
      setAuditLogs((prev) => {
        const next = [nextEntry, ...prev].slice(0, 50);
        try {
          localStorage.setItem(auditStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [auditStorageKey, scorerName]
  );

  const persistQueue = useCallback(
    (next: OfflineBallQueueEntry[]) => {
      setQueuedBalls(next);
      try {
        localStorage.setItem(queueStorageKey, JSON.stringify(next));
      } catch {}
    },
    [queueStorageKey]
  );

  const handleSaveHouseRules = async (newRules: HouseRulesConfig) => {
    setHouseRules(newRules);
    try {
      localStorage.setItem(`mc-match-${matchId}-house-rules`, JSON.stringify(newRules));
    } catch {}

    await tournamentService.updateMatchConfigOverride(
      matchId,
      JSON.stringify({
        oversPerInnings: newRules.oversLimit,
        maxOversPerBowler: newRules.maxOversPerBowler || Math.ceil((newRules.oversLimit || 20) / 5),
        ballsPerOver: newRules.ballsPerOver || 6,
        noExtraRuns: newRules.enabled !== false && newRules.noExtraRuns,
        noFreeHits: newRules.enabled !== false && newRules.noFreeHits,
      })
    );
    const updated = await tournamentService.getLiveMatchState(matchId);
    if (updated?.matchVersion != null) {
      matchVersionRef.current = updated.matchVersion;
    }
    setState(updated);
  };

  const fetchState = useCallback(async () => {
    try {
      const s = await tournamentService.getLiveMatchState(matchId, true);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      if (s?.status === "COMPLETED") {
        setShowResultDashboard(true);
      }
      setError(null);
      return s;
    } catch {
      setError("Failed to load match state");
      return null;
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  const claimLease = useCallback(
    async (takeover = false) => {
      if (!takeover && claimInFlightRef.current) {
        return claimInFlightRef.current;
      }
      if (takeover && claimInFlightRef.current) {
        await claimInFlightRef.current.catch(() => {});
      }

      setLeaseStatus("claiming");
      setLeaseMessage(null);

      let run: Promise<void> | null = null;
      run = (async () => {
        try {
          const lease = await tournamentService.claimScorerLease(matchId, takeover);
          if (!isMountedRef.current) {
            if (lease?.fencingToken != null) {
              void tournamentService.releaseScorerLease(matchId, lease.fencingToken).catch(() => {});
            }
            return;
          }
          activeLeaseRef.current = true;
          fencingTokenRef.current = lease.fencingToken;
          if (lease.matchVersion != null) {
            matchVersionRef.current = lease.matchVersion;
          }
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  matchVersion: lease.matchVersion ?? prev.matchVersion,
                  scorerFencingToken: lease.fencingToken,
                }
              : prev
          );
          setLeaseStatus("active");
          if (takeover) {
            toast.success("Scorer lease claimed. You now have active control.");
          }
        } catch (err: any) {
          if (!isMountedRef.current) return;
          const status = err?.status ?? err?.response?.status;
          activeLeaseRef.current = false;
          fencingTokenRef.current = undefined;
          if (status === 409 || status === 423) {
            const msg =
              err?.message || "Another scorer currently holds an active lease on this match.";
            setLeaseStatus("conflict");
            setLeaseMessage(msg);
            toast.warning(msg);
          } else {
            const msg =
              err?.message || "Unable to verify scorer lease. Retry claiming lease before scoring.";
            setLeaseStatus("unavailable");
            setLeaseMessage(msg);
          }
        } finally {
          if (claimInFlightRef.current === run) {
            claimInFlightRef.current = null;
          }
        }
      })();

      claimInFlightRef.current = run;
      return run;
    },
    [matchId]
  );

  const flushOfflineQueue = useCallback(async () => {
    if (queuedBalls.length === 0 || isSyncingQueue || !isOnline) return;
    if (leaseStatus !== "active" || fencingTokenRef.current == null) return;
    setIsSyncingQueue(true);
    setSyncFailed(false);
    let remaining = [...queuedBalls];
    try {
      for (const item of queuedBalls) {
        const res = await tournamentService.recordBall(matchId, {
          ...item.request,
          expectedVersion: matchVersionRef.current ?? state?.matchVersion,
          fencingToken: fencingTokenRef.current,
        });
        if (res?.matchVersion != null) {
          matchVersionRef.current = res.matchVersion;
        }
        remaining = remaining.slice(1);
        persistQueue(remaining);
      }
      const fresh = await tournamentService.getLiveMatchState(matchId);
      if (fresh?.matchVersion != null) {
        matchVersionRef.current = fresh.matchVersion;
      }
      setState(fresh);
      toast.success("Queued offline deliveries synced!");
    } catch {
      setSyncFailed(true);
      toast.error("Failed to sync offline queue. Tap Retry Sync.");
    } finally {
      setIsSyncingQueue(false);
    }
  }, [queuedBalls, isSyncingQueue, isOnline, leaseStatus, matchId, state?.matchVersion, persistQueue]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void flushOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [flushOfflineQueue]);

  const loadPlayers = useCallback(async () => {
    try {
      if (configId) {
        const teams = await tournamentService.getConfigTeams(configId);
        setPlayers(mapTeamsToPlayerOptions(teams));
        return;
      }

      try {
        const detail = await tournamentService.getMatchDetail(matchId);
        const resolvedConfigId = (detail as any)?.configId;
        if (resolvedConfigId) {
          const teams = await tournamentService.getConfigTeams(resolvedConfigId);
          const playerList = mapTeamsToPlayerOptions(teams);
          if (playerList.length > 0) {
            setPlayers(playerList);
            return;
          }
        }
      } catch {
        // Fallback below
      }

      const configs = await tournamentService.getConfigs();
      const activeConfigs = (configs || []).filter((c) => {
        const st = String(c?.status || "").toUpperCase();
        return ["PUBLISHED", "ACTIVE", "LIVE", "IN_PROGRESS", "COMPLETED"].includes(st);
      });

      for (const cfg of activeConfigs) {
        const matches = await tournamentService.getMatchesByConfigId(cfg.id);
        const match = matches.find((m: any) => m.matchId === matchId);
        if (match) {
          const teams = await tournamentService.getConfigTeams(cfg.id);
          setPlayers(mapTeamsToPlayerOptions(teams));
          return;
        }
      }
    } catch {
      toast.error("Failed to load players");
    }
  }, [configId, matchId]);

  useEffect(() => {
    isMountedRef.current = true;
    void claimLease(false).finally(() => {
      if (isMountedRef.current) {
        void fetchState();
      }
    });

    const leaseHeartbeat = setInterval(() => {
      if (activeLeaseRef.current) {
        void tournamentService
          .heartbeatScorerLease(matchId, fencingTokenRef.current)
          .then((lease) => {
            if (lease?.fencingToken != null) {
              fencingTokenRef.current = lease.fencingToken;
            }
            if (lease?.matchVersion != null) {
              matchVersionRef.current = lease.matchVersion;
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      matchVersion: lease.matchVersion,
                      scorerFencingToken: lease.fencingToken ?? prev.scorerFencingToken,
                    }
                  : prev
              );
            }
          })
          .catch((err: any) => {
            const status = err?.status ?? err?.response?.status;
            if (status === 409 || status === 423) {
              activeLeaseRef.current = false;
              fencingTokenRef.current = undefined;
              setLeaseStatus("conflict");
              setLeaseMessage(err?.message || "Scorer lease was taken over by another user.");
            } else if (status === 401 || status === 403 || status === 404) {
              activeLeaseRef.current = false;
              fencingTokenRef.current = undefined;
              setLeaseStatus("unavailable");
              setLeaseMessage(err?.message || "Scorer lease expired or unavailable.");
            }
          });
      }
    }, 120000);

    setWsConnected(stompClient.connected);
    const unsubConnect = stompClient.onConnect(() => setWsConnected(true));
    const unsubDisconnect = stompClient.onDisconnect(() => setWsConnected(false));
    const unsub = stompClient.subscribe(`/topic/match/${matchId}/state`, (body: any) => {
      if (body && body.innings1 !== undefined) {
        if (body.matchVersion != null) {
          matchVersionRef.current = body.matchVersion;
        }
        setState(body as LiveMatchStateData);
      } else {
        void fetchState();
      }
      setWsConnected(true);
    });
    const unsubErrors = stompClient.subscribe("/user/queue/errors", (body: any) => {
      toast.error(body?.error || "Live score update was rejected by the server.");
      void fetchState();
    });
    setWsConnected(stompClient.connected);

    void loadPlayers();

    return () => {
      isMountedRef.current = false;
      clearInterval(leaseHeartbeat);
      if (activeLeaseRef.current) {
        const token = fencingTokenRef.current;
        activeLeaseRef.current = false;
        fencingTokenRef.current = undefined;
        void tournamentService.releaseScorerLease(matchId, token).catch(() => {});
      }
      unsub();
      unsubErrors();
      unsubConnect();
      unsubDisconnect();
    };
  }, [matchId, configId, fetchState, claimLease, loadPlayers]);

  useEffect(() => {
    if (!state) return;
    setTossWinnerSide(
      state.tossWinnerTeamId === state.teamAId
        ? "A"
        : state.tossWinnerTeamId === state.teamBId
          ? "B"
          : ""
    );
    setTossDecision(
      state.tossDecision?.toUpperCase() === "BAT"
        ? "BAT"
        : state.tossDecision?.toUpperCase() === "BOWL"
          ? "BOWL"
          : ""
    );

    // Follow the server only when the deliveries changed, restoring any matching unbowled
    // UI checkpoint so closing/reopening resumes at the exact step where scoring stopped.
    const isInitialSync = !syncedDeliveryRef.current;
    const lastBall = state.recentBalls?.[state.recentBalls.length - 1];
    const delivery = `${matchId}:${state.currentInnings}:${lastBall?.id ?? 0}:${state.tossWinnerTeamId ?? 0}`;
    if (delivery === syncedDeliveryRef.current) return;
    syncedDeliveryRef.current = delivery;

    const current = state.currentInnings === 2 ? state.innings2 : state.innings1;
    const dismissed = new Set((current?.batters ?? []).filter((b) => b.isOut).map((b) => b.playerId));
    const checkpoint = loadLiveUiCheckpoint(matchId);
    const matchingCheckpoint = checkpoint && checkpoint.deliveryKey === delivery ? checkpoint : null;
    // An empty slot on the server means a wicket fell: keep the replacement already picked.
    const keep = (picked: number, savedId?: number, otherEnd?: number) => {
      const candidate = picked || savedId || 0;
      return candidate && !dismissed.has(candidate) && candidate !== otherEnd ? candidate : 0;
    };
    const bpo = state.ballsPerOver || 6;
    const overFinished =
      Boolean(lastBall) &&
      !["WIDE", "NO_BALL", "PENALTY"].includes(lastBall?.extrasType ?? "") &&
      getLegalBallsInCurrentOver(current?.totalOvers ?? "") === bpo;

    const breakPending =
      computeInnings1BreakPending(state) ||
      Boolean(state.currentInnings === 1 && matchingCheckpoint?.showInningsBreak);

    setInningsNumber(state.currentInnings);

    const serverStriker = state.batsmanOnStrikeId ?? 0;
    const serverNonStriker = state.batsmanNonStrikeId ?? 0;
    const resolvedStriker =
      matchingCheckpoint && matchingCheckpoint.batsmanId && !dismissed.has(matchingCheckpoint.batsmanId)
        ? matchingCheckpoint.batsmanId
        : serverStriker;
    const resolvedNonStriker =
      matchingCheckpoint &&
      matchingCheckpoint.nonStrikerId &&
      !dismissed.has(matchingCheckpoint.nonStrikerId) &&
      matchingCheckpoint.nonStrikerId !== resolvedStriker
        ? matchingCheckpoint.nonStrikerId
        : serverNonStriker;

    const nextBatsman = resolvedStriker || keep(0, matchingCheckpoint?.batsmanId, resolvedNonStriker);
    const nextNonStriker =
      resolvedNonStriker || keep(0, matchingCheckpoint?.nonStrikerId, nextBatsman);
    const nextBowler = overFinished
      ? (matchingCheckpoint?.bowlerId || 0)
      : (state.currentBowlerId ?? (matchingCheckpoint?.bowlerId || 0));

    setBatsmanId((prev) =>
      nextBatsman || keep(prev, matchingCheckpoint?.batsmanId, nextNonStriker)
    );
    setNonStrikerId((prev) =>
      nextNonStriker || keep(prev, matchingCheckpoint?.nonStrikerId, nextBatsman)
    );
    setBowlerId(nextBowler);

    if (state.status === "COMPLETED") {
      setShowResultDashboard(true);
      setShowInningsBreak(false);
    } else if (breakPending) {
      setShowInningsBreak(true);
    } else if (isInitialSync && !fastMode) {
      if (overFinished && !nextBowler && current) {
        const oversBowled = parseInt((current.totalOvers || "0").split(".")[0] || "0", 10) + 1;
        const overRuns = calculateOverRuns(current.thisOver || []);
        setCompletedOverInfo({ overNum: oversBowled, runs: overRuns });
        setShowNextBowlerModal(true);
      } else if (lastBall?.isWicket && (!nextBatsman || !nextNonStriker)) {
        setShowReplaceBatterModal(true);
      }
    }
  }, [state, matchId, fastMode]);

  useEffect(() => {
    if (!syncedDeliveryRef.current) return;
    saveLiveUiCheckpoint(matchId, {
      deliveryKey: syncedDeliveryRef.current,
      batsmanId,
      nonStrikerId,
      bowlerId,
      showInningsBreak,
    });
  }, [matchId, batsmanId, nonStrikerId, bowlerId, showInningsBreak]);

  const canEditToss = Boolean(
    state &&
      state.innings1.totalRuns === 0 &&
      state.innings1.totalWickets === 0 &&
      oversStringToBalls(state.innings1.totalOvers) === 0 &&
      state.innings2.totalRuns === 0 &&
      state.innings2.totalWickets === 0 &&
      oversStringToBalls(state.innings2.totalOvers) === 0
  );

  const saveToss = async () => {
    const tossWinnerTeamId =
      tossWinnerSide === "A" ? state?.teamAId : tossWinnerSide === "B" ? state?.teamBId : undefined;
    if (!tossWinnerTeamId || !tossDecision) {
      toast.error("Select the toss-winning team and their decision.");
      return;
    }
    setTossSaving(true);
    try {
      await tournamentService.recordMatchToss(matchId, { tossWinnerTeamId, tossDecision });
      const updatedState = await tournamentService.getLiveMatchState(matchId);
      if (updatedState?.matchVersion != null) {
        matchVersionRef.current = updatedState.matchVersion;
      }
      setState(updatedState);
      setIsEditingToss(false);
      setBatsmanId(0);
      setNonStrikerId(0);
      setBowlerId(0);
      const winnerName =
        tossWinnerSide === "A" ? state?.teamAName || "Team A" : state?.teamBName || "Team B";
      toast.success(`Toss saved: ${winnerName} chose to ${tossDecision.toLowerCase()} first!`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to save toss details");
    } finally {
      setTossSaving(false);
    }
  };

  const toggleFastMode = () => {
    setFastMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("mc-scorer-fast-mode", next ? "1" : "0");
      } catch {}
      toast.info(
        next
          ? "Fast Mode enabled: One-tap scoring without mandatory player selection"
          : "Player Mode enabled: Tracking individual batter and bowler stats"
      );
      return next;
    });
  };

  const recordBall = useCallback(
    async (
      runsScored: number,
      opts?: {
        isBoundary?: boolean;
        isSix?: boolean;
        extrasType?: string;
        extrasRuns?: number;
        isWicket?: boolean;
        dismissalType?: string;
        dismissedPlayerId?: number;
        fielderId?: number;
        battersCrossed?: boolean;
        incomingBatterId?: number;
        commentary?: string;
      }
    ) => {
      if (leaseStatus !== "active" || fencingTokenRef.current == null) {
        toast.error(leaseMessage || "Active scorer lease required before recording scores.");
        return;
      }
      if (
        inningsNumber === 1 &&
        state &&
        !state.tossWinnerTeamId &&
        state.innings1.totalOvers === "0.0" &&
        state.innings1.totalRuns === 0 &&
        state.innings1.totalWickets === 0
      ) {
        toast.error("Record the toss before scoring the first ball.");
        return;
      }

      const currentInn = state ? (inningsNumber === 1 ? state.innings1 : state.innings2) : null;
      const curBattingTeamId = currentInn?.battingTeamId;
      const curBowlingTeamId =
        state && curBattingTeamId === state.teamAId ? state.teamBId : state?.teamAId;
      const curBattingPlayers = players.filter(
        (p) => !curBattingTeamId || p.teamId === curBattingTeamId
      );
      const curBowlingPlayers = players.filter(
        (p) => !curBowlingTeamId || p.teamId === curBowlingTeamId
      );

      let effectiveBatsmanId = batsmanId;
      let effectiveNonStrikerId = nonStrikerId;
      let effectiveBowlerId = bowlerId;

      if (fastMode) {
        const perOver = state?.ballsPerOver || houseRules.ballsPerOver || 6;
        const quota = (state?.maxOversPerBowler || Math.ceil((state?.oversLimit || 20) / 5)) * perOver;
        const out = new Set((currentInn?.batters ?? []).filter((b) => b.isOut).map((b) => b.playerId));
        const nextBatter = (taken: number) =>
          curBattingPlayers.find((p) => p.id !== taken && !out.has(p.id))?.id ?? 0;
        if (!effectiveBatsmanId) {
          effectiveBatsmanId = nextBatter(effectiveNonStrikerId);
        }
        if (!effectiveNonStrikerId) {
          effectiveNonStrikerId = nextBatter(effectiveBatsmanId);
        }
        if (!effectiveBowlerId) {
          const spent = new Set(
            (currentInn?.bowlers ?? [])
              .filter((b) => oversStringToBalls(b.overs, perOver) >= quota)
              .map((b) => b.playerId)
          );
          effectiveBowlerId = curBowlingPlayers.find((p) => !spent.has(p.id))?.id ?? 0;
        }
      }

      if (!fastMode && curBattingPlayers.length > 0 && (!effectiveBatsmanId || !effectiveBowlerId)) {
        toast.error("Select both striker and bowler first");
        return;
      }
      if (scoringInFlightRef.current) return;
      scoringInFlightRef.current = true;

      setSaving(true);
      const reqExtrasRuns =
        opts?.extrasRuns !== undefined
          ? opts.extrasRuns
          : opts?.extrasType
            ? houseRulesEnabled && houseRules.noExtraRuns
              ? 0
              : 1
            : undefined;

      const req: BallEventRequestData = {
        matchId,
        inningsNumber,
        batsmanId: effectiveBatsmanId || 0,
        nonStrikerId: effectiveNonStrikerId || undefined,
        bowlerId: effectiveBowlerId || 0,
        runsScored,
        isBoundary: opts?.isBoundary,
        isSix: opts?.isSix,
        extrasType: opts?.extrasType,
        extrasRuns: reqExtrasRuns,
        isWicket: opts?.isWicket,
        dismissalType: opts?.dismissalType,
        dismissedPlayerId: opts?.dismissedPlayerId,
        fielderId: opts?.fielderId,
        commentary: opts?.commentary,
        commandId: crypto.randomUUID(),
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      };

      try {
        // Optimistic visual increment
        if (state) {
          const innKey = inningsNumber === 1 ? "innings1" : "innings2";
          const addRuns = runsScored + (reqExtrasRuns || 0);
          const addWickets = opts?.isWicket ? 1 : 0;
          setState((prev) => {
            if (!prev) return prev;
            const prevInn = prev[innKey];
            return {
              ...prev,
              [innKey]: {
                ...prevInn,
                totalRuns: (prevInn?.totalRuns || 0) + addRuns,
                totalWickets: (prevInn?.totalWickets || 0) + addWickets,
              },
            };
          });
        }

        let matchCompletedOnBall = false;
        if (!isOnline) {
          const summary = opts?.isWicket
            ? `Wicket (${opts.dismissalType || "OUT"})`
            : opts?.extrasType
              ? `${opts.extrasType} +${runsScored + (reqExtrasRuns || 0)}`
              : `${runsScored} run(s)`;
          persistQueue([
            ...queuedBalls,
            {
              id: req.commandId || crypto.randomUUID(),
              createdAt: new Date().toISOString(),
              inningsNumber,
              summary,
              request: req,
            },
          ]);
          setLastBallToast(`Queued: ${summary}`);
        } else {
          const ballRes = await tournamentService.recordBall(matchId, req);
          if (ballRes?.matchVersion != null) {
            matchVersionRef.current = ballRes.matchVersion;
          }
          const s = await tournamentService.getLiveMatchState(matchId);
          if (s?.matchVersion != null) {
            matchVersionRef.current = s.matchVersion;
          }
          setState(s);
          if (s?.status === "COMPLETED") {
            matchCompletedOnBall = true;
            setShowResultDashboard(true);
          }
          setSyncFailed(false);
        }

        // Delivery confirmation pill
        const badgeLabel = opts?.isWicket
          ? "WICKET!"
          : opts?.extrasType
            ? `${opts.extrasType} (+${runsScored + (reqExtrasRuns || 0)})`
            : `${runsScored} run${runsScored === 1 ? "" : "s"}`;
        setLastBallToast(badgeLabel);

        // Audio & Haptic feedback
        if (opts?.isWicket) {
          playSound("wicket");
          vibrateScorer("wicket");
        } else if (runsScored === 6) {
          playSound("six");
          vibrateScorer("boundary");
        } else if (runsScored === 4) {
          playSound("four");
          vibrateScorer("boundary");
        } else if (opts?.extrasType) {
          vibrateScorer("extra");
        } else if (runsScored === 0) {
          playSound("dot");
          vibrateScorer("dot");
        } else {
          playSound("run");
          vibrateScorer("run");
        }

        // Over completion detection & auto innings finish
        let isOverCompleted = false;
        if (currentInn) {
          const ballsPerOver = state?.ballsPerOver || houseRules.ballsPerOver || 6;
          // "0.6" means the over is finished, so the next ball is the first of a new one.
          const currentLegalBalls = getLegalBallsInCurrentOver(currentInn.totalOvers) % ballsPerOver;
          const isLegal =
            !opts?.extrasType ||
            (opts.extrasType !== "WIDE" &&
              opts.extrasType !== "NO_BALL" &&
              opts.extrasType !== "PENALTY");
          isOverCompleted = Boolean(isLegal && currentLegalBalls + 1 >= ballsPerOver);

          if (isOverCompleted) {
            setTimeout(() => playSound("over"), 350);
            const nextOverNum = parseInt(currentInn.totalOvers.split(".")[0] || "0", 10) + 1;
            const matchMaxOvers = state?.oversLimit || houseRules.oversLimit || 20;

            if (inningsNumber === 1 && nextOverNum >= matchMaxOvers) {
              toast.success(`Innings 1 Complete! (${nextOverNum} overs bowled)`);
              setTimeout(() => setShowInningsBreak(true), 600);
            } else if (!matchCompletedOnBall) {
              const overRuns =
                calculateOverRuns(currentInn.thisOver || []) + runsScored + (reqExtrasRuns || 0);
              setCompletedOverInfo({ overNum: nextOverNum, runs: overRuns });
              setBowlerId(0);
              setShowNextBowlerModal(true);
            }
          }
        }

        if (
          inningsNumber === 1 &&
          opts?.isWicket &&
          currentInn &&
          currentInn.totalWickets + 1 >= 10
        ) {
          setTimeout(() => setShowInningsBreak(true), 800);
        }

        // Striker rotation
        const wideBasePenalty = houseRulesEnabled && houseRules.noExtraRuns ? 0 : 1;
        const wideRanRuns =
          opts?.extrasType === "WIDE" ? Math.max(0, (opts.extrasRuns || 0) - wideBasePenalty) : 0;
        const isOddRunRally =
          (!opts?.extrasType && runsScored % 2 === 1) ||
          ((opts?.extrasType === "BYE" || opts?.extrasType === "LEG_BYE") &&
            (opts?.extrasRuns || 0) % 2 === 1) ||
          (opts?.extrasType === "WIDE" && wideRanRuns % 2 === 1) ||
          (opts?.extrasType === "NO_BALL" && runsScored % 2 === 1) ||
          Boolean(opts?.battersCrossed);

        const shouldSwapStriker =
          (isOddRunRally && !isOverCompleted) || (!isOddRunRally && isOverCompleted);

        let nextStriker = effectiveBatsmanId;
        let nextNonStriker = effectiveNonStrikerId;
        if (shouldSwapStriker) {
          nextStriker = effectiveNonStrikerId;
          nextNonStriker = effectiveBatsmanId;
        }

        // Replace dismissed batter with incoming batter if chosen inside WicketModal
        if (opts?.isWicket && opts.incomingBatterId) {
          const dismissed = opts.dismissedPlayerId || effectiveBatsmanId;
          if (dismissed === nextStriker) {
            nextStriker = opts.incomingBatterId;
          } else {
            nextNonStriker = opts.incomingBatterId;
          }
        }

        setBatsmanId(nextStriker);
        setNonStrikerId(nextNonStriker);

        setShowWicketModal(false);
        setExtraModalType(null);
      } catch (err: any) {
        // Drop the optimistic score: the server did not take this ball.
        void fetchState();
        setSyncFailed(true);
        toast.error(err?.message || "Failed to record ball");
      } finally {
        scoringInFlightRef.current = false;
        setSaving(false);
      }
    },
    [
      matchId,
      inningsNumber,
      batsmanId,
      nonStrikerId,
      bowlerId,
      isOnline,
      queuedBalls,
      persistQueue,
      state,
      fastMode,
      players,
      playSound,
      leaseStatus,
      leaseMessage,
      fetchState,
      houseRulesEnabled,
      houseRules.noExtraRuns,
      houseRules.ballsPerOver,
      houseRules.oversLimit,
    ]
  );

  const handleUndo = async () => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before undoing deliveries.");
      return;
    }
    setSaving(true);
    try {
      const concurrency = {
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      };
      await tournamentService.undoLastBall(matchId, inningsNumber, concurrency);
      const s = await tournamentService.getLiveMatchState(matchId);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      appendAuditLog({
        action: "UNDO_DELIVERY",
        description: `Undid last delivery in Innings ${inningsNumber}`,
      });
      setLastBallToast("Last delivery undone");
      toast.success("Last ball undone");
    } catch (err: any) {
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Failed to undo");
    } finally {
      setSaving(false);
    }
  };

  const loadDeliveriesForInnings = useCallback(
    async (targetInn: 1 | 2) => {
      setEditInningsNumber(targetInn);
      setEditableInningsBalls(
        (state?.recentBalls || []).filter((b) => b.inningsNumber === targetInn)
      );
      setLoadingEditBalls(true);
      try {
        const fullEvents = await tournamentService.getBallEvents(matchId, targetInn);
        if (Array.isArray(fullEvents)) {
          setEditableInningsBalls(fullEvents);
        }
      } catch {
        // Fallback to recentBalls already seeded above
      } finally {
        setLoadingEditBalls(false);
      }
    },
    [matchId, state?.recentBalls]
  );

  const openEditDeliveryModal = useCallback(
    async (ballId?: number, targetInn?: 1 | 2) => {
      const innToEdit: 1 | 2 = targetInn ?? (inningsNumber === 2 ? 2 : 1);
      setEditingBallId(ballId);
      setShowEditModal(true);
      await loadDeliveriesForInnings(innToEdit);
    },
    [inningsNumber, loadDeliveriesForInnings]
  );

  const handleEditDeliveryConfirm = async (payload: EditDeliverySubmission) => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before correcting deliveries.");
      return;
    }
    setSaving(true);
    try {
      const extrasType = payload.extrasType || undefined;
      const batterRuns = payload.runsScored;
      const extrasRuns = extrasType ? (payload.extrasRuns ?? 0) : 0;

      const res = payload.targetBallId
        ? await tournamentService.editBall(matchId, payload.targetBallId, {
            inningsNumber: editInningsNumber,
            batsmanId: payload.batsmanId,
            nonStrikerId: payload.nonStrikerId,
            bowlerId: payload.bowlerId,
            runsScored: batterRuns,
            isBoundary: Boolean(payload.isBoundary),
            isSix: Boolean(payload.isSix),
            extrasType: extrasType || "",
            extrasRuns,
            isWicket: Boolean(payload.isWicket),
            dismissalType: payload.isWicket ? payload.dismissalType : undefined,
            dismissedPlayerId: payload.isWicket ? payload.dismissedPlayerId : undefined,
            commentary: `[Corrected] ${payload.reason}`,
            reason: payload.reason,
            expectedVersion: matchVersionRef.current ?? state?.matchVersion,
            fencingToken: fencingTokenRef.current,
          })
        : await tournamentService.correctLastBall(matchId, {
            matchId,
            inningsNumber: editInningsNumber,
            batsmanId: payload.batsmanId || batsmanId || 0,
            nonStrikerId: payload.nonStrikerId || nonStrikerId || undefined,
            bowlerId: payload.bowlerId || bowlerId || 0,
            runsScored: batterRuns,
            isBoundary: Boolean(payload.isBoundary),
            isSix: Boolean(payload.isSix),
            extrasType,
            extrasRuns,
            commentary: `[Corrected] ${payload.reason}`,
            commandId: crypto.randomUUID(),
            expectedVersion: matchVersionRef.current ?? state?.matchVersion,
            fencingToken: fencingTokenRef.current,
          });
      if (res?.matchVersion != null) {
        matchVersionRef.current = res.matchVersion;
      }
      const finalState = await tournamentService.getLiveMatchState(matchId);
      if (finalState?.matchVersion != null) {
        matchVersionRef.current = finalState.matchVersion;
      }
      setState(finalState);
      if (finalState?.status !== "COMPLETED") {
        setShowResultDashboard(false);
      }
      if (finalState?.batsmanOnStrikeId) setBatsmanId(finalState.batsmanOnStrikeId);
      if (finalState?.batsmanNonStrikeId) setNonStrikerId(finalState.batsmanNonStrikeId);
      if (finalState?.currentBowlerId) setBowlerId(finalState.currentBowlerId);
      appendAuditLog({
        action: "EDIT_DELIVERY",
        description: `Corrected ${payload.targetLabel} to ${payload.runsScored} run(s)${payload.extrasType ? ` (${payload.extrasType})` : ""}${payload.isWicket ? " [WICKET]" : ""}`,
        reason: payload.reason,
      });
      setShowEditModal(false);
      setEditingBallId(undefined);
      setLastBallToast("Delivery corrected");
      toast.success("Delivery corrected & logged in audit history");
    } catch (err: any) {
      toast.error(err?.message || "Failed to apply correction");
    } finally {
      setSaving(false);
    }
  };

  const handleWicketSubmit = async (payload: WicketFormSubmission) => {
    await recordBall(payload.runsCompleted, {
      isWicket: true,
      dismissalType: payload.dismissalType,
      dismissedPlayerId: payload.dismissedPlayerId,
      fielderId: payload.fielderId,
      battersCrossed: payload.battersCrossed,
      incomingBatterId: payload.incomingBatterId,
    });
  };

  const handleExtraSubmit = async (payload: ExtraFormSubmission) => {
    const impact = computeExtraImpact(
      payload.extrasType,
      payload.additionalRuns,
      houseRulesEnabled && houseRules.noExtraRuns,
      houseRulesEnabled && houseRules.noFreeHits
    );
    const batterRuns = payload.extrasType === "NO_BALL" ? payload.additionalRuns : 0;
    const extrasRuns = impact.teamRuns - batterRuns;
    await recordBall(batterRuns, {
      extrasType: payload.extrasType,
      extrasRuns,
      isBoundary: payload.isBoundary,
      isSix: payload.isSix,
    });
  };

  const getTeamInnings = (teamId: number | undefined, teamName: string) => {
    if (!state) return undefined;
    const innings = [state.innings1, state.innings2];
    const byId =
      teamId != null ? innings.find((item) => Number(item.battingTeamId) === Number(teamId)) : undefined;
    if (byId) return byId;
    const normalizedName = teamName.trim().toLowerCase();
    return innings.find((item) => item.battingTeamName?.trim().toLowerCase() === normalizedName);
  };

  const inningsA = getTeamInnings(state?.teamAId, state?.teamAName || teamAName || "Team A");
  const inningsB = getTeamInnings(state?.teamBId, state?.teamBName || teamBName || "Team B");
  const scoreA = inningsA
    ? `${inningsA.totalRuns}/${inningsA.totalWickets} (${inningsA.totalOvers} ov)`
    : "0/0 (0.0 ov)";
  const scoreB = inningsB
    ? `${inningsB.totalRuns}/${inningsB.totalWickets} (${inningsB.totalOvers} ov)`
    : "0/0 (0.0 ov)";
  const runsA = inningsA?.totalRuns ?? 0;
  const runsB = inningsB?.totalRuns ?? 0;
  const winnerName =
    runsA === runsB
      ? "Tie"
      : runsA > runsB
        ? state?.teamAName || teamAName || "Team A"
        : state?.teamBName || teamBName || "Team B";

  const handleSwapSides = async () => {
    if (!state) return;
    const currentWinnerSide =
      tossWinnerSide || (state.tossWinnerTeamId === state.teamAId ? "A" : "B");
    const nextWinnerSide = currentWinnerSide === "A" ? "B" : "A";
    const nextWinnerId = nextWinnerSide === "A" ? state.teamAId : state.teamBId;
    const currentDecision = (tossDecision || state.tossDecision || "BAT") as "BAT" | "BOWL";
    if (!nextWinnerId) {
      toast.error("Both teams must be present to swap sides.");
      return;
    }

    setTossSaving(true);
    try {
      await tournamentService.recordMatchToss(matchId, {
        tossWinnerTeamId: nextWinnerId,
        tossDecision: currentDecision,
      });
      const updated = await tournamentService.getLiveMatchState(matchId);
      if (updated?.matchVersion != null) {
        matchVersionRef.current = updated.matchVersion;
      }
      setState(updated);
      setTossWinnerSide(nextWinnerSide);
      setTossDecision(currentDecision);
      setBatsmanId(0);
      setNonStrikerId(0);
      setBowlerId(0);
      const newBattingTeamName =
        nextWinnerSide === "A" ? state.teamAName || "Team A" : state.teamBName || "Team B";
      toast.success(`Swapped sides! ${newBattingTeamName} is now batting first.`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to swap sides");
    } finally {
      setTossSaving(false);
    }
  };

  const declareMatchCompleted = async () => {
    if (!state || !inningsA || !inningsB) {
      toast.error(
        "Both innings need to be recorded before declaring a winner. For rain or no-result outcomes, use Match Actions."
      );
      return;
    }
    const inningsStarted = (innings: typeof state.innings1) =>
      innings.totalRuns > 0 || innings.totalWickets > 0 || innings.totalOvers !== "0.0";
    if (!inningsStarted(inningsA) || !inningsStarted(inningsB)) {
      toast.error("Both innings need scoring data before the match can be completed.");
      return;
    }

    const resultType = runsA === runsB ? "TIE" : "WIN";
    const winnerTeamId =
      runsA === runsB ? null : runsA > runsB ? state.teamAId : state.teamBId;
    if (resultType === "WIN" && winnerTeamId == null) {
      toast.error("Winner team details are missing. Use Match Actions to enter the final result.");
      return;
    }

    setCompletingMatch(true);
    try {
      const result = {
        matchId,
        winnerTeamId,
        resultType,
        scoreTeamA: scoreA,
        scoreTeamB: scoreB,
        tossWinnerTeamId: state.tossWinnerTeamId,
        tossDecision: state.tossDecision,
        matchNotes: "Match declared completed from the live cricket scorer.",
        matchSummary: `${state.teamAName || teamAName || "Team A"} ${scoreA}; ${state.teamBName || teamBName || "Team B"} ${scoreB}`,
      };

      await tournamentService.recordDetailedResult(result);
      toast.success(
        resultType === "TIE"
          ? "Match declared complete as a tie."
          : `${winnerName} declared the winner.`
      );
      setShowCompleteConfirm(false);
      setShowResultDashboard(true);
      playSound("win");
      try {
        const updated = await tournamentService.getLiveMatchState(matchId);
        setState(updated ? { ...updated, status: "COMPLETED" } : null);
      } catch {}
    } catch (err: any) {
      toast.error(err?.message || "Could not declare the match completed.");
    } finally {
      setCompletingMatch(false);
    }
  };

  const handleFixCompletedMatchError = async () => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before reopening the match.");
      return;
    }
    setSaving(true);
    try {
      await tournamentService.undoLastBall(matchId, state?.currentInnings ?? inningsNumber, {
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      const s = await tournamentService.getLiveMatchState(matchId);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      setShowResultDashboard(false);
      toast.success("Final delivery undone. Match reopened for corrections.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to reopen and undo delivery");
    } finally {
      setSaving(false);
    }
  };

  const handleReopenCompletedMatch = async () => {
    setSaving(true);
    try {
      if (leaseStatus !== "active" || fencingTokenRef.current == null) {
        await claimLease(true);
        if (!activeLeaseRef.current || fencingTokenRef.current == null) {
          toast.error(leaseMessage || "Could not acquire scorer lease to reopen match.");
          return;
        }
      }
      const s = await tournamentService.reopenCricketMatch(matchId, {
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      setInningsNumber(s.currentInnings === 2 ? 2 : 1);
      setShowResultDashboard(false);
      toast.success("Match reopened to LIVE. You can continue feeding scoring or edit deliveries.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to reopen match");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishResultToFeed = async () => {
    setSaving(true);
    try {
      await tournamentService.publishMatchResultToFeed(matchId);
      toast.success("Match result posted / updated on the community feed!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to post result to community feed");
    } finally {
      setSaving(false);
    }
  };

  const startSecondInnings = async () => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before starting the innings.");
      return;
    }
    setSaving(true);
    try {
      const s = await tournamentService.startInnings(matchId, 2, {
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      setShowInningsBreak(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to start the second innings");
    } finally {
      setSaving(false);
    }
  };

  const togglePause = async () => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before pausing.");
      return;
    }
    const next = !isPaused;
    setSaving(true);
    try {
      const s = await tournamentService.setScoringPaused(matchId, next, fencingTokenRef.current);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      appendAuditLog({
        action: next ? "PAUSE_MATCH" : "RESUME_MATCH",
        description: next ? "Scorer paused match" : "Scorer resumed match",
      });
    } catch (err: any) {
      toast.error(err?.message || "Failed to change the pause state");
    } finally {
      setSaving(false);
    }
  };

  const handleFixInnings1Error = async () => {
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before undoing deliveries.");
      return;
    }
    setSaving(true);
    try {
      await tournamentService.undoLastBall(matchId, 1, {
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      const s = await tournamentService.getLiveMatchState(matchId);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
      setInningsNumber(1);
      setShowInningsBreak(false);
      toast.success("Last delivery of 1st innings undone. Resumed 1st innings scoring.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to undo 1st innings delivery");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    setShowCloseConfirm(true);
  };

  const inn = state ? (inningsNumber === 1 ? state.innings1 : state.innings2) : null;
  const ballsRemaining = state && inn ? remainingBalls(inn.totalOvers, state.oversLimit || 20) : 0;
  const runsNeeded =
    state?.target != null && inn && inningsNumber === 2
      ? Math.max(0, state.target - inn.totalRuns)
      : null;
  const requiredRate =
    state?.target != null && inn && inningsNumber === 2
      ? requiredRunRate(state.target, inn.totalRuns, inn.totalOvers, state.oversLimit || 20)
      : null;

  const battingTeamPlayers = useMemo(
    () =>
      players.filter((p) => {
        if (!state) return true;
        return p.teamId === inn?.battingTeamId;
      }),
    [players, state, inn?.battingTeamId]
  );

  const bowlingTeamPlayers = useMemo(
    () =>
      players.filter((p) => {
        if (!state) return true;
        const bowlingTeamId =
          inn?.battingTeamId === state.teamAId ? state.teamBId : state.teamAId;
        return p.teamId === bowlingTeamId;
      }),
    [players, state, inn?.battingTeamId]
  );

  const availableBatsmen = useMemo(
    () =>
      battingTeamPlayers.filter((p) => {
        if (!inn) return true;
        const dismissed = inn.batters.filter((b) => b.isOut).map((b) => b.playerId);
        return !dismissed.includes(p.id) && p.id !== batsmanId && p.id !== nonStrikerId;
      }),
    [battingTeamPlayers, inn, batsmanId, nonStrikerId]
  );

  const syncHealth: SyncHealth = syncFailed
    ? "failed"
    : !isOnline
      ? "offline"
      : queuedBalls.length > 0 || isSyncingQueue
        ? "pending"
        : wsConnected
          ? "live"
          : "pending";

  if (loading) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 backdrop-blur-sm">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="mb-1 text-sm font-bold text-slate-800">Cricket Scoring Issue Detected</h3>
          <p className="mb-4 text-xs leading-relaxed text-slate-500">{error}</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                void fetchState();
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Connection</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmergencyModal(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Score Manually (Emergency Mode)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
            >
              Close
            </button>
          </div>
        </div>

        <EmergencyScoreModal
          isOpen={showEmergencyModal}
          onClose={() => setShowEmergencyModal(false)}
          matchId={matchId}
          configId={configId}
          sportType="CRICKET"
          teamAName={teamAName || "Team A"}
          teamBName={teamBName || "Team B"}
          currentPeriod={inningsNumber}
          onSuccess={() => {
            void fetchState();
            onClose();
          }}
        />
      </div>
    );
  }

  const scorerTeamAName = state?.teamAName || teamAName || "Team A";
  const scorerTeamBName = state?.teamBName || teamBName || "Team B";
  const battingTeamName =
    inn?.battingTeamName ||
    (inn?.battingTeamId === state?.teamAId ? scorerTeamAName : scorerTeamBName);
  const bowlingTeamName =
    inn?.battingTeamId === state?.teamAId ? scorerTeamBName : scorerTeamAName;
  const battingTeamColor = state
    ? inn?.battingTeamId === state.teamAId
      ? state.teamAColor || "#4f46e5"
      : state.teamBColor || "#ec4899"
    : "#4f46e5";

  const tossWinnerTeamName = state?.tossWinnerTeamId
    ? state.tossWinnerTeamId === state.teamAId
      ? scorerTeamAName
      : scorerTeamBName
    : null;

  const targetRuns = (state?.innings1?.totalRuns ?? 0) + 1;
  const inn1Started = Boolean(
    state?.innings1 &&
      ((state.innings1.totalRuns ?? 0) > 0 ||
        (state.innings1.totalWickets ?? 0) > 0 ||
        oversStringToBalls(state.innings1.totalOvers || "0.0") > 0)
  );
  const isTargetAchieved = Boolean(
    inningsNumber === 2 &&
      state &&
      inn1Started &&
      (state.innings2?.totalRuns ?? 0) >= targetRuns
  );

  const isScoringDisabled =
    saving ||
    isTargetAchieved ||
    leaseStatus !== "active" ||
    (!fastMode && battingTeamPlayers.length > 0 && (!batsmanId || !bowlerId));

  const legalBallsInOver = inn ? getLegalBallsInCurrentOver(inn.totalOvers) : 0;
  const ballsPerOver = state?.ballsPerOver || houseRules.ballsPerOver || 6;
  const maxOversPerBowler =
    state?.maxOversPerBowler ||
    houseRules.maxOversPerBowler ||
    Math.ceil((state?.oversLimit || 20) / 5);
  const freeHit = inn
    ? isFreeHitActive(inn.thisOver, state?.recentBalls, houseRulesEnabled && houseRules.noFreeHits)
    : false;
  const strikerStat = inn?.batters.find((b) => b.playerId === batsmanId);
  const nonStrikerStat = inn?.batters.find((b) => b.playerId === nonStrikerId);
  const partnership = calculateCurrentPartnership(
    state?.recentBalls,
    inningsNumber,
    strikerStat,
    nonStrikerStat
  );

  const tournamentLabel = [
    tournamentName || state?.tournamentName,
    eventName || state?.eventName || "Live Scorer",
  ]
    .filter(Boolean)
    .join(" · ");

  const hasCustomRules = Boolean(
    houseRulesEnabled &&
      (houseRules.noExtraRuns ||
        houseRules.noFreeHits ||
        (houseRules.ballsPerOver && houseRules.ballsPerOver !== 6))
  );

  // Minimized floating bar
  if (isMinimized && state && inn) {
    return (
      <div className="fixed bottom-4 right-4 z-[60] flex items-center gap-3 rounded-2xl border border-indigo-200 bg-white px-4 py-2.5 font-sans text-left text-slate-900 shadow-2xl">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-black text-white">
          ⚡
        </span>
        <div>
          <div className="text-xs font-black text-slate-900">
            {battingTeamName}:{" "}
            <span className="font-mono text-indigo-700">
              {inn.totalRuns}/{inn.totalWickets}
            </span>{" "}
            <span className="text-[11px] font-semibold text-slate-500">({inn.totalOvers} ov)</span>
          </div>
          <div className="text-[10px] font-medium text-slate-500">
            {scorerTeamAName} vs {scorerTeamBName}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-indigo-700"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span>Expand</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-stretch justify-center overflow-hidden bg-slate-950/65 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={handleClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="live-scorer-title"
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-white font-sans text-left text-slate-900 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:max-w-3xl sm:rounded-3xl sm:border sm:border-slate-200 lg:max-w-6xl"
        onClick={(e) => e.stopPropagation()}
      >
        <ScoringHeader
          tournamentLabel={tournamentLabel}
          matchTitle={`${scorerTeamAName} vs ${scorerTeamBName}`}
          venueName={venueName}
          roundName={roundName || state?.roundName}
          inningsNumber={inningsNumber}
          matchStatus={state?.status || "IN_PROGRESS"}
          scorerName={scorerName}
          syncHealth={syncHealth}
          queuedCount={queuedBalls.length}
          isSyncing={isSyncingQueue}
          isPaused={isPaused}
          isWakeLocked={isWakeLocked}
          hasCustomRules={hasCustomRules}
          onRetrySync={() => void flushOfflineQueue()}
          onShare={() => setShowShareCardModal(true)}
          onOpenRules={() => setShowHouseRulesModal(true)}
          onMinimize={() => setIsMinimized(true)}
          onClose={handleClose}
        />

        <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-2.5 pb-24 sm:space-y-3 sm:p-5 sm:pb-5">
          {/* Scorer Lease Enforcement Banner */}
          {leaseStatus !== "active" && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
              <div className="flex min-w-0 items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="truncate font-bold">
                  {leaseStatus === "claiming"
                    ? "Claiming official scorer lease..."
                    : leaseMessage || "Unauthorized / Scorer lease inactive. Keypad is locked."}
                </span>
              </div>
              {leaseStatus !== "claiming" && (
                <button
                  type="button"
                  onClick={() => void claimLease(leaseStatus === "conflict")}
                  className="shrink-0 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-rose-700"
                >
                  {leaseStatus === "conflict" ? "Take Over Lease" : "Retry Lease"}
                </button>
              )}
            </div>
          )}

          {/* Paused Banner */}
          {isPaused && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <Pause className="h-4 w-4 text-amber-600" />
                <span>Match is currently paused. Resume to record next delivery.</span>
              </div>
              <button
                type="button"
                onClick={() => void togglePause()}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white"
              >
                <Play className="h-3 w-3" /> Resume
              </button>
            </div>
          )}

          {/* Offline / Sync Failed Banner */}
          {(!isOnline || syncFailed) && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
              <span className="font-semibold">
                {!isOnline
                  ? `Offline scoring active — ${queuedBalls.length} delivery event(s) queued locally.`
                  : `Sync failed for queued deliveries (${queuedBalls.length} pending).`}
              </span>
              {isOnline && queuedBalls.length > 0 && (
                <button
                  type="button"
                  onClick={() => void flushOfflineQueue()}
                  className="shrink-0 rounded-xl bg-amber-600 px-3 py-1 text-[11px] font-extrabold text-white"
                >
                  Retry Sync
                </button>
              )}
            </div>
          )}

          {/* Toss Setup Bar (Pre-first-ball) */}
          {state && canEditToss && (!state.tossWinnerTeamId || isEditingToss) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/75 p-3 sm:p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <img
                    src="/coin-tails.png"
                    alt="Coin"
                    className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-amber-400"
                  />
                  <div className="min-w-0">
                    <p className="m-0 truncate text-xs font-extrabold text-amber-950">
                      Cricket Toss Setup
                    </p>
                    <p className="m-0 truncate text-[10px] text-amber-800">
                      Save winner &amp; decision before ball 1.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowTossModal(true)}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-200/80 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-amber-300"
                  >
                    🪙 Flip 3D Coin
                  </button>
                  {state.tossWinnerTeamId && (
                    <button
                      type="button"
                      onClick={() => setIsEditingToss(false)}
                      className="text-[11px] font-bold text-amber-800 underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
                <select
                  aria-label="Toss won by"
                  value={tossWinnerSide}
                  onChange={(e) => setTossWinnerSide(e.target.value as "A" | "B" | "")}
                  className="min-w-0 w-full rounded-xl border border-amber-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="">Toss won by...</option>
                  <option value="A">{state.teamAName}</option>
                  <option value="B">{state.teamBName}</option>
                </select>
                <select
                  aria-label="Toss decision"
                  value={tossDecision}
                  onChange={(e) => setTossDecision(e.target.value as "BAT" | "BOWL" | "")}
                  className="min-w-0 w-full rounded-xl border border-amber-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="">Decision...</option>
                  <option value="BAT">Bat first</option>
                  <option value="BOWL">Bowl first</option>
                </select>
                <button
                  type="button"
                  onClick={handleSwapSides}
                  disabled={tossSaving}
                  className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>Swap</span>
                </button>
                <button
                  type="button"
                  onClick={saveToss}
                  disabled={tossSaving || !tossWinnerSide || !tossDecision}
                  className="min-h-9 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {tossSaving ? "Saving..." : "Save Toss"}
                </button>
              </div>
            </div>
          )}

          {state && canEditToss && state.tossWinnerTeamId && !isEditingToss && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-3 py-2 text-xs sm:px-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <img
                  src="/coin-tails.png"
                  alt="Toss Coin"
                  className="h-5 w-5 shrink-0 rounded-full object-cover ring-1 ring-emerald-400"
                />
                <span className="truncate font-bold text-emerald-950">
                  {tossWinnerTeamName} won toss ·{" "}
                  <strong className="uppercase">
                    {state.tossDecision === "BOWL" ? "bowl" : "bat"}
                  </strong>{" "}
                  first
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowTossModal(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                >
                  🪙 Re-Toss
                </button>
                <button
                  type="button"
                  onClick={handleSwapSides}
                  disabled={tossSaving}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2 py-1 text-[11px] font-bold text-indigo-700"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  <span className="hidden sm:inline">Swap Sides</span>
                  <span className="sm:hidden">Swap</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingToss(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2 py-1 text-[11px] font-bold text-emerald-800"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          )}

          {/* Innings Switcher + Fast Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <span className="hidden text-[11px] font-bold text-slate-500 sm:inline">View:</span>
              {[1, 2].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setInningsNumber(n);
                    setShowInningsBreak(false);
                    setShowResultDashboard(false);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition sm:rounded-xl sm:px-3 sm:text-xs ${
                    inningsNumber === n && !showInningsBreak && !showResultDashboard
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <span className="sm:hidden">Inn {n}</span>
                  <span className="hidden sm:inline">Innings {n}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setShowInningsBreak(!showInningsBreak);
                  setShowResultDashboard(false);
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition sm:rounded-xl sm:px-3 sm:text-xs ${
                  showInningsBreak
                    ? "border border-amber-300 bg-amber-100 text-amber-900"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <Coffee className="h-3 w-3 text-amber-600 sm:h-3.5 sm:w-3.5" />
                <span>Break</span>
              </button>
              {state?.status === "COMPLETED" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowResultDashboard(true);
                    setShowInningsBreak(false);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition sm:rounded-xl sm:px-3 sm:text-xs ${
                    showResultDashboard
                      ? "border border-emerald-300 bg-emerald-100 text-emerald-900"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Trophy className="h-3 w-3 text-amber-500 sm:h-3.5 sm:w-3.5" />
                  <span>Result</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleFastMode}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition sm:gap-1.5 sm:rounded-xl sm:px-3 sm:text-xs ${
                fastMode
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Zap className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${fastMode ? "fill-amber-500 text-amber-600" : "text-slate-400"}`} />
              <span className="sm:hidden">{fastMode ? "Fast" : "Players"}</span>
              <span className="hidden sm:inline">{fastMode ? "Fast Mode (1-Tap)" : "Player Stats Mode"}</span>
            </button>
          </div>

          {/* Main Content: Result / Innings Break / Live Console */}
          {showResultDashboard && state ? (
            <div className="relative space-y-5 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 p-5 text-white shadow-2xl">
              <ConfettiCanvas
                primaryColor={
                  runsA >= runsB ? state.teamAColor || "#10b981" : state.teamBColor || "#6366f1"
                }
              />
              <div className="py-3 text-center">
                <div className="mb-2 inline-flex rounded-2xl border border-amber-500/30 bg-amber-500/20 p-3 text-amber-400">
                  <Trophy className="h-9 w-9" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Match Concluded
                </div>
                <h2 className="mt-1 text-2xl font-black tracking-tight text-white">
                  {runsA === runsB ? "Match Tied!" : `${winnerName} Victorious!`}
                </h2>
                <p className="mt-1 text-xs font-semibold text-emerald-400">
                  {runsA === runsB
                    ? "Equal scores across both innings"
                    : `${winnerName} won (${runsA > runsB ? `${runsA - runsB} runs` : `${10 - (inningsB?.totalWickets || 0)} wickets`})`}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center gap-2">
                    <TeamLogoBadge
                      name={scorerTeamAName}
                      logoUrl={state?.teamALogo}
                      colorHex={state?.teamAColor || "#4f46e5"}
                      teamId={state?.teamAId}
                      className="w-6 h-6 border border-white/15"
                      textClassName="text-[9px] font-bold"
                      roundedClassName="rounded-md"
                    />
                    <span className="text-xs font-semibold text-slate-300 truncate">{scorerTeamAName}</span>
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-black">{scoreA}</div>
                  <div className="text-[11px] text-slate-400">
                    Run Rate: {inningsA?.runRate || "0.00"}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center gap-2">
                    <TeamLogoBadge
                      name={scorerTeamBName}
                      logoUrl={state?.teamBLogo}
                      colorHex={state?.teamBColor || "#0d9488"}
                      teamId={state?.teamBId}
                      className="w-6 h-6 border border-white/15"
                      textClassName="text-[9px] font-bold"
                      roundedClassName="rounded-md"
                    />
                    <span className="text-xs font-semibold text-slate-300 truncate">{scorerTeamBName}</span>
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-black">{scoreB}</div>
                  <div className="text-[11px] text-slate-400">
                    Run Rate: {inningsB?.runRate || "0.00"}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center justify-between gap-2.5 border-t border-slate-800 pt-3 sm:flex-row">
                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  <button
                    type="button"
                    onClick={handleReopenCompletedMatch}
                    disabled={saving}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50 sm:flex-none cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>Resume Scoring (Reopen)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void openEditDeliveryModal(undefined, state?.innings2?.totalOvers && state.innings2.totalOvers !== "0.0" ? 2 : 1)}
                    disabled={saving || leaseStatus !== "active"}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3.5 py-2.5 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50 sm:flex-none cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                    <span>Edit Any Ball</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFixCompletedMatchError}
                    disabled={saving}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 sm:flex-none cursor-pointer"
                  >
                    <Undo2 className="h-4 w-4" />
                    <span>Fix Scoring Error (Reopen & Undo)</span>
                  </button>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <button
                    type="button"
                    onClick={handlePublishResultToFeed}
                    disabled={saving}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 sm:flex-none cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Post / Update Feed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowShareCardModal(true)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 sm:flex-none cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share Match Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700 sm:flex-none cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          ) : showInningsBreak && state ? (
            <InningsBreakDashboard
              state={state}
              teamAName={scorerTeamAName}
              teamBName={scorerTeamBName}
              oversLimit={state.oversLimit}
              onStartSecondInnings={() => void startSecondInnings()}
              onFixInnings1={handleFixInnings1Error}
              onShareCard={() => setShowShareCardModal(true)}
              onClose={() => setShowInningsBreak(false)}
            />
          ) : state && inn ? (
            <div className="flex flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-12 lg:gap-4">
              {/* LEFT CONSOLE (Desktop 7 cols; on mobile/tablet children interleave via order-*) */}
              <div className="contents lg:col-span-7 lg:flex lg:flex-col lg:space-y-3">
                <div className="order-1 space-y-2 sm:space-y-3">
                  <ScoreboardHero
                    state={state}
                    innings={inn}
                    inningsNumber={inningsNumber}
                    battingTeamName={battingTeamName}
                    bowlingTeamName={bowlingTeamName}
                    battingTeamColor={battingTeamColor}
                    partnership={partnership}
                    runsNeeded={runsNeeded}
                    ballsRemaining={ballsRemaining}
                    requiredRate={requiredRate}
                    tossWinnerName={tossWinnerTeamName}
                  />

                  {!fastMode && battingTeamPlayers.length > 0 && (!batsmanId || !bowlerId) && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/75 px-3 py-1.5 text-[11px] font-semibold text-indigo-800 sm:rounded-2xl sm:px-3.5 sm:py-2 sm:text-xs">
                      Select Striker &amp; Bowler below to unlock keypad, or switch to <strong>Fast</strong>.
                    </div>
                  )}

                  {isTargetAchieved && state.status !== "COMPLETED" && (
                    <div className="space-y-2 rounded-2xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 p-3.5 text-center shadow-md sm:p-4">
                      <div className="flex items-center justify-center gap-2 text-emerald-700">
                        <Trophy className="h-5 w-5" />
                        <span className="text-sm font-black uppercase tracking-wider text-slate-900">
                          Target Achieved!
                        </span>
                      </div>
                      <p className="m-0 text-xs font-bold text-slate-700">
                        {state.innings2?.battingTeamName || "Chasing Team"} reached{" "}
                        {state.innings2?.totalRuns} to win by{" "}
                        {10 - (state.innings2?.totalWickets || 0)} wickets!
                      </p>
                      <button
                        type="button"
                        disabled={completingMatch}
                        onClick={declareMatchCompleted}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Trophy className="h-4 w-4" />
                        <span>Declare Match Completed & Celebrate</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="order-3">
                  <CurrentOverStrip
                    innings={inn}
                    inningsNumber={inningsNumber}
                    recentBalls={state.recentBalls || []}
                    legalBallsInOver={legalBallsInOver}
                    ballsPerOver={ballsPerOver}
                    isFreeHit={freeHit}
                    onEditLastBall={() => void openEditDeliveryModal()}
                    onEditBall={(id) => void openEditDeliveryModal(id)}
                  />
                </div>

                <div className="order-4">
                  <BallKeypad
                    disabled={isScoringDisabled}
                    saving={saving}
                    isPaused={isPaused}
                    lastBallToast={lastBallToast}
                    noExtraRuns={houseRulesEnabled && houseRules.noExtraRuns}
                    canUndo={leaseStatus === "active"}
                    onRecordRun={(r) =>
                      void recordBall(r, { isBoundary: r === 4 || r === 6, isSix: r === 6 })
                    }
                    onOpenExtra={(t) => setExtraModalType(t)}
                    onOpenWicket={() => setShowWicketModal(true)}
                    onUndo={() => void handleUndo()}
                    onEditLastBall={() => void openEditDeliveryModal()}
                    onSwapStrike={() => {
                      const temp = batsmanId;
                      setBatsmanId(nonStrikerId);
                      setNonStrikerId(temp);
                    }}
                    onTogglePause={() => void togglePause()}
                    onCompleteOver={() => {
                      setCompletedOverInfo({
                        overNum: parseInt(inn.totalOvers.split(".")[0] || "0", 10) + 1,
                        runs: calculateOverRuns(inn.thisOver || []),
                      });
                      setShowNextBowlerModal(true);
                    }}
                    onDeclareInnings={() => setShowDeclareInningsConfirm(true)}
                    onOpenMatchActions={() => setShowMatchActions(true)}
                  />
                </div>

                {state.status !== "COMPLETED" && (
                  <button
                    type="button"
                    onClick={() => setShowCompleteConfirm(true)}
                    disabled={!state || completingMatch || saving}
                    className="order-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Declare Match Completed</span>
                  </button>
                )}
              </div>

              {/* RIGHT STATS & TABS (Desktop 5 cols; PlayerStatCards order-2 right under Scoreboard on mobile/tablet) */}
              <div className="contents lg:col-span-5 lg:flex lg:flex-col lg:space-y-3">
                <div className="order-2">
                  <PlayerStatCards
                    innings={inn}
                    batsmanId={batsmanId}
                    nonStrikerId={nonStrikerId}
                    bowlerId={bowlerId}
                    battingTeamPlayers={battingTeamPlayers}
                    bowlingTeamPlayers={bowlingTeamPlayers}
                    maxOversPerBowler={maxOversPerBowler}
                    onChangeStriker={setBatsmanId}
                    onChangeNonStriker={setNonStrikerId}
                    onChangeBowler={setBowlerId}
                    onSwapStrikers={() => {
                      const temp = batsmanId;
                      setBatsmanId(nonStrikerId);
                      setNonStrikerId(temp);
                    }}
                    onOpenReplaceBatter={() => setShowReplaceBatterModal(true)}
                    onOpenNextBowler={() => {
                      setCompletedOverInfo({
                        overNum:
                          legalBallsInOver >= ballsPerOver
                            ? parseInt(inn.totalOvers.split(".")[0] || "0", 10) + 1
                            : parseInt(inn.totalOvers.split(".")[0] || "0", 10),
                        runs: calculateOverRuns(inn.thisOver || []),
                      });
                      setShowNextBowlerModal(true);
                    }}
                  />
                </div>

                <div className="order-6 flex flex-1 flex-col">
                  <MatchLiveTabs
                    activeTab={activeTab}
                    onChangeTab={setActiveTab}
                    innings={inn}
                    inningsNumber={inningsNumber}
                    recentBalls={state.recentBalls || []}
                    partnership={partnership}
                    auditLogs={auditLogs}
                    queuedEvents={queuedBalls}
                    currentBowlerId={bowlerId}
                    maxOversPerBowler={maxOversPerBowler}
                    onEditBall={(id) => void openEditDeliveryModal(id)}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Mobile Sticky One-Handed Bottom Action Bar */}
        {state && inn && !showInningsBreak && !showResultDashboard && (
          <div
            style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 gap-1.5 border-t border-slate-200 bg-slate-50/95 px-3 pt-2 backdrop-blur-sm sm:hidden"
          >
            <button
              type="button"
              onClick={() => void handleUndo()}
              disabled={saving || leaseStatus !== "active"}
              className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700 disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={() => void openEditDeliveryModal()}
              className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
            >
              <Edit3 className="h-3.5 w-3.5" /> Edit
            </button>
            <button
              type="button"
              onClick={() => {
                const temp = batsmanId;
                setBatsmanId(nonStrikerId);
                setNonStrikerId(temp);
              }}
              className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 text-[11px] font-bold text-indigo-700"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" /> Swap
            </button>
            <button
              type="button"
              onClick={() => setShowDeclareInningsConfirm(true)}
              className="flex min-h-10 items-center justify-center gap-1 rounded-xl bg-indigo-600 text-[11px] font-extrabold text-white"
            >
              <Flag className="h-3.5 w-3.5" /> End Inn
            </button>
          </div>
        )}
      </section>

      {/* Focused Sub-Modals */}
      <WicketModal
        isOpen={showWicketModal}
        onClose={() => setShowWicketModal(false)}
        overLabel={inn ? `${parseInt(inn.totalOvers.split(".")[0] || "0", 10) + 1}.${legalBallsInOver + 1}` : "1.1"}
        isFreeHit={freeHit}
        strikerId={batsmanId}
        nonStrikerId={nonStrikerId}
        battingTeamPlayers={battingTeamPlayers}
        bowlingTeamPlayers={bowlingTeamPlayers}
        availableIncomingBatters={availableBatsmen}
        saving={saving}
        onConfirm={handleWicketSubmit}
      />

      {extraModalType && inn && (
        <ExtraRunsModal
          isOpen={Boolean(extraModalType)}
          initialType={extraModalType}
          onClose={() => setExtraModalType(null)}
          noExtraRunsRule={houseRulesEnabled && houseRules.noExtraRuns}
          noFreeHitsRule={houseRulesEnabled && houseRules.noFreeHits}
          currentTeamRuns={inn.totalRuns}
          currentTeamWickets={inn.totalWickets}
          saving={saving}
          onConfirm={handleExtraSubmit}
        />
      )}

      <NextBowlerModal
        isOpen={showNextBowlerModal}
        onClose={() => setShowNextBowlerModal(false)}
        completedOverNumber={completedOverInfo.overNum}
        overRunsSummary={completedOverInfo.runs}
        currentBowlerId={bowlerId}
        bowlingTeamPlayers={bowlingTeamPlayers}
        innings={inn}
        maxOversPerBowler={maxOversPerBowler}
        onSelectBowler={(id) => {
          setBowlerId(id);
          toast.success("Next bowler assigned");
        }}
      />

      <EditDeliveryModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingBallId(undefined);
        }}
        recentBalls={editableInningsBalls}
        inningsNumber={editInningsNumber}
        initialBallId={editingBallId}
        battingTeamPlayers={(() => {
          const targetInn = editInningsNumber === 1 ? state?.innings1 : state?.innings2;
          const batTeamId = targetInn?.battingTeamId;
          return batTeamId ? players.filter((p) => !p.teamId || p.teamId === batTeamId) : battingTeamPlayers;
        })()}
        bowlingTeamPlayers={(() => {
          const targetInn = editInningsNumber === 1 ? state?.innings1 : state?.innings2;
          const batTeamId = targetInn?.battingTeamId;
          const bowlTeamId = state && batTeamId === state.teamAId ? state.teamBId : state?.teamAId;
          return bowlTeamId ? players.filter((p) => !p.teamId || p.teamId === bowlTeamId) : bowlingTeamPlayers;
        })()}
        hasSecondInnings={Boolean(state && ((state.currentInnings ?? 1) >= 2 || (state.innings2 && (state.innings2.totalRuns > 0 || state.innings2.totalWickets > 0 || state.innings2.totalOvers !== "0.0"))))}
        innings1Label={`1st Inn: ${state?.innings1?.battingTeamName || scorerTeamAName}`}
        innings2Label={`2nd Inn: ${state?.innings2?.battingTeamName || scorerTeamBName}`}
        loadingBalls={loadingEditBalls}
        onSwitchInnings={(innNum) => {
          setEditingBallId(undefined);
          void loadDeliveriesForInnings(innNum);
        }}
        saving={saving}
        onConfirm={handleEditDeliveryConfirm}
      />

      <ReplaceBatterModal
        isOpen={showReplaceBatterModal}
        onClose={() => setShowReplaceBatterModal(false)}
        strikerId={batsmanId}
        nonStrikerId={nonStrikerId}
        battingTeamPlayers={battingTeamPlayers}
        availableIncomingBatters={availableBatsmen}
        onReplace={(slot, newId, markRetired) => {
          if (slot === "striker") setBatsmanId(newId);
          else setNonStrikerId(newId);
          if (markRetired) {
            appendAuditLog({
              action: "RETIRE_BATTER",
              description: `Replaced ${slot} (Retired Hurt) with player #${newId}`,
            });
          }
          toast.success("Batter replaced");
        }}
      />

      {/* Declare Innings Complete Confirmation */}
      {showDeclareInningsConfirm && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowDeclareInningsConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 font-sans text-left text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="m-0 text-sm font-black text-slate-900">
              {inningsNumber === 1 ? "End 1st Innings & Start Break?" : "End 2nd Innings?"}
            </h4>
            <p className="mt-1.5 text-xs text-slate-500">
              {inningsNumber === 1
                ? `Lock ${battingTeamName} at ${inn?.totalRuns ?? 0}/${inn?.totalWickets ?? 0} and open the Innings Break target dashboard.`
                : "Proceed to final match completion confirmation."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeclareInningsConfirm(false)}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeclareInningsConfirm(false);
                  appendAuditLog({
                    action: "DECLARE_INNINGS",
                    description: `Declared Innings ${inningsNumber} complete at ${inn?.totalRuns ?? 0}/${inn?.totalWickets ?? 0}`,
                  });
                  if (inningsNumber === 1) setShowInningsBreak(true);
                  else setShowCompleteConfirm(true);
                }}
                className="min-h-10 rounded-xl bg-indigo-600 px-4 text-xs font-extrabold text-white"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Confirmation */}
      {showCloseConfirm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setShowCloseConfirm(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 font-sans text-left text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="m-0 text-sm font-extrabold text-slate-900">Close Live Scorer?</h4>
            <p className="mt-1.5 text-xs text-slate-500">
              {queuedBalls.length > 0
                ? `You have ${queuedBalls.length} unsynced offline deliveries saved locally. Reopen anytime to sync.`
                : "The match continues in the background. You can minimize or reopen anytime."}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Keep Open
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCloseConfirm(false);
                  onClose();
                }}
                className="flex-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
              >
                Close Scorer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Declare Match Completed Confirmation */}
      {showCompleteConfirm && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          onClick={() => !completingMatch && setShowCompleteConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="declare-cricket-complete-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 font-sans text-left text-slate-900 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="declare-cricket-complete-title"
                  className="m-0 text-sm font-extrabold text-slate-900"
                >
                  Declare match completed?
                </h3>
                <p className="mb-0 mt-1 text-xs text-slate-500">
                  This saves the final result and closes live scoring.
                </p>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-semibold text-slate-600">{scorerTeamAName}</span>
                <strong className="shrink-0 font-mono text-slate-900">{scoreA}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-semibold text-slate-600">{scorerTeamBName}</span>
                <strong className="shrink-0 font-mono text-slate-900">{scoreB}</strong>
              </div>
              <div className="border-t border-slate-200 pt-2 font-bold text-emerald-700">
                {runsA === runsB ? "Outcome: Tie" : `Winner: ${winnerName}`}
              </div>
            </div>
            <p className="mb-0 mt-3 text-[10px] leading-relaxed text-slate-500">
              For a rain-affected, abandoned, or no-result match, choose that outcome from Match Actions instead.
            </p>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={completingMatch}
                onClick={() => setShowCompleteConfirm(false)}
                className="min-h-10 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={completingMatch}
                onClick={() => void declareMatchCompleted()}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {completingMatch && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {completingMatch ? "Saving result…" : "Confirm & Complete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Actions Chooser */}
      {showMatchActions && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          onClick={() => setShowMatchActions(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cricket-match-actions-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 font-sans text-left text-slate-900 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3">
              <h3 id="cricket-match-actions-title" className="m-0 text-sm font-extrabold text-slate-900">
                Match Actions
              </h3>
              <p className="mb-0 mt-1 text-xs text-slate-500">
                Manage disputes, rain targets, or manual score overrides.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setShowMatchActions(false);
                  setShowDisputeModal(true);
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-left transition hover:bg-amber-100"
              >
                <Scale className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <span className="block text-xs font-bold text-amber-900">Dispute / Rain</span>
                  <span className="block text-[10px] text-amber-800/80">
                    Open arbitration or apply a rain rule
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMatchActions(false);
                  setShowEmergencyModal(true);
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-left transition hover:bg-indigo-100"
              >
                <Zap className="h-4 w-4 shrink-0 text-indigo-700" />
                <span>
                  <span className="block text-xs font-bold text-indigo-900">Score Override</span>
                  <span className="block text-[10px] text-indigo-800/80">
                    Enter a manual result, walkover, or forfeit
                  </span>
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowMatchActions(false)}
              className="mt-3 min-h-10 w-full rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Existing Supporting Modals */}
      {showDisputeModal && (
        <SportsDisputeModal
          isOpen={showDisputeModal}
          onClose={() => setShowDisputeModal(false)}
          matchId={matchId}
          tournamentName={tournamentName || "Mana Community Cricket"}
          teamAName={state?.innings1?.battingTeamName || scorerTeamAName}
          teamBName={state?.innings2?.battingTeamName || scorerTeamBName}
          sport="Cricket"
          currentScoreSummary={{
            firstInningsRuns: state?.innings1?.totalRuns,
            firstInningsOvers:
              typeof state?.innings1?.totalOvers === "number"
                ? state.innings1.totalOvers
                : parseFloat(state?.innings1?.totalOvers || "20") || 20,
            currentOvers:
              typeof inn?.totalOvers === "number"
                ? inn.totalOvers
                : parseFloat(inn?.totalOvers || "0") || 0,
          }}
          onApplyRuling={(ruling) => {
            if (ruling.revisedMatchConditions?.revisedTargetRuns && state) {
              setState({ ...state, target: ruling.revisedMatchConditions.revisedTargetRuns });
              toast.success(
                `Match target revised to ${ruling.revisedMatchConditions.revisedTargetRuns} runs!`
              );
            }
            setShowDisputeModal(false);
          }}
        />
      )}

      <EmergencyScoreModal
        isOpen={showEmergencyModal}
        onClose={() => setShowEmergencyModal(false)}
        matchId={matchId}
        configId={configId}
        sportType="CRICKET"
        teamAId={state?.teamAId}
        teamBId={state?.teamBId}
        teamAName={scorerTeamAName}
        teamBName={scorerTeamBName}
        currentScoreA={inningsA ? `${inningsA.totalRuns}/${inningsA.totalWickets} (${inningsA.totalOvers} ov)` : null}
        currentScoreB={inningsB ? `${inningsB.totalRuns}/${inningsB.totalWickets} (${inningsB.totalOvers} ov)` : null}
        currentPeriod={inningsNumber}
        onSuccess={() => {
          void fetchState();
          setShowEmergencyModal(false);
        }}
      />

      {showShareCardModal && state && (
        <MatchShareCardModal
          isOpen={showShareCardModal}
          onClose={() => setShowShareCardModal(false)}
          matchId={matchId}
          state={state}
          teamAName={scorerTeamAName}
          teamBName={scorerTeamBName}
        />
      )}

      {showHouseRulesModal && (
        <HouseRulesModal
          isOpen={showHouseRulesModal}
          onClose={() => setShowHouseRulesModal(false)}
          matchId={matchId}
          initialRules={{
            ...houseRules,
            oversLimit: state?.oversLimit || houseRules.oversLimit,
            ballsPerOver: state?.ballsPerOver || houseRules.ballsPerOver,
            maxOversPerBowler: state?.maxOversPerBowler || houseRules.maxOversPerBowler,
          }}
          onSaveRules={handleSaveHouseRules}
        />
      )}

      {showTossModal && state && (
        <TossSetupModal
          isOpen={showTossModal}
          onClose={() => setShowTossModal(false)}
          matchId={matchId}
          teamAId={state.teamAId || 0}
          teamBId={state.teamBId || 0}
          teamAName={state.teamAName}
          teamBName={state.teamBName}
          onSaved={() => {
            void fetchState();
            setShowTossModal(false);
          }}
          sportType="CRICKET"
        />
      )}
    </div>
  );
}
