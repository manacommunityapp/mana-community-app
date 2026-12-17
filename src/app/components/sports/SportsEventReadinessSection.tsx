import {
  AlertCircle,
  CheckCircle2,
  CircleAlert,
  Minus,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  EventReadinessAnalytics,
  EventReadinessCheck,
  EventReadinessRow,
  EventReadinessStatus,
} from "../../../services/sports/sportsEventReadinessAnalytics";

interface SportsEventReadinessSectionProps {
  analytics: EventReadinessAnalytics;
  onSelectEvent?: (eventId: number) => void;
}

const STATUS_STYLES: Record<EventReadinessStatus, string> = {
  READY: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  ALMOST_READY: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
  NEEDS_ATTENTION: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  REGISTRATION_OPEN: "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300",
};

const STATUS_LABELS: Record<EventReadinessStatus, string> = {
  READY: "Ready",
  ALMOST_READY: "Almost ready",
  NEEDS_ATTENTION: "Needs attention",
  REGISTRATION_OPEN: "Registration open",
};

const SUMMARY_TILES: Array<{
  key: keyof EventReadinessAnalytics["summary"];
  label: string;
  tone: string;
}> = [
  { key: "readyEvents", label: "Ready events", tone: "text-emerald-600" },
  { key: "almostReadyEvents", label: "Almost ready", tone: "text-sky-600" },
  { key: "needsAttentionEvents", label: "Needs attention", tone: "text-amber-600" },
  { key: "registrationOpenEvents", label: "Registration open", tone: "text-indigo-600" },
];

function CheckIcon({ check }: { check: EventReadinessCheck }) {
  if (check.status === "PASS") {
    return (
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600" aria-label="Passed">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  if (check.status === "FAIL") {
    return (
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-600" aria-label="Incomplete">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-label="Not applicable">
      <Minus className="h-3 w-3" aria-hidden="true" />
    </span>
  );
}

function ProgressSummary({ row }: { row: EventReadinessRow }) {
  if (row.registrationProgress > 0 || row.targetEntries > 0) {
    if (row.progressBasis === "TEAMS" && row.requiredTeams != null) {
      return (
        <span>
          {row.teamsFormed} of {row.requiredTeams} required teams formed · registration progress {row.registrationProgress}%
        </span>
      );
    }
    return (
      <span>
        {row.confirmed} of {row.targetEntries} confirmed · registration progress {row.registrationProgress}%
      </span>
    );
  }
  return <span>{row.confirmed} registered players · target not configured</span>;
}

export function SportsEventReadinessSection({ analytics, onSelectEvent }: SportsEventReadinessSectionProps) {
  const { rows, summary } = analytics;
  const passedPercent = summary.totalChecks > 0
    ? Math.round((summary.passedChecks / summary.totalChecks) * 100)
    : 0;

  return (
    <section
      id="event-readiness"
      aria-labelledby="event-readiness-heading"
      className="mt-6 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
    >
      <header className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 id="event-readiness-heading" className="flex items-center gap-2 text-sm font-bold text-foreground">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            Event Readiness Monitor
          </h2>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            Registration target, minimum participants, team formation, partner confirmation, eligibility, venue,
            referee/umpire, schedule publication and entry-fee readiness — not registration count alone.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {summary.passedChecks}/{summary.totalChecks} checks passed
          </span>
          {summary.failedChecks > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {summary.failedChecks} open blockers
            </span>
          )}
        </div>
      </header>

      <div className="border-b border-border/60 bg-muted/20 px-4 py-3 sm:px-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {SUMMARY_TILES.map((tile) => (
            <div key={tile.key} className="rounded-xl border border-border/70 bg-background p-2.5 shadow-xs">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{tile.label}</p>
              <p className={`m-0 mt-1 text-xl font-extrabold tabular-nums leading-none ${tile.tone}`}>
                {summary[tile.key]}
              </p>
            </div>
          ))}
          <div className="rounded-xl border border-border/70 bg-background p-2.5 shadow-xs">
            <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Checklist pass rate</p>
            <p className="m-0 mt-1 text-xl font-extrabold tabular-nums leading-none text-foreground">{passedPercent}%</p>
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="max-h-[42rem] space-y-3 overflow-y-auto p-4 sm:p-5">
          {rows.map((row) => (
            <article
              key={row.eventId}
              data-event-readiness-row={row.eventId}
              className="rounded-xl border border-border/70 bg-background/70 p-3.5 shadow-xs"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectEvent?.(row.eventId)}
                    disabled={!onSelectEvent}
                    className="m-0 max-w-full truncate text-left text-xs font-extrabold text-foreground transition-colors enabled:hover:text-primary disabled:cursor-default"
                  >
                    {row.eventName}
                  </button>
                  <p className="m-0 mt-0.5 truncate text-[11px] text-muted-foreground">
                    {row.sport} · {row.venue} · {row.registrationStatus}
                  </p>
                </div>
                <span className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${STATUS_STYLES[row.status]}`}>
                  {STATUS_LABELS[row.status]}
                </span>
              </div>

              <div className="mt-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-muted-foreground">
                    <ProgressSummary row={row} />
                  </span>
                  {row.targetEntries > 0 && (
                    <span className="font-bold text-foreground">{row.registrationProgress}%</span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      row.status === "READY"
                        ? "bg-emerald-500"
                        : row.status === "ALMOST_READY"
                          ? "bg-sky-500"
                          : row.status === "REGISTRATION_OPEN"
                            ? "bg-indigo-500"
                            : "bg-amber-500"
                    }`}
                    style={{ width: `${row.registrationProgress}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                {row.checks.map((check) => (
                  <div
                    key={check.key}
                    data-readiness-check={check.key}
                    className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 ${
                      check.status === "PASS"
                        ? "border-emerald-200/70 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5"
                        : check.status === "FAIL"
                          ? "border-rose-200/70 bg-rose-50/50 dark:border-rose-500/20 dark:bg-rose-500/5"
                          : "border-border/60 bg-muted/20"
                    }`}
                  >
                    <CheckIcon check={check} />
                    <div className="min-w-0">
                      <p className="m-0 text-[10px] font-bold leading-tight text-foreground">{check.label}</p>
                      <p className="m-0 mt-0.5 text-[10px] leading-snug text-muted-foreground">{check.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              {row.failedChecks.length > 0 && (
                <p className="m-0 mt-2 border-t border-border/50 pt-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  Blockers: {row.blockerLabels.join(" · ")}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="p-5">
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            No events match the selected filters.
          </div>
        </div>
      )}
    </section>
  );
}
