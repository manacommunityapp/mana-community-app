import { Link, NavLink, Outlet, useLocation } from "react-router";
import { LayoutDashboard, Medal, CalendarDays, Gavel, ShieldCog, BarChart3, Trophy, ChevronRight, Award, Shield, Users, Dumbbell, Newspaper, MessageSquare, ShieldCheck, Flame, Plus } from "lucide-react";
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
  VIEW_FAN_PICKS,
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
  { to: "/sports/messages", label: "Messages", icon: MessageSquare },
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
      return canAccessAdminSportsTabs && ctx.hasPermission(VIEW_EVENT_REGISTRATIONS);
    case "Tournaments":
      return canAccessAdminSportsTabs && ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "Schedule":
      return canAccessAdminSportsTabs || ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "My Teams":
      return ctx.hasAnyPermission(VIEW_SPORTS_MAIN, VIEW_LIVE_AUCTION);
    case "Fan Zone":
      return ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "Trainers":
      return ctx.isSuperAdmin;
    case "Badges":
      return ctx.isSuperAdmin;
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
      return ctx.hasAnyPermission(VIEW_FAN_PICKS, VIEW_SPORTS_MAIN);
    case "Feed":
    case "Dugout":
      return ctx.hasPermission(VIEW_SPORTS_MAIN);
    case "Find Players":
      return ctx.isSuperAdmin;
    case "Messages":
      return ctx.isSuperAdmin;
    case "Insurance":
      return ctx.isSuperAdmin;
    case "Analytics":
      return canAccessAdminSportsTabs;
    default:
      return true;
  }
}

export function SportsLayout() {
  const { hasPermission, hasAnyPermission, isAdmin, isSuperAdmin, isSportsAdmin } = useAuth();
  const location = useLocation();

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

  const sectionLabel = activeItem?.label ?? "Dashboard";

  return (
    <div className="flex flex-col gap-2 h-full min-h-0 text-left text-xs sports-module">
      {/* Breadcrumb row */}
      <div className="shrink-0 flex items-center justify-between gap-2.5 px-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
          <NavLink to="/" className="hover:underline hover:text-primary transition-colors">
            Home
          </NavLink>
          <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
          <NavLink to="/sports" className="hover:underline font-semibold text-primary transition-colors">
            Sports
          </NavLink>
          {activeItem && activeItem.label !== "Dashboard" && (
            <>
              <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
              <NavLink to={activeItem.to} className="hover:underline font-bold text-primary transition-colors">
                {activeItem.label}
              </NavLink>
            </>
          )}
        </div>
        <SportsNotificationBell />
      </div>

      {/* Module hero — Figma "Sports Hub" banner, shared by every sports page */}
      <section className="shrink-0 rounded-2xl border-l-4 border-gold bg-[var(--sidebar)]">
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gold-soft text-gold sm:h-12 sm:w-12">
              <Trophy className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0">
              <p className="m-0 text-[10px] font-bold uppercase tracking-widest text-gold">Module</p>
              <p className="m-0 text-lg font-extrabold leading-tight text-white sm:text-xl">Sports Hub</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-sidebar-foreground">
                Leagues · Teams · Schedules · Auctions
                <div className="chip-flat" data-tone="gold">{sectionLabel}</div>
              </div>
            </div>
          </div>
          <Link to="/sports/tournaments" className="btn-flat btn-flat--gold flex-shrink-0">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Register Team</span>
            <span className="sm:hidden">Register</span>
          </Link>
        </div>
      </section>

      {/* Figma section tabs */}
      <div
        className="shrink-0 overflow-hidden rounded-2xl border border-line bg-surface-1"
        style={{ boxShadow: "var(--shadow-1)" }}
      >
        <div className="tabs-flat">
          {visibleNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="tab-flat">
              <Icon className="h-4 w-4 shrink-0" />
              {label}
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
