import { useMemo } from "react";
import { Crown, TrendingUp, Users, Wallet } from "lucide-react";

export interface HighlightPlayerInput {
  id: number;
  name?: string | null;
  playerName?: string | null;
  role?: string | null;
  playerRole?: string | null;
  category?: string | null;
  status?: string | null;
  basePrice?: number | null;
  soldPrice?: number | null;
  assignedTeamName?: string | null;
  assignedTeam?: { id: number; teamName?: string; name?: string } | null;
}

export interface HighlightTeamInput {
  id: number;
  teamName?: string;
  name?: string;
  colorHex?: string | null;
  color?: string | null;
  totalBudget?: number | null;
  remainingBudget?: number | null;
  spent?: number | null;
}

interface AuctionHighlightsBoardProps {
  players: HighlightPlayerInput[];
  teams: HighlightTeamInput[];
  title?: string;
}

function fmtInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function AuctionHighlightsBoard({
  players,
  teams,
  title = "Auction Highlights",
}: AuctionHighlightsBoardProps) {
  const stats = useMemo(() => {
    const sold = players
      .filter((p) => p.status === "SOLD" && (p.soldPrice ?? 0) > 0)
      .map((p) => ({
        id: p.id,
        name: p.playerName || p.name || "Player",
        role: p.playerRole || p.role || p.category || "Player",
        price: p.soldPrice || 0,
        basePrice: p.basePrice || 0,
        teamName: p.assignedTeamName || p.assignedTeam?.teamName || p.assignedTeam?.name || "Team",
      }))
      .sort((a, b) => b.price - a.price);

    const totalSpendFromPlayers = sold.reduce((acc, p) => acc + p.price, 0);
    const totalSpendFromTeams = teams.reduce((acc, t) => acc + (t.spent || 0), 0);
    const totalSpend = totalSpendFromPlayers > 0 ? totalSpendFromPlayers : totalSpendFromTeams;
    const avgSale = sold.length > 0 ? totalSpend / sold.length : 0;
    const topBuy = sold[0] ?? null;

    return {
      soldCount: sold.length,
      unsoldCount: players.filter((p) => p.status === "UNSOLD" || p.status === "PASSED").length,
      totalSpend,
      avgSale,
      topBuy,
      topTen: sold.slice(0, 10),
    };
  }, [players, teams]);

  if (players.length === 0 && teams.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
        No auction data available yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-base font-bold text-slate-900 m-0 flex items-center gap-2">
          <TrendingUp size={17} className="text-indigo-600" />
          {title}
        </h3>
        <span className="text-xs text-slate-500">
          {stats.soldCount} sold · {stats.unsoldCount} unsold
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Wallet size={12} className="text-indigo-500" /> Total Spend
          </div>
          <div className="text-lg font-bold text-slate-900 mt-1">{fmtInr(stats.totalSpend)}</div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <TrendingUp size={12} className="text-emerald-500" /> Average Sale
          </div>
          <div className="text-lg font-bold text-slate-900 mt-1">{fmtInr(stats.avgSale)}</div>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Crown size={12} className="text-amber-500" /> Highest Buy
          </div>
          <div className="text-lg font-bold text-amber-600 mt-1">
            {stats.topBuy ? fmtInr(stats.topBuy.price) : "—"}
          </div>
          {stats.topBuy && (
            <div className="text-[11px] text-slate-500 truncate">{stats.topBuy.name}</div>
          )}
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-3">
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Users size={12} className="text-purple-500" /> Franchises
          </div>
          <div className="text-lg font-bold text-slate-900 mt-1">{teams.length}</div>
        </div>
      </div>

      {/* Top 10 Buys */}
      {stats.topTen.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
            Top {stats.topTen.length} Most Expensive Buys
          </div>
          <div className="divide-y divide-slate-100">
            {stats.topTen.map((p, idx) => (
              <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-6 w-6 rounded-full flex items-center justify-center font-bold shrink-0 ${
                      idx === 0
                        ? "bg-amber-100 text-amber-700"
                        : idx === 1
                        ? "bg-slate-200 text-slate-700"
                        : idx === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {p.role} · {p.teamName}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold text-indigo-700">{fmtInr(p.price)}</div>
                  {p.basePrice > 0 && (
                    <div className="text-[10px] text-slate-400">Base {fmtInr(p.basePrice)}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
