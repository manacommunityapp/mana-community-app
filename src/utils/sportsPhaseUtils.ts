export type OperationalPhase =
  | "NOT_STARTED"
  | "REGISTRATION_OPEN"
  | "NEEDS_AUCTION"
  | "NEEDS_SCHEDULE"
  | "SCHEDULE_DRAFT"
  | "SCHEDULED"
  | "RUNNING"
  | "COMPLETED"
  | "CANCELLED";

export interface ScheduleSummaryData {
  scheduleConfigured?: boolean;
  configId?: number | null;
  configStatus?: string | null;
  totalMatches?: number;
  draftMatches?: number;
  scheduledMatches?: number;
  liveMatches?: number;
  completedMatches?: number;
  nextMatchAt?: string | null;
}

export interface PhaseMeta {
  phase: OperationalPhase;
  label: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
  urgencyOrder: number;
}

const PHASE_META_MAP: Record<OperationalPhase, PhaseMeta> = {
  NEEDS_SCHEDULE: {
    phase: "NEEDS_SCHEDULE",
    label: "Needs Schedule",
    shortLabel: "To Schedule",
    badgeClass: "bg-amber-50 text-amber-800 border border-amber-300",
    dotClass: "bg-amber-500",
    urgencyOrder: 1,
  },
  NEEDS_AUCTION: {
    phase: "NEEDS_AUCTION",
    label: "Auction Pending",
    shortLabel: "Auction",
    badgeClass: "bg-purple-50 text-purple-800 border border-purple-200",
    dotClass: "bg-purple-500",
    urgencyOrder: 2,
  },
  SCHEDULE_DRAFT: {
    phase: "SCHEDULE_DRAFT",
    label: "Fixtures Draft",
    shortLabel: "Draft Sched",
    badgeClass: "bg-indigo-50 text-indigo-700 border border-indigo-200",
    dotClass: "bg-indigo-500",
    urgencyOrder: 3,
  },
  SCHEDULED: {
    phase: "SCHEDULED",
    label: "Scheduled (Ready)",
    shortLabel: "Scheduled",
    badgeClass: "bg-cyan-50 text-cyan-800 border border-cyan-300",
    dotClass: "bg-cyan-500",
    urgencyOrder: 4,
  },
  RUNNING: {
    phase: "RUNNING",
    label: "Running (Live)",
    shortLabel: "Running",
    badgeClass: "bg-emerald-50 text-emerald-800 border border-emerald-300",
    dotClass: "bg-emerald-500 animate-pulse",
    urgencyOrder: 5,
  },
  REGISTRATION_OPEN: {
    phase: "REGISTRATION_OPEN",
    label: "Registration Open",
    shortLabel: "Reg Open",
    badgeClass: "bg-blue-50 text-blue-700 border border-blue-200",
    dotClass: "bg-blue-500",
    urgencyOrder: 6,
  },
  NOT_STARTED: {
    phase: "NOT_STARTED",
    label: "Not Started (Draft)",
    shortLabel: "Not Started",
    badgeClass: "bg-slate-100 text-slate-700 border border-slate-300",
    dotClass: "bg-slate-400",
    urgencyOrder: 7,
  },
  COMPLETED: {
    phase: "COMPLETED",
    label: "Completed",
    shortLabel: "Completed",
    badgeClass: "bg-violet-50 text-violet-700 border border-violet-200",
    dotClass: "bg-violet-500",
    urgencyOrder: 8,
  },
  CANCELLED: {
    phase: "CANCELLED",
    label: "Cancelled",
    shortLabel: "Cancelled",
    badgeClass: "bg-rose-50 text-rose-700 border border-rose-200",
    dotClass: "bg-rose-500",
    urgencyOrder: 9,
  },
};

export function getPhaseMeta(phase: OperationalPhase | string | undefined): PhaseMeta {
  const key = (phase || "NOT_STARTED").toUpperCase() as OperationalPhase;
  return PHASE_META_MAP[key] || PHASE_META_MAP.NOT_STARTED;
}

