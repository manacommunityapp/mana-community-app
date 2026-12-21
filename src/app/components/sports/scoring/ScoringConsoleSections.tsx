import React from "react";
import {
  X,
  Minimize2,
  Wifi,
  WifiOff,
  RefreshCw,
  Share2,
  Sliders,
  Pause,
  Play,
  ArrowLeftRight,
  Undo2,
  Edit3,
  Scale,
  UserPlus,
  Flag,
  Clock,
  AlertCircle,
  Smartphone,
} from "lucide-react";
import { ballColor } from "../utils/cricketUtils";
import {
  calculateOverRuns,
  calculateProjectedScore,
  extractFallOfWickets,
  groupPreviousOvers,
  resolveBowlerStats,
  type AuditLogEntry,
  type BallEventData,
  type BatterStateData,
  type ConsoleTab,
  type ExtraFormSubmission,
  type InningsStateData,
  type LiveMatchStateData,
  type OfflineBallQueueEntry,
  type PlayerOption,
  type SyncHealth,
} from "./CricketScoringTypes";
import { formatRoundStageLabel } from "../../../../utils/sportsStageUtils";
import { TeamLogoBadge } from "../teams/TeamLogoBadge";

interface ScoringHeaderProps {
  tournamentLabel: string;
  matchTitle: string;
  venueName?: string;
  roundName?: string;
  inningsNumber: number;
  matchStatus: string;
  scorerName: string;
  syncHealth: SyncHealth;
  queuedCount: number;
  isSyncing: boolean;
  isPaused: boolean;
  isWakeLocked: boolean;
  hasCustomRules: boolean;
  onRetrySync: () => void;
  onShare: () => void;
  onOpenRules: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function ScoringHeader({
  tournamentLabel,
  matchTitle,
  venueName,
  roundName,
  inningsNumber,
  matchStatus,
  scorerName,
  syncHealth,
  queuedCount,
  isSyncing,
  isPaused,
  isWakeLocked,
  hasCustomRules,
  onRetrySync,
  onShare,
  onOpenRules,
  onMinimize,
  onClose,
}: ScoringHeaderProps) {
  return (
    <header
      style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top, 0px))" }}
      className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-indigo-50/95 via-indigo-50/55 to-white px-3 pb-2.5 sm:px-5 sm:py-3.5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-[11px] font-black text-white shadow-sm shadow-indigo-600/30 sm:h-8 sm:w-8 sm:rounded-xl sm:text-xs">
          ⚡
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2
              id="live-scorer-title"
              className="m-0 truncate text-xs font-black tracking-tight text-slate-900 sm:text-base"
            >
              {matchTitle}
            </h2>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-rose-700 sm:px-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-600" />
              {matchStatus === "COMPLETED" ? "FINAL" : isPaused ? "PAUSED" : "LIVE"}
            </span>
            <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[9px] font-extrabold text-indigo-700 sm:inline-flex">
              {inningsNumber === 1 ? "1st Innings" : "2nd Innings"}
            </span>
            {roundName && (
              <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9px] font-bold text-amber-800 md:inline-flex">
                {formatRoundStageLabel(roundName)}
              </span>
            )}
          </div>
          <p className="mb-0 mt-0.5 truncate text-[10px] font-semibold text-slate-500 sm:text-[11px]">
            <span className="sm:hidden">
              {inningsNumber === 1 ? "1st Inn" : "2nd Inn"} · {scorerName}
            </span>
            <span className="hidden sm:inline">
              {[tournamentLabel, venueName, `Scorer: ${scorerName}`].filter(Boolean).join(" · ")}
            </span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        {/* Sync & Connection Status */}
        {syncHealth === "live" && (
          <span
            title="Live WebSocket connected & published"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-1.5 text-[10px] font-bold text-emerald-700 sm:h-8 sm:rounded-xl sm:px-2"
          >
            <Wifi className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Live Synced</span>
          </span>
        )}
        {syncHealth === "offline" && (
          <span
            title="Offline scoring active — events queued locally"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-1.5 text-[10px] font-bold text-amber-800 sm:h-8 sm:rounded-xl sm:px-2"
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Offline ({queuedCount})</span>
          </span>
        )}
        {syncHealth === "pending" && (
          <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-1.5 text-[10px] font-bold text-indigo-700 sm:h-8 sm:rounded-xl sm:px-2">
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Pending ({queuedCount})</span>
          </span>
        )}
        {syncHealth === "failed" && (
          <button
            type="button"
            onClick={onRetrySync}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 text-[10px] font-extrabold text-rose-700 transition hover:bg-rose-100 sm:h-8 sm:rounded-xl sm:px-2.5"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        )}

        {isWakeLocked && (
          <span
            title="Screen wake lock active"
            className="hidden h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 text-[10px] font-bold text-slate-600 lg:inline-flex"
          >
            <Smartphone className="h-3 w-3 text-emerald-600" />
            <span>Awake</span>
          </span>
        )}

        <button
          type="button"
          onClick={onShare}
          title="Share live scorecard"
          aria-label="Share live scorecard"
          className="inline-flex h-7 w-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 sm:h-8 sm:w-auto sm:rounded-xl sm:px-2.5"
        >
          <Share2 className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          title="Gully & Box House Rules"
          aria-label="Gully and Box House Rules"
          className={`inline-flex h-7 w-7 items-center justify-center gap-1 rounded-lg border text-[11px] font-bold transition sm:h-8 sm:w-auto sm:rounded-xl sm:px-2.5 ${
            hasCustomRules
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Sliders className="h-3.5 w-3.5 text-amber-600" />
          <span className="hidden sm:inline">Rules</span>
        </button>

        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize live scorer"
          title="Minimize to floating live bar"
          className="hidden h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 sm:inline-flex"
        >
          <Minimize2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close live scorer"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-700 sm:h-8 sm:w-8 sm:rounded-xl"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}

interface ScoreboardHeroProps {
  state: LiveMatchStateData;
  innings: InningsStateData;
  inningsNumber: number;
  battingTeamName: string;
  bowlingTeamName: string;
  battingTeamColor: string;
  partnership: { runs: number; balls: number };
  runsNeeded: number | null;
  ballsRemaining: number;
  requiredRate: string | null;
  tossWinnerName: string | null;
}

export function ScoreboardHero({
  state,
  innings,
  inningsNumber,
  battingTeamName,
  bowlingTeamName,
  battingTeamColor,
  partnership,
  runsNeeded,
  ballsRemaining,
  requiredRate,
  tossWinnerName,
}: ScoreboardHeroProps) {
  const oversLimit = state.oversLimit || 20;
  const ballsPerOver = state.ballsPerOver || 6;
  const projected = calculateProjectedScore(
    innings.totalRuns,
    innings.totalOvers,
    oversLimit,
    ballsPerOver
  );
  const isTeamABatting =
    (innings.battingTeamId != null && state.teamAId != null && innings.battingTeamId === state.teamAId) ||
    battingTeamName === state.teamAName;
  const battingLogoUrl = isTeamABatting ? state.teamALogo : state.teamBLogo;
  const battingTeamId = isTeamABatting ? state.teamAId : state.teamBId;
  const battingCaptainName = isTeamABatting ? state.teamACaptainName : state.teamBCaptainName;
  const bowlingCaptainName = isTeamABatting ? state.teamBCaptainName : state.teamACaptainName;

  return (
    <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-3 text-white shadow-md sm:p-5">
      {/* Compact Mobile Hero Row (matches Figma M01) */}
      <div className="sm:hidden">
        <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-slate-300">
          <span className="truncate font-extrabold text-white">
            {battingTeamName}
            {battingCaptainName ? (
              <span className="ml-1 font-semibold text-amber-300">· (C) {battingCaptainName}</span>
            ) : null}
          </span>
          <span className="shrink-0 truncate text-slate-400">
            vs {bowlingTeamName}
            {bowlingCaptainName ? ` (C: ${bowlingCaptainName})` : ""}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <TeamLogoBadge
              name={battingTeamName}
              logoUrl={battingLogoUrl}
              colorHex={battingTeamColor}
              teamId={battingTeamId}
              className="w-7 h-7 border border-white/20"
              textClassName="text-[10px] font-bold"
              roundedClassName="rounded-lg"
            />
            <span className="font-mono text-2xl font-black tracking-tight">
              {innings.totalRuns}
              <span className="text-rose-400">/</span>
              <span className="text-rose-300">{innings.totalWickets}</span>
            </span>
            <span className="font-mono text-xs font-bold text-amber-300">
              ({innings.totalOvers}/{oversLimit})
            </span>
          </div>
          <div className="shrink-0 text-right font-mono text-[11px] font-bold text-emerald-300">
            CRR {innings.runRate || "0.00"} · P&apos;ship {partnership.runs}
          </div>
        </div>
      </div>

      {/* Tablet & Desktop Hero Row */}
      <div className="hidden flex-wrap items-start justify-between gap-3 sm:flex">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-indigo-400/30 bg-indigo-500/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-indigo-200">
              {inningsNumber === 1 ? "1st Innings" : "2nd Innings"}
            </span>
            <span className="inline-flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-white">
              <TeamLogoBadge
                name={battingTeamName}
                logoUrl={battingLogoUrl}
                colorHex={battingTeamColor}
                teamId={battingTeamId}
                className="w-5 h-5 border border-white/20"
                textClassName="text-[9px] font-bold"
                roundedClassName="rounded-md"
              />
              <span className="truncate">{battingTeamName}</span>
              {battingCaptainName && (
                <span className="rounded bg-amber-400/15 px-1.5 py-0.2 text-[10px] font-bold text-amber-200">
                  C: {battingCaptainName}
                </span>
              )}
              <span className="font-medium text-slate-400">
                vs {bowlingTeamName}
                {bowlingCaptainName ? ` (C: ${bowlingCaptainName})` : ""}
              </span>
            </span>
          </div>

          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-4xl font-black tracking-tight">
              {innings.totalRuns}
              <span className="mx-0.5 text-rose-400">/</span>
              <span className="text-rose-300">{innings.totalWickets}</span>
            </span>
            <span className="font-mono text-sm font-bold text-amber-300">
              ({innings.totalOvers} / {oversLimit} ov)
            </span>
          </div>
        </div>

        {/* KPI Strip: CRR, Projected, Partnership */}
        <div className="flex items-center gap-5">
          <div className="text-right">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
              CRR
            </span>
            <span className="font-mono text-lg font-black text-emerald-300">
              {innings.runRate || "0.00"}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
              Projected
            </span>
            <span className="font-mono text-lg font-black text-indigo-200">
              {projected != null ? projected : "--"}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
              P&apos;ship
            </span>
            <span className="font-mono text-lg font-black text-white">
              {partnership.runs}
              <span className="text-xs font-semibold text-slate-400">({partnership.balls})</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2nd Innings Target Banner */}
      {runsNeeded !== null && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5 sm:mt-3 sm:px-3 sm:py-2">
          <span className="text-[11px] font-extrabold text-amber-200 sm:text-xs">
            Target {state.target} · Need{" "}
            <strong className="font-mono text-white">{runsNeeded}</strong> in{" "}
            <strong className="font-mono text-white">{ballsRemaining}b</strong>
          </span>
          <span className="font-mono text-[11px] font-black text-emerald-300 sm:text-xs">
            RRR {requiredRate || "-"}
          </span>
        </div>
      )}

      {/* Toss & Bowling Team Footer */}
      {tossWinnerName && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-1.5 text-[10px] text-slate-300 sm:mt-2.5 sm:pt-2 sm:text-[11px]">
          <span className="truncate">
            🪙 Toss: <strong className="text-white">{tossWinnerName}</strong> (
            <strong className="uppercase text-amber-300">
              {state.tossDecision === "BOWL" ? "bowl" : "bat"}
            </strong>
            )
          </span>
          <span className="hidden text-slate-400 sm:inline">
            Max {state.maxOversPerBowler || Math.ceil(oversLimit / 5)} ov / bowler
          </span>
        </div>
      )}
    </div>
  );
}

interface PlayerStatCardsProps {
  innings: InningsStateData | null;
  batsmanId: number;
  nonStrikerId: number;
  bowlerId: number;
  battingTeamPlayers: PlayerOption[];
  bowlingTeamPlayers: PlayerOption[];
  maxOversPerBowler: number;
  onChangeStriker: (id: number) => void;
  onChangeNonStriker: (id: number) => void;
  onChangeBowler: (id: number) => void;
  onSwapStrikers: () => void;
  onOpenReplaceBatter: () => void;
  onOpenNextBowler: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
}

function findBatterStat(inn: InningsStateData | null, id: number): BatterStateData | undefined {
  if (!inn || !id) return undefined;
  return inn.batters.find((b) => b.playerId === id);
}

export function PlayerStatCards({
  innings,
  batsmanId,
  nonStrikerId,
  bowlerId,
  battingTeamPlayers,
  bowlingTeamPlayers,
  maxOversPerBowler,
  onChangeStriker,
  onChangeNonStriker,
  onChangeBowler,
  onSwapStrikers,
  onOpenReplaceBatter,
  onOpenNextBowler,
}: PlayerStatCardsProps) {
  const strikerPlayer = battingTeamPlayers.find((p) => p.id === batsmanId);
  const nonStrikerPlayer = battingTeamPlayers.find((p) => p.id === nonStrikerId);
  const bowlerPlayer = bowlingTeamPlayers.find((p) => p.id === bowlerId);

  const strikerStat = findBatterStat(innings, batsmanId);
  const nonStrikerStat = findBatterStat(innings, nonStrikerId);
  const bowlerStat = bowlerPlayer ? resolveBowlerStats(innings, bowlerPlayer) : null;
  const bowlerOversFloat = bowlerStat ? parseFloat(bowlerStat.overs) || 0 : 0;
  const quotaRemaining = Math.max(0, maxOversPerBowler - bowlerOversFloat);

  return (
    <div className="space-y-2">
      {/* Batters Grid: side-by-side 2 cols even on mobile (matches Figma M01) */}
      <div className="grid grid-cols-2 gap-2">
        {/* Striker Card */}
        <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/40 p-2 sm:rounded-2xl sm:p-3">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-black text-white sm:flex">
                {strikerPlayer ? getInitials(strikerPlayer.name) : "?"}
              </span>
              <div className="min-w-0">
                <span className="block text-[9px] font-black uppercase tracking-wider text-indigo-700">
                  ★ On Strike
                </span>
                <select
                  aria-label="Select Striker"
                  value={batsmanId}
                  onChange={(e) => onChangeStriker(Number(e.target.value))}
                  className="w-full truncate bg-transparent text-[11px] font-extrabold text-slate-900 outline-none sm:text-xs"
                >
                  <option value={0}>Select striker...</option>
                  {battingTeamPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.isCaptain ? " (C)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={onSwapStrikers}
              disabled={!batsmanId || !nonStrikerId}
              title="Swap striker & non-striker"
              className="hidden rounded-lg border border-indigo-200 bg-white p-1.5 text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-40 sm:inline-flex"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-indigo-100 pt-1 font-mono text-[10px] font-bold text-slate-700 sm:mt-2 sm:pt-1.5 sm:text-[11px]">
            <span>
              <strong className="text-xs font-black text-slate-950 sm:text-sm">
                {strikerStat?.runs ?? 0}
              </strong>{" "}
              ({strikerStat?.balls ?? 0}b)
            </span>
            <span className="hidden text-slate-500 sm:inline">
              {strikerStat?.fours ?? 0}×4 · {strikerStat?.sixes ?? 0}×6
            </span>
            <span className="text-indigo-700">SR {strikerStat?.strikeRate || "0.0"}</span>
          </div>
        </div>

        {/* Non-Striker Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-2 sm:rounded-2xl sm:p-3">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-black text-slate-600 sm:flex">
                {nonStrikerPlayer ? getInitials(nonStrikerPlayer.name) : "?"}
              </span>
              <div className="min-w-0">
                <span className="block text-[9px] font-black uppercase tracking-wider text-slate-400">
                  Non-Striker
                </span>
                <select
                  aria-label="Select Non-Striker"
                  value={nonStrikerId}
                  onChange={(e) => onChangeNonStriker(Number(e.target.value))}
                  className="w-full truncate bg-transparent text-[11px] font-extrabold text-slate-900 outline-none sm:text-xs"
                >
                  <option value={0}>Select non-striker...</option>
                  {battingTeamPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.isCaptain ? " (C)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenReplaceBatter}
              title="Replace injured / retired batter"
              className="rounded-lg border border-slate-200 bg-slate-50 p-1 text-slate-600 transition hover:bg-slate-100 sm:p-1.5"
            >
              <UserPlus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-1 font-mono text-[10px] font-bold text-slate-600 sm:mt-2 sm:pt-1.5 sm:text-[11px]">
            <span>
              <strong className="text-xs font-black text-slate-900 sm:text-sm">
                {nonStrikerStat?.runs ?? 0}
              </strong>{" "}
              ({nonStrikerStat?.balls ?? 0}b)
            </span>
            <span className="hidden text-slate-400 sm:inline">
              {nonStrikerStat?.fours ?? 0}×4 · {nonStrikerStat?.sixes ?? 0}×6
            </span>
            <span className="text-slate-600">SR {nonStrikerStat?.strikeRate || "0.0"}</span>
          </div>
        </div>
      </div>

      {/* Bowler Card (compact 1-row bar on mobile, full card on sm+) */}
      <div className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 sm:rounded-2xl sm:p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-black text-white sm:flex">
              {bowlerPlayer ? getInitials(bowlerPlayer.name) : "?"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                  Bowler
                </span>
                {bowlerPlayer && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[9px] font-extrabold ${
                      quotaRemaining <= 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {bowlerOversFloat.toFixed(1)}/{maxOversPerBowler} ov
                  </span>
                )}
                <span className="font-mono text-[10px] font-bold text-indigo-700 sm:hidden">
                  {bowlerStat ? `${bowlerStat.overs}-${bowlerStat.maidens}-${bowlerStat.runs}-${bowlerStat.wickets}` : "0.0-0-0-0"}
                </span>
              </div>
              <select
                aria-label="Select Bowler"
                value={bowlerId}
                onChange={(e) => onChangeBowler(Number(e.target.value))}
                className="w-full truncate bg-transparent text-xs font-extrabold text-slate-900 outline-none"
              >
                <option value={0}>Select bowler...</option>
                {bowlingTeamPlayers.map((p) => {
                  const st = resolveBowlerStats(innings, p);
                  const atQuota = parseFloat(st.overs) >= maxOversPerBowler;
                  return (
                    <option key={p.id} value={p.id} disabled={atQuota}>
                      {p.name}{p.isCaptain ? " (C)" : ""} ({st.overs} ov, {st.runs}r, {st.wickets}w)
                      {atQuota ? " [MAX QUOTA]" : ""}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNextBowler}
            className="shrink-0 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700 transition hover:bg-indigo-100 sm:rounded-xl sm:py-1.5 sm:text-[11px]"
          >
            Change
          </button>
        </div>

        <div className="mt-2 hidden items-center justify-between border-t border-slate-100 pt-1.5 font-mono text-[11px] font-bold text-slate-600 sm:flex">
          <span>
            O <strong className="text-slate-900">{bowlerStat?.overs || "0.0"}</strong> · M{" "}
            <strong className="text-slate-900">{bowlerStat?.maidens ?? 0}</strong> · R{" "}
            <strong className="text-slate-900">{bowlerStat?.runs ?? 0}</strong> · W{" "}
            <strong className="text-rose-600">{bowlerStat?.wickets ?? 0}</strong>
          </span>
          <span className="text-indigo-700">ECON {bowlerStat?.economy || "0.00"}</span>
        </div>
      </div>
    </div>
  );
}

interface CurrentOverStripProps {
  innings: InningsStateData;
  inningsNumber: number;
  recentBalls: BallEventData[];
  legalBallsInOver: number;
  ballsPerOver: number;
  isFreeHit: boolean;
  onEditLastBall: () => void;
  onEditBall?: (ballId: number) => void;
}

export function CurrentOverStrip({
  innings,
  inningsNumber,
  recentBalls,
  legalBallsInOver,
  ballsPerOver,
  isFreeHit,
  onEditLastBall,
  onEditBall,
}: CurrentOverStripProps) {
  const currentOverZero = parseInt(innings.totalOvers.split(".")[0] || "0", 10) || 0;
  const innEvents = [...(recentBalls || [])]
    .filter((b) => b.inningsNumber === inningsNumber)
    .sort((a, b) => (a.deliveryNumber || a.id || 0) - (b.deliveryNumber || b.id || 0));
  const lastInnEvent = innEvents[innEvents.length - 1];
  // Once the 6th legal ball completes an over ("0.6"), advance the live strip immediately to
  // Ov 2 (0/6) — and keep any opening wide/no-ball of Ov 2 in that refreshed strip instead of
  // appending it to Ov 1.
  const isWaitingInNewOver =
    legalBallsInOver >= ballsPerOver && (!lastInnEvent || lastInnEvent.overNumber === currentOverZero);
  const hasOpeningExtraInNewOver =
    legalBallsInOver >= ballsPerOver && Boolean(lastInnEvent && lastInnEvent.overNumber > currentOverZero);
  const displayOverZero = hasOpeningExtraInNewOver
    ? lastInnEvent!.overNumber
    : isWaitingInNewOver
      ? currentOverZero + 1
      : currentOverZero;
  const displayLegalBalls = isWaitingInNewOver || hasOpeningExtraInNewOver ? 0 : legalBallsInOver;
  const currentOverNum = displayOverZero + 1;
  const emptySlots = Math.max(0, ballsPerOver - displayLegalBalls);
  const displayedThisOver = isWaitingInNewOver ? [] : innings.thisOver || [];
  const thisOverRuns = calculateOverRuns(displayedThisOver);
  const prevOvers = groupPreviousOvers(recentBalls, inningsNumber, displayOverZero);
  const thisOverEvents = innEvents.filter((b) => b.overNumber === displayOverZero);

  return (
    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/75 p-2.5 sm:space-y-2 sm:rounded-2xl sm:p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-700 sm:text-[11px]">
            Ov {currentOverNum} ({displayLegalBalls}/{ballsPerOver})
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-700">
            {thisOverRuns} runs
          </span>
          {isWaitingInNewOver && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
              Over {currentOverZero + 1} Complete
            </span>
          )}
        </div>
        {isFreeHit && (
          <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-0.5 text-[9px] font-black tracking-wide text-white shadow-xs animate-pulse sm:px-2.5 sm:text-[10px]">
            ⚡ FREE HIT
          </span>
        )}
      </div>

      {/* Visual Ball Chips */}
      <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:pb-0">
        {displayedThisOver.map((ball, idx) => {
          const eventMatch = thisOverEvents[idx];
          const canClick = Boolean(eventMatch?.id && onEditBall) || idx === displayedThisOver.length - 1;
          return (
            <button
              key={eventMatch?.id ?? idx}
              type="button"
              onClick={
                eventMatch?.id && onEditBall
                  ? () => onEditBall(eventMatch.id)
                  : idx === displayedThisOver.length - 1
                    ? onEditLastBall
                    : undefined
              }
              title={canClick ? "Tap to edit this delivery" : undefined}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-black transition active:scale-95 sm:h-8 sm:w-8 sm:text-[11px] ${ballColor(ball)}`}
            >
              {ball}
            </button>
          );
        })}
        {Array.from({ length: emptySlots }).map((_, idx) => (
          <span
            key={`empty-${idx}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-white text-[10px] font-bold text-slate-400 sm:h-8 sm:w-8"
          >
            {displayLegalBalls + idx + 1}
          </span>
        ))}
      </div>

      {/* Previous Overs Strip */}
      {prevOvers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-1.5 text-[10px] text-slate-500 sm:gap-2 sm:pt-2 sm:text-[11px]">
          <span className="font-bold text-slate-600">Last Ov ({prevOvers[0].overNumber}):</span>
          <span className="font-mono font-semibold text-slate-700">
            {prevOvers[0].balls.join(" · ")}
          </span>
          <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
            {prevOvers[0].runs}r{prevOvers[0].wickets > 0 ? ` · ${prevOvers[0].wickets}w` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

interface BallKeypadProps {
  disabled: boolean;
  saving: boolean;
  isPaused: boolean;
  lastBallToast: string | null;
  noExtraRuns: boolean;
  canUndo: boolean;
  onRecordRun: (runs: number) => void;
  onOpenExtra: (type: ExtraFormSubmission["extrasType"]) => void;
  onOpenWicket: () => void;
  onUndo: () => void;
  onEditLastBall: () => void;
  onSwapStrike: () => void;
  onTogglePause: () => void;
  onCompleteOver: () => void;
  onDeclareInnings: () => void;
  onOpenMatchActions: () => void;
}

export function BallKeypad({
  disabled,
  saving,
  isPaused,
  lastBallToast,
  noExtraRuns,
  canUndo,
  onRecordRun,
  onOpenExtra,
  onOpenWicket,
  onUndo,
  onEditLastBall,
  onSwapStrike,
  onTogglePause,
  onCompleteOver,
  onDeclareInnings,
  onOpenMatchActions,
}: BallKeypadProps) {
  const runButtons = [
    { r: 0, label: "Dot", cls: "border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100", subCls: "text-slate-400" },
    { r: 1, label: "Single", cls: "border-indigo-200 bg-indigo-50/70 text-indigo-800 hover:bg-indigo-100", subCls: "text-indigo-500" },
    { r: 2, label: "Double", cls: "border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100", subCls: "text-slate-400" },
    { r: 3, label: "Three", cls: "border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100", subCls: "text-slate-400" },
    { r: 4, label: "FOUR", cls: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 ring-1 ring-emerald-200", subCls: "text-emerald-600" },
    { r: 6, label: "SIX", cls: "border-purple-300 bg-purple-50 text-purple-800 hover:bg-purple-100 ring-1 ring-purple-200", subCls: "text-purple-600" },
  ];

  const extraButtons: Array<{ type: ExtraFormSubmission["extrasType"]; code: string; sub: string }> = [
    { type: "WIDE", code: "Wd", sub: noExtraRuns ? "Wide +0" : "Wide +1" },
    { type: "NO_BALL", code: "Nb", sub: noExtraRuns ? "No Ball +0" : "No Ball +1" },
    { type: "BYE", code: "B", sub: "Bye" },
    { type: "LEG_BYE", code: "Lb", sub: "Leg Bye" },
    { type: "PENALTY", code: "Pen", sub: "Penalty" },
  ];

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs sm:space-y-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 sm:text-[11px]">
          Ball-by-Ball Scoring Keypad
        </span>
        {lastBallToast ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 sm:px-2.5">
            ✓ {lastBallToast}
          </span>
        ) : (
          <span className="text-[10px] font-medium text-slate-400">
            Tap delivery outcome
          </span>
        )}
      </div>

      {/* Runs Row: 3x2 on mobile, 6x1 on tablet/desktop */}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
        {runButtons.map((btn) => (
          <button
            key={btn.r}
            type="button"
            disabled={disabled || isPaused}
            onClick={() => onRecordRun(btn.r)}
            aria-label={`Record ${btn.r} run${btn.r === 1 ? "" : "s"}`}
            className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border py-1.5 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-14 sm:py-2 ${btn.cls}`}
          >
            <span className="text-base font-black leading-none sm:text-lg">{btn.r}</span>
            <span className={`mt-0.5 text-[9px] font-bold uppercase sm:mt-1 sm:text-[10px] ${btn.subCls}`}>
              {btn.label}
            </span>
          </button>
        ))}
      </div>

      {/* Extras & Wicket Row: 3x2 on mobile, 6x1 on tablet/desktop */}
      <div className="grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-2 sm:grid-cols-6 sm:gap-2 sm:pt-2.5">
        {extraButtons.map((ex) => (
          <button
            key={ex.type}
            type="button"
            disabled={disabled || isPaused}
            onClick={() => onOpenExtra(ex.type)}
            className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50/75 py-1.5 text-amber-900 transition hover:bg-amber-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:py-2"
          >
            <span className="text-xs font-black leading-none sm:text-sm">{ex.code}</span>
            <span className="mt-0.5 text-[9px] font-bold uppercase text-amber-700 sm:mt-1">
              {ex.sub}
            </span>
          </button>
        ))}

        <button
          type="button"
          disabled={disabled || isPaused}
          onClick={onOpenWicket}
          className="flex min-h-12 flex-col items-center justify-center rounded-xl border border-rose-300 bg-rose-50 py-1.5 text-rose-700 transition hover:bg-rose-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:py-2"
        >
          <span className="text-xs font-black leading-none sm:text-sm">OUT</span>
          <span className="mt-0.5 text-[9px] font-bold uppercase text-rose-600 sm:mt-1">Wicket</span>
        </button>
      </div>

      {/* Secondary Scorer Controls (hidden on mobile where sticky bottom bar handles them) */}
      <div className="hidden grid-cols-6 gap-1.5 border-t border-slate-100 pt-2.5 sm:grid">
        <button
          type="button"
          disabled={!canUndo || saving}
          onClick={onUndo}
          className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 sm:px-2"
        >
          <Undo2 className="h-3.5 w-3.5 shrink-0" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onEditLastBall}
          className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 sm:px-2"
        >
          <Edit3 className="h-3.5 w-3.5 shrink-0" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={onSwapStrike}
          className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-1.5 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-100 sm:px-2"
        >
          <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
          <span>Swap</span>
        </button>
        <button
          type="button"
          onClick={onTogglePause}
          className={`inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-1.5 text-[11px] font-bold transition sm:px-2 ${
            isPaused
              ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
          }`}
        >
          {isPaused ? <Play className="h-3.5 w-3.5 shrink-0" /> : <Pause className="h-3.5 w-3.5 shrink-0" />}
          <span>{isPaused ? "Resume" : "Pause"}</span>
        </button>
        <button
          type="button"
          onClick={onCompleteOver}
          className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 sm:px-2"
        >
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>End Ov</span>
        </button>
        <button
          type="button"
          onClick={onDeclareInnings}
          className="inline-flex min-h-10 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-indigo-600 bg-indigo-600 px-1.5 text-[11px] font-extrabold text-white transition hover:bg-indigo-700 sm:px-2"
        >
          <Flag className="h-3.5 w-3.5 shrink-0" />
          <span>End Inn</span>
        </button>
      </div>

      {/* Dispute / Rain Override + Mobile Pause shortcut */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onTogglePause}
          className={`inline-flex items-center gap-1 text-[11px] font-bold sm:hidden ${
            isPaused ? "text-emerald-700" : "text-slate-600"
          }`}
        >
          {isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          <span>{isPaused ? "Resume Match" : "Pause Match"}</span>
        </button>
        <button
          type="button"
          onClick={onOpenMatchActions}
          className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800"
        >
          <Scale className="h-3.5 w-3.5" />
          <span>Dispute, Rain & Override</span>
        </button>
      </div>
    </div>
  );
}

