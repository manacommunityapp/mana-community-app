import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Car, CheckCircle2, Clock, MapPin, Wrench, Star, ChevronDown, ChevronUp, Hash, Inbox, RotateCcw, UserX,
} from "lucide-react";
import {
  vehicleCareService, type VehicleCareBookingResponse, type VendorJobFilter,
} from "../../../services/vehicleCareService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import {
  NEXT_STEP, PROGRESS, STATUS_LABEL, canGiveBack, canMarkNoShow, completedValue, formatSlot, rupees,
} from "./vendorJobs";

type Tab = "NEW" | "MINE" | "HISTORY";
const TABS: { key: Tab; label: string; filter: VendorJobFilter }[] = [
  { key: "NEW", label: "New jobs", filter: "open" },
  { key: "MINE", label: "My jobs", filter: "active" },
  { key: "HISTORY", label: "History", filter: "history" },
];

const CHECKLIST_ITEMS = [
  "Vehicle verified with resident",
  "Service completed as booked",
  "Vehicle surfaces dried and inspected",
  "Area cleaned up after service",
  "Resident shown the finished vehicle",
];

const message = (e: unknown, fallback: string) => (e instanceof Error && e.message) || fallback;

function JobCard({
  job, tab, busy, onAccept, onStatus,
}: {
  job: VehicleCareBookingResponse;
  tab: Tab;
  busy: boolean;
  onAccept: (id: number) => void;
  onStatus: (id: number, status: string, confirmText?: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [checklist, setChecklist] = useState<boolean[]>(() => CHECKLIST_ITEMS.map(() => false));
  const cfg = STATUS_LABEL[job.status] ?? { label: job.status, color: "#6b7280" };
  const next = tab === "MINE" ? NEXT_STEP[job.status] : undefined;
  const stepIndex = PROGRESS.indexOf(job.status);
  const allChecked = checklist.every(Boolean);
  const needsChecklist = job.status === "IN_PROGRESS";
  const vehicle = [job.vehicleDisplay || job.vehicleNickname, job.vehiclePlate].filter(Boolean).join(" · ") || "Vehicle not given";
  const location = job.locationNotes || job.location;

  return (
    <article style={{ background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb", marginBottom: 12, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.color }} />
            <span style={{ fontSize: 12, color: cfg.color, fontWeight: 600 }}>{cfg.label}</span>
            <span style={{ fontSize: 12, color: "#9ca3af" }}>#{job.bookingNumber || job.id}</span>
            {job.planId != null && (
              <span style={{ fontSize: 11, background: "#ecfdf5", color: "#047857", borderRadius: 999, padding: "1px 8px" }}>Plan wash</span>
            )}
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>{job.serviceName || "Vehicle care"}</div>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#111827" }}>{rupees(job.totalAmount)}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 6, marginBottom: 12 }}>
        <InfoRow icon={<Clock size={13} />} text={formatSlot(job)} />
        <InfoRow icon={<Car size={13} />} text={vehicle} />
        {location && <InfoRow icon={<MapPin size={13} />} text={location} />}
        {job.addonNames && job.addonNames.length > 0 && <InfoRow icon={<Wrench size={13} />} text={`Add-ons: ${job.addonNames.join(", ")}`} />}
      </div>

      {tab === "MINE" && stepIndex >= 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 12 }} aria-label={`Progress: ${cfg.label}`}>
          {PROGRESS.map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center" }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: i < stepIndex ? "#10b981" : i === stepIndex ? cfg.color : "#d1d5db" }} />
              {i < PROGRESS.length - 1 && <div style={{ width: 16, height: 2, background: i < stepIndex ? "#10b981" : "#e5e7eb" }} />}
            </div>
          ))}
        </div>
      )}

      {tab === "MINE" && needsChecklist && (
        <div style={{ marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", background: "none", border: "none", padding: "6px 0", cursor: "pointer" }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>
              Completion checklist ({checklist.filter(Boolean).length}/{CHECKLIST_ITEMS.length})
            </span>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {expanded && CHECKLIST_ITEMS.map((item, i) => (
            <label key={item} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "4px 0" }}>
              <input
                type="checkbox"
                checked={checklist[i]}
                onChange={() => setChecklist((c) => c.map((v, j) => (j === i ? !v : v)))}
                style={{ width: 18, height: 18 }}
              />
              <span style={{ fontSize: 13, color: checklist[i] ? "#059669" : "#374151" }}>{item}</span>
            </label>
          ))}
        </div>
      )}

      {job.status === "COMPLETED" && job.rating != null && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 6 }}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} size={14} style={{ color: s <= job.rating! ? "#f59e0b" : "#d1d5db", fill: s <= job.rating! ? "#f59e0b" : "#d1d5db" }} />
          ))}
          <span style={{ fontSize: 12, color: "#6b7280", marginLeft: 4 }}>Resident's rating</span>
        </div>
      )}
      {job.reviewText && <p style={{ fontSize: 13, color: "#4b5563", margin: "0 0 6px" }}>“{job.reviewText}”</p>}

      {tab === "NEW" && (
        <PrimaryButton color="#2563eb" disabled={busy} onClick={() => onAccept(job.id)}>
          {busy ? "Taking…" : "Accept job"}
        </PrimaryButton>
      )}

      {next && (
        <PrimaryButton
          color={cfg.color}
          disabled={busy || (needsChecklist && !allChecked)}
          onClick={() => onStatus(job.id, next.status, needsChecklist ? "Mark this job as completed?" : undefined)}
        >
          {next.label}{needsChecklist && !allChecked ? ` (${checklist.filter(Boolean).length}/${CHECKLIST_ITEMS.length} checked)` : ""}
        </PrimaryButton>
      )}

      {tab === "MINE" && (canGiveBack(job.status) || canMarkNoShow(job.status)) && (
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          {canGiveBack(job.status) && (
            <SecondaryButton
              disabled={busy}
              onClick={() => onStatus(job.id, "CONFIRMED", "Give this job back? Another technician can then take it.")}
            >
              <RotateCcw size={14} /> Give back
            </SecondaryButton>
          )}
          {canMarkNoShow(job.status) && (
            <SecondaryButton
              disabled={busy}
              onClick={() => onStatus(job.id, "NO_SHOW", "Resident not there? This marks the booking as a no-show.")}
            >
              <UserX size={14} /> Resident not there
            </SecondaryButton>
          )}
        </div>
      )}
    </article>
  );
}

