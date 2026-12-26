import { useCallback, useEffect, useState } from "react";
import type { AnalyticsModuleSummary, AnalyticsReportData } from "./AnalyticsHubView";
import { AnalyticsHubIndexView, AnalyticsReportPageView } from "./AnalyticsHubView";
import { isoLocalDate, lastAnalyticsDays } from "../lib/analyticsFormat";

export interface PortalAnalyticsHubClient {
  getModules(): Promise<AnalyticsModuleSummary[]>;
  getReport(moduleKey: string, pageKey: string, period: { from: string; to: string }): Promise<AnalyticsReportData>;
}

export interface PortalAnalyticsHubViewProps {
  client: PortalAnalyticsHubClient;
  pathname: string;
  onNavigate(href: string): void;
  title?: string;
  description?: string;
  emptyMessage?: string;
  /** Optional filter to prioritize or restrict which modules appear in this portal. */
  filterModules?(modules: AnalyticsModuleSummary[]): AnalyticsModuleSummary[];
  resolveLink?(href: string | null): string | null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseLocation(pathname: string, search: string) {
  const parts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  const params = new URLSearchParams(search);
  const defaults = lastAnalyticsDays(30);
  const rawFrom = params.get("from") ?? "";
  const rawTo = params.get("to") ?? "";
  return {
    moduleKey: parts[0] === "analytics" && parts[1] ? decodeURIComponent(parts[1]) : undefined,
    pageKey: parts[0] === "analytics" && parts[2] ? decodeURIComponent(parts[2]) : undefined,
    from: ISO_DATE.test(rawFrom) ? rawFrom : defaults.from,
    to: ISO_DATE.test(rawTo) ? rawTo : defaults.to,
  };
}

export function PortalAnalyticsHubView({
  client,
  pathname,
  onNavigate,
  title = "Analytics",
  description = "Live metrics, trends, and drill-down reports for your workspace",
  emptyMessage = "No analytics modules are enabled for your role yet.",
  filterModules,
  resolveLink,
}: PortalAnalyticsHubViewProps) {
  const [search, setSearch] = useState(() => (typeof window !== "undefined" ? window.location.search : ""));
  const { moduleKey, pageKey, from, to } = parseLocation(pathname, search);

  const [modules, setModules] = useState<AnalyticsModuleSummary[] | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [modulesError, setModulesError] = useState("");

  const [report, setReport] = useState<AnalyticsReportData | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    const onPop = () => setSearch(window.location.search);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const pushAnalytics = useCallback((path: string, nextFrom = from, nextTo = to, replace = false) => {
    const query = `?from=${encodeURIComponent(nextFrom)}&to=${encodeURIComponent(nextTo)}`;
    if (replace) window.history.replaceState(null, "", `${path}${query}`);
    else window.history.pushState(null, "", `${path}${query}`);
    setSearch(query);
    onNavigate(path);
  }, [from, to, onNavigate]);

  const loadModules = useCallback(async () => {
    setModulesLoading(true);
    setModulesError("");
    try {
      const list = await client.getModules();
      setModules(filterModules ? filterModules(list) : list);
    } catch (cause) {
      setModulesError(cause instanceof Error ? cause.message : "Analytics modules could not be loaded.");
    } finally {
      setModulesLoading(false);
    }
  }, [client, filterModules]);

  useEffect(() => { void loadModules(); }, [loadModules]);

  const activeModule = moduleKey ? modules?.find((c) => c.key === moduleKey) : undefined;
  const activePage = pageKey ? activeModule?.pages.find((p) => p.key === pageKey) : undefined;

  useEffect(() => {
    if (activeModule && !activePage && activeModule.pages.length > 0) {
      pushAnalytics(`/analytics/${encodeURIComponent(activeModule.key)}/${encodeURIComponent(activeModule.pages[0].key)}`, from, to, true);
    }
  }, [activeModule, activePage, from, to, pushAnalytics]);

  const loadReport = useCallback(async () => {
    if (!activeModule || !activePage || from > to) return;
    setReportLoading(true);
    setReportError("");
    try {
      setReport(await client.getReport(activeModule.key, activePage.key, { from, to }));
    } catch (cause) {
      setReportError(cause instanceof Error ? cause.message : "Report figures could not be loaded.");
    } finally {
      setReportLoading(false);
    }
  }, [client, activeModule, activePage, from, to]);

  useEffect(() => { void loadReport(); }, [loadReport]);

  if (!moduleKey) {
    return (
      <AnalyticsHubIndexView
        title={title}
        description={description}
        modules={modules}
        loading={modulesLoading}
        error={modulesError}
        emptyMessage={emptyMessage}
        onRetry={() => void loadModules()}
        onOpenModule={(key) => pushAnalytics(`/analytics/${encodeURIComponent(key)}`)}
      />
    );
  }

  if (modulesLoading || modulesError || !activeModule || !activePage) {
    return (
      <AnalyticsHubIndexView
        title={title}
        modules={modulesLoading || modulesError ? null : []}
        loading={modulesLoading}
        error={modulesError}
        emptyMessage={emptyMessage}
        onRetry={() => void loadModules()}
        onOpenModule={(key) => pushAnalytics(`/analytics/${encodeURIComponent(key)}`)}
      />
    );
  }

  return (
    <AnalyticsReportPageView
      module={activeModule}
      page={activePage}
      from={from}
      to={to}
      maxDate={isoLocalDate(new Date())}
      report={report}
      loading={reportLoading && !report}
      fetching={reportLoading}
      error={reportError}
      onBack={() => pushAnalytics("/analytics")}
      onSelectPage={(nextPage) => pushAnalytics(`/analytics/${encodeURIComponent(activeModule.key)}/${encodeURIComponent(nextPage)}`)}
      onChangePeriod={(next) => pushAnalytics(pathname, next.from, next.to, true)}
      onRefresh={() => void loadReport()}
      resolveLink={resolveLink ?? (() => null)}
      onNavigateLink={(href) => onNavigate(href)}
    />
  );
}
