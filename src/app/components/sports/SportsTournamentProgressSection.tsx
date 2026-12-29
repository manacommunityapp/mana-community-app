import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  Info,
  ListChecks,
  Medal,
  PlayCircle,
  Search,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { MatchDetailView } from "./MatchDetailView";
import {
  buildTournamentEventDetail,
  type AdminCheckStatus,
  type StageDistributionKey,
  type TournamentEventDetail,
  type TournamentProgressAnalytics,
  type TournamentProgressEventRow,
  type TournamentProgressMatchInput,
  type TournamentProgressSources,
  type TournamentProgressStageRow,
  type TournamentStatusGroup,
} from "../../../services/sports/sportsTournamentProgressAnalytics";

interface SportsTournamentProgressSectionProps {
  analytics: TournamentProgressAnalytics;
  sources?: TournamentProgressSources;
}

type DetailTab = "overview" | "stages" | "fixtures" | "results" | "teams" | "standings" | "timeline";

const STATUS_GROUP_STYLES: Record<TournamentStatusGroup, string> = {
  NOT_STARTED: "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-500/30 dark:bg-slate-500/10 dark:text-slate-300",
  IN_PROGRESS: "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  AWAITING_UPDATE: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
};

const STAGE_DISTRIBUTION_STYLES: Record<StageDistributionKey, string> = {
  NOT_STARTED: "bg-slate-400",
  GROUP_STAGE: "bg-sky-500",
  ROUND_OF_16: "bg-cyan-500",
  QUARTER_FINAL: "bg-indigo-500",
  SEMI_FINAL: "bg-violet-500",
  FINAL: "bg-amber-500",
  COMPLETED: "bg-emerald-500",
  STAGE_UNAVAILABLE: "bg-rose-400",
};

const CHECK_STYLES: Record<AdminCheckStatus, string> = {
  PASS: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  PENDING: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  ATTENTION: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  NOT_APPLICABLE: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-500/30 dark:bg-slate-500/10 dark:text-slate-300",
};

const STATUS_FILTERS: Array<{ key: "ALL" | TournamentStatusGroup; label: string }> = [
  { key: "ALL", label: "All events" },
  { key: "NOT_STARTED", label: "Not started" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "COMPLETED", label: "Completed" },
  { key: "AWAITING_UPDATE", label: "Awaiting update" },
  { key: "CANCELLED", label: "Cancelled" },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function getVisiblePageItems(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  if (currentPage <= 3) {
    [2, 3, 4].forEach((page) => pages.add(page));
  } else if (currentPage >= totalPages - 2) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((page) => pages.add(page));
  }
  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) items.push("ellipsis");
    items.push(page);
    previous = page;
  }
  return items;
}

const DETAIL_TABS: Array<{ key: DetailTab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "stages", label: "Stages" },
  { key: "fixtures", label: "Fixtures" },
  { key: "results", label: "Results" },
  { key: "teams", label: "Teams & Registrations" },
  { key: "standings", label: "Standings & Brackets" },
  { key: "timeline", label: "Timeline" },
];

