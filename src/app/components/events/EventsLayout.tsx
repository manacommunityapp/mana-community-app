import { NavLink, Outlet, useLocation } from "react-router";
import {
  LayoutDashboard, CalendarDays, Users,
  HandHeart, UtensilsCrossed, ImageIcon, ChevronRight,
  Database, Wifi, UserRound, ClipboardList, BarChart3, Sparkles, Flame, Ticket, ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { EventMockProvider, useEventMock } from "./EventMockToggle";
import { CreateEventButton } from "./EventsCreate";
import { EventsErrorBoundary } from "./EventsErrorBoundary";
import { EVENT_NAV_ITEMS, getVisibleEventNavItems, type EventNavItem } from "./eventNav";

const NAV_ICONS: Record<string, EventNavItem["icon"]> = {
  "/events": LayoutDashboard,
  "/events/member-flow": UserRound,
  "/events/schedule": CalendarDays,
  "/events/registration": Ticket,
  "/events/forms": ClipboardList,
  "/events/pooja": Flame,
  "/events/meals": UtensilsCrossed,
  "/events/people": Users,
  "/events/fundraising": HandHeart,
  "/events/operations": UtensilsCrossed,
  "/events/media": ImageIcon,
  "/events/reports": BarChart3,
  "/events/dashboard-preview": Sparkles,
  "/events/access": ShieldCheck,
};

function DataModeToggle() {
  const { useMock, toggle, isMockAvailable } = useEventMock();
  if (!isMockAvailable) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      title="Development only: toggle sample data"
      className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-200 bg-amber-50 text-[10px] font-semibold text-amber-800 hover:bg-amber-100"
    >
      {useMock ? <Database className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
      {useMock ? "Sample data" : "Live API"}
    </button>
  );
}

function EventsLayoutInner() {
  const { hasPermission, isAdmin, isSuperAdmin } = useAuth();
  const location = useLocation();

  const visibleNav = getVisibleEventNavItems({ hasPermission, isAdmin, isSuperAdmin });

  const activeItem = visibleNav.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  return (
    <div className="flex flex-col gap-1 sm:gap-2 h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-100 min-w-0">
        <div className="flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] shrink-0" style={{ color: "#6b7094" }}>
          <NavLink to="/" className="hover:underline hover:text-indigo-600 transition-colors">
            Home
          </NavLink>
          <ChevronRight className="h-2.5 w-2.5 shrink-0 text-slate-300" />
          <NavLink to="/events" className="hover:underline font-semibold transition-colors" style={{ color: "#4f46e5" }}>
            Events
          </NavLink>
          {activeItem && activeItem.label !== "Dashboard" && (
            <>
              <ChevronRight className="h-2.5 w-2.5 shrink-0 text-slate-300" />
              <NavLink to={activeItem.to} className="hover:underline font-bold transition-colors" style={{ color: "#4f46e5" }}>
                {activeItem.label}
              </NavLink>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 text-right justify-end shrink-0 ml-auto">
          <DataModeToggle />
          <CreateEventButton />
          <div className="text-right min-w-0 hidden xs:block sm:block">
            <h3 className="text-[11px] sm:text-sm font-bold leading-tight truncate m-0 mb-0" style={{ color: "#0d0d2b" }}>Event Management</h3>
            <p className="text-[10px] hidden sm:block m-0" style={{ color: "#6b7094" }}>Planning, Registration, Finance & more</p>
          </div>
          <div
            className="h-5 w-5 sm:h-7 sm:w-7 rounded sm:rounded-lg flex items-center justify-center flex-shrink-0 order-last"
            style={{ background: "linear-gradient(135deg, #4f46e5, #7c3aed)" }}
          >
            <CalendarDays className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-white" />
          </div>
        </div>
      </div>

      <nav
        aria-label="Events sections"
        className="rounded-md sm:rounded-lg p-0.5 flex items-center gap-0.5 overflow-x-auto shrink-0 hide-scrollbar"
        style={{
          background: "white",
          border: "1px solid rgba(99, 102, 241, 0.12)",
          boxShadow: "rgba(99, 102, 241, 0.06) 0px 2px 8px",
        }}
      >
        {visibleNav.map(({ to, label, end }) => {
          const Icon = NAV_ICONS[to] ?? EVENT_NAV_ITEMS.find(i => i.to === to)?.icon ?? CalendarDays;
          return (
            <NavLink key={to} to={to} end={end} className="flex-shrink-0">
              {({ isActive }) => (
                <div
                  className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded sm:rounded-md text-[10px] sm:text-xs font-medium whitespace-nowrap transition-all duration-200 cursor-pointer"
                  style={
                    isActive
                      ? {
                          background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
                          color: "white",
                          boxShadow: "0 2px 8px rgba(99, 102, 241, 0.3)",
                        }
                      : { color: "rgb(107, 112, 148)", background: "transparent" }
                  }
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "rgba(99, 102, 241, 0.08)";
                      e.currentTarget.style.color = "#4f46e5";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "rgb(107, 112, 148)";
                    }
                  }}
                >
                  <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                  {label}
                </div>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
        <EventsErrorBoundary>
          <Outlet />
        </EventsErrorBoundary>
      </div>
    </div>
  );
}

export function EventsLayout() {
  return (
    <EventMockProvider>
      <EventsLayoutInner />
    </EventMockProvider>
  );
}
