import { useState, useEffect, useMemo } from "react";
import { Link, useParams } from "react-router";
import {
  Trophy,
  CalendarDays,
  BarChart3,
  Users,
  Award,
  Gavel,
  Share2,
  ArrowLeft,
  MapPin,
  Clock,
  Loader2,
  ExternalLink,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import {
  publicTournamentService,
  type PublicMatch,
  type PublicMatchDetail,
  type PublicTournamentMicrosite as MicrositeData,
} from "../../../services/sports/publicTournamentService";
import { AuctionBidLedger } from "./auction/AuctionBidLedger";
import { AuctionHighlightsBoard } from "./auction/AuctionHighlightsBoard";

type MicrositeSection = "schedule" | "stats" | "teams" | "prizes" | "auction";

function upsertMetaTag(attr: "property" | "name", key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function fmtInr(amount?: number | null): string {
  if (amount == null) return "—";
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

function fmtDateTime(iso?: string | null): string {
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

export function PublicTournamentMicrosite({ section = "schedule" }: { section?: MicrositeSection }) {
  const { tournamentId, matchId } = useParams<{ tournamentId: string; matchId?: string }>();
  const [data, setData] = useState<MicrositeData | null>(null);
  const [matchDetail, setMatchDetail] = useState<PublicMatchDetail | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "UPCOMING" | "COMPLETED">("ALL");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    if (matchId) {
      publicTournamentService
        .getPublicMatch(matchId)
        .then((res) => {
          if (!active) return;
          setMatchDetail(res);
          const m = res.match;
          const title = `${m.teamAName} vs ${m.teamBName} · ${res.tournamentName}`;
          const desc = m.winnerName
            ? `Winner: ${m.winnerName} (${m.scoreTeamA ?? ""} - ${m.scoreTeamB ?? ""})`
            : `${m.sportName} · ${m.roundLabel} · ${m.status}`;
          document.title = title;
          upsertMetaTag("property", "og:title", title);
          upsertMetaTag("property", "og:description", desc);
          upsertMetaTag("property", "og:url", window.location.href);
          upsertMetaTag("name", "twitter:card", "summary_large_image");
        })
        .catch(() => {
          if (active) setError("Match not found or unavailable.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (tournamentId) {
      publicTournamentService
        .getMicrosite(tournamentId)
        .then((res) => {
          if (!active) return;
          setData(res);
          const title = `${res.name} · ${res.communityName}`;
          document.title = title;
          upsertMetaTag("property", "og:title", title);
          upsertMetaTag(
            "property",
            "og:description",
            res.description || `Follow live schedules, standings, prizes & auction highlights for ${res.name}`
          );
          upsertMetaTag("property", "og:url", window.location.href);
          upsertMetaTag("name", "twitter:card", "summary_large_image");
        })
        .catch(() => {
          if (active) setError("Tournament micro-site not found.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [tournamentId, matchId]);

  const filteredMatches = useMemo(() => {
    if (!data) return [];
    return data.matches.filter((m) => {
      if (statusFilter === "ALL") return true;
      if (statusFilter === "LIVE") return m.status === "LIVE" || m.status === "IN_PROGRESS";
      if (statusFilter === "COMPLETED") return m.status === "COMPLETED";
      return m.status !== "COMPLETED" && m.status !== "LIVE" && m.status !== "IN_PROGRESS";
    });
  }, [data, statusFilter]);

  const handleShare = async (title: string) => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={30} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center gap-3">
        <Trophy size={36} className="text-slate-400" />
        <p className="text-slate-700 font-medium">{error}</p>
        <Link to="/sports" className="text-sm text-indigo-600 hover:underline">
          Go to Sports Hub →
        </Link>
      </div>
    );
  }

  // ── DEEP-LINKABLE MATCH PAGE ──
  if (matchId && matchDetail) {
    const m = matchDetail.match;
    const backHref = `/sports/live/${matchDetail.tournamentId ?? tournamentId}/schedule`;
    return (
      <div className="min-h-screen bg-slate-50 py-6 px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Link
              to={backHref}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
            >
              <ArrowLeft size={16} /> Back to {matchDetail.tournamentName}
            </Link>
            <button
              onClick={() => handleShare(`${m.teamAName} vs ${m.teamBName}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Copied" : "Share Match"}
            </button>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
                  {matchDetail.communityName} · {m.sportName} · {m.roundLabel}
                </div>
                <h1 className="text-xl font-bold text-slate-900 mt-1 mb-0">
                  {matchDetail.tournamentName}
                </h1>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                {m.status}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 py-4 border-y border-slate-100 text-center">
              <div>
                <div className="text-lg font-bold text-slate-900">{m.teamAName}</div>
                {m.scoreTeamA && (
                  <div className="text-2xl font-extrabold text-indigo-700 mt-1">{m.scoreTeamA}</div>
                )}
              </div>
              <div className="text-xs font-bold text-slate-400 uppercase">VS</div>
              <div>
                <div className="text-lg font-bold text-slate-900">{m.teamBName}</div>
                {m.scoreTeamB && (
                  <div className="text-2xl font-extrabold text-indigo-700 mt-1">{m.scoreTeamB}</div>
                )}
              </div>
            </div>

            {m.winnerName && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-800 flex items-center gap-2">
                <Trophy size={16} /> Winner: {m.winnerName}
              </div>
            )}

            <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Clock size={13} /> {fmtDateTime(m.scheduledAt)}
              </span>
              {m.venueName && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} /> {m.venueName}
                </span>
              )}
            </div>

            {m.matchSummary && (
              <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3 mb-0">
                {m.matchSummary}
              </p>
            )}
          </div>

          {matchDetail.sponsors.length > 0 && (
            <SponsorStrip sponsors={matchDetail.sponsors} />
          )}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const base = `/sports/live/${tournamentId}`;
  const navTabs: { id: MicrositeSection; label: string; to: string; icon: typeof CalendarDays }[] = [
    { id: "schedule", label: "Schedule", to: `${base}/schedule`, icon: CalendarDays },
    { id: "stats", label: "Standings & Stats", to: `${base}/stats`, icon: BarChart3 },
    { id: "teams", label: "Teams", to: `${base}/teams`, icon: Users },
    { id: "prizes", label: "Prize Board", to: `${base}/prizes`, icon: Award },
    { id: "auction", label: "Auction & Ledger", to: `${base}/auction`, icon: Gavel },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {data.communityName} · Public Tournament Hub
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 mb-0">
                {data.name}
              </h1>
              {data.description && (
                <p className="text-sm text-slate-300 mt-1.5 mb-0 max-w-2xl">{data.description}</p>
              )}
            </div>
            <button
              onClick={() => handleShare(data.name)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? "Copied" : "Share Micro-site"}
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pt-2">
            {navTabs.map(({ id, label, to, icon: Icon }) => {
              const active = section === id;
              return (
                <Link
                  key={id}
                  to={to}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-slate-900"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  <Icon size={14} />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {data.sponsors.length > 0 && <SponsorStrip sponsors={data.sponsors} />}

        {/* SCHEDULE */}
        {section === "schedule" && (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["ALL", "LIVE", "UPCOMING", "COMPLETED"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    statusFilter === f
                      ? "bg-indigo-600 text-white"
                      : "bg-white border border-slate-200 text-slate-600"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            {filteredMatches.length === 0 ? (
              <EmptyBox text="No matches scheduled yet." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredMatches.map((m) => (
                  <MatchCardLink key={m.matchId} m={m} base={base} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* STATS / STANDINGS */}
        {section === "stats" && (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
            {data.standings.length === 0 ? (
              <EmptyBox text="Standings will appear once matches are completed." />
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4">Team</th>
                    <th className="py-2.5 px-3 text-center">P</th>
                    <th className="py-2.5 px-3 text-center">W</th>
                    <th className="py-2.5 px-3 text-center">L</th>
                    <th className="py-2.5 px-3 text-center">T</th>
                    <th className="py-2.5 px-4 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.standings.map((row, i) => (
                    <tr key={`${row.configId}-${row.teamName}-${i}`}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{row.teamName}</td>
                      <td className="py-2.5 px-3 text-center">{row.played}</td>
                      <td className="py-2.5 px-3 text-center text-emerald-700 font-medium">{row.won}</td>
                      <td className="py-2.5 px-3 text-center text-rose-600">{row.lost}</td>
                      <td className="py-2.5 px-3 text-center">{row.tied}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-indigo-700">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TEAMS */}
        {section === "teams" && (
          data.teams.length === 0 ? (
            <EmptyBox text="No franchise teams registered yet." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.teams.map((t) => {
                const squad = data.auctionPlayers.filter((p) => p.assignedTeamId === t.id);
                return (
                  <div key={t.id} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ background: t.colorHex || "#4f46e5" }}
                        />
                        <span className="font-bold text-slate-900 truncate">{t.teamName}</span>
                      </div>
                      <span className="text-xs text-slate-500">{squad.length} players</span>
                    </div>
                    {t.ownerName && (
                      <div className="text-xs text-slate-500">Captain / Owner: {t.ownerName}</div>
                    )}
                    <div className="flex justify-between text-xs pt-2 border-t border-slate-100">
                      <span className="text-slate-500">Spent: {fmtInr(t.spent ?? 0)}</span>
                      <span className="font-semibold text-emerald-700">
                        Left: {fmtInr(t.remainingBudget ?? 0)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* PRIZE BOARD */}
        {section === "prizes" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 p-6 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Total Prize Pool
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold text-amber-900 mt-1">
                {fmtInr(data.totalPrizePool)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PrizeCard
                medal="🥇"
                title="Champion"
                amount={data.prizeBreakdown?.champion || "Trophy + Gold"}
                accent="border-amber-300 bg-amber-50/60"
              />
              <PrizeCard
                medal="🥈"
                title="Runner-Up"
                amount={data.prizeBreakdown?.runnerUp || "Trophy + Silver"}
                accent="border-slate-300 bg-slate-50"
              />
              <PrizeCard
                medal="🥉"
                title="3rd Place"
                amount={data.prizeBreakdown?.thirdPlace || "Bronze Medal"}
                accent="border-orange-200 bg-orange-50/50"
              />
            </div>

            {(data.prizeBreakdown?.individualAwards?.length ?? 0) > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 m-0">Individual Awards</h3>
                <div className="divide-y divide-slate-100">
                  {data.prizeBreakdown?.individualAwards.map((aw, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between text-xs sm:text-sm">
                      <div>
                        <span className="font-semibold text-slate-800">{aw.title}</span>
                        {aw.recipient && (
                          <span className="text-slate-500"> · {aw.recipient}</span>
                        )}
                      </div>
                      <span className="font-bold text-amber-700">{aw.amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* AUCTION HIGHLIGHTS & BID LEDGER */}
        {section === "auction" && (
          <div className="space-y-6">
            <AuctionHighlightsBoard
              players={data.auctionPlayers}
              teams={data.teams}
              title="Auction Highlights"
            />
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <h3 className="text-base font-bold text-slate-900 m-0">
                Bid &amp; Action Ledger
              </h3>
              <AuctionBidLedger entries={data.bidHistory} seasonName={data.name} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MatchCardLink({ m, base }: { m: PublicMatch; base: string }) {
  return (
    <Link
      to={`${base}/match/${m.matchId}`}
      className="block rounded-2xl bg-white border border-slate-200 p-4 hover:border-indigo-300 hover:shadow-xs transition-all space-y-2.5"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-indigo-600">
          {m.sportName} · {m.roundLabel}
        </span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
          {m.status}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900">
        <span className="truncate">{m.teamAName}</span>
        <span className="text-xs text-slate-400">vs</span>
        <span className="truncate text-right">{m.teamBName}</span>
      </div>
      {(m.scoreTeamA || m.scoreTeamB) && (
        <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
          <span>{m.scoreTeamA ?? "—"}</span>
          <span>{m.scoreTeamB ?? "—"}</span>
        </div>
      )}
      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
        <span>{fmtDateTime(m.scheduledAt)}</span>
        <span className="inline-flex items-center gap-1 text-indigo-600 font-medium">
          Details <ExternalLink size={11} />
        </span>
      </div>
    </Link>
  );
}

function SponsorStrip({ sponsors }: { sponsors: MicrositeData["sponsors"] }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 flex items-center gap-3 flex-wrap">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        Sponsors
      </span>
      {sponsors.map((sp) => (
        <a
          key={sp.id}
          href={sp.websiteUrl || "#"}
          target={sp.websiteUrl ? "_blank" : undefined}
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300"
        >
          {sp.logoUrl && (
            <img src={sp.logoUrl} alt={sp.name} className="h-4 w-4 rounded-full object-cover" />
          )}
          <span>{sp.name}</span>
          <span className="text-[10px] text-slate-400">{sp.tier}</span>
        </a>
      ))}
    </div>
  );
}

function PrizeCard({
  medal,
  title,
  amount,
  accent,
}: {
  medal: string;
  title: string;
  amount: string;
  accent: string;
}) {
  return (
    <div className={`rounded-2xl border p-4 text-center ${accent}`}>
      <div className="text-2xl">{medal}</div>
      <div className="text-xs font-bold uppercase text-slate-500 mt-1">{title}</div>
      <div className="text-lg font-extrabold text-slate-900 mt-1">{amount}</div>
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}