function PrimaryButton({ color, disabled, onClick, children }: { color: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        width: "100%", minHeight: 44, borderRadius: 8, border: "none", cursor: disabled ? "not-allowed" : "pointer",
        background: disabled ? "#e5e7eb" : color, color: disabled ? "#6b7280" : "#fff", fontWeight: 600, fontSize: 14,
      }}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        flex: 1, minHeight: 44, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
        borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", color: "#374151", fontSize: 13,
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}

function InfoRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
      <span style={{ color: "#9ca3af", flexShrink: 0 }}>{icon}</span>
      <span style={{ fontSize: 13, color: "#4b5563", overflowWrap: "anywhere" }}>{text}</span>
    </div>
  );
}

/**
 * Washcaro technician portal. New jobs are paid bookings nobody has taken in the societies the
 * technician serves; accepting one claims it atomically. Taken jobs move forward one step at a time.
 */
export function VehicleCareVendorPortal() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("NEW");
  const filter = TABS.find((t) => t.key === tab)!.filter;

  const openQuery = useQuery({ queryKey: ["vc-vendor-jobs", "open"], queryFn: () => vehicleCareService.getVendorJobs("open") });
  const mineQuery = useQuery({ queryKey: ["vc-vendor-jobs", "active"], queryFn: () => vehicleCareService.getVendorJobs("active") });
  const historyQuery = useQuery({
    queryKey: ["vc-vendor-jobs", "history"],
    queryFn: () => vehicleCareService.getVendorJobs("history"),
    enabled: tab === "HISTORY",
  });
  const current = tab === "NEW" ? openQuery : tab === "MINE" ? mineQuery : historyQuery;
  const jobs = current.data ?? [];

  const refresh = () => qc.invalidateQueries({ queryKey: ["vc-vendor-jobs"] });

  const accept = useMutation({
    mutationFn: (id: number) => vehicleCareService.acceptJob(id),
    onSuccess: () => { showSuccess("Job accepted. It's in My jobs."); refresh(); setTab("MINE"); },
    onError: (e) => { showError(message(e, "Someone else may have taken this job.")); refresh(); },
  });

  const status = useMutation({
    mutationFn: ({ id, to }: { id: number; to: string }) => vehicleCareService.updateJobStatus(id, to),
    onSuccess: (_job, { to }) => {
      if (to === "CONFIRMED") showSuccess("Job given back to the open queue.");
      else if (to === "COMPLETED") showSuccess("Job completed.");
      refresh();
    },
    onError: (e) => { showError(message(e, "Could not update the job. Please try again.")); refresh(); },
  });

  const onStatus = (id: number, to: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    status.mutate({ id, to });
  };

  const busy = accept.isPending || status.isPending;
  const emptyText = tab === "NEW" ? "No new jobs in the societies you serve" : tab === "MINE" ? "No jobs taken yet" : "Nothing finished yet";

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "20px 16px", background: "#f8fafc", minHeight: "100vh" }}>
      <header style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)", borderRadius: 16, padding: 20, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(2,132,199,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Wrench size={22} style={{ color: "#38bdf8" }} />
          </div>
          <div>
            <h1 style={{ fontWeight: 700, fontSize: 17, color: "#fff", margin: 0 }}>Technician portal</h1>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>Vehicle care · Washcaro</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <StatChip label="New jobs" value={openQuery.data ? String(openQuery.data.length) : "—"} />
          <StatChip label="My jobs" value={mineQuery.data ? String(mineQuery.data.length) : "—"} />
          <StatChip label="Completed value" value={historyQuery.data ? rupees(completedValue(historyQuery.data)) : "—"} />
        </div>
      </header>

      <div role="tablist" style={{ display: "flex", background: "#fff", borderRadius: 10, padding: 4, marginBottom: 16, border: "1px solid #e5e7eb" }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1, minHeight: 40, border: "none", borderRadius: 7, cursor: "pointer",
              background: tab === t.key ? "#0284c7" : "transparent", color: tab === t.key ? "#fff" : "#4b5563",
              fontWeight: tab === t.key ? 600 : 400, fontSize: 13,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {current.isLoading ? (
        <p style={{ textAlign: "center", color: "#6b7280", padding: "32px 0" }}>Loading jobs…</p>
      ) : current.isError ? (
        <div style={{ textAlign: "center", padding: "32px 0" }}>
          <p style={{ color: "#b91c1c", marginBottom: 12 }}>{message(current.error, "Could not load jobs.")}</p>
          <button type="button" onClick={() => current.refetch()} style={{ minHeight: 40, padding: "0 16px", borderRadius: 8, border: "1px solid #d1d5db", background: "#fff", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={tab === "NEW" ? <Inbox size={32} style={{ color: "#0284c7" }} /> : tab === "MINE" ? <CheckCircle2 size={32} style={{ color: "#10b981" }} /> : <Hash size={32} style={{ color: "#6b7280" }} />}
          text={emptyText}
        />
      ) : (
        jobs.map((j) => (
          <JobCard key={`${filter}-${j.id}`} job={j} tab={tab} busy={busy} onAccept={(id) => accept.mutate(id)} onStatus={onStatus} />
        ))
      )}
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: "1 1 120px", background: "rgba(255,255,255,0.08)", borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 2 }}>{label}</div>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{ textAlign: "center", padding: "48px 0", color: "#6b7280" }}>
      <div style={{ marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 15 }}>{text}</div>
    </div>
  );
}