export function getEventOperationalPhase(ev: any): OperationalPhase {
  if (!ev) return "NOT_STARTED";
  const serverPhase = ev.operationalPhase;
  if (serverPhase && serverPhase in PHASE_META_MAP) {
    return serverPhase as OperationalPhase;
  }

  const st = String(ev.status || ev.registrationStatus || "DRAFT").trim().toUpperCase();
  if (st === "CANCELLED") return "CANCELLED";
  if (st === "COMPLETED") return "COMPLETED";

  const s: ScheduleSummaryData | undefined = ev.scheduleSummary;
  const total = Number(s?.totalMatches ?? ev.totalMatches ?? 0);
  const live = Number(s?.liveMatches ?? ev.liveMatches ?? 0);
  const completed = Number(s?.completedMatches ?? ev.completedMatches ?? 0);
  const scheduled = Number(s?.scheduledMatches ?? ev.scheduledMatches ?? 0);
  const draft = Number(s?.draftMatches ?? ev.draftMatches ?? 0);

  if (total > 0) {
    if (completed >= total && live === 0 && scheduled === 0 && draft === 0) return "COMPLETED";
    if (live > 0 || (completed > 0 && (scheduled > 0 || draft > 0))) return "RUNNING";
    if (st === "LIVE") return "RUNNING";
    if (scheduled > 0) return "SCHEDULED";
    if (draft > 0) return "SCHEDULE_DRAFT";
  }

  if (st === "LIVE") return "NEEDS_SCHEDULE";
  if (st === "REGISTRATION_OPEN") return "REGISTRATION_OPEN";
  if (st === "REGISTRATION_CLOSED") {
    if (ev.auctionEnabled && String(ev.auctionStatus || "").toUpperCase() !== "COMPLETED") {
      return "NEEDS_AUCTION";
    }
    return "NEEDS_SCHEDULE";
  }
  return "NOT_STARTED";
}

export interface PhaseCounts {
  total: number;
  notStarted: number;
  regOpen: number;
  needsAuction: number;
  needsSchedule: number;
  scheduleDraft: number;
  scheduled: number;
  running: number;
  completed: number;
  cancelled: number;
  needsAction: number;
}

export function summarizeEventPhases(events: any[]): PhaseCounts {
  const counts: PhaseCounts = {
    total: 0,
    notStarted: 0,
    regOpen: 0,
    needsAuction: 0,
    needsSchedule: 0,
    scheduleDraft: 0,
    scheduled: 0,
    running: 0,
    completed: 0,
    cancelled: 0,
    needsAction: 0,
  };
  if (!Array.isArray(events)) return counts;

  for (const ev of events) {
    if (!ev) continue;
    counts.total += 1;
    const phase = getEventOperationalPhase(ev);
    switch (phase) {
      case "NOT_STARTED":
        counts.notStarted += 1;
        break;
      case "REGISTRATION_OPEN":
        counts.regOpen += 1;
        break;
      case "NEEDS_AUCTION":
        counts.needsAuction += 1;
        break;
      case "NEEDS_SCHEDULE":
        counts.needsSchedule += 1;
        break;
      case "SCHEDULE_DRAFT":
        counts.scheduleDraft += 1;
        break;
      case "SCHEDULED":
        counts.scheduled += 1;
        break;
      case "RUNNING":
        counts.running += 1;
        break;
      case "COMPLETED":
        counts.completed += 1;
        break;
      case "CANCELLED":
        counts.cancelled += 1;
        break;
    }
  }
  counts.needsAction = counts.notStarted + counts.needsAuction + counts.needsSchedule + counts.scheduleDraft;
  return counts;
}

export function getEventScheduleProgressText(ev: any): string {
  const phase = getEventOperationalPhase(ev);
  const s: ScheduleSummaryData | undefined = ev?.scheduleSummary;
  const total = Number(s?.totalMatches ?? ev?.totalMatches ?? 0);
  const draft = Number(s?.draftMatches ?? ev?.draftMatches ?? 0);
  const scheduled = Number(s?.scheduledMatches ?? ev?.scheduledMatches ?? 0);
  const live = Number(s?.liveMatches ?? ev?.liveMatches ?? 0);
  const completed = Number(s?.completedMatches ?? ev?.completedMatches ?? 0);
  const regCount = Number(ev?.registeredCount ?? 0);

  if (total > 0) {
    if (phase === "COMPLETED") {
      return `${completed}/${total} matches completed`;
    }
    if (phase === "RUNNING") {
      const parts = [`${completed}/${total} done`];
      if (live > 0) parts.push(`${live} live`);
      if (scheduled > 0) parts.push(`${scheduled} remaining`);
      return parts.join(" • ");
    }
    if (phase === "SCHEDULED") {
      const nextStr = s?.nextMatchAt ? ` • Next: ${new Date(s.nextMatchAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}` : "";
      return `${scheduled} match${scheduled !== 1 ? "es" : ""} scheduled${nextStr}`;
    }
    if (phase === "SCHEDULE_DRAFT") {
      return `${draft} draft fixture${draft !== 1 ? "s" : ""} (unpublished)`;
    }
  }

  if (phase === "NOT_STARTED") {
    return "Draft — registration not opened yet";
  }
  if (phase === "REGISTRATION_OPEN") {
    return `${regCount} registered • Accepting entries`;
  }
  if (phase === "NEEDS_AUCTION") {
    return `${regCount} registered • Auction needed before schedule`;
  }
  if (phase === "NEEDS_SCHEDULE") {
    return `${regCount} registered • Ready to generate schedule`;
  }
  return phase === "COMPLETED" ? "Event closed & completed" : "No matches configured";
}
