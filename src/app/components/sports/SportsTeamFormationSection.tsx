import { useState } from "react";
import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Handshake,
  Layers,
  Target,
  UserCheck,
  UserPlus,
  Users2,
  UserX,
} from "lucide-react";
import type { TeamFormationAnalytics, TeamFormationRow } from "../../../services/sports/sportsTeamFormationAnalytics";

interface SportsTeamFormationSectionProps {
  analytics: TeamFormationAnalytics;
  /** Optional: jump the dashboard to an individual event when a row is clicked. */
  onSelectEvent?: (eventId: number) => void;
}

const STATUS_STYLES: Record<TeamFormationRow["status"], string> = {
  READY: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  SHORT: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  SETUP: "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-600/40 dark:bg-slate-500/10 dark:text-slate-300",
};

const STATUS_LABELS: Record<TeamFormationRow["status"], string> = {
  READY: "Ready",
  SHORT: "Short",
  SETUP: "Set target",
};

function PartnerTile({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof Users2;
  tone: "indigo" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    indigo: "border-indigo-200/70 bg-indigo-50/60 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300",
    emerald: "border-emerald-200/70 bg-emerald-50/60 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber: "border-amber-200/70 bg-amber-50/60 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    rose: "border-rose-200/70 bg-rose-50/60 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  } as const;

  return (
    <div className={`rounded-xl border p-3 shadow-xs ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="m-0 text-[10px] font-extrabold uppercase tracking-wide opacity-80">{label}</p>
        <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
      </div>
      <p className="m-0 mt-1 text-2xl font-extrabold tabular-nums leading-none text-foreground">{value}</p>
      <p className="m-0 mt-1.5 text-[10px] font-medium text-muted-foreground">{hint}</p>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  hint,
  icon: Icon,
  action,
  pressed,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: typeof Users2;
  action?: () => void;
  pressed?: boolean;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="m-0 mt-1 text-lg font-extrabold tabular-nums leading-none text-foreground">{value}</p>
      {hint && <p className="m-0 mt-1 text-[10px] font-medium text-muted-foreground">{hint}</p>}
    </>
  );

  const className = `rounded-xl border border-border/70 bg-background p-2.5 text-left shadow-xs transition-all ${
    action ? "cursor-pointer hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" : ""
  } ${pressed ? "border-primary ring-2 ring-primary/15" : ""}`;

  return action ? (
    <button type="button" onClick={action} aria-pressed={pressed} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

export function SportsTeamFormationSection({ analytics, onSelectEvent }: SportsTeamFormationSectionProps) {
  const { rows, partner, totals } = analytics;
  const [onlyAttention, setOnlyAttention] = useState(false);

  const visibleRows = onlyAttention
    ? rows.filter((row) => row.status === "SETUP" || (row.gap ?? 0) > 0 || row.declinedPartners > 0)
    : rows;

  const attentionRows = rows.filter((row) => row.status === "SETUP" || (row.gap ?? 0) > 0 || row.declinedPartners > 0);

  const targetLabel = totals.eventsWithTarget
    ? `${totals.eventsWithTarget}/${totals.events} events`
    : "No targets set";

  return (
    <section id="team-formation" className="scroll-mt-4 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <header className="flex flex-col gap-3 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20">
            <Users2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="m-0 text-sm font-extrabold text-foreground">Team formation &amp; partner requirements</h3>
            <p className="m-0 mt-0.5 text-xs text-muted-foreground">
              Squad targets, registration gaps and open partner requests for the selected filters.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            {totals.events} team events
          </span>
          {totals.individualEvents > 0 && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
              {totals.individualEvents} individual events excluded
            </span>
          )}
        </div>
      </header>

      {/* Partner matching widget */}
      <div className="grid grid-cols-2 gap-2.5 p-4 pb-0 lg:grid-cols-4">
        <PartnerTile
          label="Open partner requests"
          value={partner.openRequests}
          hint="Awaiting an answer or in the open pool"
          icon={Handshake}
          tone="indigo"
        />
        <PartnerTile label="Matched" value={partner.matched} hint="Partner confirmed by both players" icon={UserCheck} tone="emerald" />
        <PartnerTile
          label="Awaiting confirmation"
          value={partner.awaitingConfirmation}
          hint="Partner invite or pool request not answered yet"
          icon={Clock}
          tone="amber"
        />
        <PartnerTile label="Unmatched" value={partner.unmatched} hint="Looking for a partner right now" icon={UserX} tone="rose" />
      </div>

      {/* Formation summary */}
      <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4">
        <SummaryTile label="Teams formed" value={totals.teamsFormed} hint="Confirmed players grouped into squads" icon={Layers} />
        <SummaryTile label="Required teams" value={totals.eventsWithTarget ? totals.requiredTeams : "—"} hint={targetLabel} icon={Target} />
        <SummaryTile
          label="Incomplete squads"
          value={totals.incompleteTeams}
          hint="Events with a partially filled squad"
          icon={AlertTriangle}
        />
        <SummaryTile
          label="Need admin action"
          value={totals.needsIntervention}
          hint="Missing target, shortfall or declined partner"
          icon={ClipboardList}
          action={() => setOnlyAttention((current) => !current)}
          pressed={onlyAttention}
        />
        <SummaryTile label="Looking for partners" value={totals.playersLookingForPartner} hint="Players in the open pool" icon={UserPlus} />
        <SummaryTile
          label="Available to join"
          value={totals.playersAvailableToJoin}
          hint="Open pool plus declined requests"
          icon={UserCheck}
        />
        <SummaryTile
          label="Insufficient entries"
          value={totals.insufficientRegistrations}
          hint="Events below the configured target"
          icon={UserX}
        />
        <SummaryTile
          label="Ready for scheduling"
          value={totals.readyForScheduling}
          hint="Events that met their target"
          icon={CalendarCheck2}
        />
      </div>

      {/* Event table */}
      <div className="border-t border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="m-0 text-xs font-extrabold text-foreground">Event targets</h4>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
              {visibleRows.length} of {rows.length} shown
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOnlyAttention((current) => !current)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              onlyAttention
                ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            aria-pressed={onlyAttention}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> {onlyAttention ? "Showing attention only" : "Show attention only"}
          </button>
        </div>

        {visibleRows.length ? (
          <div className="max-h-[26rem] overflow-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="sticky top-0 z-[1] bg-muted/80 text-[10px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Event</th>
                  <th className="px-3 py-2.5 font-bold">Squad</th>
                  <th className="px-3 py-2.5 font-bold">Current</th>
                  <th className="px-3 py-2.5 font-bold">Target</th>
                  <th className="px-3 py-2.5 font-bold">Gap</th>
                  <th className="px-4 py-2.5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {visibleRows.map((row) => {
                  const partnerFlow = row.matchedPartners + row.awaitingConfirmation + row.openPoolPlayers + row.declinedPartners;
                  return (
                    <tr key={row.eventId} className="align-top hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectEvent?.(row.eventId)}
                          disabled={!onSelectEvent}
                          className={`m-0 max-w-[22rem] truncate text-left text-xs font-bold text-foreground ${
                            onSelectEvent ? "hover:text-primary hover:underline" : "cursor-default"
                          }`}
                          title={onSelectEvent ? `Filter dashboard to ${row.event}` : row.event}
                        >
                          {row.event}
                        </button>
                        <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">
                          {[row.sport, row.gender, row.formatLabel].filter((value) => value && value !== "—").join(" · ")}
                        </p>
                        {row.teamSize === 2 && partnerFlow > 0 && (
                          <p className="m-0 mt-1 flex flex-wrap gap-x-2 text-[10px] font-semibold">
                            {row.matchedPartners > 0 && <span className="text-emerald-700 dark:text-emerald-300">{row.matchedPartners} matched</span>}
                            {row.awaitingConfirmation > 0 && <span className="text-amber-700 dark:text-amber-300">{row.awaitingConfirmation} awaiting</span>}
                            {row.openPoolPlayers > 0 && <span className="text-indigo-700 dark:text-indigo-300">{row.openPoolPlayers} open pool</span>}
                            {row.declinedPartners > 0 && <span className="text-rose-700 dark:text-rose-300">{row.declinedPartners} declined</span>}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-foreground">
                        {row.teamSize} per team
                        <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">
                          {row.confirmedPlayers} confirmed{row.pendingPlayers ? ` · ${row.pendingPlayers} pending` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-extrabold tabular-nums text-foreground">{row.teamsFormed}</span>
                        <span className="text-muted-foreground"> teams</span>
                        {row.incompleteTeams > 0 && (
                          <p className="m-0 mt-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">{row.incompleteTeams} incomplete</p>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {row.requiredTeams == null ? (
                          <span className="text-[11px] font-semibold text-muted-foreground">Not set</span>
                        ) : (
                          <>
                            <span className="font-extrabold tabular-nums text-foreground">{row.requiredTeams}</span>
                            <span className="text-muted-foreground"> teams</span>
                            <p className="m-0 mt-0.5 text-[10px] text-muted-foreground">
                              {row.targetSource === "CONFIGURED" ? "configured" : "from capacity"}
                            </p>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {row.gap == null ? (
                          <span className="text-[11px] font-semibold text-muted-foreground">—</span>
                        ) : row.gap === 0 ? (
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Met</span>
                        ) : (
                          <span className="text-[11px] font-extrabold text-rose-700 dark:text-rose-300">{row.gap} short</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold ${STATUS_STYLES[row.status]}`}>
                          {row.status === "READY" ? <CheckCircle2 className="h-3 w-3" /> : row.status === "SHORT" ? <AlertTriangle className="h-3 w-3" /> : <Target className="h-3 w-3" />}
                          {STATUS_LABELS[row.status]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="sticky bottom-0 bg-muted/90 text-[11px] font-bold text-foreground backdrop-blur">
                <tr>
                  <td className="px-4 py-2.5">Total ({totals.events} events)</td>
                  <td className="px-3 py-2.5" />
                  <td className="px-3 py-2.5 tabular-nums">{totals.teamsFormed} teams</td>
                  <td className="px-3 py-2.5 tabular-nums">{totals.eventsWithTarget ? `${totals.requiredTeams} teams` : "—"}</td>
                  <td className="px-3 py-2.5 tabular-nums text-rose-700 dark:text-rose-300">
                    {totals.insufficientRegistrations ? `${totals.insufficientRegistrations} short` : "0"}
                  </td>
                  <td className="px-4 py-2.5">{attentionRows.length} need attention</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users2 className="h-5 w-5" />
            </div>
            <p className="m-0 text-xs font-bold text-foreground">
              {rows.length ? "No team events need attention" : "No team events in this view"}
            </p>
            <p className="m-0 mt-1 text-[11px] text-muted-foreground">
              {rows.length
                ? "Every team event has met its target and has no open partner issues."
                : "Individual events are excluded. Choose a doubles or squad-sport event to see team formation."}
            </p>
          </div>
        )}
      </div>

      <p className="m-0 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-[10px] leading-relaxed text-muted-foreground sm:px-5">
        Target teams uses the event's configured <span className="font-semibold text-foreground">Target teams</span> value when the organiser set one;
        otherwise it is derived from event capacity ÷ squad size (2 for doubles, the event&apos;s minimum players for squad sports). Events with neither
        are marked <span className="font-semibold text-foreground">Set target</span> and count towards administrator intervention. Partner figures come
        from doubles registrations that carry a partner status, plus open-pool pairing requests that have not been answered yet.
      </p>
    </section>
  );
}
