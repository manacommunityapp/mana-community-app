import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Loader2,
  Undo2,
  AlertTriangle,
  ChevronDown,
  Radio,
  Send,
  Check,
  Sliders,
  Crown,
  Zap,
  RefreshCw,
  ArrowLeftRight,
  Trophy,
  Sparkles,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
  ShieldAlert,
} from "lucide-react";
import { ConfettiCanvas } from "./utils/ConfettiCanvas";
import {
  tournamentService,
  type GenericMatchState,
  type GenericScoreRequest,
} from "../../../services/sports/tournamentService";
import { stompClient } from "../../../services/chat/stompClient";
import {
  SPORT_EVENT_TYPES,
  PERIOD_LABELS,
} from "./utils/sportScoringConstants";
import { toast } from "sonner";
import { MatchScoringRulesModal } from "./MatchScoringRulesModal";
import { EmergencyScoreModal } from "./EmergencyScoreModal";
import { TossSetupModal } from "./TossSetupModal";
import { formatRoundStageLabel, getMatchStage, getStageMeta } from "../../../utils/sportsStageUtils";
import { TeamLogoBadge } from "./teams/TeamLogoBadge";
import { isSetWon, setPointTarget, SET_BASED_SPORT_TYPES } from "./utils/setScoringHelpers";

interface GenericLiveScoringPanelProps {
  matchId: number;
  configId?: number;
  sportType: string; // "BADMINTON", "FOOTBALL", "BASKETBALL", "VOLLEYBALL", "TENNIS", "TABLE_TENNIS"
  roundName?: string;
  tournamentName?: string;
  eventName?: string;
  onClose: () => void;
  teamA: { id: number; name: string; color: string };
  teamB: { id: number; name: string; color: string };
  players?: { id: number; name: string; teamId: number }[];
}

const COLOR_MAP: Record<string, string> = {
  green: "bg-emerald-500 hover:bg-emerald-600 text-white",
  blue: "bg-blue-500 hover:bg-blue-600 text-white",
  red: "bg-red-500 hover:bg-red-600 text-white",
  yellow: "bg-yellow-400 hover:bg-yellow-500 text-black",
  purple: "bg-purple-500 hover:bg-purple-600 text-white",
  indigo: "bg-indigo-500 hover:bg-indigo-600 text-white",
  orange: "bg-orange-500 hover:bg-orange-600 text-white",
  gray: "bg-slate-400 hover:bg-slate-500 text-white",
};

const isSetBased = (sport: string) => SET_BASED_SPORT_TYPES.has(sport);

const isTimedSport = (sport: string) =>
  [
    "FOOTBALL",
    "SOCCER",
    "BASKETBALL",
    "KABADDI",
    "HOCKEY",
    "WATER_POLO",
    "RUGBY",
    "HANDBALL",
    "FUTSAL",
  ].includes(sport);

export const isIndividualSport = (sport?: string): boolean => {
  if (!sport) return false;
  const s = sport.toUpperCase().replace(/[\s_-]/g, "");
  return (
    s.includes("BADMINTON") ||
    s.includes("TENNIS") ||
    s.includes("TABLETENNIS") ||
    s.includes("SQUASH") ||
    s.includes("CHESS") ||
    s.includes("CARROM") ||
    s.includes("BILLIARDS") ||
    s.includes("POOL") ||
    s.includes("SNOOKER")
  );
};

