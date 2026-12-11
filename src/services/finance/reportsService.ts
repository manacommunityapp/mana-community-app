import { apiClient } from "../common/apiClient";

export interface BudgetLine {
  category: string;
  budget: number;
  spent: number;
  left: number;
  percentUsed: number | null;
}

export interface BudgetReport {
  financialYear: string;
  from: string;
  to: string;
  budget: number;
  spent: number;
  left: number;
  lines: BudgetLine[];
}

export interface ScheduledReport {
  id: number;
  reportName: string;
  frequency: "WEEKLY" | "MONTHLY";
  recipient: string;
  email: string | null;
  nextSendOn: string;
  lastSentOn: string | null;
  problem: string | null;
}

export interface ReportSchedules {
  schedules: ScheduledReport[];
  reports: { key: string; name: string }[];
  people: { id: number; name: string; email: string }[];
}

export const reportsService = {
  budget: (year: string) => apiClient.get<BudgetReport>(`/finance/budget-variance?year=${encodeURIComponent(year)}`),

  schedules: () => apiClient.get<ReportSchedules>("/finance/report-schedules"),
  addSchedule: (input: { report: string; frequency: string; recipientId: number }) =>
    apiClient.post("/finance/report-schedules", input),
  sendNow: (id: number) => apiClient.post(`/finance/report-schedules/${id}/send`, {}),
  removeSchedule: (id: number) => apiClient.delete(`/finance/report-schedules/${id}`),
};

/** The Indian financial year (April to March) a date falls in, written like 2026-27. */
export function financialYear(date: Date): string {
  const start = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}
