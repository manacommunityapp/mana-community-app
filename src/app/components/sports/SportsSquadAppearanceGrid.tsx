import { useEffect, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { sportsFanService } from "../../../services/sports/sportsFanService";
import type { SquadAppearanceGridResponse } from "../../../types/sports-fan";

interface SportsSquadAppearanceGridProps {
  configId: number;
}

export function SportsSquadAppearanceGrid({ configId }: SportsSquadAppearanceGridProps) {
  const [data, setData] = useState<SquadAppearanceGridResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    sportsFanService.getSquadAppearances(configId)
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [configId]);

  if (loading) {
    return (
      <div className="p-6 text-center text-xs text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1.5 text-indigo-600" />
        Loading Squad Appearance Grid...
      </div>
    );
  }

  if (!data || data.matches.length === 0 || data.players.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 text-center text-xs text-slate-500 border border-slate-100">
        No submitted scorecards found for this tournament yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
          <Users className="w-4 h-4 text-indigo-600" />
          <span>Squad Appearance Grid (Derived from Scorecards)</span>
        </div>
        <span className="text-[11px] text-slate-500">
          {data.players.length} players · {data.matches.length} matches
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
              <th className="py-2 px-3 text-left sticky left-0 bg-slate-50">Player</th>
              <th className="py-2 px-2 text-left">Team</th>
              <th className="py-2 px-2 text-center">Played</th>
              {data.matches.map((m, idx) => (
                <th key={m.matchId} className="py-2 px-2 text-center whitespace-nowrap" title={`${m.teamA} vs ${m.teamB}`}>
                  M{m.matchNumber ?? idx + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.players.map((p) => (
              <tr key={p.playerName} className="hover:bg-slate-50/70">
                <td className="py-2 px-3 font-bold text-slate-900 sticky left-0 bg-white whitespace-nowrap">
                  {p.playerName}
                </td>
                <td className="py-2 px-2 text-slate-600 whitespace-nowrap">{p.teamName || "—"}</td>
                <td className="py-2 px-2 text-center font-extrabold text-indigo-600">{p.matchesPlayed}</td>
                {data.matches.map((m) => {
                  const cell = p.appearances[m.matchId];
                  return (
                    <td key={m.matchId} className="py-2 px-2 text-center whitespace-nowrap">
                      {cell?.played ? (
                        <span
                          className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]"
                          title={[
                            cell.runs != null ? `${cell.runs}r (${cell.balls ?? 0}b)` : null,
                            cell.wickets != null ? `${cell.wickets}w (${cell.overs ?? 0}ov)` : null,
                          ].filter(Boolean).join(" · ")}
                        >
                          ✓
                          {cell.runs != null ? ` ${cell.runs}` : ""}
                          {cell.wickets ? ` ${cell.wickets}w` : ""}
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