export function GenericLiveScoringPanel({
  matchId,
  sportType,
  roundName,
  tournamentName,
  eventName,
  onClose,
  teamA: teamAProp,
  teamB: teamBProp,
  players,
}: GenericLiveScoringPanelProps) {
  const [state, setState] = useState<GenericMatchState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedPlayerA, setSelectedPlayerA] = useState<number | undefined>();
  const [selectedPlayerB, setSelectedPlayerB] = useState<number | undefined>();
  const [matchMinute, setMatchMinute] = useState<number | undefined>();
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [feedActive, setFeedActive] = useState<boolean>(true);
  const [publishingFeed, setPublishingFeed] = useState<boolean>(false);
  const [hasPublishedResult, setHasPublishedResult] = useState<boolean>(false);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState<boolean>(false);
  const [showEditSetsModal, setShowEditSetsModal] = useState<boolean>(false);
  const [editablePeriods, setEditablePeriods] = useState<
    Array<{ periodNumber: number; periodLabel: string; scoreA: number; scoreB: number }>
  >([]);
  const [savingEditedSets, setSavingEditedSets] = useState<boolean>(false);
  const [showTossModal, setShowTossModal] = useState<boolean>(false);
  const [servingSide, setServingSide] = useState<"A" | "B">("A");
  const [isCourtSwapped, setIsCourtSwapped] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [completingMatch, setCompletingMatch] = useState<boolean>(false);
  const fencingTokenRef = useRef<number | undefined>(undefined);
  const matchVersionRef = useRef<number | undefined>(undefined);
  const activeLeaseRef = useRef(false);
  const isMountedRef = useRef(true);
  const claimInFlightRef = useRef<Promise<void> | null>(null);
  const [leaseStatus, setLeaseStatus] = useState<"claiming" | "active" | "conflict" | "unavailable">("claiming");
  const [leaseMessage, setLeaseMessage] = useState<string | null>(null);
  const pendingAckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSnapshotRef = useRef<GenericMatchState | null>(null);
  const scoreActionInFlightRef = useRef(false);

  const clearPendingAck = useCallback(() => {
    if (pendingAckTimerRef.current) {
      clearTimeout(pendingAckTimerRef.current);
      pendingAckTimerRef.current = null;
    }
    pendingSnapshotRef.current = null;
  }, []);

  const isCarrom = (sportType || "").toUpperCase().replace(/[\s-]/g, "_") === "CARROM";
  const [carromMode, setCarromMode] = useState<"BOARD" | "STROKE">("BOARD");
  const [carromWinner, setCarromWinner] = useState<"A" | "B">("A");
  const [carromOpponentMen, setCarromOpponentMen] = useState<number>(3);
  const [carromQueenCovered, setCarromQueenCovered] = useState<boolean>(false);

  const toggleFeedVisibility = async () => {
    const next = !feedActive;
    try {
      await tournamentService.setFeedSettings("match", matchId, { showInFeed: next });
      setFeedActive(next);
      toast.success(next ? "Match score visible on Live Now strip" : "Match hidden from Live Now strip");
    } catch {
      toast.error("Failed to update live strip setting");
    }
  };

  const handlePublishResultToFeed = async () => {
    setPublishingFeed(true);
    try {
      const res = await tournamentService.publishMatchResultToFeed(matchId);
      setHasPublishedResult(true);
      toast.success(res.message || "Match result posted to Community Feed!");
    } catch (e: any) {
      toast.error(e?.message || "Failed to publish result to feed");
    } finally {
      setPublishingFeed(false);
    }
  };

  const eventTypes = SPORT_EVENT_TYPES[sportType] || SPORT_EVENT_TYPES["DEFAULT"] || [];
  const periodLabels = PERIOD_LABELS[sportType] || PERIOD_LABELS["DEFAULT"] || ["Period 1", "Period 2", "Period 3"];

  const fetchState = useCallback(async () => {
    try {
      const s = await tournamentService.getGenericMatchState(matchId);
      if (s?.matchVersion != null) {
        matchVersionRef.current = s.matchVersion;
      }
      setState(s);
    } catch {
      setState((prev) => {
        if (!prev) {
          setError("Failed to load match state");
        }
        return prev;
      });
    }
  }, [matchId]);

  const claimLease = useCallback(async (takeover = false) => {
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
          const msg = err?.message || "Another scorer currently holds an active lease on this match.";
          setLeaseStatus("conflict");
          setLeaseMessage(msg);
          toast.warning(msg);
        } else {
          const msg = err?.message || "Unable to verify scorer lease. Retry claiming lease before scoring.";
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
  }, [matchId]);

  useEffect(() => {
    isMountedRef.current = true;
    void claimLease(false).finally(() => {
      if (isMountedRef.current) {
        void fetchState().finally(() => setLoading(false));
      }
    });

    const leaseHeartbeat = setInterval(() => {
      if (activeLeaseRef.current) {
        void tournamentService.heartbeatScorerLease(matchId, fencingTokenRef.current)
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

    const unsub = stompClient.subscribe(
      `/topic/match/${matchId}/generic-state`,
      (body: any) => {
        clearPendingAck();
        if (body && body.currentPeriod !== undefined) {
          if (body.matchVersion != null) {
            matchVersionRef.current = body.matchVersion;
          }
          setState(body as GenericMatchState);
        } else {
          void fetchState();
        }
      }
    );

    const unsubErrors = stompClient.subscribe("/user/queue/errors", (body: any) => {
      clearPendingAck();
      pendingSnapshotRef.current = null;
      toast.error(body?.error || "Score update was rejected by the server.");
      void fetchState();
    });

    const interval = setInterval(() => {
      if (!stompClient.connected) fetchState();
    }, 10000);

    return () => {
      isMountedRef.current = false;
      clearPendingAck();
      clearInterval(leaseHeartbeat);
      if (activeLeaseRef.current) {
        const token = fencingTokenRef.current;
        activeLeaseRef.current = false;
        fencingTokenRef.current = undefined;
        void tournamentService.releaseScorerLease(matchId, token).catch(() => {});
      }
      unsub();
      unsubErrors();
      clearInterval(interval);
    };
  }, [fetchState, matchId, clearPendingAck, claimLease]);

  const isIndividual = isIndividualSport(sportType);
  const defaultSideAName = isIndividual ? "Player 1" : "Team A";
  const defaultSideBName = isIndividual ? "Player 2" : "Team B";

  const resolveCompetitorName = (
    serverName?: string | null,
    propName?: string | null,
    fallback: string = "TBD"
  ): string => {
    const isGeneric = (name?: string | null) =>
      !name ||
      ["TEAM A", "TEAM B", "PLAYER 1", "PLAYER 2", "COMPETITOR A", "COMPETITOR B", "TBD"].includes(
        name.trim().toUpperCase()
      );

    if (!isGeneric(serverName)) return serverName!.trim();
    if (!isGeneric(propName)) return propName!.trim();
    return (serverName && serverName.trim()) || (propName && propName.trim()) || fallback;
  };

  // Prefer the real competitor names: real player/team name > server name > prop name > fallback
  const teamA = {
    ...teamAProp,
    id: (state?.teamAId && state.teamAId > 0) ? state.teamAId : (teamAProp?.id || 1),
    name: resolveCompetitorName(state?.teamAName, teamAProp?.name, defaultSideAName),
  };
  const teamB = {
    ...teamBProp,
    id: (state?.teamBId && state.teamBId > 0) ? state.teamBId : (teamBProp?.id || 2),
    name: resolveCompetitorName(state?.teamBName, teamBProp?.name, defaultSideBName),
  };

  // Sync serving side from toss decision if available
  useEffect(() => {
    if (state?.tossWinnerTeamId) {
      const isWinnerA = state.tossWinnerTeamId === teamA.id;
      if (state.tossDecision === "RECEIVE") {
        setServingSide(isWinnerA ? "B" : "A");
      } else {
        setServingSide(isWinnerA ? "A" : "B");
      }
    }
  }, [state?.tossWinnerTeamId, state?.tossDecision, teamA.id]);

  const isUnassigned =
    !teamA.name ||
    !teamB.name ||
    teamA.name.toUpperCase() === "TBD" ||
    teamB.name.toUpperCase() === "TBD" ||
    teamA.name.toUpperCase() === "BYE" ||
    teamB.name.toUpperCase() === "BYE";

  const handleScore = useCallback(
    async (
      teamId: number,
      eventType: string,
      points: number,
      playerId?: number
    ) => {
      if (!state || saving || scoreActionInFlightRef.current || state.status === "COMPLETED") return;
      if (leaseStatus !== "active" || fencingTokenRef.current == null) {
        toast.error(leaseMessage || "Active scorer lease required before recording scores.");
        return;
      }
      if (isUnassigned) {
        toast.error(`Both ${isIndividual ? "players" : "teams"} must be assigned to this match before scoring.`);
        return;
      }
      const currentSet = state.periods?.find((p) => p.periodNumber === state.currentPeriod);
      const activePeriodLabel = periodLabels[state.currentPeriod - 1] || `Period ${state.currentPeriod}`;
      if (isSetBased(sportType) && currentSet && isSetWon(currentSet.scoreTeamA, currentSet.scoreTeamB, sportType, state.scoringConfig, state.currentPeriod)) {
        toast.error(`${activePeriodLabel} is already won! Click "End ${activePeriodLabel}" to proceed.`);
        return;
      }
      const targetTeamId = teamId || (teamA.name === state?.teamAName ? teamA.id : teamB.id) || 1;

      // 1. Optimistic snapshot for rollback
      const prevState = state;
      const isTeamA = state.teamAId != null ? targetTeamId === state.teamAId : targetTeamId === teamA.id;

      // 2. Immediate optimistic state update on umpire screen (0ms)
      setState((prev) => {
        if (!prev) return prev;
        const newScoreA = isTeamA ? prev.scoreTeamA + points : prev.scoreTeamA;
        const newScoreB = !isTeamA ? prev.scoreTeamB + points : prev.scoreTeamB;
        setServingSide(isTeamA ? "A" : "B");
        const updatedPeriods = prev.periods?.map((p) => {
          if (p.periodNumber === prev.currentPeriod) {
            return {
              ...p,
              scoreTeamA: isTeamA ? p.scoreTeamA + points : p.scoreTeamA,
              scoreTeamB: !isTeamA ? p.scoreTeamB + points : p.scoreTeamB,
            };
          }
          return p;
        }) || [];
        return {
          ...prev,
          scoreTeamA: newScoreA,
          scoreTeamB: newScoreB,
          periods: updatedPeriods,
        };
      });

      const req: GenericScoreRequest = {
        matchId,
        teamId: targetTeamId,
        eventType,
        periodNumber: state.currentPeriod,
        pointsAwarded: points,
        playerId,
        matchMinute: isTimedSport(sportType) ? matchMinute : undefined,
        commandId: crypto.randomUUID(),
        expectedVersion: matchVersionRef.current ?? state?.matchVersion,
        fencingToken: fencingTokenRef.current,
      };

      scoreActionInFlightRef.current = true;
      setSaving(true);
      try {
        clearPendingAck();
        await tournamentService.recordGenericScore(req);
        await fetchState();
      } catch (err: any) {
        // Rollback optimistic state if send failed
        clearPendingAck();
        setState(prevState);
        if ((err?.status ?? err?.response?.status) === 409) {
          void fetchState();
        }
        toast.error(err?.message || "Failed to record score");
      } finally {
        scoreActionInFlightRef.current = false;
        setSaving(false);
      }
    },
    [state, saving, matchId, sportType, matchMinute, fetchState, isUnassigned, teamA, teamB, clearPendingAck, periodLabels, isIndividual, leaseStatus, leaseMessage]
  );

  const handleUndo = useCallback(async () => {
    if (!state || saving || scoreActionInFlightRef.current) return;
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before undoing events.");
      return;
    }
    scoreActionInFlightRef.current = true;
    setSaving(true);
    const concurrency = {
      expectedVersion: matchVersionRef.current ?? state.matchVersion,
      fencingToken: fencingTokenRef.current,
    };
    try {
      clearPendingAck();
      await tournamentService.undoGenericEvent(matchId, concurrency);
      await fetchState();
      toast.success("Last event undone");
    } catch (err: any) {
      clearPendingAck();
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Failed to undo");
    } finally {
      scoreActionInFlightRef.current = false;
      setSaving(false);
    }
  }, [state, saving, matchId, fetchState, clearPendingAck, leaseStatus, leaseMessage]);

  const openEditSetsModal = useCallback(() => {
    if (!state) return;
    const basePeriods =
      state.periods.length > 0
        ? state.periods.map((p) => ({
            periodNumber: p.periodNumber,
            periodLabel:
              p.periodLabel || periodLabels[p.periodNumber - 1] || `Set ${p.periodNumber}`,
            scoreA: p.scoreTeamA,
            scoreB: p.scoreTeamB,
          }))
        : [
            {
              periodNumber: state.currentPeriod || 1,
              periodLabel: periodLabels[(state.currentPeriod || 1) - 1] || "Set 1",
              scoreA: Number(state.scoreTeamA) || 0,
              scoreB: Number(state.scoreTeamB) || 0,
            },
          ];
    setEditablePeriods(basePeriods);
    setShowEditSetsModal(true);
  }, [state, periodLabels]);

  const handleSaveEditedSets = async () => {
    if (!state || savingEditedSets) return;
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before editing set scores.");
      return;
    }
    setSavingEditedSets(true);
    try {
      const payload = editablePeriods.map((p, idx) => ({
        periodNumber: idx + 1,
        scoreA: Math.max(0, Number(p.scoreA) || 0),
        scoreB: Math.max(0, Number(p.scoreB) || 0),
      }));
      await tournamentService.replacePeriodScores(matchId, payload, {
        expectedVersion: matchVersionRef.current ?? state.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      await fetchState();
      setShowEditSetsModal(false);
      toast.success("Set scores updated cleanly!");
    } catch (err: any) {
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Failed to save edited set scores");
    } finally {
      setSavingEditedSets(false);
    }
  };

  const handleReopenCompletedMatch = async () => {
    if (!state || saving) return;
    setSaving(true);
    try {
      const updated = await tournamentService.reopenGenericMatch(matchId, {
        expectedVersion: matchVersionRef.current ?? state.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      if (updated?.matchVersion != null) {
        matchVersionRef.current = updated.matchVersion;
      }
      setState(updated);
      toast.success("Match reopened to LIVE for live scoring and adjustments.");
    } catch (err: any) {
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Could not reopen this completed match.");
    } finally {
      setSaving(false);
    }
  };

  const declareMatchCompleted = async () => {
    if (!state || saving || completingMatch) return;
    setCompletingMatch(true);
    try {
      const winnerTeamId = computedSetsWonA > computedSetsWonB ? teamA.id : teamB.id;
      const winnerName = computedSetsWonA > computedSetsWonB ? teamA.name : teamB.name;
      const winnerSide = computedSetsWonA > computedSetsWonB ? "A" : "B";
      const setsScoreSummary = state.periods.map((p) => `${p.scoreTeamA}-${p.scoreTeamB}`).join(", ");

      const resultDetail = {
        matchId,
        winnerTeamId,
        resultType: "WIN",
        scoreTeamA: String(computedSetsWonA),
        scoreTeamB: String(computedSetsWonB),
        matchSummary: `${winnerName} won ${Math.max(computedSetsWonA, computedSetsWonB)}-${Math.min(computedSetsWonA, computedSetsWonB)} (${setsScoreSummary})`,
      };

      try {
        await tournamentService.recordDetailedResult(resultDetail);
      } catch {
        await tournamentService.recordResult({
          ...resultDetail,
          winnerName,
          winnerSide,
        });
      }

      setState((prev) => (prev ? { ...prev, status: "COMPLETED" } : null));
      setShowConfetti(true);
      toast.success(`🎉 Match completed! ${winnerName} won ${Math.max(computedSetsWonA, computedSetsWonB)}-${Math.min(computedSetsWonA, computedSetsWonB)}!`);
      if (stompClient.connected) {
        stompClient.publish("/topic/sports/live", { type: "REFRESH" });
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to finalize match completion");
    } finally {
      setCompletingMatch(false);
    }
  };

  const handleCompletePeriod = useCallback(async () => {
    if (!state || saving) return;
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before completing a period.");
      return;
    }
    setSaving(true);
    try {
      await tournamentService.completePeriod(matchId, state.currentPeriod, {
        expectedVersion: matchVersionRef.current ?? state.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      await fetchState();
      toast.success(`${periodLabels[state.currentPeriod - 1] || `Period ${state.currentPeriod}`} completed`);
    } catch (err: any) {
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Failed to complete period");
    } finally {
      setSaving(false);
    }
  }, [state, saving, matchId, fetchState, periodLabels, leaseStatus, leaseMessage]);

  const playersA = players?.filter((p) => p.teamId === teamA.id) || [];
  const playersB = players?.filter((p) => p.teamId === teamB.id) || [];
  const isCompleted = state?.status === "COMPLETED";

  const renderPortal = (node: ReactNode) =>
    typeof document !== "undefined" && document.body ? createPortal(node, document.body) : node;

  if (loading && !state) {
    return renderPortal(
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  if (error || !state) {
    return renderPortal(
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-6 max-w-sm text-center border border-slate-100 dark:border-slate-700"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-3">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-sm text-slate-800 dark:text-slate-100 font-bold mb-1">
            Scoring Issue Detected
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
            {error || "Unable to sync real-time match state. You can still score this match manually, record a walkover, or queue offline scores."}
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                fetchState().finally(() => setLoading(false));
              }}
              className="w-full px-4 py-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs font-semibold hover:bg-indigo-100 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Connection</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmergencyModal(true)}
              className="w-full px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>⚡ Score Manually (Alternative Mode)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <EmergencyScoreModal
          isOpen={showEmergencyModal}
          onClose={() => setShowEmergencyModal(false)}
          matchId={matchId}
          configId={undefined}
          sportType={sportType}
          teamAId={teamA.id}
          teamBId={teamB.id}
          teamAName={teamA.name}
          teamBName={teamB.name}
          currentScoreA={undefined}
          currentScoreB={undefined}
          currentPeriod={1}
          onSuccess={() => {
            fetchState();
            onClose();
          }}
        />
      </div>
    );
  }

  const currentPeriodLabel =
    periodLabels[state.currentPeriod - 1] || `Period ${state.currentPeriod}`;

  const winnerPreScore = carromWinner === "A" ? (Number(state.scoreTeamA) || 0) : (Number(state.scoreTeamB) || 0);
  const canCoverQueen = winnerPreScore < 21;
  const effectiveQueenPoints = (carromQueenCovered && canCoverQueen) ? 3 : 0;
  const carromBoardPoints = carromOpponentMen + effectiveQueenPoints;

  const handleCarromBoardFinish = async () => {
    if (!state || saving || isCompleted) return;
    if (leaseStatus !== "active" || fencingTokenRef.current == null) {
      toast.error(leaseMessage || "Active scorer lease required before recording board score.");
      return;
    }
    if (isUnassigned) {
      toast.error(`Both ${isIndividual ? "players" : "teams"} must be assigned before recording score.`);
      return;
    }
    setSaving(true);
    const scoreA = carromWinner === "A" ? carromBoardPoints : 0;
    const scoreB = carromWinner === "B" ? carromBoardPoints : 0;
    const winnerName = carromWinner === "A" ? teamA.name : teamB.name;
    const concurrency = {
      expectedVersion: matchVersionRef.current ?? state.matchVersion,
      fencingToken: fencingTokenRef.current,
    };
    try {
      await tournamentService.recordPeriodScore(matchId, state.currentPeriod, scoreA, scoreB, concurrency);
      const updated = await tournamentService.getGenericMatchState(matchId);
      if (updated?.matchVersion != null) {
        matchVersionRef.current = updated.matchVersion;
      }
      await tournamentService.completePeriod(matchId, state.currentPeriod, {
        expectedVersion: updated?.matchVersion ?? matchVersionRef.current ?? state.matchVersion,
        fencingToken: fencingTokenRef.current,
      });
      await fetchState();
      toast.success(`${currentPeriodLabel} saved: ${winnerName} awarded +${carromBoardPoints} pts!`);
      setCarromOpponentMen(3);
      setCarromQueenCovered(false);
    } catch (err: any) {
      if ((err?.status ?? err?.response?.status) === 409) {
        void fetchState();
      }
      toast.error(err?.message || "Failed to record board score");
    } finally {
      setSaving(false);
    }
  };

  let computedSetsWonA = 0;
  let computedSetsWonB = 0;
  let hasAnySetCompleted = false;

  if (isSetBased(sportType)) {
    for (const p of state.periods) {
      const isPast = p.periodNumber < state.currentPeriod;
      const isSetDone =
        isPast ||
        (p.periodNumber === state.currentPeriod && isCompleted) ||
        isSetWon(p.scoreTeamA, p.scoreTeamB, sportType, state.scoringConfig, p.periodNumber);

      if (isSetDone) {
        hasAnySetCompleted = true;
        if (p.scoreTeamA > p.scoreTeamB) computedSetsWonA++;
        else if (p.scoreTeamB > p.scoreTeamA) computedSetsWonB++;
      }
    }
  } else {
    computedSetsWonA = state.periodsWonA;
    computedSetsWonB = state.periodsWonB;
  }

  const currentPeriodScore = state.periods.find(
    (p) => p.periodNumber === state.currentPeriod
  );
  const currentSetScoreA = currentPeriodScore ? currentPeriodScore.scoreTeamA : 0;
  const currentSetScoreB = currentPeriodScore ? currentPeriodScore.scoreTeamB : 0;
  const pointTarget = setPointTarget(sportType, state.scoringConfig, state.currentPeriod);
  const scoreA = isSetBased(sportType) ? currentSetScoreA : Number(state.scoreTeamA) || 0;
  const scoreB = isSetBased(sportType) ? currentSetScoreB : Number(state.scoreTeamB) || 0;
  const boardScoreA = isSetBased(sportType) && isCompleted ? computedSetsWonA : isSetBased(sportType) ? currentSetScoreA : state.scoreTeamA;
  const boardScoreB = isSetBased(sportType) && isCompleted ? computedSetsWonB : isSetBased(sportType) ? currentSetScoreB : state.scoreTeamB;
  const isDeuce = isSetBased(sportType) && sportType !== "TENNIS" && scoreA === scoreB && scoreA >= pointTarget - 1;
  const teamAHasGamePoint = isSetBased(sportType) && isSetWon(scoreA + 1, scoreB, sportType, state.scoringConfig, state.currentPeriod);
  const teamBHasGamePoint = isSetBased(sportType) && isSetWon(scoreA, scoreB + 1, sportType, state.scoringConfig, state.currentPeriod);
  const setsToWin =
    state.scoringConfig?.periodsToWin || Math.ceil((state.scoringConfig?.periodsCount || 3) / 2);
  const isMatchPoint =
    (teamAHasGamePoint && computedSetsWonA + 1 >= setsToWin) ||
    (teamBHasGamePoint && computedSetsWonB + 1 >= setsToWin);

  const isCurrentSetWon =
    isSetBased(sportType) &&
    isSetWon(currentSetScoreA, currentSetScoreB, sportType, state.scoringConfig, state.currentPeriod);
  const currentSetWinnerName = currentSetScoreA > currentSetScoreB ? teamA.name : teamB.name;
  const isMatchWon =
    isSetBased(sportType) &&
    (computedSetsWonA >= setsToWin || computedSetsWonB >= setsToWin);
  const matchWinnerName = computedSetsWonA >= setsToWin ? teamA.name : teamB.name;
  const is11PointInterval =
    sportType === "BADMINTON" &&
    !isCurrentSetWon &&
    !isCompleted &&
    (currentSetScoreA === 11 || currentSetScoreB === 11);
  const isGoldenPoint =
    sportType === "BADMINTON" &&
    currentSetScoreA === 29 &&
    currentSetScoreB === 29;

  const serverScore = servingSide === "A" ? currentSetScoreA : currentSetScoreB;
  const serviceCourtBox =
    serverScore % 2 === 0 ? "Right Box (Even)" : "Left Box (Odd)";

  const sortedEvents = [...state.recentEvents].reverse().sort((a, b) => {
    if (a.timestamp && b.timestamp) {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) return timeB - timeA;
    }
    if (a.id != null && b.id != null && a.id !== b.id) return b.id - a.id;
    return 0;
  });

  return renderPortal(
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="generic-scorer-title"
        className="relative bg-white dark:bg-slate-900 flex flex-col w-full h-[100dvh] sm:h-auto sm:max-w-2xl sm:rounded-2xl shadow-2xl sm:max-h-[94dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))" }}
          className="shrink-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-3 pb-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <h2
                id="generic-scorer-title"
                className="truncate text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100"
              >
                {sportType.replace(/_/g, " ")} - Live Scoring
              </h2>
              {(roundName || state.roundName) && (() => {
                const effectiveRound = roundName || state.roundName;
                const stageKey = getMatchStage({ roundName: effectiveRound });
                const meta = getStageMeta(stageKey);
                return (
                  <span className={`shrink-0 inline-flex items-center rounded-full border px-1.5 sm:px-2 py-0.5 text-[9px] font-bold ${meta.badgeClass}`}>
                    {formatRoundStageLabel(effectiveRound, undefined, stageKey)}
                  </span>
                );
              })()}
            </div>
            <p className="truncate text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {[tournamentName || state.tournamentName, eventName || state.eventName, currentPeriodLabel].filter(Boolean).join(" • ")}
              {isCompleted && (
                <span className="ml-2 text-emerald-600 font-semibold">
                  COMPLETED
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {saving && (
              <span
                title="Saving score..."
                className="inline-flex h-7 sm:h-auto items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold text-indigo-600 dark:text-indigo-400"
              >
                <Loader2 className="w-3 h-3 sm:w-2.5 sm:h-2.5 animate-spin" />
                <span className="hidden sm:inline">Saving...</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              title="Configure match scoring rules & sets format"
              aria-label="Configure match scoring rules"
              className="inline-flex h-8 sm:h-auto px-2 py-1 rounded-lg text-[10px] font-bold items-center justify-center gap-1 border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition cursor-pointer shrink-0"
            >
              <Sliders className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Rules</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmergencyModal(true)}
              title="Manual Score Override / Walkover / Forfeit / Abandon"
              aria-label="Manual score override"
              className="inline-flex h-8 sm:h-auto px-2 py-1 rounded-lg text-[10px] font-bold items-center justify-center gap-1 border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition cursor-pointer shrink-0"
            >
              <Zap className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">Override</span>
            </button>
            <button
              type="button"
              onClick={toggleFeedVisibility}
              title="Toggle whether live score appears on the top Live Now strip"
              aria-label={feedActive ? "Live Strip ON" : "Live Strip OFF"}
              className={`inline-flex h-8 sm:h-auto px-2 py-1 rounded-lg text-[10px] font-bold items-center justify-center gap-1 border transition-all cursor-pointer shrink-0 ${
                feedActive
                  ? "bg-red-50 text-red-600 border-red-200"
                  : "bg-slate-100 text-slate-500 border-slate-200 hover:text-slate-700"
              }`}
            >
              <Radio className="w-3 h-3 text-red-500 animate-pulse" />
              <span className="sm:hidden">{feedActive ? "Live" : "Off"}</span>
              <span className="hidden sm:inline">{feedActive ? "Live Strip: ON" : "Live Strip: OFF"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCloseConfirm(true)}
              aria-label="Close live scoring"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 dark:text-slate-400" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">

        {/* Scorer Lease Enforcement Banner */}
        {leaseStatus !== "active" && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate font-semibold">
                {leaseStatus === "claiming"
                  ? "Claiming official scorer lease..."
                  : leaseMessage || "Scorer lease not active. Scoring controls are locked."}
              </span>
            </div>
            {leaseStatus !== "claiming" && (
              <button
                type="button"
                onClick={() => void claimLease(leaseStatus === "conflict")}
                className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 transition cursor-pointer"
              >
                {leaseStatus === "conflict" ? "Take Over" : "Retry Lease"}
              </button>
            )}
          </div>
        )}

        {/* Scoreboard */}
        <div className={`px-4 py-4${leaseStatus !== "active" ? " pointer-events-none opacity-60 select-none" : ""}`}>
          {/* Pre-Match / Match Format Rules Banner */}
          {state.scoringConfig && (
            <div className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 mb-3 border border-slate-200/60 dark:border-slate-700">
              <span className="font-medium truncate mr-2">
                Format:{" "}
                {isSetBased(sportType)
                  ? `Best of ${state.scoringConfig.periodsCount || 3} Sets • ${state.scoringConfig.pointsToWinPeriod || 21} pts${state.scoringConfig.mustWinByTwo ? " (Deuce)" : ""}${state.scoringConfig.tiebreakPointsToWin ? ` • Cap ${state.scoringConfig.tiebreakPointsToWin}` : ""}`
                  : isTimedSport(sportType)
                  ? `${state.scoringConfig.periodsCount || 2} Halves • ${state.scoringConfig.periodDurationMinutes || 45} mins${state.scoringConfig.hasOvertime ? " + OT" : ""}`
                  : isCarrom
                  ? `Carrom: First to ${state.scoringConfig.targetScore || 25} pts or lead after ${state.scoringConfig.periodsCount || 8} Boards`
                  : state.scoringConfig.targetScore
                  ? `Target: ${state.scoringConfig.targetScore} pts • ${state.scoringConfig.periodsCount || 1} Period`
                  : `${state.scoringConfig.periodsCount || 2} Periods`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  title="Configure sets, points, or timing rules for this match"
                >
                  <Sliders className="w-2.5 h-2.5" />
                  <span>Edit Rules</span>
                </button>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold uppercase">
                  {state.status === "COMPLETED" ? "Finished" : state.status === "LIVE" ? "In Progress" : "Scheduled"}
                </span>
              </div>
            </div>
          )}

          {isUnassigned && (
            <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 mb-3 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  Both {isIndividual ? "players" : "teams"} must be assigned before normal point-by-point scoring can begin.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowEmergencyModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition shrink-0 cursor-pointer shadow-xs"
              >
                <Zap className="w-3 h-3" />
                Override / Walkover
              </button>
            </div>
          )}

          {/* Toss Banner */}
          {!state.tossWinnerTeamId && state.status !== "COMPLETED" && !isUnassigned && (
            <div className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 mb-3 border border-amber-200 dark:border-amber-800">
              <span className="flex items-center gap-2">
                <img
                  src="/coin-tails.png"
                  alt="Toss Coin"
                  className="w-5 h-5 rounded-full object-cover shrink-0 shadow-xs ring-1 ring-amber-400"
                />
                <span>Toss not recorded yet — record who starts the game</span>
              </span>
              <button
                type="button"
                onClick={() => setShowTossModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition shrink-0 cursor-pointer shadow-xs"
              >
                Set Toss 🪙
              </button>
            </div>
          )}
          {state.tossWinnerTeamId && state.status !== "COMPLETED" && (
            <div className="flex items-center justify-between gap-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 mb-3 border border-emerald-200 dark:border-emerald-800">
              <span className="flex items-center gap-1.5 min-w-0">
                <img
                  src="/coin-tails.png"
                  alt="Toss Coin"
                  className="w-5 h-5 rounded-full object-cover shrink-0 shadow-xs ring-1 ring-emerald-400"
                />
                <span className="font-semibold truncate">
                  {state.tossWinnerTeamId === teamA.id ? teamA.name : teamB.name} won toss
                  {state.tossDecision ? ` · ${state.tossDecision.replace(/_/g, " ")}` : ""}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setShowTossModal(true)}
                className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer shrink-0"
              >
                Wrong side? Fix
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 mb-3">
            {/* Team A */}
            <div className="flex-1 text-center">
              <TeamLogoBadge
                name={teamA.name}
                logoUrl={state.teamALogo}
                colorHex={teamA.color || "#6366f1"}
                teamId={teamA.id}
                className="w-11 h-11 mx-auto mb-1 border border-white/20 shadow-sm"
                textClassName="text-xs font-bold"
                roundedClassName="rounded-full"
              />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {teamA.name}
              </p>
            </div>

            {/* Score */}
            <div className="text-center px-4 py-2 rounded-2xl bg-slate-950 text-white shadow-inner min-w-[116px]">
              <div className="font-mono text-4xl sm:text-5xl font-black tracking-tight">
                {boardScoreA}
                <span className="text-slate-500 mx-1">
                  -
                </span>
                {boardScoreB}
              </div>
              {isSetBased(sportType) && (hasAnySetCompleted || isCompleted) && (
                <div className="text-[10px] text-slate-300 mt-1">
                  Sets: {computedSetsWonA} - {computedSetsWonB}
                </div>
              )}
              {isCarrom && (
                <div className="text-[10px] font-semibold text-amber-300 mt-1">
                  Target: {state.scoringConfig?.targetScore || 25} pts
                </div>
              )}
            </div>

            {/* Team B */}
            <div className="flex-1 text-center">
              <TeamLogoBadge
                name={teamB.name}
                logoUrl={state.teamBLogo}
                colorHex={teamB.color || "#f97316"}
                teamId={teamB.id}
                className="w-11 h-11 mx-auto mb-1 border border-white/20 shadow-sm"
                textClassName="text-xs font-bold"
                roundedClassName="rounded-full"
              />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {teamB.name}
              </p>
            </div>
          </div>

          {(isDeuce || teamAHasGamePoint || teamBHasGamePoint) && !isCompleted && (
            <div className={`mb-3 rounded-xl border px-3 py-2 text-center text-xs font-extrabold tracking-wide ${
              isDeuce
                ? "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200"
                : "bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-200"
            }`} role="status" aria-live="polite">
              {isGoldenPoint
                ? `⚡ GOLDEN POINT · 29-29 · First to 30 points wins! (No 2-pt lead needed)`
                : isDeuce
                ? `DEUCE · ${scoreA}-${scoreB} · Win by 2 points`
                : `${isMatchPoint ? "MATCH POINT" : sportType === "TENNIS" ? "SET POINT" : "GAME POINT"} · ${teamAHasGamePoint ? teamA.name : teamB.name}`}
            </div>
          )}

          {/* Period scores */}
          {state.periods.length > 0 && (
            <div className="flex items-center gap-1.5 justify-center flex-wrap mb-3">
              {state.periods.map((p) => (
                <button
                  key={p.periodNumber}
                  type="button"
                  onClick={openEditSetsModal}
                  title={`Tap to edit ${p.periodLabel} or any set score`}
                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer hover:ring-2 hover:ring-indigo-400/60 ${
                    p.periodNumber === state.currentPeriod
                      ? "bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-300"
                      : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span>{p.periodLabel}: {p.scoreTeamA}-{p.scoreTeamB}</span>
                  <Edit3 className="w-3 h-3 opacity-60" />
                </button>
              ))}
              <button
                type="button"
                onClick={openEditSetsModal}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg font-bold border border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 transition cursor-pointer"
                title="Edit any set or period score or remove an accidental set"
              >
                <Edit3 className="w-3 h-3" />
                <span>{isCompleted ? "Edit Set Scores" : "Edit Sets"}</span>
              </button>
            </div>
          )}

          {/* Point-to-win progress bar for set-based sports */}
          {isSetBased(sportType) && state.scoringConfig?.pointsToWinPeriod && !isCompleted && (
            <div className="mb-3">
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span>
                  {scoreA} / {pointTarget}
                </span>
                <span>Target: {pointTarget}</span>
                <span>
                  {scoreB} / {pointTarget}
                </span>
              </div>
              <div className="flex gap-1 h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700">
                <div
                  className="rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      (scoreA / pointTarget) *
                        50,
                      50
                    )}%`,
                    backgroundColor: teamA.color || "#6366f1",
                  }}
                />
                <div className="flex-1" />
                <div
                  className="rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      (scoreB / pointTarget) *
                        50,
                      50
                    )}%`,
                    backgroundColor: teamB.color || "#f97316",
                  }}
                />
              </div>
            </div>
          )}

          {/* Target score progress bar for Carrom */}
          {isCarrom && (
            <div className="mb-3">
              {(() => {
                const target = state.scoringConfig?.targetScore || 25;
                const scoreA = Number(state.scoreTeamA) || 0;
                const scoreB = Number(state.scoreTeamB) || 0;
                return (
                  <>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                      <span className="font-bold" style={{ color: teamA.color || "#6366f1" }}>
                        {teamA.name}: {scoreA} / {target} pts
                      </span>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        First to {target} pts
                      </span>
                      <span className="font-bold" style={{ color: teamB.color || "#f97316" }}>
                        {teamB.name}: {scoreB} / {target} pts
                      </span>
                    </div>
                    <div className="flex gap-1 h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-700">
                      <div
                        className="rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min((scoreA / target) * 50, 50)}%`,
                          backgroundColor: teamA.color || "#6366f1",
                        }}
                      />
                      <div className="flex-1" />
                      <div
                        className="rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min((scoreB / target) * 50, 50)}%`,
                          backgroundColor: teamB.color || "#f97316",
                        }}
                      />
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* Match minute input for timed sports */}
        {isTimedSport(sportType) && !isCompleted && (
          <div className="px-4 pb-3">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Match Minute
            </label>
            <input
              type="number"
              min={0}
              max={150}
              value={matchMinute ?? ""}
              onChange={(e) =>
                setMatchMinute(
                  e.target.value ? Number(e.target.value) : undefined
                )
              }
              placeholder="e.g. 45"
              className="mt-1 w-24 px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>
        )}

        {/* Player selectors */}
        {(playersA.length > 0 || playersB.length > 0) && !isCompleted && (
          <div className="px-4 pb-3 grid grid-cols-2 gap-3">
            {playersA.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {teamA.name} Player
                </label>
                <div className="relative mt-1">
                  <select
                    value={selectedPlayerA ?? ""}
                    onChange={(e) =>
                      setSelectedPlayerA(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 appearance-none pr-7 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="">-- Select --</option>
                    {playersA.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}
            {playersB.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {teamB.name} Player
                </label>
                <div className="relative mt-1">
                  <select
                    value={selectedPlayerB ?? ""}
                    onChange={(e) =>
                      setSelectedPlayerB(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-full px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 appearance-none pr-7 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="">-- Select --</option>
                    {playersB.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Carrom Mode Switch (Board vs Stroke) */}
        {!isCompleted && isCarrom && (
          <div className="px-4 pb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>👑</span>
              <span>{currentPeriodLabel} Scoring</span>
            </span>
            <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setCarromMode("BOARD")}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                  carromMode === "BOARD"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Board Finisher (ICF)
              </button>
              <button
                type="button"
                onClick={() => setCarromMode("STROKE")}
                className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                  carromMode === "STROKE"
                    ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                Coin / Stroke
              </button>
            </div>
          </div>
        )}

        {/* Dedicated Carrom Board Finisher Interface */}
        {!isCompleted && isCarrom && carromMode === "BOARD" && (
          <div className="px-4 pb-3 space-y-3">
            <div className="p-3.5 bg-gradient-to-b from-amber-50/50 to-orange-50/30 dark:from-slate-800/80 dark:to-slate-800/40 rounded-2xl border border-amber-200/70 dark:border-slate-700 shadow-sm space-y-3">
              {/* Winner Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  1. Which player won {currentPeriodLabel}?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCarromWinner("A")}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex items-center justify-center gap-2 ${
                      carromWinner === "A"
                        ? "bg-white dark:bg-slate-700 border-indigo-500 ring-2 ring-indigo-400/30 shadow-xs"
                        : "bg-white/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                    }`}
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: teamA.color || "#6366f1" }}
                    />
                    <span className="text-xs font-bold truncate text-slate-800 dark:text-slate-100">
                      {teamA.name}
                    </span>
                    {carromWinner === "A" && (
                      <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 ml-auto" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setCarromWinner("B")}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex items-center justify-center gap-2 ${
                      carromWinner === "B"
                        ? "bg-white dark:bg-slate-700 border-orange-500 ring-2 ring-orange-400/30 shadow-xs"
                        : "bg-white/60 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                    }`}
                  >
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: teamB.color || "#f97316" }}
                    />
                    <span className="text-xs font-bold truncate text-slate-800 dark:text-slate-100">
                      {teamB.name}
                    </span>
                    {carromWinner === "B" && (
                      <Check className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 ml-auto" />
                    )}
                  </button>
                </div>
              </div>

              {/* Opponent Carrom Men Remaining */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    2. Opponent Men Remaining on Board (1 pt each)
                  </label>
                  <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                    +{carromOpponentMen} {carromOpponentMen === 1 ? "pt" : "pts"}
                  </span>
                </div>
                <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((men) => (
                    <button
                      key={men}
                      type="button"
                      onClick={() => setCarromOpponentMen(men)}
                      className={`h-9 rounded-lg font-bold text-xs transition cursor-pointer ${
                        carromOpponentMen === men
                          ? "bg-indigo-600 text-white shadow-xs scale-105"
                          : "bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      {men}
                    </button>
                  ))}
                </div>
              </div>

              {/* Queen Covered Toggle */}
              <div className="p-2.5 bg-white dark:bg-slate-700/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Queen Pocketed & Covered (+3 pts)
                      </span>
                      {canCoverQueen ? (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                          +3 pts
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                          Capped at 21
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {canCoverQueen
                        ? "Awarded to the winner if queen was covered before last piece."
                        : `ICF Rule: Winner pre-score is ${winnerPreScore} (>=21), so Queen earns 0 pts.`}
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                  <input
                    type="checkbox"
                    disabled={!canCoverQueen}
                    checked={carromQueenCovered && canCoverQueen}
                    onChange={(e) => setCarromQueenCovered(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-600 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-500 peer-checked:bg-purple-600 peer-disabled:opacity-50"></div>
                </label>
              </div>

              {/* Total Board Points summary & Submit button */}
              <div className="pt-1">
                <button
                  type="button"
                  disabled={saving || isUnassigned}
                  onClick={handleCarromBoardFinish}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white shadow-md active:scale-[0.98] transition cursor-pointer disabled:opacity-50 flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <span>👑 Complete {currentPeriodLabel}</span>
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-lg text-[11px] font-extrabold tracking-wide">
                    Award +{carromBoardPoints} pts to {carromWinner === "A" ? teamA.name : teamB.name}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={saving}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                Undo Last Event / Board
              </button>
            </div>
          </div>
        )}

        {/* Badminton Service Indicator & Court Swap Row */}
        {isSetBased(sportType) && !isCompleted && (
          <div className="px-4 pb-2.5 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="text-sm">🏸</span>
              <span>Serving:</span>
              <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                {servingSide === "A" ? teamA.name : teamB.name}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 font-extrabold border border-indigo-200 dark:border-indigo-800">
                {serviceCourtBox}
              </span>
              <button
                type="button"
                onClick={() => setServingSide((prev) => (prev === "A" ? "B" : "A"))}
                className="text-[10px] text-slate-500 hover:text-indigo-600 underline cursor-pointer ml-0.5"
                title="Switch server manually"
              >
                Switch
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsCourtSwapped((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                isCourtSwapped
                  ? "bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-950/40 dark:border-amber-700 dark:text-amber-300 shadow-xs"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
              }`}
              title="Flip umpire scoring columns to match physical court ends"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{isCourtSwapped ? "Ends Swapped" : "Swap Court View"}</span>
            </button>
          </div>
        )}

        {/* 11-Point Technical Interval Pill */}
        {is11PointInterval && (
          <div className="mx-4 mb-3 rounded-xl border border-blue-200 bg-blue-50/90 dark:bg-blue-950/40 dark:border-blue-800 p-2.5 text-center text-xs font-bold text-blue-800 dark:text-blue-200 flex items-center justify-center gap-2">
            <span>⏱️</span>
            <span>11-Point Technical Interval · 60-second break allowed by BWF</span>
          </div>
        )}

        {/* Set Won Banner & Next Set Prompt */}
        {isCurrentSetWon && !isCompleted && !isMatchWon && (
          <div className="mx-4 mb-3 rounded-2xl border-2 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 p-3.5 text-center space-y-2 shadow-xs animate-fade-in">
            <div className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
              🎉 {currentPeriodLabel} Won by {currentSetWinnerName} ({currentSetScoreA} - {currentSetScoreB})!
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleCompletePeriod}
              className="w-full min-h-12 py-2.5 px-4 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete {currentPeriodLabel} & Proceed to Set {state.currentPeriod + 1} →</span>
            </button>
          </div>
        )}

        {/* Match Victory Banner & Finalize Button */}
        {isMatchWon && (
          <div className="mx-4 mb-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 dark:from-amber-950/50 dark:to-slate-900 p-4 text-center space-y-2.5 shadow-lg animate-fade-in">
            <div className="flex items-center justify-center gap-2 text-amber-600 dark:text-amber-400">
              <Trophy className="w-6 h-6 animate-bounce" />
              <span className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                Match Victory!
              </span>
            </div>
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200 m-0">
              {matchWinnerName} won {Math.max(computedSetsWonA, computedSetsWonB)} - {Math.min(computedSetsWonA, computedSetsWonB)} Sets!
            </p>
            {!isCompleted && (
              <button
                type="button"
                disabled={completingMatch || saving}
                onClick={declareMatchCompleted}
                className="w-full min-h-12 py-3 px-4 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white shadow-md transition active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {completingMatch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trophy className="w-4 h-4" />}
                <span>🏆 Declare Winner & Complete Match</span>
              </button>
            )}
            {/* The winning point finishes the match by itself, so a mis-tap must be undoable from here. */}
            {isCompleted && (
              <button
                type="button"
                disabled={saving}
                onClick={handleUndo}
                className="w-full min-h-10 py-2 px-4 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo last point</span>
              </button>
            )}
          </div>
        )}

        {/* Action buttons grid (Standard or Carrom Stroke mode) */}
        {!isCompleted && (!isCarrom || carromMode === "STROKE") && (!isCurrentSetWon || isCarrom) && (
          <div className="px-4 pb-3">
            {isCourtSwapped && (
              <div className="mb-2 text-[10px] font-bold text-center text-amber-700 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 py-1 rounded-lg">
                ⇄ Umpire Court View: Ends Swapped ({teamB.name} on Left · {teamA.name} on Right)
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {/* Left Column (Team A or Team B if court swapped) */}
              {(() => {
                const leftTeam = isCourtSwapped ? teamB : teamA;
                const leftPlayerId = isCourtSwapped ? selectedPlayerB : selectedPlayerA;
                return (
                  <div className="space-y-2">
                    <p
                      className="text-xs font-bold uppercase tracking-wider text-center py-1 rounded-md"
                      style={{
                        color: leftTeam.color || "#6366f1",
                        backgroundColor: `${leftTeam.color || "#6366f1"}15`,
                      }}
                    >
                      {leftTeam.name}
                    </p>
                    {eventTypes.map((evt) => (
                      <button
                        key={evt.eventType}
                        disabled={saving || isUnassigned}
                        onClick={() =>
                          handleScore(
                            leftTeam.id || 1,
                            evt.eventType,
                            evt.points,
                            leftPlayerId
                          )
                        }
                        className={`w-full min-h-12 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-150 active:scale-[0.97] disabled:opacity-50 cursor-pointer ${
                          COLOR_MAP[evt.color] || COLOR_MAP.green
                        }`}
                      >
                        {evt.label}
                        {evt.points > 0 && (
                          <span className="ml-1 opacity-80">+{evt.points}</span>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })()}

              {/* Right Column (Team B or Team A if court swapped) */}
              {(() => {
                const rightTeam = isCourtSwapped ? teamA : teamB;
                const rightPlayerId = isCourtSwapped ? selectedPlayerA : selectedPlayerB;
                return (
                  <div className="space-y-2">
                    <p
                      className="text-xs font-bold uppercase tracking-wider text-center py-1 rounded-md"
                      style={{
                        color: rightTeam.color || "#f97316",
                        backgroundColor: `${rightTeam.color || "#f97316"}15`,
                      }}
                    >
                      {rightTeam.name}
                    </p>
                    {eventTypes.map((evt) => (
                      <button
                        key={evt.eventType}
                        disabled={saving || isUnassigned}
                        onClick={() =>
                          handleScore(
                            rightTeam.id || 2,
                            evt.eventType,
                            evt.points,
                            rightPlayerId
                          )
                        }
                        className={`w-full min-h-12 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-150 active:scale-[0.97] disabled:opacity-50 cursor-pointer ${
                          COLOR_MAP[evt.color] || COLOR_MAP.green
                        }`}
                      >
                        {evt.label}
                        {evt.points > 0 && (
                          <span className="ml-1 opacity-80">+{evt.points}</span>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Completed Match Post-to-Feed & Score Correction Banner */}
        {isCompleted && (
          <div className="px-4 pb-3 space-y-2">
            <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="text-xs">
                <span className="font-bold text-indigo-900 dark:text-indigo-200 block">Match Completed</span>
                <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                  Edit set/final scores, reopen to live scoring, or post official result
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {state.periods.length > 0 && (
                  <button
                    type="button"
                    onClick={openEditSetsModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Sets</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white border border-amber-200 text-amber-800 hover:bg-amber-50 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Adjust Result</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleReopenCompletedMatch()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-100 border border-amber-300 text-amber-900 hover:bg-amber-200 cursor-pointer disabled:opacity-50"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Reopen</span>
                </button>
                {hasPublishedResult ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white shadow-xs">
                    <Check className="w-3.5 h-3.5" /> Posted
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={publishingFeed}
                    onClick={handlePublishResultToFeed}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer disabled:opacity-50"
                    title="Create an official result post in the Community Feed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{publishingFeed ? "Posting..." : "Post Result to Feed"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Undo + Complete Period row (Standard or Carrom Stroke mode) */}
        {!isCompleted && (!isCarrom || carromMode === "STROKE") && (
          <div className="px-4 pb-3 flex gap-2">
            <button
              onClick={handleUndo}
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition disabled:opacity-50"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              onClick={handleCompletePeriod}
              disabled={saving}
              className="flex-1 px-3 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition disabled:opacity-50"
            >
              {isSetBased(sportType)
                ? `End ${currentPeriodLabel}`
                : sportType === "BASKETBALL"
                ? `End ${currentPeriodLabel}`
                : `End ${currentPeriodLabel}`}
            </button>
          </div>
        )}

        {/* Recent events feed */}
        <div className="px-4 pb-4">
          <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Recent Events
          </h3>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {state.recentEvents.length === 0 && (
              <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-3">
                No events yet
              </p>
            )}
            {sortedEvents.map((evt) => (
              <div
                key={evt.id}
                className="flex items-center gap-2 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 rounded-lg"
              >
                <div
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor:
                      evt.teamId === teamA.id
                        ? teamA.color || "#6366f1"
                        : teamB.color || "#f97316",
                  }}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200">
                    {evt.teamName}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 ml-1">
                    {evt.eventType.replace(/_/g, " ")}
                    {evt.playerName && ` - ${evt.playerName}`}
                    {evt.pointsAwarded > 0 && ` (+${evt.pointsAwarded})`}
                  </span>
                </div>
                {evt.matchMinute != null && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 flex-shrink-0">
                    {evt.matchMinute}'
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        </div>


        {/* Close confirmation */}
        {showCloseConfirm && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-30 rounded-2xl">
            <div className="bg-white dark:bg-slate-800 rounded-xl p-5 mx-4 max-w-sm shadow-xl">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                Close scoring panel?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Your scoring progress is saved. You can return anytime.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowCloseConfirm(false)}
                  className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition"
                >
                  Stay
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 px-3 py-2 bg-red-500 text-white rounded-lg text-xs font-semibold hover:bg-red-600 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Set / Period Scores Modal */}
        {showEditSetsModal && (
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-40 p-3 sm:p-5"
            onClick={() => setShowEditSetsModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Edit Set Scores"
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
                <div className="flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-white m-0">
                    Edit Set / Period Scores
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditSetsModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-2.5 max-h-[60vh] overflow-y-auto">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">
                  Correct any previous or current set score (e.g. Set 1 when scoring Set 2), or remove an accidental empty set.
                </p>

                <div className="grid grid-cols-[1fr_76px_76px_32px] gap-2 items-center text-[10px] font-bold uppercase text-slate-400 px-1">
                  <span>Set / Period</span>
                  <span className="text-center truncate">{teamA.name}</span>
                  <span className="text-center truncate">{teamB.name}</span>
                  <span />
                </div>

                {editablePeriods.map((p, idx) => (
                  <div
                    key={p.periodNumber}
                    className="grid grid-cols-[1fr_76px_76px_32px] gap-2 items-center bg-slate-50 dark:bg-slate-800/70 p-2 rounded-xl border border-slate-200/80 dark:border-slate-700"
                  >
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {periodLabels[idx] || p.periodLabel || `Set ${idx + 1}`}
                    </span>
                    <input
                      type="number"
                      min={0}
                      aria-label={`${teamA.name} score in ${p.periodLabel}`}
                      value={p.scoreA}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value || "0", 10) || 0);
                        setEditablePeriods((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, scoreA: val } : item))
                        );
                      }}
                      className="w-full text-center py-1.5 px-2 text-sm font-black rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label={`${teamB.name} score in ${p.periodLabel}`}
                      value={p.scoreB}
                      onChange={(e) => {
                        const val = Math.max(0, parseInt(e.target.value || "0", 10) || 0);
                        setEditablePeriods((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, scoreB: val } : item))
                        );
                      }}
                      className="w-full text-center py-1.5 px-2 text-sm font-black rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                    {editablePeriods.length > 1 && idx === editablePeriods.length - 1 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setEditablePeriods((prev) => prev.slice(0, -1))
                        }
                        title={`Remove ${p.periodLabel}`}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))}

                {editablePeriods.length < (state.scoringConfig?.periodsCount || 5) && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextNum = editablePeriods.length + 1;
                      setEditablePeriods((prev) => [
                        ...prev,
                        {
                          periodNumber: nextNum,
                          periodLabel: periodLabels[nextNum - 1] || `Set ${nextNum}`,
                          scoreA: 0,
                          scoreB: 0,
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 px-1 py-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add {periodLabels[editablePeriods.length] || `Set ${editablePeriods.length + 1}`}</span>
                  </button>
                )}
              </div>

              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditSetsModal(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEditedSets}
                  onClick={handleSaveEditedSets}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
                >
                  {savingEditedSets ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Set Scores</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Emergency / Alternative Scoring Modal */}
        <EmergencyScoreModal
          isOpen={showEmergencyModal}
          onClose={() => setShowEmergencyModal(false)}
          matchId={matchId}
          configId={state?.scoringConfig?.id}
          sportType={sportType}
          teamAId={teamA.id}
          teamBId={teamB.id}
          teamAName={teamA.name}
          teamBName={teamB.name}
          currentScoreA={state?.scoreTeamA}
          currentScoreB={state?.scoreTeamB}
          currentPeriod={state?.currentPeriod}
          periods={state?.periods}
          expectedVersion={matchVersionRef.current ?? state?.matchVersion}
          fencingToken={fencingTokenRef.current}
          matchStatus={state?.status}
          onSuccess={() => {
            fetchState();
            setShowEmergencyModal(false);
          }}
        />

        {/* Single Match / Event Scoring Rules Configuration Modal */}
        {showRulesModal && (
          <MatchScoringRulesModal
            isOpen={showRulesModal}
            onClose={() => setShowRulesModal(false)}
            matchId={matchId}
            configId={state?.scoringConfig?.configId}
            eventName={eventName || tournamentName}
            sportType={sportType}
            matchName={`${teamA?.name || "Team A"} vs ${teamB?.name || "Team B"}`}
            onSaved={(updatedConfig) => {
              setState((prev) => (prev ? { ...prev, scoringConfig: updatedConfig } : prev));
              fetchState();
            }}
          />
        )}

        {/* Interactive 3D Coin Toss Modal */}
        {showTossModal && (
          <TossSetupModal
            isOpen={showTossModal}
            onClose={() => setShowTossModal(false)}
            matchId={matchId}
            teamAId={teamA.id}
            teamBId={teamB.id}
            teamAName={teamA.name}
            teamBName={teamB.name}
            onSaved={async () => {
              await fetchState();
              setShowTossModal(false);
            }}
            sportType={sportType}
          />
        )}
      </div>
      {showConfetti && (
        <ConfettiCanvas
          primaryColor={computedSetsWonA > computedSetsWonB ? (teamA.color || "#6366f1") : (teamB.color || "#f97316")}
          onComplete={() => setShowConfetti(false)}
        />
      )}
    </div>
  );
}

