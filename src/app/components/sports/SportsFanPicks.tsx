import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Medal,
  Sparkles,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import { sportsFanService, type FanMatchFilter } from "../../../services/sports/sportsFanService";
import type {
  FanLeaderboardEntry,
  FanMatchCard,
  FanProfile,
  PickSide,
} from "../../../types/sports-fan";
import { useAuth } from "../../../contexts/AuthContext";
import { CREATE_EDIT_SPORTS_MAIN, MANAGE_FAN_PICKS } from "../../../constants/permissions";

type FanTab = "picks" | "leaderboard" | "profile";

interface DraftPickState {
  pickedSide?: PickSide;
  powerPick: boolean;
  playerPick: string;
  scoreCall: string;
  pollAnswer: string;
}

const RARITY_STYLES: Record<string, string> = {
  legendary: "bg-amber-50 border-amber-300 text-amber-900",
  epic: "bg-purple-50 border-purple-200 text-purple-900",
  rare: "bg-sky-50 border-sky-200 text-sky-900",
  common: "bg-slate-50 border-slate-200 text-slate-800",
};

export function SportsFanPicks() {
  const { user, hasAnyPermission, isAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const publicCommunityId = searchParams.get("communityId") ? Number(searchParams.get("communityId")) : undefined;

  const [activeTab, setActiveTab] = useState<FanTab>(
    searchParams.get("tab") === "leaderboard" ? "leaderboard" : "picks"
  );
  const [filter, setFilter] = useState<FanMatchFilter>("ALL");
  const [sportScope, setSportScope] = useState<"CRICKET" | "ALL">("CRICKET");
  const [matches, setMatches] = useState<FanMatchCard[]>([]);
  const [leaderboard, setLeaderboard] = useState<FanLeaderboardEntry[]>([]);
  const [profile, setProfile] = useState<FanProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingMatchId, setSubmittingMatchId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, DraftPickState>>({});
  const [editingPollMatchId, setEditingPollMatchId] = useState<number | null>(null);
  const [pollQuestionDraft, setPollQuestionDraft] = useState("");
  const [pollOptionsDraft, setPollOptionsDraft] = useState("");
  const [votingPollMatchId, setVotingPollMatchId] = useState<number | null>(null);

  const canManage = isAdmin || isSuperAdmin || isSportsAdmin || hasAnyPermission(MANAGE_FAN_PICKS, CREATE_EDIT_SPORTS_MAIN);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [matchList, lb, me] = await Promise.all([
        user?.userId ? sportsFanService.getMatches(filter, sportScope).catch(() => [] as FanMatchCard[]) : Promise.resolve([] as FanMatchCard[]),
        sportsFanService.getLeaderboard(publicCommunityId).catch(() => [] as FanLeaderboardEntry[]),
        user?.userId ? sportsFanService.getMyProfile().catch(() => null) : Promise.resolve(null),
      ]);
      setMatches(matchList);
      setLeaderboard(lb);
      setProfile(me);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const m of matchList) {
          if (m.myPick && !next[m.matchId]) {
            next[m.matchId] = {
              pickedSide: m.myPick.pickedSide,
              powerPick: m.myPick.powerPick,
              playerPick: m.myPick.playerPick || "",
              scoreCall: m.myPick.scoreCall || "",
              pollAnswer: m.myPick.pollAnswer || "",
            };
          }
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  }, [filter, sportScope, user?.userId, publicCommunityId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const closingSoonCount = useMemo(() => {
    const now = Date.now();
    return matches.filter((m) => {
      if (!m.canPick || !m.scheduledAt) return false;
      const diffMin = (new Date(m.scheduledAt).getTime() - now) / 60000;
      return diffMin > 0 && diffMin <= 30;
    }).length;
  }, [matches]);

  const getDraft = (m: FanMatchCard): DraftPickState => {
    return drafts[m.matchId] || {
      pickedSide: m.myPick?.pickedSide,
      powerPick: m.myPick?.powerPick ?? false,
      playerPick: m.myPick?.playerPick || "",
      scoreCall: m.myPick?.scoreCall || "",
      pollAnswer: m.myPick?.pollAnswer || "",
    };
  };

  const updateDraft = (matchId: number, patch: Partial<DraftPickState>, fallback?: FanMatchCard) => {
    setDrafts((prev) => {
      const base = prev[matchId] || (fallback ? {
        pickedSide: fallback.myPick?.pickedSide,
        powerPick: fallback.myPick?.powerPick ?? false,
        playerPick: fallback.myPick?.playerPick || "",
        scoreCall: fallback.myPick?.scoreCall || "",
        pollAnswer: fallback.myPick?.pollAnswer || "",
      } : { powerPick: false, playerPick: "", scoreCall: "", pollAnswer: "" });
      return { ...prev, [matchId]: { ...base, ...patch } };
    });
  };

  const handleSubmitPick = async (m: FanMatchCard) => {
    const draft = getDraft(m);
    if (!draft.pickedSide) {
      toast.error("Select a winning team first");
      return;
    }
    setSubmittingMatchId(m.matchId);
    try {
      await sportsFanService.submitPick({
        matchId: m.matchId,
        pickedSide: draft.pickedSide,
        powerPick: draft.powerPick,
        playerPick: draft.playerPick.trim() || undefined,
        scoreCall: draft.scoreCall.trim() || undefined,
        pollAnswer: draft.pollAnswer.trim() || undefined,
      });
      toast.success(m.myPick ? "Prediction updated!" : "Prediction locked in!");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit prediction");
    } finally {
      setSubmittingMatchId(null);
    }
  };

  const handleWithdrawPick = async (matchId: number) => {
    setSubmittingMatchId(matchId);
    try {
      await sportsFanService.withdrawPick(matchId);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[matchId];
        return next;
      });
      toast.success("Prediction withdrawn");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Could not withdraw prediction");
    } finally {
      setSubmittingMatchId(null);
    }
  };

  const handleResolveMatch = async (matchId: number) => {
    setSubmittingMatchId(matchId);
    try {
      await sportsFanService.resolveMatch(matchId);
      toast.success("Match predictions scored!");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to score match predictions");
    } finally {
      setSubmittingMatchId(null);
    }
  };

  const handleVotePoll = async (matchId: number, selectedOption: string) => {
    setVotingPollMatchId(matchId);
    try {
      const updatedPoll = await sportsFanService.voteMatchPoll(matchId, selectedOption);
      setMatches((prev) =>
        prev.map((item) => (item.matchId === matchId ? { ...item, matchPoll: updatedPoll } : item))
      );
      toast.success("Poll vote recorded!");
    } catch (err: any) {
      toast.error(err?.message || "Could not record poll vote");
    } finally {
      setVotingPollMatchId(null);
    }
  };

  const handleSavePoll = async (matchId: number) => {
    const question = pollQuestionDraft.trim();
    const options = pollOptionsDraft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!question || options.length < 2) {
      toast.error("Enter a poll question and at least 2 comma-separated options");
      return;
    }
    setVotingPollMatchId(matchId);
    try {
      const updatedPoll = await sportsFanService.upsertMatchPoll(matchId, { question, options });
      setMatches((prev) =>
        prev.map((item) => (item.matchId === matchId ? { ...item, matchPoll: updatedPoll } : item))
      );
      setEditingPollMatchId(null);
      toast.success("Match poll updated!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update match poll");
    } finally {
      setVotingPollMatchId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl p-4 border border-slate-100 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 m-0 flex items-center gap-2">
              Fan Picks
              {closingSoonCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 animate-pulse">
                  {closingSoonCount} closing in ≤30m
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 m-0">
              Predict winners (+10), player of match (+5), &amp; score (+5) before match start · Power Pick doubles points
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "picks" as const, label: "Match Picks" },
            { id: "leaderboard" as const, label: "Leaderboard" },
            { id: "profile" as const, label: "My Stats & Badges" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters for Match Picks */}
      {activeTab === "picks" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "OPEN", "LIVE", "COMPLETED"] as FanMatchFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                  filter === f
                    ? "bg-amber-50 border-amber-400 text-amber-800"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 font-semibold">Sport:</span>
            <select
              aria-label="Sport Scope"
              value={sportScope}
              onChange={(e) => setSportScope(e.target.value as "CRICKET" | "ALL")}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              <option value="CRICKET">Cricket (Default)</option>
              <option value="ALL">All Sports</option>
            </select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 border border-slate-100">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
          <div className="text-xs font-semibold">Loading Fan Picks...</div>
        </div>
      ) : activeTab === "picks" ? (
        matches.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center text-slate-500 border border-slate-100">
            <Sparkles className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <div className="text-sm font-bold text-slate-700">No matches available for picks</div>
            <div className="text-xs mt-1">Upcoming cricket matches will appear here once scheduled.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {matches.map((m) => {
              const draft = getDraft(m);
              const minutesToStart = m.scheduledAt
                ? Math.round((new Date(m.scheduledAt).getTime() - Date.now()) / 60000)
                : null;
              const isClosingSoon = m.canPick && minutesToStart != null && minutesToStart > 0 && minutesToStart <= 30;
              const isSaving = submittingMatchId === m.matchId;

              return (
                <div key={m.matchId} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                        {m.tournamentName} · {m.roundLabel}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                        {m.teamAName} vs {m.teamBName}
                      </div>
                      {m.scheduledAt && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(m.scheduledAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        m.canPick
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {m.canPick ? "OPEN" : m.status}
                      </span>
                      {isClosingSoon && (
                        <span className="text-[10px] font-bold text-rose-600">
                          Closes in {minutesToStart}m
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Team Winner Pick Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    {(["TEAM_A", "TEAM_B"] as PickSide[]).map((side) => {
                      const teamName = side === "TEAM_A" ? m.teamAName : m.teamBName;
                      const pct = side === "TEAM_A" ? m.teamAPercent : m.teamBPercent;
                      const selected = draft.pickedSide === side;
                      return (
                        <button
                          key={side}
                          type="button"
                          disabled={!m.canPick || isSaving}
                          onClick={() => updateDraft(m.matchId, { pickedSide: side }, m)}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer disabled:cursor-not-allowed ${
                            selected
                              ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                              : "border-slate-200 bg-slate-50/60 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900 truncate">{teamName}</span>
                            {selected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-1">{pct}% fan vote</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional weighted fields + Power Pick */}
                  {m.canPick && (
                    <div className="space-y-2 pt-1 border-t border-slate-100">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Player Pick (+5 pts)"
                          value={draft.playerPick}
                          onChange={(e) => updateDraft(m.matchId, { playerPick: e.target.value }, m)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                        />
                        <input
                          type="text"
                          placeholder="Score Call e.g. 145 (+5)"
                          value={draft.scoreCall}
                          onChange={(e) => updateDraft(m.matchId, { scoreCall: e.target.value }, m)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => updateDraft(m.matchId, { powerPick: !draft.powerPick }, m)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer transition ${
                            draft.powerPick
                              ? "bg-amber-100 border-amber-400 text-amber-900"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <span>2x Power Pick</span>
                          {profile && (
                            <span className="text-[10px] opacity-75">
                              ({profile.powerPicksRemainingThisWeek} left)
                            </span>
                          )}
                        </button>

                        <div className="flex items-center gap-1.5">
                          {m.myPick && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleWithdrawPick(m.matchId)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Withdraw
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSaving || !draft.pickedSide}
                            onClick={() => handleSubmitPick(m)}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
                          >
                            {isSaving ? "Saving..." : m.myPick ? "Update Pick" : "Lock Pick"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Existing pick summary / resolution */}
                  {m.myPick && (
                    <div className="text-[11px] bg-slate-50 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 border border-slate-100">
                      <span>
                        Your Pick: <strong>{m.myPick.pickedTeamName}</strong>
                        {m.myPick.powerPick ? " · ⚡ 2x" : ""}
                        {m.myPick.playerPick ? ` · MVP: ${m.myPick.playerPick}` : ""}
                        {m.myPick.scoreCall ? ` · Score: ${m.myPick.scoreCall}` : ""}
                      </span>
                      <span className={`font-bold ${
                        m.myPick.status === "WON"
                          ? "text-emerald-600"
                          : m.myPick.status === "LOST"
                            ? "text-rose-600"
                            : "text-amber-600"
                      }`}>
                        {m.myPick.status === "WON"
                          ? `+${m.myPick.pointsAwarded} pts`
                          : m.myPick.status}
                      </span>
                    </div>
                  )}

                  {/* Structured Match Poll */}
                  {m.matchPoll && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          Match Poll: {m.matchPoll.question}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-slate-400">
                            {m.matchPoll.totalVotes} {m.matchPoll.totalVotes === 1 ? "vote" : "votes"}
                          </span>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPollMatchId === m.matchId) {
                                  setEditingPollMatchId(null);
                                } else {
                                  setEditingPollMatchId(m.matchId);
                                  setPollQuestionDraft(m.matchPoll?.question || "");
                                  setPollOptionsDraft(
                                    (m.matchPoll?.options || []).map((o) => o.option).join(", ")
                                  );
                                }
                              }}
                              className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                            >
                              {editingPollMatchId === m.matchId ? "Cancel" : "Edit Poll"}
                            </button>
                          )}
                        </div>
                      </div>

                      {editingPollMatchId === m.matchId ? (
                        <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                          <input
                            type="text"
                            placeholder="Poll question"
                            value={pollQuestionDraft}
                            onChange={(e) => setPollQuestionDraft(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                          />
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              placeholder="Options (comma-separated, e.g. Yes, No)"
                              value={pollOptionsDraft}
                              onChange={(e) => setPollOptionsDraft(e.target.value)}
                              className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                            />
                            <button
                              type="button"
                              disabled={votingPollMatchId === m.matchId}
                              onClick={() => handleSavePoll(m.matchId)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                          {m.matchPoll.options.map((opt) => {
                            const selected = m.matchPoll?.myVote?.toLowerCase() === opt.option.toLowerCase();
                            return (
                              <button
                                key={opt.option}
                                type="button"
                                disabled={!m.canPick || votingPollMatchId === m.matchId}
                                onClick={() => handleVotePoll(m.matchId, opt.option)}
                                className={`relative overflow-hidden text-left px-2.5 py-1.5 rounded-lg border text-[11px] transition ${
                                  selected
                                    ? "border-indigo-500 bg-indigo-50/70 text-indigo-900 font-bold"
                                    : "border-slate-200 bg-slate-50/50 text-slate-700"
                                } ${m.canPick ? "cursor-pointer hover:border-indigo-300" : "cursor-default"}`}
                              >
                                <div
                                  className="absolute inset-y-0 left-0 bg-indigo-100/60 pointer-events-none transition-all"
                                  style={{ width: `${opt.percent}%` }}
                                />
                                <div className="relative flex items-center justify-between gap-2">
                                  <span className="truncate">{opt.option}</span>
                                  <span className="text-[10px] font-bold shrink-0">{opt.percent}%</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {!m.canPick && canManage && (m.status === "COMPLETED" || m.status === "FORFEITED" || m.status === "WALKOVER") && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleResolveMatch(m.matchId)}
                        className="px-3 py-1 rounded-lg text-[11px] font-bold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                      >
                        {isSaving ? "Scoring..." : "Score / Resolve Picks"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : activeTab === "leaderboard" ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          {leaderboard.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-xs">
              No leaderboard entries yet. Submit predictions on upcoming matches to climb the board!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3">Rank</th>
                    <th className="py-2.5 px-3">Fan</th>
                    <th className="py-2.5 px-3 text-right">Points</th>
                    <th className="py-2.5 px-3 text-right">Accuracy</th>
                    <th className="py-2.5 px-3 text-right">Streak</th>
                    <th className="py-2.5 px-3">Badges</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaderboard.map((row) => (
                    <tr key={row.userId} className={row.currentUser ? "bg-indigo-50/50" : "hover:bg-slate-50/70"}>
                      <td className="py-2.5 px-3 font-extrabold text-slate-900">#{row.rank}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">
                          {row.userName} {row.currentUser && <span className="text-[10px] text-indigo-600">(You)</span>}
                        </div>
                        {row.flatNo && <div className="text-[10px] text-slate-400">{row.flatNo}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-amber-600">{row.totalPoints}</td>
                      <td className="py-2.5 px-3 text-right text-slate-700">
                        {row.correctPicks}/{row.totalPicks} ({row.accuracyPct.toFixed(1)}%)
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="inline-flex items-center gap-1 font-bold text-orange-600">
                          <Flame className="w-3 h-3" /> {row.currentStreak} (Best {row.bestStreak})
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {row.badges.slice(0, 4).map((b) => (
                            <span key={b.badgeCode} title={b.badgeName} className="text-sm">
                              {b.badgeIcon}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {profile && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { label: "Rank", value: profile.rank > 0 ? `#${profile.rank}` : "—" },
                  { label: "Points", value: profile.totalPoints },
                  { label: "Accuracy", value: `${profile.accuracyPct.toFixed(1)}%` },
                  { label: "Streak", value: `${profile.currentStreak} (Best ${profile.bestStreak})` },
                  { label: "Power Picks Left", value: profile.powerPicksRemainingThisWeek },
                ].map((s) => (
                  <div key={s.label} className="bg-white rounded-xl p-3 border border-slate-100 text-center">
                    <div className="text-lg font-extrabold text-slate-900">{s.value}</div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-100 space-y-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Award className="w-4 h-4 text-amber-500" /> Fan Badges
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {profile.badges.map((b) => (
                    <div
                      key={b.badgeCode}
                      className={`p-3 rounded-xl border transition ${
                        b.earned
                          ? RARITY_STYLES[b.rarity] || RARITY_STYLES.common
                          : "bg-slate-50/50 border-slate-100 opacity-50"
                      }`}
                    >
                      <div className="text-xl mb-1">{b.badgeIcon}</div>
                      <div className="text-xs font-extrabold">{b.badgeName}</div>
                      <div className="text-[10px] opacity-80 mt-0.5">{b.badgeDescription}</div>
                      {b.earned && (
                        <div className="text-[10px] font-bold mt-1 flex items-center gap-1 text-emerald-700">
                          <Medal className="w-3 h-3" /> Earned
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
