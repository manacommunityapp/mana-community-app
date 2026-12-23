import { apiClient } from "../common/apiClient";

export type AnalyticsUnit = "COUNT" | "CURRENCY" | "PERCENT" | "HOURS" | "MINUTES" | "RATING";

export interface AnalyticsPageInfo {
  key: string;
  label: string;
  description: string;
}

export interface AnalyticsModuleInfo {
  key: string;
  label: string;
  group: string;
  description: string;
  scope: "COMMUNITY" | "PLATFORM" | "PERSONAL";
  pages: AnalyticsPageInfo[];
}

export interface AnalyticsKpi {
  key: string;
  label: string;
  /** null when there was nothing to measure. */
  value: number | null;
  unit: AnalyticsUnit;
  /** The preceding period; null when the figure has none. */
  previous: number | null;
  better: "UP" | "DOWN" | "NEITHER";
  link: string | null;
}

export interface AnalyticsAttention {
  key: string;
  label: string;
  count: number;
  severity: "INFO" | "WARNING" | "CRITICAL";
  link: string | null;
}

export interface AnalyticsChart {
  key: string;
  title: string;
  type: "LINE" | "BAR" | "DONUT" | "FUNNEL";
  unit: AnalyticsUnit;
  series: string[];
  points: { label: string; values: number[] }[];
}

export interface AnalyticsTable {
  key: string;
  title: string;
  columns: { key: string; label: string; unit: AnalyticsUnit | null }[];
  rows: Record<string, string | number | null>[];
}

export interface AnalyticsReport {
  module: string;
  page: string;
  from: string;
  to: string;
  generatedAt: string;
  kpis: AnalyticsKpi[];
  attention: AnalyticsAttention[];
  charts: AnalyticsChart[];
  tables: AnalyticsTable[];
  notes: string[];
}

export const analyticsHubService = {
  modules: () => apiClient.get<AnalyticsModuleInfo[]>("/api/analytics/hub"),

  report: (module: string, page: string, from: string, to: string) =>
    apiClient.get<AnalyticsReport>(
      `/api/analytics/hub/${encodeURIComponent(module)}/${encodeURIComponent(page)}`,
      { params: { from, to } },
    ),
};
