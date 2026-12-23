import type { VehicleCareBookingResponse } from "../../../services/vehicleCareService";

/** The forward steps a technician takes on a job they have accepted (mirrors the server's rules). */
export const NEXT_STEP: Record<string, { label: string; status: string }> = {
  ASSIGNED: { label: "Start route", status: "EN_ROUTE" },
  EN_ROUTE: { label: "Mark arrived", status: "ARRIVED" },
  ARRIVED: { label: "Start service", status: "IN_PROGRESS" },
  IN_PROGRESS: { label: "Complete job", status: "COMPLETED" },
};

export const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  CONFIRMED: { label: "Paid, open", color: "#2563eb" },
  ASSIGNED: { label: "Accepted", color: "#7c3aed" },
  EN_ROUTE: { label: "En route", color: "#0284c7" },
  ARRIVED: { label: "Arrived", color: "#0891b2" },
  IN_PROGRESS: { label: "In progress", color: "#4f46e5" },
  COMPLETED: { label: "Completed", color: "#059669" },
  CANCELLED: { label: "Cancelled", color: "#dc2626" },
  NO_SHOW: { label: "No-show", color: "#6b7280" },
};

export const PROGRESS = ["ASSIGNED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED"];

/** A job can be given back to the open queue until the technician has arrived. */
export function canGiveBack(status: string): boolean {
  return status === "ASSIGNED" || status === "EN_ROUTE";
}

/** The resident can be marked absent only once the technician has arrived. */
export function canMarkNoShow(status: string): boolean {
  return status === "ARRIVED";
}

function hhmm(t?: string | null): string {
  return t ? t.slice(0, 5) : "";
}

/** "Wed 23 Dec, 09:00–09:45" from the booking's date and slot times; blank parts are left out. */
export function formatSlot(job: Pick<VehicleCareBookingResponse, "scheduledDate" | "scheduledStart" | "scheduledEnd" | "date" | "startTime" | "endTime">): string {
  const dateStr = job.scheduledDate || job.date;
  let day = "";
  if (dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    if (y && m && d) {
      day = new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    }
  }
  const start = hhmm(job.scheduledStart || job.startTime);
  const end = hhmm(job.scheduledEnd || job.endTime);
  const time = start && end ? `${start}–${end}` : start;
  return [day, time].filter(Boolean).join(", ") || "Time not set";
}

/** Value of completed jobs, counting plan washes at their booked amount. */
export function completedValue(jobs: Pick<VehicleCareBookingResponse, "status" | "totalAmount">[]): number {
  return jobs.filter((j) => j.status === "COMPLETED").reduce((sum, j) => sum + (Number(j.totalAmount) || 0), 0);
}

export function rupees(n: number | null | undefined): string {
  return `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
}
