import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCcw,
  ShieldAlert,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import type {
  SchedulingConflict,
  SchedulingStageRow,
  TournamentSchedulingAnalytics,
} from "../../../services/sports/sportsSchedulingAnalytics";

interface SportsSchedulingAnalyticsSectionProps {
  analytics: TournamentSchedulingAnalytics;
}

const CONFLICT_LABELS: Record<SchedulingConflict["type"], string> = {
  BACK_TO_BACK: "Team rest",
  VENUE: "Venue",
  UMPIRE: "Official",
  DELAYED: "Delayed",
  RESERVE_DAY: "Reserve day",
  STAGE_GATE: "Stage gate",
};

const STAGE_STYLES: Record<SchedulingStageRow["state"], string> = {
  COMPLETE: "bg-emerald-500",
  IN_PROGRESS: "bg-indigo-500",
  NOT_STARTED: "bg-slate-400",
};

function KpiTile({
  label,
  value,
  hint,
  tone = "text-foreground",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-background p-3 shadow-xs">
      <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`m-0 mt-1 text-xl font-extrabold tabular-nums leading-none ${tone}`}>{value}</p>
      {hint && <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">{hint}</p>}
    </div>
  );
}

function formatMinutes(value: number | null) {
  if (value == null) return "—";
  return `${value} min`;
}

