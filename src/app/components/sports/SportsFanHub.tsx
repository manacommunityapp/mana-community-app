import { useState, useEffect, useCallback } from "react";
import {
  Flame,
  Zap,
  Trophy,
  Award,
  Target,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  RefreshCw,
  Crown,
  Lock,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { sportsFanService, type FanMatchFilter } from "../../../services/sports/sportsFanService";
import type {
  FanBadge,
  FanLeaderboardEntry,
  FanMatchCard,
  FanProfile,
  PickSide,
} from "../../../types/sports-fan";

type FanTab = "picks" | "leaderboard" | "badges";

const RARITY_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  common: { bg: "bg-slate-50", border: "border-slate-200", text: "text-slate-600" },
  rare: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700" },
  epic: { bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-700" },
  legendary: { bg: "bg-amber-50", border: "border-amber-300", text: "text-amber-700" },
};

function formatMatchDate(iso?: string | null): string {
  if (!iso) return "TBD";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SportsFanHub() {
  const [tab, setTab] = useState<FanTab>("picks");
  const [filter, setFilter] = useState<FanMatchFilter>("ALL");
  const [matches, setMatches] = useState<FanMatchCard[]>([]);
  const [leaderboard, setLeaderboard] = useState<FanLeaderboardEntry[]>([]);
  const [profile, setProfile] = useState<FanProfile | null>(null);
  const [powerArmed, setPowerArmed] = useState<Record<number, boolean>>({});
  const [submittingMatchId, setSubmittingMatchId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async (activeFilter: FanMatchFilter) => {
    try {
      const [matchList, board, me] = await Promise.all([
        sportsFanService.getMatches(activeFilter),
        sportsFanService.getLeaderboard(),
        sportsFanService.getMyProfile(),
      ]);
      setMatches(Array.isArray(matchList) ? matchList : []);
      setLeaderboard(Array.isArray(board) ? board : []);
      setProfile(me);
    } catch {
      toast.error("Could not load Fan Zone data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll(filter);
  }, [filter, loadAll]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadAll(filter);
  };

  const handlePick = async (match: FanMatchCard, side: PickSide) => {
    if (!match.canPick) return;
    const isPower = powerArmed[match.matchId] ?? match.myPick?.powerPick ?? false;
    setSubmittingMatchId(match.matchId);
    try {
      const saved = await sportsFanService.submitPick({
        matchId: match.matchId,
        pickedSide: side,
        powerPick: isPower,
      });
      toast.success(
        `${saved.powerPick ? "⚡ Power Pick" : "Pick"} locked: ${saved.pickedTeamName ?? side}`
      );
      await loadAll(filter);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not save prediction";
      toast.error(msg);
    } finally {
      setSubmittingMatchId(null);
    }
  };

  const handleWithdraw = async (matchId: number) => {
    setSubmittingMatchId(matchId);
    try {
      await sportsFanService.withdrawPick(matchId);
      setPowerArmed((prev) => ({ ...prev, [matchId]: false }));
      toast.success("Prediction withdrawn");
      await loadAll(filter);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not withdraw prediction";
      toast.error(msg);
    } finally {
      setSubmittingMatchId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-indigo-500" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      {/* Header + Stats Strip */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white p-4 sm:p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              <h1 className="text-lg sm:text-xl font-bold m-0 text-white">
                Fan Zone · Picks &amp; Streaks
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-indigo-100 mt-1 mb-0">
              Predict match winners (+10 pts), boost with 2x Power Picks (+20 pts), and climb the community fan board.
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
          <KpiPill
            icon={<Trophy size={15} className="text-amber-300" />}
            label="Fan Points"
            value={`${profile?.totalPoints ?? 0}`}
            sub={profile?.rank ? `Rank #${profile.rank} of ${profile.totalFans}` : "Unranked"}
          />
          <KpiPill
            icon={<Flame size={15} className="text-orange-300" />}
            label="Current Streak"
            value={`${profile?.currentStreak ?? 0}`}
            sub={`Best: ${profile?.bestStreak ?? 0}`}
          />
          <KpiPill
            icon={<Target size={15} className="text-emerald-300" />}
            label="Accuracy"
            value={`${profile?.accuracyPct ?? 0}%`}
            sub={`${profile?.correctPicks ?? 0}/${profile?.totalPicks ?? 0} correct`}
          />
          <KpiPill
            icon={<Zap size={15} className="text-yellow-300" />}
            label="Power Picks Left"
            value={`${profile?.powerPicksRemainingThisWeek ?? 3}/3`}
            sub={`${profile?.powerPicksWon ?? 0} won (2x pts)`}
          />
          <KpiPill
            icon={<Award size={15} className="text-pink-200" />}
            label="Fan Badges"
            value={`${profile?.badges.filter((b) => b.earned).length ?? 0}/${profile?.badges.length ?? 7}`}
            sub="Unlocked"
          />
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {(
          [
            { id: "picks", label: "Match Picks", icon: Target },
            { id: "leaderboard", label: "Fan Leaderboard", icon: Trophy },
            { id: "badges", label: "Streaks & Badges", icon: Award },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATCH PICKS */}
      {tab === "picks" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {(["ALL", "OPEN", "LIVE", "COMPLETED"] as FanMatchFilter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    filter === f
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {f === "ALL" ? "All Matches" : f === "OPEN" ? "Open for Picks" : f === "LIVE" ? "Live" : "Results"}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              ⚡ 3+ win streak adds +5 bonus pts per win
            </span>
          </div>

          {matches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 text-sm">
              No matches found for this filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {matches.map((m) => {
                const isPower = powerArmed[m.matchId] ?? m.myPick?.powerPick ?? false;
                const pickedA = m.myPick?.pickedSide === "TEAM_A";
                const pickedB = m.myPick?.pickedSide === "TEAM_B";
                const busy = submittingMatchId === m.matchId;

                return (
                  <div
                    key={m.matchId}
                    className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-indigo-600 truncate">
                          {m.sportName} · {m.tournamentName}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{m.roundLabel}</span>
                          <span>•</span>
                          <Clock size={11} />
                          <span>{formatMatchDate(m.scheduledAt)}</span>
                        </div>
                      </div>
                      <StatusBadge status={m.status} canPick={m.canPick} />
                    </div>

                    {/* Team Pick Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={!m.canPick || busy}
                        onClick={() => handlePick(m, "TEAM_A")}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          pickedA
                            ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-500"
                            : m.canPick
                            ? "border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                            : "border-slate-200 bg-slate-50/70 opacity-85"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                            {m.teamAName}
                          </span>
                          {pickedA && <CheckCircle2 size={14} className="text-indigo-600 shrink-0" />}
                        </div>
                        {m.scoreTeamA && (
                          <div className="text-xs font-bold text-slate-700 mt-1">{m.scoreTeamA}</div>
                        )}
                        <div className="text-[11px] text-slate-500 mt-1">
                          {m.teamAPercent}% ({m.teamAPicks})
                        </div>
                      </button>

                      <button
                        disabled={!m.canPick || busy}
                        onClick={() => handlePick(m, "TEAM_B")}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          pickedB
                            ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-500"
                            : m.canPick
                            ? "border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                            : "border-slate-200 bg-slate-50/70 opacity-85"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-xs sm:text-sm text-slate-900 truncate">
                            {m.teamBName}
                          </span>
                          {pickedB && <CheckCircle2 size={14} className="text-indigo-600 shrink-0" />}
                        </div>
                        {m.scoreTeamB && (
                          <div className="text-xs font-bold text-slate-700 mt-1">{m.scoreTeamB}</div>
                        )}
                        <div className="text-[11px] text-slate-500 mt-1">
                          {m.teamBPercent}% ({m.teamBPicks})
                        </div>
                      </button>
                    </div>

                    {/* Community Pick Split Bar */}
                    <div className="space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                        <div
                          className="bg-indigo-500 h-full transition-all"
                          style={{ width: `${m.teamAPercent}%` }}
                        />
                        <div
                          className="bg-fuchsia-500 h-full transition-all"
                          style={{ width: `${m.teamBPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{m.totalPicks} community picks</span>
                        <span>{m.powerPickCount} power picks</span>
                      </div>
                    </div>

                    {/* Footer: Power Pick Toggle / Result */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2 flex-wrap">
                      {m.canPick ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              const next = !isPower;
                              setPowerArmed((prev) => ({ ...prev, [m.matchId]: next }));
                              if (m.myPick) {
                                handlePick(m, m.myPick.pickedSide);
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                              isPower
                                ? "bg-amber-50 border-amber-300 text-amber-700"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            <Zap size={12} className={isPower ? "fill-amber-500 text-amber-500" : ""} />
                            Power Pick (2x)
                          </button>

                          {m.myPick && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleWithdraw(m.matchId)}
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                            >
                              <Trash2 size={12} /> Withdraw
                            </button>
                          )}
                        </>
                      ) : m.myPick ? (
                        <div className="flex items-center justify-between w-full text-xs">
                          <span className="text-slate-600">
                            Your pick:{" "}
                            <strong className="text-slate-900">{m.myPick.pickedTeamName}</strong>
                            {m.myPick.powerPick && " ⚡"}
                          </span>
                          <PickOutcomeChip
                            status={m.myPick.status}
                            points={m.myPick.pointsAwarded}
                          />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {m.winnerName ? `Winner: ${m.winnerName}` : "Predictions closed"}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FAN LEADERBOARD */}
      {tab === "leaderboard" && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
          {leaderboard.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No fan predictions yet. Be the first to make a pick and claim #1!
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {leaderboard.map((entry) => (
                <div
                  key={entry.userId}
                  className={`flex items-center justify-between gap-3 px-4 py-3 ${
                    entry.currentUser ? "bg-indigo-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        entry.rank === 1
                          ? "bg-amber-100 text-amber-700"
                          : entry.rank === 2
                          ? "bg-slate-200 text-slate-700"
                          : entry.rank === 3
                          ? "bg-orange-100 text-orange-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {entry.rank === 1 ? <Crown size={15} /> : `#${entry.rank}`}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-slate-900 truncate">
                          {entry.userName}
                        </span>
                        {entry.currentUser && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-600 text-white">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                        {entry.flatNo && <span>{entry.flatNo}</span>}
                        <span>
                          {entry.correctPicks}/{entry.totalPicks} picks ({entry.accuracyPct}%)
                        </span>
                        {entry.currentStreak > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-orange-600 font-semibold">
                            <Flame size={11} /> {entry.currentStreak} streak
                          </span>
                        )}
                        {entry.powerPicksWon > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                            <Zap size={11} /> {entry.powerPicksWon} power
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="hidden sm:flex items-center gap-1">
                      {entry.badges.slice(0, 4).map((b) => (
                        <span
                          key={b.badgeCode}
                          title={`${b.badgeName}: ${b.badgeDescription}`}
                          className="text-base"
                        >
                          {b.badgeIcon}
                        </span>
                      ))}
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-indigo-700">{entry.totalPoints}</div>
                      <div className="text-[10px] text-slate-400 uppercase">pts</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STREAKS & BADGES */}
      {tab === "badges" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(profile?.badges ?? []).map((badge) => (
              <FanBadgeCard key={badge.badgeCode} badge={badge} />
            ))}
          </div>

          {profile && profile.recentPicks.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 m-0">Recent Predictions</h3>
              <div className="divide-y divide-slate-100">
                {profile.recentPicks.map((p) => (
                  <div key={p.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">
                        {p.matchTitle}
                      </div>
                      <div className="text-slate-500">
                        Picked: {p.pickedTeamName} {p.powerPick ? "⚡ Power Pick" : ""} ·{" "}
                        {p.tournamentName}
                      </div>
                    </div>
                    <PickOutcomeChip status={p.status} points={p.pointsAwarded} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function KpiPill({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl bg-white/12 backdrop-blur-xs px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] text-indigo-100">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-base sm:text-lg font-bold text-white mt-0.5">{value}</div>
      <div className="text-[10px] text-indigo-100/90">{sub}</div>
    </div>
  );
}

function StatusBadge({ status, canPick }: { status: string; canPick: boolean }) {
  if (canPick) {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
        OPEN
      </span>
    );
  }
  if (status === "LIVE" || status === "IN_PROGRESS") {
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 shrink-0">
        LIVE
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 shrink-0">
      {status}
    </span>
  );
}

function PickOutcomeChip({ status, points }: { status: string; points: number }) {
  if (status === "WON") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
        <CheckCircle2 size={12} /> +{points} pts
      </span>
    );
  }
  if (status === "LOST") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-600 font-semibold">
        <XCircle size={12} /> Missed
      </span>
    );
  }
  if (status === "VOID") {
    return (
      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
        Void
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
      Pending
    </span>
  );
}

function FanBadgeCard({ badge }: { badge: FanBadge }) {
  const style = RARITY_STYLES[badge.rarity] ?? RARITY_STYLES.common;
  return (
    <div
      className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
        badge.earned
          ? `${style.bg} ${style.border}`
          : "bg-slate-50/70 border-slate-200 opacity-65"
      }`}
    >
      <div className="text-2xl shrink-0 leading-none mt-0.5">
        {badge.earned ? badge.badgeIcon : <Lock size={20} className="text-slate-400" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-sm text-slate-900 truncate">{badge.badgeName}</span>
          <span className={`text-[10px] font-bold uppercase ${style.text}`}>{badge.rarity}</span>
        </div>
        <p className="text-xs text-slate-600 mt-0.5 mb-0">{badge.badgeDescription}</p>
      </div>
    </div>
  );
}