function formatDateTime(raw?: string | null) {
  if (!raw || raw === "-" || raw === "—") return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function formatDate(raw?: string | null) {
  if (!raw || raw === "-" || raw === "—") return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function formatCurrency(value: number) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function countByStatus(rows: TournamentProgressEventRow[]) {
  return rows.reduce(
    (acc, row) => {
      const key = row.statusGroup;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    },
    {} as Record<TournamentStatusGroup, number>,
  );
}

function overviewCardTone(tone: string) {
  return `rounded-xl border bg-card p-3 shadow-xs ${tone}`;
}

function DetailStat({ label, value, hint, tone = "text-foreground" }: { label: string; value: string | number; hint?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-3">
      <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`m-0 mt-1 text-lg font-extrabold leading-none tabular-nums ${tone}`}>{value}</p>
      {hint && <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">{hint}</p>}
    </div>
  );
}

function StageRows({ stages }: { stages: TournamentProgressStageRow[] }) {
  if (!stages.length) {
    return (
      <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
        No stages configured for this tournament format yet.
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {stages.map((stage) => (
        <div key={`${stage.key}-${stage.order}`} className="rounded-xl border border-border/70 bg-background/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-foreground">{stage.label}</span>
              {!stage.configured && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                  Derived
                </span>
              )}
              {stage.publicationStatus && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                  {stage.publicationStatus}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className={stage.state === "COMPLETED" ? "text-emerald-600" : stage.state === "IN_PROGRESS" ? "text-indigo-600" : "text-muted-foreground"}>
                {stage.state === "COMPLETED" ? "Complete" : stage.state === "IN_PROGRESS" ? "In progress" : "Not started"}
              </span>
              <span className="text-foreground">{stage.completedMatches}/{stage.totalMatches} ({stage.progressPercent}%)</span>
            </div>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full ${stage.state === "COMPLETED" ? "bg-emerald-500" : stage.state === "IN_PROGRESS" ? "bg-indigo-500" : "bg-slate-400"}`}
              style={{ width: `${stage.progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            <span>Total: <strong className="text-foreground">{stage.totalMatches}</strong></span>
            <span>Completed: <strong className="text-foreground">{stage.completedMatches}</strong></span>
            <span>Live: <strong className="text-foreground">{stage.liveMatches}</strong></span>
            <span>Upcoming: <strong className="text-foreground">{stage.upcomingMatches}</strong></span>
            <span>Draft: <strong className="text-foreground">{stage.draftMatches}</strong></span>
            <span>Pending results: <strong className="text-foreground">{stage.pendingResults}</strong></span>
            {stage.startDate && <span>Starts: <strong className="text-foreground">{formatDateTime(stage.startDate)}</strong></span>}
            {stage.endDate && <span>Ends: <strong className="text-foreground">{formatDateTime(stage.endDate)}</strong></span>}
          </div>
          {stage.gateMessage && (
            <p className={`m-0 mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${stage.publishedPrematurely ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300" : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"}`}>
              <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              {stage.gateMessage}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function MatchList({ matches, emptyLabel }: { matches: TournamentProgressMatchInput[]; emptyLabel: string }) {
  const [selectedCricketMatch, setSelectedCricketMatch] = useState<TournamentProgressMatchInput | null>(null);
  const [search, setSearch] = useState("");
  if (!matches.length) {
    return <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  const query = search.trim().toLowerCase();
  const visibleMatches = matches.filter((match) => !query || [match.homeTeam, match.awayTeam, match.stage, match.groupName, match.status, match.score, match.winner, match.venue]
    .some((value) => String(value || "").toLowerCase().includes(query)));
  return (
    <>
    <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="m-0 text-[10px] font-semibold text-muted-foreground" aria-live="polite">
        {query ? `${visibleMatches.length} of ${matches.length} matches` : `${matches.length} match${matches.length === 1 ? "" : "es"}`}
      </p>
      {matches.length > 3 && <label className="relative block w-full sm:w-64">
        <span className="sr-only">Search these matches</span>
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find team, stage, score…" className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-8 text-[11px] font-medium text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
        {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear match search" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-3 w-3" /></button>}
      </label>}
    </div>
    {visibleMatches.length ? <div className="max-h-80 overflow-auto rounded-xl border border-border/70">
      <table className="w-full min-w-max text-left text-[11px]">
        <thead className="sticky top-0 z-[1] bg-muted text-[10px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-bold">Stage</th>
            <th className="px-3 py-2 font-bold">Fixture</th>
            <th className="px-3 py-2 font-bold">Scheduled</th>
            <th className="px-3 py-2 font-bold">Venue</th>
            <th className="px-3 py-2 font-bold">Score</th>
            <th className="px-3 py-2 font-bold">Result</th>
            <th className="px-3 py-2 font-bold">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/40">
          {visibleMatches.map((match) => (
            <tr key={String(match.id)} className="hover:bg-muted/10">
              <td className="px-3 py-2 text-muted-foreground">{match.stage || "—"}</td>
              <td className="px-3 py-2 font-semibold text-foreground">
                {match.homeTeam || "TBD"} <span className="text-muted-foreground">vs</span> {match.awayTeam || "TBD"}
                {match.groupName && <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground">{match.groupName}</span>}
              </td>
              <td className="px-3 py-2 text-muted-foreground">{formatDateTime(match.completedAt || match.scheduledAt)}</td>
              <td className="px-3 py-2 text-muted-foreground">{match.venue || "—"}</td>
              <td className="px-3 py-2 font-semibold text-foreground">{match.score || "—"}</td>
              <td className="px-3 py-2">
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_GROUP_STYLES[match.winner && match.winner !== "—" ? "COMPLETED" : "NOT_STARTED"]}`}>
                  {match.winner && match.winner !== "—" ? match.winner : match.status || "Scheduled"}
                </span>
              </td>
              <td className="px-3 py-2">
                {String(match.sport || "").toLowerCase().includes("cricket") && Number.isSafeInteger(Number(match.id)) && Number(match.id) > 0 ? (
                  <button type="button" onClick={() => setSelectedCricketMatch(match)} className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100">
                    Scorecard &amp; player stats
                  </button>
                ) : <span className="text-muted-foreground">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div> : <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">No matches found. Try a team name, stage, score, or venue.</p>}
    {selectedCricketMatch && <MatchDetailView
      matchId={Number(selectedCricketMatch.id)}
      tournamentName={selectedCricketMatch.tournament || undefined}
      eventName={selectedCricketMatch.event || undefined}
      onClose={() => setSelectedCricketMatch(null)}
    />}
    </>
  );
}

function TournamentDetailModal({
  detail,
  onClose,
}: {
  detail: TournamentEventDetail;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>("overview");
  const { row } = detail;
  const tabCounts: Partial<Record<DetailTab, number>> = {
    stages: detail.stages.length,
    fixtures: detail.matches.length,
    results: detail.recentResults.length,
    teams: detail.teams.length + detail.registrations.length,
    standings: detail.standings.reduce((sum, group) => sum + group.rows.length, 0),
    timeline: detail.timeline.length,
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tournament-detail-title"
        className="my-4 w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-border/70 bg-gradient-to-r from-indigo-500/10 via-transparent to-amber-500/10 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="tournament-detail-title" className="m-0 text-sm font-extrabold text-foreground sm:text-base">
                  {row.eventName}
                </h2>
                <p className="m-0 text-xs text-muted-foreground">{row.sport} · {row.tournament} · Event details</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_GROUP_STYLES[row.statusGroup]}`}>
                {row.eventStatusLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                <Flag className="h-3 w-3" aria-hidden="true" /> {row.currentStageLabel}
              </span>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                {row.registrationSummary}
              </span>
              {row.firstMatchAt && (
              <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                {formatDate(row.firstMatchAt)}{row.lastMatchAt ? ` → ${formatDate(row.lastMatchAt)}` : ""}
              </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tournament details"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-border/70 px-3 pt-2 sm:px-5" aria-label="Tournament detail tabs">
          {DETAIL_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-t-lg px-3 py-2 text-xs font-bold transition-colors ${tab === item.key ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              {item.label}
              {tabCounts[item.key] !== undefined && <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none tabular-nums ${tab === item.key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{tabCounts[item.key]}</span>}
            </button>
          ))}
        </nav>

        <div className="max-h-[68vh] overflow-y-auto p-4 sm:p-5">
          {tab === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <DetailStat label="Registrations" value={row.registrationSummary} hint={`${row.confirmedCount} confirmed · ${row.pendingCount} pending`} />
                <DetailStat label="Current stage" value={row.currentStageLabel} hint={row.stageProgressLabel} />
                <DetailStat label="Matches" value={`${row.completedMatches}/${row.totalMatches}`} hint={`${row.upcomingMatches} upcoming · ${row.liveMatches} live`} />
                <DetailStat label="First match" value={row.firstMatchAt ? formatDateTime(row.firstMatchAt) : "—"} hint={row.nextMatchAt ? `Next: ${formatDateTime(row.nextMatchAt)}` : "No upcoming fixture"} />
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/20 p-3">
                <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Go to</span>
                {([
                  ["fixtures", "Fixtures", detail.matches.length],
                  ["results", "Results", detail.recentResults.length],
                  ["teams", "Teams & players", detail.teams.length + detail.registrations.length],
                  ["standings", "Standings", detail.standings.reduce((sum, group) => sum + group.rows.length, 0)],
                ] as const).map(([target, label, count]) => (
                  <button key={target} type="button" onClick={() => setTab(target)} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-[10px] font-bold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary">
                    {label}<span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] tabular-nums text-muted-foreground">{count}</span>
                    <ChevronRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> Admin checklist
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {detail.checklist.map((item) => (
                    <div key={item.key} className={`rounded-xl border px-3 py-2 ${CHECK_STYLES[item.status]}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold">{item.label}</span>
                        <span className="text-[9px] font-extrabold uppercase tracking-wide">{item.status.replace("_", " ")}</span>
                      </div>
                      <p className="m-0 mt-1 text-[10px] opacity-80">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {detail.pendingActivities.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                  <p className="m-0 text-[10px] font-bold uppercase tracking-wide">Pending activities</p>
                  <ul className="m-0 mt-1.5 list-disc space-y-1 pl-4 text-[11px]">
                    {detail.pendingActivities.map((activity) => <li key={activity}>{activity}</li>)}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border/70 p-3">
                  <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-foreground">
                    <Medal className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Final rankings
                  </h3>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                    <dt className="text-muted-foreground">Champion</dt><dd className="m-0 font-bold text-foreground">{detail.finalRankings.champion || "—"}</dd>
                    <dt className="text-muted-foreground">Runner-up</dt><dd className="m-0 font-bold text-foreground">{detail.finalRankings.runnerUp || "—"}</dd>
                    <dt className="text-muted-foreground">Third place</dt><dd className="m-0 font-bold text-foreground">{detail.finalRankings.thirdPlace || "—"}</dd>
                    <dt className="text-muted-foreground">Final score</dt><dd className="m-0 font-bold text-foreground">{detail.finalRankings.finalScore || "—"}</dd>
                    <dt className="text-muted-foreground">Final date</dt><dd className="m-0 font-bold text-foreground">{formatDateTime(detail.finalRankings.finalDate)}</dd>
                    <dt className="text-muted-foreground">Verification</dt><dd className="m-0 font-bold text-foreground">{detail.finalRankings.finalVerified ? "Verified" : "Pending"}</dd>
                  </dl>
                </div>
                <div className="rounded-xl border border-border/70 p-3">
                  <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-foreground">
                    <Wallet className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" /> Finance & auction
                  </h3>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                    <dt className="text-muted-foreground">Collected</dt><dd className="m-0 font-bold text-foreground">{detail.finance.available ? formatCurrency(detail.finance.collectedAmount) : "—"}</dd>
                    <dt className="text-muted-foreground">Paid entries</dt><dd className="m-0 font-bold text-foreground">{detail.finance.paidEntries}</dd>
                    <dt className="text-muted-foreground">Waived entries</dt><dd className="m-0 font-bold text-foreground">{detail.finance.waivedEntries}</dd>
                    <dt className="text-muted-foreground">Expense tracking</dt><dd className="m-0 font-bold text-foreground">{detail.finance.expenseTrackingAvailable ? "Available" : "Not configured"}</dd>
                    <dt className="text-muted-foreground">Auction teams</dt><dd className="m-0 font-bold text-foreground">{detail.auction.hasAuctionData ? detail.auction.teamCount : "—"}</dd>
                    <dt className="text-muted-foreground">Assigned players</dt><dd className="m-0 font-bold text-foreground">{detail.auction.hasAuctionData ? detail.auction.assignedPlayers : "—"}</dd>
                  </dl>
                  {!detail.finance.available && (
                    <p className="m-0 mt-2 text-[10px] text-muted-foreground">Payment records are not available in this view.</p>
                  )}
                </div>
              </div>

              {detail.finance.localRecords > 0 && (
                <p className="m-0 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[10px] font-semibold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
                  {detail.finance.localRecords} local payment record{detail.finance.localRecords === 1 ? "" : "s"} excluded from server collection totals.
                </p>
              )}
            </div>
          )}

          {tab === "stages" && <StageRows stages={detail.stages} />}

          {tab === "fixtures" && (
            <div className="space-y-4">
              {detail.liveMatches.length > 0 && (
                <div>
                  <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                    <PlayCircle className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" /> Live scoreboard
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {detail.liveMatches.map((match) => (
                      <div key={`live-${String(match.id)}`} className="rounded-xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-500/30 dark:bg-rose-500/10">
                        <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-rose-700 dark:text-rose-300">{match.stage || "Live"} · {match.groupName || "Match"}</p>
                        <p className="m-0 mt-1 text-xs font-extrabold text-foreground">{match.homeTeam || "TBD"} vs {match.awayTeam || "TBD"}</p>
                        <p className="m-0 mt-1 text-sm font-extrabold tabular-nums text-rose-700 dark:text-rose-300">{match.score || "Live"}</p>
                        <p className="m-0 mt-1 text-[10px] text-muted-foreground">{match.venue || "Venue TBD"} · {formatDateTime(match.startedAt || match.scheduledAt)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <CalendarClock className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" /> Upcoming fixtures
                </h3>
                <MatchList matches={detail.upcomingMatches} emptyLabel="No upcoming fixtures recorded." />
              </div>
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <Clock3 className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Unscheduled fixtures ({detail.matches.filter((match) => !String(match.scheduledAt || "").trim() && !match.isCompleted).length})
                </h3>
                <MatchList matches={detail.matches.filter((match) => !String(match.scheduledAt || "").trim() && !match.isCompleted)} emptyLabel="No unscheduled fixtures." />
              </div>
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <ListChecks className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" /> All fixtures ({detail.matches.length})
                </h3>
                <MatchList matches={detail.matches} emptyLabel="No fixtures recorded for this event." />
              </div>
            </div>
          )}

          {tab === "results" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <DetailStat label="Total matches" value={row.totalMatches} />
                <DetailStat label="Completed" value={row.completedMatches} tone="text-emerald-600" />
                <DetailStat label="Pending results" value={row.pendingResults} />
                <DetailStat label="Rescheduled" value={row.rescheduledMatches} />
              </div>
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" /> Verified results ({detail.recentResults.length})
                </h3>
                <MatchList matches={detail.recentResults} emptyLabel="No verified results recorded yet." />
              </div>
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <Clock3 className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Pending matches ({detail.matches.filter((match) => !match.isCompleted && !["LIVE", "IN_PROGRESS", "CANCELLED", "CANCELED", "WALKOVER", "WALK_OVER", "FORFEIT", "BYE"].includes(String(match.status || "").toUpperCase())).length})
                </h3>
                <MatchList matches={detail.matches.filter((match) => !match.isCompleted && !["LIVE", "IN_PROGRESS", "CANCELLED", "CANCELED", "WALKOVER", "WALK_OVER", "FORFEIT", "BYE"].includes(String(match.status || "").toUpperCase()))} emptyLabel="No pending matches." />
              </div>
              {detail.latestResult && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                  <p className="m-0 text-[10px] font-bold uppercase tracking-wide">Latest verified result</p>
                  <p className="m-0 mt-1 font-bold">{detail.latestResult.homeTeam || "TBD"} vs {detail.latestResult.awayTeam || "TBD"} · {detail.latestResult.score || "—"}</p>
                  <p className="m-0 mt-0.5 opacity-80">{detail.latestResult.stage || "Match"} · Winner: {detail.latestResult.winner || "—"} · {formatDateTime(detail.latestResult.completedAt || detail.latestResult.scheduledAt)}</p>
                </div>
              )}
            </div>
          )}

          {tab === "teams" && (
            <div className="space-y-4">
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <Users className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" /> Teams & captains ({detail.teams.length})
                </h3>
                {detail.teams.length ? (
                  <div className="grid max-h-[24rem] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {detail.teams.map((team) => (
                      <div key={`team-${String(team.id)}`} className="rounded-xl border border-border/70 p-3">
                        <p className="m-0 text-xs font-extrabold text-foreground">{team.team || "Unnamed team"}</p>
                        <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">Captain: {team.captain || "—"} · {team.playerCount ?? team.players?.length ?? 0} players</p>
                        {team.players && team.players.length > 0 && (
                          <p className="m-0 mt-1.5 text-[10px] text-muted-foreground">{team.players.join(", ")}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                    No teams formed or auction rosters published for this event.
                  </p>
                )}
              </div>
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <Users className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" /> Registrations & player profiles ({detail.registrations.length})
                </h3>
                {detail.registrations.length ? (
                  <div className="max-h-80 overflow-auto rounded-xl border border-border/70">
                    <table className="w-full min-w-max text-left text-[11px]">
                      <thead className="sticky top-0 z-[1] bg-muted text-[10px] uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-bold">Participant</th>
                          <th className="px-3 py-2 font-bold">Flat / relation</th>
                          <th className="px-3 py-2 font-bold">Category</th>
                          <th className="px-3 py-2 font-bold">Status</th>
                          <th className="px-3 py-2 font-bold">Payment</th>
                          <th className="px-3 py-2 font-bold">Partner</th>
                          <th className="px-3 py-2 font-bold">Registered</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {detail.registrations.map((registration) => (
                          <tr key={`reg-${String(registration.id)}`} className="hover:bg-muted/10">
                            <td className="px-3 py-2 font-semibold text-foreground">{registration.participant || "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">{[registration.flat, registration.relation].filter(Boolean).join(" · ") || "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">{registration.category || "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">{registration.status || "—"}</td>
                            <td className="px-3 py-2">
                              <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${registration.paymentStatus === "PAID" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : registration.paymentStatus === "WAIVED" ? "bg-sky-500/10 text-sky-700 dark:text-sky-300" : registration.paymentStatus === "UNPAID" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>
                                {registration.paymentStatus}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">{registration.partnerName || registration.partnerStatus || "—"}</td>
                            <td className="px-3 py-2 text-muted-foreground">{formatDate(registration.registeredAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                    No registrations recorded for this event.
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "standings" && (
            <div className="space-y-4">
              {detail.standings.length > 0 ? (
                detail.standings.map((group) => (
                  <div key={group.group} className="overflow-hidden rounded-xl border border-border/70">
                    <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-3 py-2">
                      <Swords className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                      <span className="text-xs font-bold text-foreground">{group.group}</span>
                    </div>
                    <div className="max-h-72 overflow-auto">
                      <table className="w-full min-w-max text-left text-[11px]">
                        <thead className="sticky top-0 z-[1] bg-muted text-[10px] uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="px-3 py-2 font-bold">#</th>
                            <th className="px-3 py-2 font-bold">Team</th>
                            <th className="px-3 py-2 font-bold">P</th>
                            <th className="px-3 py-2 font-bold">W</th>
                            <th className="px-3 py-2 font-bold">L</th>
                            <th className="px-3 py-2 font-bold">D</th>
                            <th className="px-3 py-2 font-bold">Pts</th>
                            <th className="px-3 py-2 font-bold">Form</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {group.rows.map((standing) => (
                            <tr key={`${group.group}-${standing.team}`} className="hover:bg-muted/10">
                              <td className="px-3 py-2 font-bold text-muted-foreground">{standing.rank}</td>
                              <td className="px-3 py-2 font-semibold text-foreground">{standing.team}</td>
                              <td className="px-3 py-2 text-muted-foreground">{standing.played}</td>
                              <td className="px-3 py-2 text-muted-foreground">{standing.w}</td>
                              <td className="px-3 py-2 text-muted-foreground">{standing.l}</td>
                              <td className="px-3 py-2 text-muted-foreground">{standing.d}</td>
                              <td className="px-3 py-2 font-bold text-foreground">{standing.pts}</td>
                              <td className="px-3 py-2">
                                <div className="flex gap-1">
                                  {standing.form.map((result, index) => (
                                    <span key={index} className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] font-extrabold ${result === "W" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : result === "L" ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-muted text-muted-foreground"}`}>
                                      {result}
                                    </span>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              ) : (
                <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                  No group-wise points table is available yet. Standings appear once verified group-stage results are recorded.
                </p>
              )}
              <div>
                <h3 className="m-0 mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                  <Flag className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" /> Qualification & knockout progression
                </h3>
                <StageRows stages={detail.stages.filter((stage) => stage.key !== "REGISTRATION")} />
              </div>
            </div>
          )}

          {tab === "timeline" && (
            <ol className="m-0 list-none space-y-0 p-0">
              {detail.timeline.length ? detail.timeline.map((item, index) => (
                <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < detail.timeline.length - 1 && <span className="absolute left-[7px] top-4 h-full w-px bg-border" aria-hidden="true" />}
                  <span className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 ${item.state === "COMPLETE" ? "border-emerald-500 bg-emerald-500" : item.state === "CURRENT" ? "border-indigo-500 bg-indigo-500" : "border-border bg-card"}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-foreground">{item.title}</span>
                      <span className="text-[10px] text-muted-foreground">{formatDateTime(item.timestamp)}</span>
                    </div>
                    <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">{item.detail}</p>
                  </div>
                </li>
              )) : (
                <p className="m-0 rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                  No tournament timeline events recorded.
                </p>
              )}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

export function SportsTournamentProgressSection({
  analytics,
  sources,
}: SportsTournamentProgressSectionProps) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | TournamentStatusGroup>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  const { overview, rows, stageDistribution } = analytics;
  const counts = useMemo(() => countByStatus(rows), [rows]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== "ALL" && row.statusGroup !== statusFilter) return false;
      if (!query) return true;
      return [row.eventName, row.sport, row.tournament, row.eventStatusLabel, row.statusDetail, row.currentStageLabel, row.currentRoundLabel,
        row.upcomingMatch?.homeTeam, row.upcomingMatch?.awayTeam, row.latestResult?.homeTeam, row.latestResult?.awayTeam, row.latestResult?.winner]
        .some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [rows, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStartIndex = (safePage - 1) * pageSize;
  const paginatedRows = useMemo(
    () => filteredRows.slice(pageStartIndex, pageStartIndex + pageSize),
    [filteredRows, pageStartIndex, pageSize],
  );
  const visiblePageItems = useMemo(
    () => getVisiblePageItems(safePage, totalPages),
    [safePage, totalPages],
  );
  const rangeStart = filteredRows.length === 0 ? 0 : pageStartIndex + 1;
  const rangeEnd = Math.min(pageStartIndex + pageSize, filteredRows.length);

  const detail = useMemo(() => {
    if (selectedEventId == null || !sources) return null;
    return buildTournamentEventDetail(selectedEventId, analytics, sources);
  }, [selectedEventId, analytics, sources]);

  const openDetail = (eventId: number) => {
    setSelectedEventId(eventId);
  };

  return (
    <section
      id="tournament-progress"
      aria-labelledby="tournament-progress-heading"
      className="scroll-mt-4 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
    >
      <header className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 id="tournament-progress-heading" style={{ margin: 0 }} className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            Tournament Progress & Event Tracking
          </h2>
          <div className="mt-1 flex items-center gap-1.5">
            <p className="m-0 text-xs text-muted-foreground">
              Live lifecycle from tournament records — event status, current stage, fixtures, verified results and stage distribution.
            </p>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="About Tournament Progress & Event Tracking"
                  title="About Tournament Progress & Event Tracking"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Info className="h-3 w-3" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="z-[80] w-72 rounded-xl p-3 text-xs shadow-xl">
                <p className="m-0 text-xs font-bold text-foreground">Live tournament lifecycle</p>
                <p className="m-0 mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  Live lifecycle from tournament records — event status, current stage, fixtures, verified results and stage distribution. Progress is derived from actual match and stage records, not registration counts.
                </p>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
            {overview.totalEvents} sport events
          </span>
          {overview.liveEvents > 0 && (
            <span className="rounded-full bg-rose-500/10 px-2.5 py-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
              {overview.liveEvents} live now
            </span>
          )}
        </div>
      </header>

      {/* Lifecycle overview cards */}
      <div className="border-b border-border/60 bg-muted/20 px-4 py-4 sm:px-5">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <div className={overviewCardTone("border-slate-200/80 dark:border-slate-500/30")}>
            <div className="flex items-center justify-between">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Not Started</p>
              <Clock3 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </div>
            <p className="m-0 mt-1 text-2xl font-extrabold leading-none tabular-nums text-foreground">{overview.notStartedEvents}</p>
            <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">Awaiting first match</p>
          </div>
          <div className={overviewCardTone("border-indigo-200/80 dark:border-indigo-500/30")}>
            <div className="flex items-center justify-between">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">In Progress</p>
              <PlayCircle className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
            </div>
            <p className="m-0 mt-1 text-2xl font-extrabold leading-none tabular-nums text-indigo-600 dark:text-indigo-300">{overview.inProgressEvents}</p>
            <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">Currently active tournaments</p>
          </div>
          <div className={overviewCardTone("border-violet-200/80 dark:border-violet-500/30")}>
            <div className="flex items-center justify-between">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Stage Progress</p>
              <BarChart3 className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
            </div>
            <p className="m-0 mt-1 text-sm font-extrabold leading-tight text-foreground">{overview.stageProgressSummary}</p>
            <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">{overview.activeStageEvents} events in active stages</p>
          </div>
          <div className={overviewCardTone("border-emerald-200/80 dark:border-emerald-500/30")}>
            <div className="flex items-center justify-between">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Completed</p>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            </div>
            <p className="m-0 mt-1 text-2xl font-extrabold leading-none tabular-nums text-emerald-600 dark:text-emerald-300">{overview.completedEvents}</p>
            <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">Tournaments finished</p>
          </div>
        </div>
        {(overview.awaitingUpdateEvents > 0 || overview.onHoldEvents > 0 || overview.cancelledEvents > 0) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-muted-foreground">
            {overview.awaitingUpdateEvents > 0 && <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-700 dark:text-amber-300">{overview.awaitingUpdateEvents} awaiting lifecycle update</span>}
            {overview.onHoldEvents > 0 && <span className="rounded-full bg-orange-500/10 px-2.5 py-1 text-orange-700 dark:text-orange-300">{overview.onHoldEvents} on hold</span>}
            {overview.cancelledEvents > 0 && <span className="rounded-full bg-rose-500/10 px-2.5 py-1 text-rose-700 dark:text-rose-300">{overview.cancelledEvents} cancelled</span>}
          </div>
        )}
      </div>

      {/* Stage distribution */}
      <div className="border-b border-border/60 px-4 py-4 sm:px-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-foreground">
              <BarChart3 className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" /> Stage Distribution
            </h3>
            <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">
              Each sport event counted once by its current active stage.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 2xl:grid-cols-8">
          {stageDistribution.map((stage) => (
            <div key={stage.key} className="rounded-xl border border-border/70 bg-background p-2.5">
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 shrink-0 rounded-full ${STAGE_DISTRIBUTION_STYLES[stage.key]}`} aria-hidden="true" />
                <p className="m-0 truncate text-[10px] font-bold uppercase tracking-wide text-muted-foreground" title={stage.label}>{stage.label}</p>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-1">
                <p className="m-0 text-xl font-extrabold leading-none tabular-nums text-foreground">{stage.count}</p>
                <p className="m-0 text-[10px] font-semibold text-muted-foreground">{stage.percentage}%</p>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full ${STAGE_DISTRIBUTION_STYLES[stage.key]}`} style={{ width: `${stage.percentage}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters and sport-wise status table */}
      <div className="px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter tournament progress by status">
            {STATUS_FILTERS.map((filter) => {
              const count = filter.key === "ALL" ? rows.length : counts[filter.key as TournamentStatusGroup] || 0;
              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={statusFilter === filter.key}
                  onClick={() => { setStatusFilter(filter.key); setPage(1); }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${statusFilter === filter.key ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  {filter.label}
                  <span className="rounded-full bg-muted px-1.5 text-[9px] font-extrabold tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
          <div className="flex w-full items-center gap-2 lg:w-auto">
            <label className="relative block w-full lg:w-72">
              <span className="sr-only">Search events, teams, status, or stage</span>
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Find event, team, status, stage…"
                className="h-9 w-full rounded-xl border border-border bg-background pl-8 pr-8 text-xs font-medium text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              {search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear event search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-3 w-3" /></button>}
            </label>
            {(search || statusFilter !== "ALL") && <span className="shrink-0 text-[10px] font-semibold text-muted-foreground" aria-live="polite">{filteredRows.length} / {rows.length}</span>}
          </div>
        </div>

        <div className="mt-4 overflow-auto rounded-xl border border-border/70">
          <table className="w-full min-w-[980px] text-left text-[11px]">
            <thead className="bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-bold">Sport / Event</th>
                <th className="px-3 py-2.5 font-bold">Status</th>
                <th className="px-3 py-2.5 font-bold">Current stage</th>
                <th className="px-3 py-2.5 font-bold">Progress</th>
                <th className="px-3 py-2.5 font-bold">First match</th>
                <th className="px-3 py-2.5 font-bold">Matches</th>
                <th className="px-3 py-2.5 font-bold">Upcoming</th>
                <th className="px-3 py-2.5 font-bold">Latest result</th>
                <th className="px-3 py-2.5 font-bold sr-only">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {paginatedRows.map((row) => (
                <tr
                  key={row.eventId}
                  className="cursor-pointer align-top transition-colors hover:bg-muted/20"
                  onClick={() => openDetail(row.eventId)}
                >
                  <td className="px-3 py-2.5">
                    <div className="flex items-start gap-1.5">
                      <div className="min-w-0">
                        <p className="m-0 text-xs font-extrabold text-foreground">{row.eventName}</p>
                        <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">{row.sport} · {row.descriptor}</p>
                        <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">{row.registrationSummary}{row.partnerGapLabel ? ` · ${row.partnerGapLabel}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold ${STATUS_GROUP_STYLES[row.statusGroup]}`}>
                      {row.eventStatusLabel}
                    </span>
                    <p className="m-0 mt-1 max-w-44 text-[10px] text-muted-foreground">{row.statusDetail}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="m-0 text-[11px] font-bold text-foreground">{row.currentStageLabel}</p>
                    <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">{row.stageProgressLabel}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex min-w-24 items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${row.eventStatus === "COMPLETED" ? "bg-emerald-500" : row.eventStatus === "IN_PROGRESS" ? "bg-indigo-500" : row.statusGroup === "AWAITING_UPDATE" ? "bg-amber-500" : "bg-slate-400"}`}
                          style={{ width: `${row.progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold tabular-nums text-muted-foreground">{row.progressPercent}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[10px] text-muted-foreground">
                    {row.firstMatchAt ? formatDateTime(row.firstMatchAt) : <span className="font-semibold text-amber-600 dark:text-amber-300">Awaiting first match</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="m-0 text-xs font-extrabold tabular-nums text-foreground">{row.completedMatches}/{row.totalMatches}</p>
                    <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">{row.upcomingMatches} upcoming{row.liveMatches > 0 ? ` · ${row.liveMatches} live` : ""}</p>
                  </td>
                  <td className="px-3 py-2.5 text-[10px] text-muted-foreground">
                    {row.upcomingMatch ? (
                      <>
                        <p className="m-0 font-semibold text-foreground">{row.upcomingMatch.homeTeam || "TBD"} vs {row.upcomingMatch.awayTeam || "TBD"}</p>
                        <p className="m-0 mt-0.5">{formatDateTime(row.upcomingMatch.scheduledAt)}</p>
                      </>
                    ) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-[10px] text-muted-foreground">
                    {row.latestResult ? (
                      <>
                        <p className="m-0 font-semibold text-foreground">{row.latestResult.homeTeam || "TBD"} vs {row.latestResult.awayTeam || "TBD"}</p>
                        <p className="m-0 mt-0.5">{row.latestResult.score || "—"}{row.latestResult.winner ? ` · ${row.latestResult.winner}` : ""}</p>
                      </>
                    ) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={(event) => { event.stopPropagation(); openDetail(row.eventId); }}
                      aria-label={`Open tournament details for ${row.eventName}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
              {!filteredRows.length && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-xs text-muted-foreground">
                    No sport events match the current status filter or search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filteredRows.length > 0 && (
          <div className="mt-3 flex flex-col gap-2.5 rounded-xl border border-border/70 bg-muted/20 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
              <span aria-live="polite">
                Showing <strong className="font-bold tabular-nums text-foreground">{rangeStart}-{rangeEnd}</strong> of{" "}
                <strong className="font-bold tabular-nums text-foreground">{filteredRows.length}</strong> events
              </span>
              <label className="flex items-center gap-1.5">
                <span>Rows per page</span>
                <select
                  value={pageSize}
                  onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}
                  aria-label="Tournament progress rows per page"
                  className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                >
                  {PAGE_SIZE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>
            <nav aria-label="Tournament progress pagination" className="flex flex-wrap items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, safePage - 1))}
                disabled={safePage <= 1}
                aria-label="Previous page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {visiblePageItems.map((item, index) => item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-[11px] font-bold text-muted-foreground">...</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPage(item)}
                  aria-label={`Page ${item}`}
                  aria-current={safePage === item ? "page" : undefined}
                  className={`h-7 min-w-7 rounded-lg border px-2 text-[11px] font-bold tabular-nums transition-colors ${safePage === item ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-primary"}`}
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                disabled={safePage >= totalPages}
                aria-label="Next page"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
        {rows.length > 0 && rows.every((row) => row.totalMatches === 0) && (
          <p className="m-0 mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            No fixtures have been scheduled yet for these events, so lifecycle progress is awaiting tournament match data.
          </p>
        )}
      </div>

      {detail && <TournamentDetailModal detail={detail} onClose={() => setSelectedEventId(null)} />}
    </section>
  );
}