export function SportsSchedulingAnalyticsSection({ analytics }: SportsSchedulingAnalyticsSectionProps) {
  const { summary, stages, venueUtilization, teamRest, umpireAvailability, reserveDays, conflicts } = analytics;
  const totalBookedMinutes = venueUtilization.reduce((sum, venue) => sum + venue.bookedMinutes, 0);
  const totalOfficials = umpireAvailability.assignedMatches + umpireAvailability.unassignedMatches;

  return (
    <section
      id="scheduling-analytics"
      aria-labelledby="scheduling-analytics-heading"
      className="mt-6 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
    >
      <header className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 id="scheduling-analytics-heading" className="flex items-center gap-2 text-sm font-bold text-foreground">
            <CalendarClock className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            Tournament Scheduling Analytics
          </h2>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            Schedule publication, stage-wise progress, venue utilisation, team rest, official availability, reserve days
            and delayed fixtures.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
            {summary.completedMatches}/{summary.totalMatches} matches completed · {summary.completionRate}%
          </span>
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            {summary.publishedMatches}/{summary.totalMatches} published
          </span>
        </div>
      </header>

      {/* Primary scheduling KPI tiles */}
      <div className="border-b border-border/60 bg-muted/20 px-4 py-4 sm:px-5">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
          <KpiTile label="Total matches" value={summary.totalMatches} hint={`${summary.draftMatches} drafts · ${summary.cancelledMatches} cancelled`} />
          <KpiTile label="Scheduled matches" value={summary.scheduledMatches} tone="text-indigo-600" hint={`${summary.liveMatches} live now`} />
          <KpiTile label="Published matches" value={summary.publishedMatches} tone="text-emerald-600" hint={`${summary.publishRate}% of fixtures`} />
          <KpiTile label="Completed matches" value={summary.completedMatches} tone="text-emerald-600" hint={`${summary.completionRate}% completion`} />
          <KpiTile label="Rescheduled matches" value={summary.rescheduledMatches} tone="text-amber-600" hint="Moved or postponed" />
          <KpiTile label="Pending results" value={summary.pendingResults} tone="text-rose-600" hint="Awaiting score / outcome" />
          <KpiTile label="Upcoming matches" value={summary.upcomingMatches} tone="text-sky-600" hint="Scheduled in the future" />
          <KpiTile
            label="Venue utilization"
            value={`${summary.venueCount} venue${summary.venueCount === 1 ? "" : "s"}`}
            tone="text-violet-600"
            hint={`${totalBookedMinutes} min booked · ${summary.venueConflicts} conflicts`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 xl:grid-cols-12">
        {/* Stage-wise analytics */}
        <div id="stage-scheduling" className="xl:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-foreground">
                <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                Stage-wise analytics
              </h3>
              <p className="m-0 mt-0.5 text-[11px] text-muted-foreground">
                Separate progress for Group stage, Quarter-finals, Semi-finals and Finals with publication gates.
              </p>
            </div>
          </div>

          {stages.length > 0 ? (
            <div className="space-y-2.5">
              {stages.map((stage) => (
                <div key={`${stage.key}-${stage.label}`} className="rounded-xl border border-border/70 bg-background/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-foreground">{stage.label}</span>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className={stage.state === "COMPLETE" ? "text-emerald-600" : stage.state === "IN_PROGRESS" ? "text-indigo-600" : "text-muted-foreground"}>
                        {stage.state === "COMPLETE" ? "Complete" : stage.state === "IN_PROGRESS" ? "In progress" : "Not started"}
                      </span>
                      <span className="text-foreground">{stage.completed}/{stage.total} ({stage.progressPercent}%)</span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${STAGE_STYLES[stage.state]}`}
                      style={{ width: `${stage.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                    <span>Completed: <strong className="text-foreground">{stage.completed}</strong></span>
                    <span>Scheduled: <strong className="text-foreground">{stage.scheduled}</strong></span>
                    <span>Published: <strong className="text-foreground">{stage.published}</strong></span>
                    <span>Live: <strong className="text-foreground">{stage.live}</strong></span>
                    <span>Upcoming: <strong className="text-foreground">{stage.upcoming}</strong></span>
                    <span>Pending results: <strong className="text-foreground">{stage.pendingResults}</strong></span>
                    <span>Rescheduled: <strong className="text-foreground">{stage.rescheduled}</strong></span>
                    <span>Delayed: <strong className="text-foreground">{stage.delayed}</strong></span>
                  </div>
                  {stage.publishGateMessage && (
                    <p
                      className={`m-0 mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${
                        stage.publishedPrematurely
                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                          : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                      }`}
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {stage.publishGateMessage}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
              No scheduled matches recorded for the selected filters.
            </div>
          )}
        </div>

        {/* Operational trackers */}
        <div className="space-y-4 xl:col-span-5">
          <div>
            <h3 className="m-0 mb-2.5 flex items-center gap-2 text-xs font-bold text-foreground">
              <ShieldAlert className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
              Conflicts &amp; operations
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <KpiTile
                label="Back-to-back conflicts"
                value={summary.backToBackMatchConflicts}
                tone={summary.backToBackMatchConflicts > 0 ? "text-rose-600" : "text-emerald-600"}
                hint={`${teamRest.overlapPairs} overlapping pair${teamRest.overlapPairs === 1 ? "" : "s"}`}
              />
              <KpiTile
                label="Team rest intervals"
                value={formatMinutes(teamRest.averageRestMinutes)}
                tone={(teamRest.minRestMinutes ?? 0) < teamRest.requiredRestMinutes ? "text-amber-600" : "text-emerald-600"}
                hint={`Min ${formatMinutes(teamRest.minRestMinutes)} · ${teamRest.requiredRestMinutes} min required`}
              />
              <KpiTile
                label="Venue conflicts"
                value={summary.venueConflicts}
                tone={summary.venueConflicts > 0 ? "text-rose-600" : "text-emerald-600"}
                hint={`${summary.venueCount} venue${summary.venueCount === 1 ? "" : "s"} in use`}
              />
              <KpiTile
                label="Umpire / referee availability"
                value={`${umpireAvailability.assignedMatches}/${totalOfficials}`}
                tone={umpireAvailability.unassignedMatches > 0 || umpireAvailability.conflicts > 0 ? "text-amber-600" : "text-emerald-600"}
                hint={`${umpireAvailability.unassignedMatches} unassigned · ${umpireAvailability.conflicts} double-booked`}
              />
              <KpiTile
                label="Reserve-day usage"
                value={`${reserveDays.usedDays}/${reserveDays.configuredDays}`}
                tone={reserveDays.overused ? "text-rose-600" : reserveDays.reserveDayMatchCount > 0 ? "text-amber-600" : "text-foreground"}
                hint={`${reserveDays.reserveDayMatchCount} reserve-day match${reserveDays.reserveDayMatchCount === 1 ? "" : "es"} · ${reserveDays.utilizationPercent}% used`}
              />
              <KpiTile
                label="Delayed matches"
                value={summary.delayedMatches}
                tone={summary.delayedMatches > 0 ? "text-amber-600" : "text-emerald-600"}
                hint="Past scheduled start, not underway"
              />
            </div>
            {reserveDays.overused && (
              <p className="m-0 mt-2 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Reserve days overused: {reserveDays.usedDays} used against {reserveDays.configuredDays} configured.
              </p>
            )}
          </div>

          {/* Team rest intervals */}
          {teamRest.teams.length > 0 && (
            <div className="rounded-xl border border-border/70 bg-background/70 p-3">
              <h4 className="m-0 flex items-center gap-2 text-[11px] font-bold text-foreground">
                <Users className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                Team rest intervals
              </h4>
              <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {teamRest.teams.slice(0, 8).map((team) => (
                  <div key={team.team} className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="min-w-0 truncate font-semibold text-foreground">{team.team}</span>
                    <span className="shrink-0 text-muted-foreground">
                      min {formatMinutes(team.minRestMinutes)} · avg {formatMinutes(team.averageRestMinutes)}
                      {team.violations > 0 && <strong className="ml-1 text-rose-600">{team.violations} conflict{team.violations === 1 ? "" : "s"}</strong>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Official availability detail */}
          {(umpireAvailability.officials.length > 0 || umpireAvailability.unassignedMatches > 0) && (
            <div className="rounded-xl border border-border/70 bg-background/70 p-3">
              <h4 className="m-0 flex items-center gap-2 text-[11px] font-bold text-foreground">
                <Clock3 className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                Umpire / referee availability
              </h4>
              <p className="m-0 mt-1 text-[10px] text-muted-foreground">
                {umpireAvailability.totalAssignments} official assignment{umpireAvailability.totalAssignments === 1 ? "" : "s"} across {umpireAvailability.assignedMatches} match{umpireAvailability.assignedMatches === 1 ? "" : "es"} · {umpireAvailability.unassignedMatches} unassigned · {umpireAvailability.conflicts} conflict{umpireAvailability.conflicts === 1 ? "" : "s"}
              </p>
              {umpireAvailability.officials.length > 0 && (
                <div className="mt-2 max-h-28 space-y-1 overflow-y-auto pr-1">
                  {umpireAvailability.officials.slice(0, 8).map((official) => (
                    <div key={official.name} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="min-w-0 truncate font-semibold text-foreground">{official.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {official.assignments} match{official.assignments === 1 ? "" : "es"}
                        {official.conflicts > 0 && <strong className="ml-1 text-rose-600">{official.conflicts} clash{official.conflicts === 1 ? "" : "es"}</strong>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Venue utilisation and conflict feed */}
      <div className="grid grid-cols-1 gap-5 border-t border-border/60 p-4 sm:p-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <h3 className="m-0 mb-2.5 flex items-center gap-2 text-xs font-bold text-foreground">
            <MapPin className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            Venue utilization
          </h3>
          {venueUtilization.length > 0 ? (
            <div className="space-y-2.5">
              {venueUtilization.map((venue) => (
                <div key={venue.venue} className="rounded-xl border border-border/70 bg-background/70 p-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate font-bold text-foreground">{venue.venue}</span>
                    <span className="shrink-0 text-[10px] font-bold text-violet-600">
                      {venue.matches} match{venue.matches === 1 ? "" : "es"} · {venue.bookedMinutes} min
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-violet-500 transition-all duration-500" style={{ width: `${venue.utilizationPercent}%` }} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                    <span>{venue.utilizationPercent}% peak load</span>
                    <span>{venue.sharePercent}% of booked time</span>
                    <span>Completed: {venue.completed}</span>
                    <span>Scheduled: {venue.scheduled}</span>
                    {venue.conflicts > 0 && <strong className="text-rose-600">{venue.conflicts} venue clash{venue.conflicts === 1 ? "" : "es"}</strong>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
              No venue assignments recorded for the selected fixtures.
            </div>
          )}
        </div>

        <div className="xl:col-span-7">
          <h3 className="m-0 mb-2.5 flex items-center gap-2 text-xs font-bold text-foreground">
            <RefreshCcw className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            Scheduling conflicts &amp; alerts
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{conflicts.length}</span>
          </h3>
          {conflicts.length > 0 ? (
            <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {conflicts.map((conflict) => (
                <div
                  key={conflict.id}
                  className={`rounded-xl border p-2.5 text-[11px] ${
                    conflict.severity === "CRITICAL"
                      ? "border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-500/5"
                      : "border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/5"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                      {conflict.severity === "CRITICAL"
                        ? <AlertTriangle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                        : <Timer className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />}
                      {conflict.title}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                      conflict.severity === "CRITICAL"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    }`}>
                      {CONFLICT_LABELS[conflict.type]}
                    </span>
                  </div>
                  <p className="m-0 mt-1 text-[10px] leading-snug text-muted-foreground">{conflict.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-5 text-xs text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/5 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              No scheduling conflicts detected for the selected fixtures.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
