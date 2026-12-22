import { useState, useEffect, useMemo } from "react";
import { Trophy, Loader2, Medal, TrendingUp, Layers } from "lucide-react";
import { tournamentService } from "../../../services/sports/tournamentService";
import { propagateByeAdvancements } from "../../../utils/sportsValidationUtils";
import { computeStageProgression } from "../../../utils/sportsStageUtils";
import { StageProgressionBar } from "./StageProgressionBar";

export interface StandingsEventOption {
  id: number;
  name: string;
  sportType?: string;
}

interface SportsTournamentStandingsProps {
  configId: number;
  eventConfigs?: StandingsEventOption[];
  sportType?: string;
  inline?: boolean;
}

interface StandingsEntry {
  rank: number;
  playerId: number;
  playerName: string;
  flatNo?: string;
  teamName?: string;
  value: number;
  displayValue?: string;
}

interface StandingItem {
  position: number;
  teamId: number;
  teamName: string;
  teamColor?: string;
  played: number;
  won: number;
  lost: number;
  drawn: number;
  points: number;
  netRunRate: number;
  qualified: boolean;
}

interface GroupInfo {
  groupId: number;
  groupName: string;
  standings: StandingItem[];
}

type StandingsCategory = "points_table" | "stage_progression" | "runs" | "wickets" | "matches" | "wins";

function formatNRR(nrr: number | undefined | null): string {
  if (nrr == null || isNaN(nrr)) return "0.000";
  const sign = nrr > 0 ? "+" : "";
  return `${sign}${nrr.toFixed(3)}`;
}

