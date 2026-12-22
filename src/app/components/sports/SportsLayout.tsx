import { NavLink, Outlet, useLocation } from "react-router";
import { LayoutDashboard, Medal, CalendarDays, Gavel, ShieldCog, BarChart3, Trophy, ChevronRight, Award, Shield, Users, Dumbbell, Newspaper, ShieldCheck, Flame } from "lucide-react";
import { SportsNotificationBell } from "./SportsNotificationBell";
import { useAuth } from "../../../contexts/AuthContext";
import {
  VIEW_SPORTS_MAIN,
  VIEW_EVENT_REGISTRATIONS,
  VIEW_AUCTION_CONFIG,
  VIEW_LIVE_AUCTION,
  VIEW_TEAMS_DASHBOARD,
  VIEW_PLAYER_POOL,
  VIEW_AUCTION_RESULTS,
  CREATE_EDIT_SPORTS_MAIN,
  DELETE_SPORTS_MAIN,
  CREATE_EDIT_AUCTION_CONFIG,
  CREATE_EDIT_PLAYER_POOL,
  CREATE_EDIT_EVENT_REGISTRATIONS,
} from "../../../constants/permissions";

export const sportsNav = [
  { to: "/sports", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/sports/my-sports", label: "My Sports", icon: Medal },
  { to: "/sports/tournaments", label: "Tournaments", icon: Trophy },
  { to: "/sports/schedule", label: "Schedule", icon: CalendarDays },
  { to: "/sports/fan-picks", label: "Fan Picks", icon: Trophy },
  { to: "/sports/trainers", label: "Trainers", icon: Dumbbell },
  { to: "/sports/my-teams", label: "My Teams", icon: Shield },
  { to: "/sports/fan-zone", label: "Fan Zone", icon: Flame },
  { to: "/sports/auction", label: "Auction", icon: Gavel },
  { to: "/sports/badges", label: "Badges", icon: Award },
  { to: "/sports/feed", label: "Dugout", icon: Newspaper },
  { to: "/sports/find-players", label: "Find Players", icon: Users },
  { to: "/sports/insurance", label: "Insurance", icon: ShieldCheck },
  { to: "/sports/admin", label: "Admin", icon: ShieldCog },
  { to: "/sports/analytics", label: "Analytics", icon: BarChart3 },
];

export interface SportsNavFilterContext {
  hasPermission: (perm: string) => boolean;
  hasAnyPermission: (...perms: string[]) => boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isSportsAdmin: boolean;
}

export function isSportsNavItemVisible(label: string, ctx: SportsNavFilterContext): boolean {
  const canAccessAdminSportsTabs = ctx.isAdmin || ctx.isSuperAdmin || ctx.isSportsAdmin;
  switch (label) {
    case "Dashboard":
      return ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "My Sports":
      return canAccessAdminSportsTabs || ctx.hasAnyPermission(VIEW_EVENT_REGISTRATIONS, VIEW_SPORTS_MAIN);
    case "Tournaments":
      return canAccessAdminSportsTabs || ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "Schedule":
      return canAccessAdminSportsTabs || ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "My Teams":
      return false;
    case "Fan Zone":
      return ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "Trainers":
      return canAccessAdminSportsTabs || ctx.hasAnyPermission(VIEW_SPORTS_MAIN, VIEW_EVENT_REGISTRATIONS);
    case "Badges":
      return false;
    case "Auction":
      return ctx.hasAnyPermission(
        VIEW_AUCTION_CONFIG,
        VIEW_LIVE_AUCTION,
        VIEW_TEAMS_DASHBOARD,
        VIEW_PLAYER_POOL,
        VIEW_AUCTION_RESULTS
      );
    case "Admin":
      return ctx.hasAnyPermission(
        CREATE_EDIT_SPORTS_MAIN,
        DELETE_SPORTS_MAIN,
        CREATE_EDIT_AUCTION_CONFIG,
        CREATE_EDIT_PLAYER_POOL,
        CREATE_EDIT_EVENT_REGISTRATIONS
      );
    case "Fan Picks":
      return false;
    case "Feed":
    case "Dugout":
      return false;
    case "Find Players":
      return false;
    case "Insurance":
      return false;
    case "Analytics":
      return canAccessAdminSportsTabs;
    default:
      return true;
  }
}

export function SportsLayout() {
  const { hasPermission, hasAnyPermission, isAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const location = useLocation();

  // Warm the analytics snapshot (and its data-service chunk) when the user hovers or
  // focuses the Analytics tab, so opening the page does not start from an empty cache.
  // The dynamic import keeps the analytics module out of the sports layout bundle.
  const prefetchAnalytics = (to: string) => {
    if (to !== "/sports/analytics") return;
    void import("../../../services/admin/analyticsService")
      .then((module) => module.prefetchAnalyticsSnapshot())
      .catch(() => undefined);
  };

  // Current sports sub-section, for the breadcrumb trail (Home › Sports › …).
  const activeItem = sportsNav.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  const visibleNav = sportsNav.filter((nav) =>
    isSportsNavItemVisible(nav.label, {
      hasPermission,
      hasAnyPermission,
      isAdmin,
      isSuperAdmin,
      isSportsAdmin,
    })
  );

  const skipCompactSportsOverrides =
    location.pathname.startsWith("/sports/tournaments") ||
    location.pathname.startsWith("/sports/schedule");

  return (
    <div
      className={`flex flex-col gap-1.5 sm:gap-2 h-full min-h-0 text-left text-xs ${
        skipCompactSportsOverrides ? "" : "sports-module"
      }`}
    >
      {/* Breadcrumb + page header in a single horizontal row */}
      <div className="shrink-0 flex items-center justify-between gap-2.5 border-b border-slate-100">
        {/* Left: Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
          <NavLink to="/" className="hover:underline hover:text-indigo-600 transition-colors">
            Home
          </NavLink>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <NavLink to="/sports" className="hover:underline font-semibold text-indigo-600 transition-colors">
            Sports
          </NavLink>
          {activeItem && activeItem.label !== "Dashboard" && (
            <>
              <ChevronRight className="h-3 w-3 text-slate-300" />
              <NavLink to={activeItem.to} className="hover:underline font-bold text-indigo-600 transition-colors">
                {activeItem.label}
              </NavLink>
            </>
          )}
        </div>

        {/* Right: Page Header + Notification Bell */}
        <div className="flex items-center gap-2.5">
<div
            className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #f59e0b, #ef4444)" }}
          >
            <Trophy className="h-4 w-4 text-white" />
          </div>
          <div className="text-left hidden sm:block">
            <h3 className="text-xs font-bold leading-tight m-0 mb-0" style={{ color: "#0d0d2b" }}>Sports</h3>
            <p className="text-xs m-0" style={{ color: "#6b7094" }}>
              Leagues, teams, schedules &amp; player auctions
            </p>
          </div>
        </div>
      </div>

      {/* Sports sub-nav pill bar */}
      <div className="w-full shrink-0">
        <div 
          className="flex items-center gap-1 sm:gap-1.5 p-0.5 sm:p-1 rounded-xl sm:rounded-2xl bg-white/95 backdrop-blur-md border border-indigo-100 shadow-[0_2px_8px_rgba(99,102,241,0.05)] overflow-x-auto w-full hide-scrollbar"
        >
          {visibleNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onMouseEnter={() => prefetchAnalytics(to)}
              onFocus={() => prefetchAnalytics(to)}
              className="flex-1 min-w-[90px] sm:min-w-0 select-none group"
            >
              {({ isActive }) => (
                <div
                  className={`w-full min-h-[32px] sm:min-h-[34px] flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-[8px] sm:rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-[0_3px_10px_-3px_rgba(99,102,241,0.4)] font-bold"
                      : "text-slate-500 group-hover:text-indigo-600 group-hover:bg-indigo-50/80 font-semibold"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 transition-colors ${
                      isActive
                        ? "text-white"
                        : "text-slate-400 group-hover:text-indigo-600"
                    }`}
                  />
                  <span>{label}</span>
                </div>
              )}
            </NavLink>
          ))}
        </div>
      </div>

      {/* Page content */}
      <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
        <Outlet />
      </div>
    </div>
  );
}
