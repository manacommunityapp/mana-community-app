import { useQuery } from "@tanstack/react-query";
import { BarChart3, Loader2 } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../../../contexts/AuthContext";
import { analyticsHubService, type AnalyticsModuleInfo } from "../../../services/analytics/analyticsHubService";

export function useAnalyticsModules() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["analytics-hub", user?.userId, user?.communityId],
    queryFn: analyticsHubService.modules,
    staleTime: 5 * 60_000,
  });
}

/** Lists the analytics the signed-in person may open. The server decides which those are. */
export default function AnalyticsHub() {
  const { data, isPending, isError, refetch } = useAnalyticsModules();

  const groups = new Map<string, AnalyticsModuleInfo[]>();
  for (const module of data ?? []) groups.set(module.group, [...(groups.get(module.group) ?? []), module]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 text-left">
      <div>
        <h1 className="text-xl font-bold">Analytics</h1>
        <p className="text-sm text-muted-foreground">Figures for each part of your community</p>
      </div>
      {isPending && (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      )}
      {isError && (
        <div className="bg-card rounded-xl border border-border p-4 space-y-2" role="alert">
          <p className="text-sm">The list of analytics could not be loaded.</p>
          <button type="button" onClick={() => refetch()} className="text-sm font-medium text-primary">Try again</button>
        </div>
      )}
      {data?.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">There are no analytics for your role in this community.</p>
      )}
      {[...groups].map(([group, modules]) => (
        <section key={group} className="space-y-2">
          <h2 className="text-sm font-bold">{group}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {modules.map((module) => (
              <Link key={module.key} to={`/analytics/${module.key}`} className="bg-card rounded-xl border border-border p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold"><BarChart3 className="w-4 h-4 text-primary" />{module.label}</div>
                <p className="text-sm text-muted-foreground">{module.description}</p>
                <p className="text-xs text-muted-foreground">{module.pages.map((page) => page.label).join(" · ")}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