export function SportsTournamentStandings({
  configId,
  eventConfigs,
  sportType,
  inline = false,
}: SportsTournamentStandingsProps) {
  const [selectedConfigId, setSelectedConfigId] = useState<number>(configId);
  const [data, setData] = useState<StandingsEntry[]>([]);
  const [groups, setGroups] = useState<GroupInfo[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<StandingsCategory>("points_table");

  useEffect(() => {
    setSelectedConfigId(configId);
  }, [configId]);

  const activeConfig = useMemo(
    () => eventConfigs?.find((c) => c.id === selectedConfigId),
    [eventConfigs, selectedConfigId]
  );
  const effectiveSportType = activeConfig?.sportType ?? sportType;
  const isCricket = effectiveSportType?.toLowerCase()?.includes("cricket") ?? true;

  // 1. Fetch group schedule, standings & matches for stage progression
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      tournamentService.getSchedule(selectedConfigId).catch(() => null),
      tournamentService.getMatchesByConfigId(selectedConfigId).catch(() => []),
    ]).then(([schedule, rawMatches]) => {
      if (!active) return;
      const grps: GroupInfo[] = (schedule?.groups || []).map((g: any) => ({
        groupId: g.groupId || g.id,
        groupName: g.groupName || g.name || "Group",
        standings: Array.isArray(g.standings) ? g.standings : [],
      }));
      setGroups(grps);

      const nonDraftMatches = propagateByeAdvancements(
        (Array.isArray(rawMatches) ? rawMatches : []).filter((m: any) => String(m?.status || "").toUpperCase() !== "DRAFT")
      );
      setMatches(nonDraftMatches);

      const hasStandings = grps.some(g => g.standings.length > 0);
      const hasProgression = computeStageProgression(nonDraftMatches).stages.length > 0;
      setCategory(hasStandings ? "points_table" : (hasProgression ? "stage_progression" : (isCricket ? "runs" : "wins")));
      setLoading(false);
    });
    return () => { active = false; };
  }, [selectedConfigId, isCricket]);

  const progression = useMemo(() => computeStageProgression(matches), [matches]);

  // 2. Fetch individual leaderboard when not in points_table or stage_progression view
  useEffect(() => {
    if (category === "points_table" || category === "stage_progression") {
      return;
    }
    let active = true;
    setLoading(true);
    tournamentService.getLeaderboard(selectedConfigId, category)
      .then(entries => {
        if (!active) return;
        setData(entries.map((e: any, i: number) => ({
          rank: i + 1,
          playerId: e.playerId,
          playerName: e.playerName || e.name,
          flatNo: e.flatNo,
          teamName: e.teamName,
          value: e.totalRuns ?? e.totalWickets ?? e.matchesPlayed ?? e.wins ?? 0,
          displayValue: e.displayValue,
        })));
      })
      .catch(() => { if (active) setData([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedConfigId, category]);

  const baseCategories: { key: StandingsCategory; label: string }[] = isCricket
    ? [
        { key: "runs", label: "Top Run Scorers" },
        { key: "wickets", label: "Top Wicket Takers" },
        { key: "matches", label: "Most Matches" },
      ]
    : [
        { key: "wins", label: "Most Wins" },
        { key: "matches", label: "Most Matches" },
      ];

  const categories = [
    { key: "points_table" as StandingsCategory, label: "Points Table" },
    ...(progression.stages.length > 0
      ? [{ key: "stage_progression" as StandingsCategory, label: "Stage Progress" }]
      : []),
    ...baseCategories,
  ];

  const getRankBadgeClass = (rank: number) => {
    if (rank === 1) return { row: "bg-amber-50/80 border-amber-200", num: "text-amber-700", icon: "🥇" };
    if (rank === 2) return { row: "bg-slate-100/80 border-slate-200", num: "text-slate-600", icon: "🥈" };
    if (rank === 3) return { row: "bg-orange-50/70 border-orange-200", num: "text-orange-700", icon: "🥉" };
    return { row: "bg-white border-slate-100", num: "text-slate-500", icon: "" };
  };

  const totalTeamsInStandings = groups.reduce((acc, g) => acc + g.standings.length, 0);

  return (
    <div className={inline ? "space-y-3 rounded-xl border border-slate-200/80 bg-white p-3.5 text-left" : "p-4 space-y-3.5 text-left"}>
      {/* Event Switcher + Category Tabs Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-2.5">
        {eventConfigs && eventConfigs.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 mr-0.5">
              Event:
            </span>
            {eventConfigs.map((cfg) => {
              const isSelected = cfg.id === selectedConfigId;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  onClick={() => setSelectedConfigId(cfg.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                  }`}
                >
                  {cfg.name}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Standings &amp; Leaderboard
            </span>
          </div>
        )}

        {/* Category tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700 shadow-2xs"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Stage Progress Banner */}
      {progression.stages.length > 0 && category !== "stage_progression" && (
        <StageProgressionBar
          progression={progression}
          compact
          onSelectStage={() => setCategory("stage_progression")}
        />
      )}

      {/* Stage Progression View */}
      {category === "stage_progression" ? (
        progression.stages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
            <Layers className="mx-auto mb-1.5 h-6 w-6 text-slate-300" />
            <div className="text-xs font-bold text-slate-700">No match stages generated yet</div>
          </div>
        ) : (
          <div className="space-y-3">
            <StageProgressionBar progression={progression} compact />
            <div className="space-y-2.5">
              {progression.stages.map((st) => (
                <div key={st.key} className="rounded-xl border border-slate-200/80 bg-white p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badgeClass}`}>
                      {st.label}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {st.completedMatches}/{st.totalMatches} completed
                      {st.liveMatches > 0 ? ` · ${st.liveMatches} live` : ""}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {st.matches.map((m: any, idx: number) => {
                      const t1 = m.teamAName || m.homeName || m.team1 || "TBD";
                      const t2 = m.teamBName || m.awayName || m.team2 || "TBD";
                      const stUpper = String(m.status || "").toUpperCase();
                      const isLive = stUpper === "LIVE" || stUpper === "IN_PROGRESS";
                      const isDone = stUpper === "COMPLETED";
                      const winner = m.winnerName || m.winnerTeamName;
                      return (
                        <div key={m.matchId || m.id || idx} className="rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-2 text-xs">
                          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-1">
                            <span className="font-semibold">
                              {m.groupName && st.key === "GROUP" ? m.groupName : `Match #${m.matchNumber || idx + 1}`}
                            </span>
                            {isLive ? (
                              <span className="font-bold text-red-600 animate-pulse">LIVE</span>
                            ) : isDone ? (
                              <span className="font-bold text-emerald-600">DONE</span>
                            ) : (
                              <span>Scheduled</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`truncate ${winner && winner === t1 ? "font-bold text-emerald-700" : "font-medium text-slate-800"}`}>{t1}</span>
                            {(isLive || isDone) && m.scoreTeamA && (
                              <span className="font-mono font-bold text-[11px] text-slate-700 shrink-0">{m.scoreTeamA}</span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <span className={`truncate ${winner && winner === t2 ? "font-bold text-emerald-700" : "font-medium text-slate-800"}`}>{t2}</span>
                            {(isLive || isDone) && m.scoreTeamB && (
                              <span className="font-mono font-bold text-[11px] text-slate-700 shrink-0">{m.scoreTeamB}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : category === "points_table" ? (
        totalTeamsInStandings === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
            <Trophy className="mx-auto mb-1.5 h-6 w-6 text-slate-300" />
            <div className="text-xs font-bold text-slate-700">No group points table recorded yet</div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Standings automatically update as match scores are entered.
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => (
              <div
                key={group.groupId}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
              >
                {groups.length > 1 && (
                  <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    {group.groupName}
                  </div>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/90 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="w-8 px-2.5 py-2">#</th>
                        <th className="px-2.5 py-2 text-left">Team / Competitor</th>
                        <th className="w-8 px-1.5 py-2" title="Played">P</th>
                        <th className="w-8 px-1.5 py-2" title="Won">W</th>
                        <th className="w-8 px-1.5 py-2" title="Lost">L</th>
                        <th className="w-8 px-1.5 py-2" title="Drawn/Tied">D</th>
                        <th className="w-10 px-1.5 py-2 text-indigo-700" title="Points">Pts</th>
                        <th className="w-16 px-2.5 py-2 text-right" title="Net Run Rate">NRR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {group.standings.map((s, idx) => (
                        <tr
                          key={s.teamId || idx}
                          className={`text-center transition-colors ${
                            s.qualified ? "bg-emerald-50/40" : "hover:bg-slate-50/80"
                          }`}
                        >
                          <td
                            className={`px-2.5 py-2 font-mono font-bold ${
                              s.position <= 2 ? "text-indigo-700" : "text-slate-500"
                            }`}
                          >
                            {s.position}
                          </td>
                          <td className="px-2.5 py-2 text-left font-bold text-slate-900">
                            <div className="flex items-center gap-1.5">
                              {s.teamColor && (
                                <span
                                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-slate-200"
                                  style={{ backgroundColor: s.teamColor }}
                                />
                              )}
                              <span className="truncate">{s.teamName}</span>
                              {s.qualified && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">
                                  Q
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-1.5 py-2 font-mono text-slate-700">{s.played}</td>
                          <td className="px-1.5 py-2 font-mono font-bold text-emerald-700">{s.won}</td>
                          <td className="px-1.5 py-2 font-mono text-rose-600">{s.lost}</td>
                          <td className="px-1.5 py-2 font-mono text-slate-500">{s.drawn}</td>
                          <td className="px-1.5 py-2 font-mono font-extrabold text-indigo-700">{s.points}</td>
                          <td
                            className={`px-2.5 py-2 text-right font-mono text-[11px] font-bold ${
                              (s.netRunRate || 0) >= 0 ? "text-emerald-700" : "text-rose-600"
                            }`}
                          >
                            {formatNRR(s.netRunRate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )
      ) : loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-slate-500">
          <Loader2 className="mx-auto mb-1.5 h-5 w-5 animate-spin text-indigo-600" />
          <div className="text-xs font-medium">Loading standings...</div>
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
          <Medal className="mx-auto mb-1.5 h-6 w-6 text-slate-300" />
          <div className="text-xs font-semibold text-slate-600">No standings data available</div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {data.slice(0, 15).map((entry) => {
            const rs = getRankBadgeClass(entry.rank);
            return (
              <div
                key={entry.playerId}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${rs.row}`}
              >
                <div className={`w-6 text-center font-mono text-xs font-bold ${rs.num}`}>
                  {rs.icon || `#${entry.rank}`}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900">
                    {entry.playerName}
                  </div>
                  {(entry.flatNo || entry.teamName) && (
                    <div className="truncate text-[10px] font-medium text-slate-500">
                      {[entry.flatNo, entry.teamName].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </div>
                <div className="font-mono text-sm font-extrabold text-indigo-700">
                  {entry.displayValue || entry.value}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
