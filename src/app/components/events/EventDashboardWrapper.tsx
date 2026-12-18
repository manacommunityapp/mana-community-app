import { useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../../contexts/AuthContext";
import { EventsDashboard } from "./EventsDashboard";
import { EventMemberView } from "./EventMemberView";
import { ShieldCheck, LayoutDashboard, Ticket, Lock } from "lucide-react";
import { REGISTER_EVENT, VIEW_EVENTS } from "../../../constants/permissions";
import {
  MANAGE_EVENT_DASHBOARD,
  VIEW_EVENT_ADMIN_DASHBOARD,
  VIEW_EVENT_DASHBOARD,
  VIEW_EVENT_USER_DASHBOARD,
} from "../../../constants/permissions";

/**
 * Event Dashboard Wrapper.
 * Permission-gated routing:
 *  - Admin dashboard permissions -> Admin Dashboard (with User View toggle when also allowed)
 *  - User dashboard permissions  -> User Dashboard directly (no toggle)
 *  - No dashboard permission     -> explicit access-denied state (never silently swaps views)
 */
export function EventDashboardWrapper() {
  const { isSuperAdmin, hasPermission } = useAuth();

  const canViewAdmin =
    isSuperAdmin ||
    hasPermission(VIEW_EVENT_ADMIN_DASHBOARD) ||
    hasPermission(MANAGE_EVENT_DASHBOARD);
  const canViewUser =
    isSuperAdmin ||
    hasPermission(VIEW_EVENT_USER_DASHBOARD) ||
    hasPermission(VIEW_EVENT_DASHBOARD) ||
    hasPermission(VIEW_EVENTS) ||
    hasPermission(REGISTER_EVENT);

  const [viewMode, setViewMode] = useState<"admin" | "user">(
    canViewAdmin ? "admin" : "user"
  );

  if (!canViewAdmin && !canViewUser) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-3 py-16 px-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <h2 className="font-bold text-slate-800">You do not have access to the Event Dashboard</h2>
          <p className="text-xs text-slate-500 mt-1">
            Ask a community administrator for the Event Dashboard permission.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  if (!canViewAdmin && canViewUser) {
    return <EventMemberView />;
  }

  return (
    <div className="space-y-4">
      {/* View Switcher Header */}
      <div className="bg-card border border-border rounded-xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <LayoutDashboard className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-foreground">
              {viewMode === "admin" ? "Event Admin Dashboard" : "User View (Quick Actions)"}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {viewMode === "admin"
                ? "Administrative overview, analytics, finances & active tasks"
                : "Member quick actions, registrations, family passes & seva bookings"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-muted/50 p-1 rounded-lg border border-border/50">
          <button
            type="button"
            onClick={() => setViewMode("admin")}
            aria-pressed={viewMode === "admin"}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
              viewMode === "admin"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin Dashboard</span>
          </button>

          {canViewUser && (
            <button
              type="button"
              onClick={() => setViewMode("user")}
              aria-pressed={viewMode === "user"}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                viewMode === "user"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>User View (Quick Actions)</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === "admin" ? <EventsDashboard /> : <EventMemberView />}
    </div>
  );
}