interface MatchLiveTabsProps {
  activeTab: ConsoleTab;
  onChangeTab: (tab: ConsoleTab) => void;
  innings: InningsStateData | null;
  inningsNumber: number;
  recentBalls: BallEventData[];
  partnership: { runs: number; balls: number };
  auditLogs: AuditLogEntry[];
  queuedEvents: OfflineBallQueueEntry[];
  currentBowlerId?: number;
  maxOversPerBowler?: number;
  onEditBall?: (ballId: number) => void;
}

export function MatchLiveTabs({
  activeTab,
  onChangeTab,
  innings,
  inningsNumber,
  recentBalls,
  partnership,
  auditLogs,
  queuedEvents,
  currentBowlerId,
  maxOversPerBowler,
  onEditBall,
}: MatchLiveTabsProps) {
  const innBalls = [...recentBalls]
    .filter((b) => b.inningsNumber === inningsNumber)
    .sort((a, b) => (b.id || 0) - (a.id || 0));
  const fow = extractFallOfWickets(recentBalls, inningsNumber, innings);

  const tabs: Array<{ id: ConsoleTab; label: string }> = [
    { id: "commentary", label: "Commentary" },
    { id: "scorecard", label: "Scorecard & FoW" },
    { id: "partnerships", label: "Partnerships" },
    { id: "audit", label: `Timeline (${auditLogs.length + queuedEvents.length})` },
    { id: "bowler", label: "Bowler" },
  ];

  return (
    <div className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-slate-50/75 p-3">
      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeTab(t.id)}
            className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
              activeTab === t.id
                ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-h-60 space-y-1.5 overflow-y-auto pr-0.5 text-xs">
        {activeTab === "commentary" && (
          <>
            {innBalls.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center text-[11px] text-slate-400">
                Ball-by-ball commentary will appear here as deliveries are recorded.
              </div>
            ) : (
              innBalls.slice(0, 12).map((b) => (
                <div
                  key={b.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-black text-indigo-700">
                      {b.overNumber + 1}.{b.ballNumber}
                    </span>{" "}
                    <span className="text-[11px] font-semibold text-slate-700">
                      {b.commentary ||
                        `${b.bowlerName} to ${b.batsmanName}: ${b.isWicket ? "WICKET!" : `${b.runsScored} run(s)`}`}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[11px] font-black text-slate-900">
                      {b.totalRuns}/{b.totalWickets}
                    </span>
                    {onEditBall && b.id ? (
                      <button
                        type="button"
                        onClick={() => onEditBall(b.id)}
                        title="Edit this delivery"
                        aria-label={`Edit over ${b.overNumber + 1}.${b.ballNumber}`}
                        className="inline-flex h-6 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 text-[10px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === "scorecard" && (
          <div className="space-y-2">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <span className="mb-1.5 block text-[10px] font-black uppercase text-slate-400">
                Batters
              </span>
              {(innings?.batters || []).length === 0 ? (
                <p className="m-0 text-[11px] text-slate-400">No batting stats yet.</p>
              ) : (
                <div className="space-y-1">
                  {innings!.batters.map((b) => (
                    <div
                      key={b.playerId}
                      className="flex items-center justify-between text-[11px]"
                    >
                      <span className="truncate font-bold text-slate-800">
                        {b.playerName}{" "}
                        {b.isOut ? (
                          <span className="font-normal text-rose-600">({b.dismissalText || "out"})</span>
                        ) : (
                          <span className="text-emerald-600">*</span>
                        )}
                      </span>
                      <span className="shrink-0 font-mono font-bold text-slate-700">
                        {b.runs}({b.balls}) · SR {b.strikeRate}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <span className="mb-1.5 block text-[10px] font-black uppercase text-slate-400">
                Fall of Wickets
              </span>
              {fow.length === 0 ? (
                <p className="m-0 text-[11px] text-slate-400">No wickets fallen yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {fow.map((w) => (
                    <span
                      key={w.wicketNum}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-800"
                    >
                      {w.score}-{w.wicketNum} ({w.batterName}, {w.over})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "partnerships" && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-600">Current Partnership</span>
              <span className="font-mono text-sm font-black text-indigo-700">
                {partnership.runs} runs ({partnership.balls} balls)
              </span>
            </div>
            <p className="m-0 text-[11px] text-slate-500">
              Calculated live from deliveries since the last wicket in Innings {inningsNumber}.
            </p>
          </div>
        )}

        {activeTab === "audit" && (
          <div className="space-y-1.5">
            {queuedEvents.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900"
              >
                <span className="font-black">[QUEUED]</span> {q.summary}
              </div>
            ))}
            {auditLogs.length === 0 && queuedEvents.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-center text-[11px] text-slate-400">
                No corrections or match-control audit events recorded yet.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{log.action.replace(/_/g, " ")}</span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-slate-600">{log.description}</p>
                  {log.reason && (
                    <p className="m-0 mt-0.5 text-[10px] font-semibold text-indigo-700">
                      Reason: {log.reason}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "bowler" && (
          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase text-slate-400">
                Bowling Figures
              </span>
              {maxOversPerBowler ? (
                <span className="text-[10px] font-bold text-slate-500">
                  Max {maxOversPerBowler} ov/bowler
                </span>
              ) : null}
            </div>

            {(innings?.bowlers || []).length === 0 ? (
              <p className="m-0 text-[11px] text-slate-400">
                No bowling stats recorded yet for Innings {inningsNumber}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase text-slate-400">
                      <th className="py-1 text-left font-bold">Bowler</th>
                      <th className="px-1.5 py-1 text-right font-bold">O</th>
                      <th className="px-1.5 py-1 text-right font-bold">M</th>
                      <th className="px-1.5 py-1 text-right font-bold">R</th>
                      <th className="px-1.5 py-1 text-right font-bold">W</th>
                      <th className="pl-1.5 py-1 text-right font-bold">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {innings!.bowlers.map((b) => {
                      const isActive = Boolean(currentBowlerId && b.playerId === currentBowlerId);
                      return (
                        <tr
                          key={b.playerId}
                          className={isActive ? "bg-indigo-50/60" : ""}
                        >
                          <td className="py-1.5 pr-2 font-bold text-slate-800">
                            <span className="inline-flex items-center gap-1">
                              <span className="truncate max-w-[120px]">{b.playerName}</span>
                              {isActive && (
                                <span className="rounded bg-indigo-100 px-1 py-0.2 text-[9px] font-black uppercase text-indigo-700">
                                  Active
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="px-1.5 py-1.5 text-right font-mono font-semibold text-slate-700">
                            {b.overs}
                          </td>
                          <td className="px-1.5 py-1.5 text-right font-mono text-slate-500">
                            {b.maidens}
                          </td>
                          <td className="px-1.5 py-1.5 text-right font-mono text-slate-700">
                            {b.runs}
                          </td>
                          <td className="px-1.5 py-1.5 text-right font-mono font-black text-rose-600">
                            {b.wickets}
                          </td>
                          <td className="pl-1.5 py-1.5 text-right font-mono font-semibold text-indigo-700">
                            {b.economy}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
