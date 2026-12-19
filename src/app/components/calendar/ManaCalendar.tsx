import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Download,
  Loader2,
  CalendarDays,
  CalendarCheck,
  Bell,
  Clock,
  MapPin,
  SlidersHorizontal,
  Share2,
  ExternalLink,
  Calendar as CalendarIcon,
  Edit2,
  Trash2,
  Check,
  Compass,
  History,
  ListChecks,
  X,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  CalendarRange,
} from "lucide-react";
import { CalendarEventDto, CalendarType, calendarService } from "../../../services/calendar/calendarService";
import { useCalendar } from "../../../hooks/calendar/useCalendar";
import { CALENDAR_CONFIG } from "./calendarConfig";
import { CalendarTypeFilter } from "./CalendarTypeFilter";
import { CalendarEventCard } from "./CalendarEventCard";
import { EventDetailModal } from "./EventDetailModal";
import { PersonalEventModal } from "./PersonalEventModal";
import { useAuth } from "../../../contexts/AuthContext";
import { AdminCalendarPage, CalendarCollectionPage, CalendarWorkspaceNavigation, type CalendarWorkspaceSection } from "./CalendarWorkspace";
import { CalendarTimeGrid } from "./CalendarTimeGrid";
import {
  buildSingleIcs,
  eventsOnDay,
  fmtLocalDate,
  formatEventDateRangeLabel,
  getEventDateBounds,
  getPersonalEventNumericId,
  isActionableEvent,
  isAddress,
  isEventInMonth,
  isSameDay,
  resolveEventDeepLink,
} from "./calendarDateUtils";

type ViewMode = "month" | "week" | "day" | "agenda";
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const REMINDER_OPTIONS = [
  { label: "15 min before", value: 15 },
  { label: "30 min before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "1 day before", value: 1440 },
];

function fmtMonthYear(d: Date) {
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDatetime(iso: string, tz: string) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: tz || "Asia/Kolkata",
    });
  } catch {
    return iso;
  }
}

function startOfWeek(d: Date) {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  start.setDate(start.getDate() - start.getDay());
  return start;
}

function getWeekDays(d: Date) {
  const start = startOfWeek(d);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function shiftDate(d: Date, view: ViewMode, amount: number) {
  if (view === "month" || view === "agenda") return new Date(d.getFullYear(), d.getMonth() + amount, 1);
  const next = new Date(d);
  next.setDate(next.getDate() + amount * (view === "week" ? 7 : 1));
  return next;
}

function getMonthCells(d: Date): (Date | null)[] {
  const year = d.getFullYear();
  const month = d.getMonth();
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const cells: (Date | null)[] = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let day = 1; day <= last.getDate(); day++) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

type AgendaFilterMode = "all" | "actions" | "history";

function agendaEvents(
  events: CalendarEventDto[],
  viewDate: Date,
  mode: AgendaFilterMode = "all"
): { date: Date; events: CalendarEventDto[] }[] {
  const start = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const end = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
  const nowMs = Date.now();
  const source =
    mode === "actions"
      ? events.filter(isActionableEvent)
      : mode === "history"
        ? events.filter((e) => new Date(e.endTime).getTime() < nowMs)
        : events;
  const days: { date: Date; events: CalendarEventDto[] }[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateEvents = eventsOnDay(source, new Date(d));
    if (dateEvents.length > 0) {
      days.push({
        date: new Date(d),
        events: dateEvents.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      });
    }
  }
  if (mode === "history") {
    days.reverse();
  }
  return days;
}

export function ManaCalendar() {
  const { viewDate, setViewDate, activeCalendars, setActiveCalendars, toggleCalendar, events, loading, error, reload } =
    useCalendar();
  const { isEventsAdmin, isSportsAdmin, hasMenuPermission } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState<CalendarWorkspaceSection>("overview");
  const [view, setView] = useState<ViewMode>("month");
  const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
  const [panelEvent, setPanelEvent] = useState<CalendarEventDto | null>(null);
  const [modalEvent, setModalEvent] = useState<CalendarEventDto | null>(null);
  const [editEvent, setEditEvent] = useState<CalendarEventDto | undefined>(undefined);
  const [showCreate, setShowCreate] = useState(false);
  const [createDate, setCreateDate] = useState<Date | undefined>(undefined);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [agendaMode, setAgendaMode] = useState<AgendaFilterMode>("all");
  const [reminderVal, setReminderVal] = useState(30);
  const [savingReminder, setSavingReminder] = useState(false);
  const [reminderSaved, setReminderSaved] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandDesc, setExpandDesc] = useState(false);

  const canManageEvents = isEventsAdmin || hasMenuPermission("events", "update");
  const canManageSports = isSportsAdmin || hasMenuPermission("sports", "update");
  const canManageCalendar = canManageEvents || canManageSports;

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) =>
      `${e.title} ${e.description ?? ""} ${e.location ?? ""} ${e.eventSource}`.toLowerCase().includes(q)
    );
  }, [events, searchQuery]);

  const cells = useMemo(() => getMonthCells(viewDate), [viewDate.getFullYear(), viewDate.getMonth()]);
  const today = new Date();
  const weekDays = useMemo(
    () => getWeekDays(viewDate),
    [viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate()]
  );
  const weekEnd = weekDays[6];

  const todayCount = eventsOnDay(events, today).length;
  const monthEvents = useMemo(
    () => events.filter((event) => isEventInMonth(event, viewDate.getFullYear(), viewDate.getMonth())),
    [events, viewDate.getFullYear(), viewDate.getMonth()]
  );
  const visibleMonthEvents = useMemo(
    () => filteredEvents.filter((event) => isEventInMonth(event, viewDate.getFullYear(), viewDate.getMonth())),
    [filteredEvents, viewDate.getFullYear(), viewDate.getMonth()]
  );

  const monthCount = monthEvents.length;
  const weekCount = events.filter((event) =>
    weekDays.some((day) => eventsOnDay([event], day).length > 0)
  ).length;
  const pendingActionCount = monthEvents.filter(isActionableEvent).length;

  const handleAllCalendars = () => setActiveCalendars([]);

  const applyPresetFilter = (targets: CalendarType[], nextView?: ViewMode) => {
    setActiveCalendars(targets);
    setAgendaMode("all");
    if (nextView) setView(nextView);
  };

  const handleSectionChange = (next: CalendarWorkspaceSection) => {
    setSection(next);
    setAgendaMode("all");
    if (next === "my-schedule") {
      setActiveCalendars(["MY_CALENDAR", "FAMILY_CALENDAR", "SPORTS_CALENDAR", "APPOINTMENT_CALENDAR", "PAYMENT_DUES"]);
      setView("agenda");
    } else if (next === "discover") {
      setActiveCalendars(["COMMUNITY_CALENDAR", "SPORTS_CALENDAR", "TRIP_EVENT_CALENDAR"]);
      setView("month");
    } else {
      setActiveCalendars([]);
      if (next === "calendar") setView("month");
    }
  };

  const openCollectionEvent = (event: CalendarEventDto) => {
    setModalEvent(event);
    setExpandDesc(false);
  };

  const handleExportIcs = () => {
    const from =
      view === "week"
        ? fmtLocalDate(weekDays[0])
        : view === "day"
          ? fmtLocalDate(viewDate)
          : fmtLocalDate(new Date(viewDate.getFullYear(), viewDate.getMonth(), 1));
    const to =
      view === "week"
        ? fmtLocalDate(weekEnd)
        : view === "day"
          ? fmtLocalDate(viewDate)
          : fmtLocalDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0));
    window.location.href = calendarService.exportIcsUrl(
      from,
      to,
      activeCalendars.length ? activeCalendars : undefined
    );
  };

  const handleDelete = async (id: string) => {
    const target = events.find((e) => e.id === id) ?? panelEvent ?? modalEvent;
    const numericId = target ? getPersonalEventNumericId(target) : id;
    setActionError(null);
    try {
      await calendarService.deletePersonal(numericId);
      setConfirmDeleteId(null);
      if (panelEvent?.id === id) setPanelEvent(null);
      if (modalEvent?.id === id) setModalEvent(null);
      reload();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Failed to delete event.";
      setActionError(msg);
    }
  };

  const selectedDayEvents = selectedDay
    ? eventsOnDay(filteredEvents, selectedDay).sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];
  const agendaDays = useMemo(
    () => agendaEvents(filteredEvents, viewDate, agendaMode),
    [filteredEvents, viewDate.getFullYear(), viewDate.getMonth(), agendaMode]
  );

  // Featured event shown in right-hand Event Details drawer
  const featuredEvent = useMemo(() => {
    if (panelEvent) {
      const fresh = filteredEvents.find((e) => e.id === panelEvent.id);
      if (fresh) return fresh;
    }
    if (selectedDayEvents.length > 0) return selectedDayEvents[0];
    const now = Date.now();
    const upcoming = [...visibleMonthEvents]
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .find((e) => new Date(e.endTime).getTime() >= now);
    return upcoming ?? visibleMonthEvents[0] ?? filteredEvents[0] ?? null;
  }, [panelEvent, selectedDayEvents, visibleMonthEvents, filteredEvents]);

  useEffect(() => {
    setReminderSaved(false);
    setReminderError(null);
    setConfirmDeleteId(null);
    setActionError(null);
    setExpandDesc(false);
  }, [featuredEvent?.id]);

  const relatedEvents = useMemo(() => {
    return [...visibleMonthEvents]
      .filter((e) => e.id !== featuredEvent?.id)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .slice(0, 3);
  }, [visibleMonthEvents, featuredEvent]);

  const handleSelectEvent = (ev: CalendarEventDto) => {
    const { particularDate } = getEventDateBounds(ev);
    setPanelEvent(ev);
    setSelectedDay(particularDate);
    setExpandDesc(false);
    setReminderSaved(false);
    setReminderError(null);
    setConfirmDeleteId(null);
  };

  const handleSaveReminder = async () => {
    if (!featuredEvent) return;
    setSavingReminder(true);
    setReminderSaved(false);
    setReminderError(null);
    try {
      await calendarService.setReminder(
        featuredEvent.eventSource,
        featuredEvent.sourceId,
        reminderVal,
        featuredEvent.startTime
      );
      setReminderSaved(true);
      reload();
    } catch {
      setReminderError("Could not save reminder. Please try again.");
    } finally {
      setSavingReminder(false);
    }
  };

  const handleRemoveReminder = async () => {
    if (!featuredEvent) return;
    setSavingReminder(true);
    setReminderSaved(false);
    setReminderError(null);
    try {
      await calendarService.removeReminder(featuredEvent.eventSource, featuredEvent.sourceId);
      reload();
    } catch {
      setReminderError("Could not remove reminder. Please try again.");
    } finally {
      setSavingReminder(false);
    }
  };

  const handleSingleIcs = (ev: CalendarEventDto) => {
    const ics = buildSingleIcs(ev);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.title.replace(/[^a-z0-9]/gi, "_")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareEvent = async (ev: CalendarEventDto) => {
    const summary = `${ev.title} — ${fmtDatetime(ev.startTime, ev.timezone)}${
      ev.location ? ` @ ${ev.location}` : ""
    }`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        setCopiedId(ev.id);
        setTimeout(() => setCopiedId(null), 2000);
      }
    } catch {
      // ignore clipboard denial
    }
  };

  const rangeLabel =
    view === "week"
      ? `${weekDays[0].toLocaleDateString("en-IN", { month: "short", day: "numeric" })} – ${weekEnd.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}`
      : view === "day"
        ? viewDate.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
        : fmtMonthYear(viewDate);

  const featuredCfg = featuredEvent
    ? CALENDAR_CONFIG[featuredEvent.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR
    : CALENDAR_CONFIG.COMMUNITY_CALENDAR;
  const featuredRangeLabel = featuredEvent ? formatEventDateRangeLabel(featuredEvent) : null;
  const featuredParticularDate = featuredEvent ? getEventDateBounds(featuredEvent).particularDate : null;
  const featuredDeepLink = featuredEvent ? resolveEventDeepLink(featuredEvent) : null;
  const sectionTitle = section === "my-schedule" ? "My Schedule" : section === "discover" ? "Discover Activities" : section === "admin" ? "Admin Calendar" : "Community Calendar";
  const sectionSubtitle = section === "admin" ? "Organizer tools for your source modules" : section === "my-schedule" ? "Your personal, family and registered activities" : section === "discover" ? "Explore what is happening in your community" : "Discover, plan and participate in community activities";

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-4 py-3 text-left font-sans space-y-4">
      {/* ─── Header Row ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="m-0 text-xl sm:text-2xl font-extrabold text-indigo-950 tracking-tight leading-tight truncate">
              {sectionTitle}
            </h1>
            <p className="m-0 text-xs sm:text-[13px] text-slate-500 mt-0.5 truncate">
              {sectionSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => reload()}
            title="Refresh calendar"
            className="inline-flex items-center justify-center h-9.5 w-9.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-indigo-600" : ""}`} />
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            className="hidden sm:inline-flex items-center gap-1.5 h-9.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-600 transition-colors cursor-pointer shadow-2xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export ICS
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateDate(selectedDay ?? viewDate);
              setShowCreate(true);
            }}
            className="inline-flex items-center gap-1.5 h-9.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 text-xs font-bold text-white shadow-sm shadow-indigo-500/20 transition-all cursor-pointer active:scale-[0.99]"
          >
            <span>Create Event</span>
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <CalendarWorkspaceNavigation active={section} canManage={canManageCalendar} onChange={handleSectionChange} />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 flex items-center justify-between gap-2">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => reload()}
            className="font-bold underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {section === "my-schedule" || section === "discover" ? (
        <CalendarCollectionPage
          section={section}
          events={events}
          loading={loading}
          rangeLabel={fmtMonthYear(viewDate)}
          onPrevPeriod={() => setViewDate(shiftDate(viewDate, "month", -1))}
          onNextPeriod={() => setViewDate(shiftDate(viewDate, "month", 1))}
          onToday={() => {
            const now = new Date();
            setViewDate(now);
            setSelectedDay(now);
          }}
          onSelect={openCollectionEvent}
          onCreate={() => { setCreateDate(undefined); setShowCreate(true); }}
        />
      ) : section === "admin" && canManageCalendar ? (
        <AdminCalendarPage events={events} canManageEvents={canManageEvents} canManageSports={canManageSports} />
      ) : (
        <>

      {/* ─── 4 Pastel KPI Summary Cards (Overview tab) ─── */}
      {section === "overview" && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Today's Activities",
            value: todayCount,
            cta: "View today",
            bg: "#EAF4FF",
            bd: "#CFE3FF",
            ibg: "#D6E9FF",
            fg: "#2563EB",
            icon: CalendarDays,
            onClick: () => {
              const now = new Date();
              setViewDate(now);
              setSelectedDay(now);
              setAgendaMode("all");
              setView("day");
            },
          },
          {
            label: "This Week",
            value: weekCount,
            cta: "View week",
            bg: "#E7F9F1",
            bd: "#BBEBD5",
            ibg: "#CCF3E1",
            fg: "#059669",
            icon: CalendarCheck,
            onClick: () => {
              setAgendaMode("all");
              setView("week");
            },
          },
          {
            label: "Community Activities",
            value: monthCount,
            cta: "View month",
            bg: "#F3EAFF",
            bd: "#DFCCFF",
            ibg: "#E5D5FF",
            fg: "#6D28D9",
            icon: ListChecks,
            onClick: () => {
              setAgendaMode("all");
              setView("agenda");
            },
          },
          {
            label: "Pending Actions",
            value: pendingActionCount,
            cta: "View actions",
            bg: "#FFF2E2",
            bd: "#FEDCB8",
            ibg: "#FFE3C2",
            fg: "#EA580C",
            icon: Bell,
            onClick: () => {
              setAgendaMode("actions");
              setView("agenda");
            },
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ backgroundColor: card.bg, borderColor: card.bd }}
              className="text-left rounded-2xl border px-4 py-3.5 transition-all hover:shadow-sm cursor-pointer group"
            >
              <div className="flex items-start gap-3">
                <div
                  style={{ backgroundColor: card.ibg, color: card.fg }}
                  className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-slate-600 truncate">{card.label}</div>
                  <div className="text-2xl font-extrabold text-indigo-950 leading-tight mt-0.5">{card.value}</div>
                  <div
                    style={{ color: card.fg }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold mt-1 group-hover:translate-x-0.5 transition-transform"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="h-3 w-3" />
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      )}

      {/* ─── Main Split Area: Calendar Workspace + Sticky Event Details Drawer ─── */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
        {/* Left: Calendar Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          {/* Calendar Toolbar */}
          <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    const next = shiftDate(viewDate, view, -1);
                    setViewDate(next);
                    if (view === "day") setSelectedDay(next);
                  }}
                  aria-label="Previous period"
                  className="p-1.5 text-slate-500 hover:text-indigo-950 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="w-px h-4 bg-slate-200" />
                <button
                  type="button"
                  onClick={() => {
                    const next = shiftDate(viewDate, view, 1);
                    setViewDate(next);
                    if (view === "day") setSelectedDay(next);
                  }}
                  aria-label="Next period"
                  className="p-1.5 text-slate-500 hover:text-indigo-950 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewDate(now);
                  setSelectedDay(now);
                }}
                className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-indigo-950 transition-colors cursor-pointer"
              >
                Today
              </button>

              <h2 className="m-0 text-base sm:text-lg font-extrabold text-indigo-950 ml-1">
                {rangeLabel}
              </h2>
              {loading && <Loader2 className="h-4 w-4 text-indigo-600 animate-spin" />}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Search Box */}
              <label className="relative w-full sm:w-48">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events..."
                  aria-label="Search calendar events"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white pl-8 pr-7 py-1.5 text-xs text-indigo-950 outline-none focus:border-indigo-400 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </label>

              {/* View Switcher */}
              <div className="inline-flex items-center rounded-xl bg-slate-50 border border-slate-200/80 p-1">
                {(["month", "week", "day", "agenda"] as ViewMode[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      if (v !== "agenda") setAgendaMode("all");
                      if (v === "day" && selectedDay) setViewDate(selectedDay);
                      setView(v);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      view === v
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-indigo-950"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>

              {/* Filters Toggle */}
              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  showFilters || activeCalendars.length > 0
                    ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeCalendars.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-indigo-600 text-white px-1.5 py-0.2 text-[10px] font-bold">
                    {activeCalendars.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Expandable Category Filters Bar */}
          {showFilters && (
            <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <CalendarTypeFilter
                active={activeCalendars}
                onToggle={toggleCalendar}
                onSelectAll={handleAllCalendars}
              />
            </div>
          )}

          {/* ─── MONTH VIEW ─── */}
          {view === "month" && (
            <div>
              {/* Day headers */}
              <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-100">
                {DAY_NAMES.map((d) => (
                  <div
                    key={d}
                    className="py-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    {d}
                  </div>
                ))}
              </div>

              {/* Grid cells */}
              <div className="grid grid-cols-7">
                {cells.map((day, idx) => {
                  const isToday = day ? isSameDay(day, today) : false;
                  const isSelected = day && selectedDay ? isSameDay(day, selectedDay) : false;
                  const dayEvts = day
                    ? eventsOnDay(filteredEvents, day).sort((a, b) => a.startTime.localeCompare(b.startTime))
                    : [];

                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        if (!day) return;
                        setSelectedDay(day);
                        setPanelEvent(null);
                      }}
                      className={`min-h-[104px] sm:min-h-[118px] p-1.5 border-b border-r border-slate-100 flex flex-col gap-1 transition-colors ${
                        day ? "cursor-pointer" : "bg-slate-50/40"
                      } ${isSelected ? "bg-indigo-50/60" : day ? "bg-white hover:bg-slate-50/80" : ""}`}
                    >
                      {day && (
                        <>
                          <div className="flex items-center justify-between px-0.5 mb-0.5">
                            <span
                              className={`inline-flex items-center justify-center text-xs font-bold ${
                                isToday
                                  ? "h-6 w-6 rounded-full bg-indigo-600 text-white shadow-xs"
                                  : isSelected
                                    ? "text-indigo-600"
                                    : "text-slate-700"
                              }`}
                            >
                              {day.getDate()}
                            </span>
                            {dayEvts.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCreateDate(day);
                                  setShowCreate(true);
                                }}
                                title="Add event on this day"
                                className="opacity-0 hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-indigo-600 text-xs font-bold px-1 rounded cursor-pointer"
                              >
                                +
                              </button>
                            )}
                          </div>

                          <div className="space-y-1 flex-1 min-w-0">
                            {dayEvts.slice(0, 3).map((ev) => (
                              <CalendarEventCard
                                key={ev.id}
                                event={ev}
                                compact
                                isSelected={featuredEvent?.id === ev.id}
                                onClick={handleSelectEvent}
                              />
                            ))}
                            {dayEvts.length > 3 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDay(day);
                                  setViewDate(day);
                                  setView("day");
                                }}
                                className="w-full text-left px-1.5 text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                              >
                                +{dayEvts.length - 3} more
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ─── WEEK VIEW ─── */}
          {view === "week" && (
            <CalendarTimeGrid
              days={weekDays}
              events={filteredEvents}
              onSelect={handleSelectEvent}
              onOpenDay={(day) => { setViewDate(day); setSelectedDay(day); setView("day"); }}
              onAdd={(day) => { setSelectedDay(day); setCreateDate(day); setShowCreate(true); }}
            />
          )}

          {/* ─── DAY VIEW ─── */}
          {view === "day" && (
            <CalendarTimeGrid
              days={[viewDate]}
              events={filteredEvents}
              onSelect={handleSelectEvent}
              onOpenDay={() => undefined}
              onAdd={(day) => { setCreateDate(day); setShowCreate(true); }}
            />
          )}

          {/* ─── AGENDA VIEW ─── */}
          {view === "agenda" && (
            <div className="p-4 space-y-4">
              {agendaMode === "actions" && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-orange-700">
                    Showing events with reminders, payment dues & appointments
                  </span>
                  <button
                    type="button"
                    onClick={() => setAgendaMode("all")}
                    className="font-bold text-orange-600 hover:underline cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}

              {agendaMode === "history" && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-emerald-800">
                    Showing past events in {fmtMonthYear(viewDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAgendaMode("all")}
                    className="font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}

              {agendaDays.length === 0 ? (
                <div className="py-12 text-center">
                  <CalendarDays className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-600 m-0">
                    {searchQuery.trim()
                      ? `No events matching "${searchQuery.trim()}" in ${fmtMonthYear(viewDate)}`
                      : agendaMode === "actions"
                        ? `No pending actions or reminders in ${fmtMonthYear(viewDate)}`
                        : agendaMode === "history"
                          ? `No past events in ${fmtMonthYear(viewDate)}`
                          : `No events scheduled in ${fmtMonthYear(viewDate)}`}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {agendaDays.map(({ date, events: dayEvts }) => (
                    <div key={date.toISOString()} className="space-y-2">
                      <div
                        className={`text-xs font-extrabold uppercase tracking-wider px-1 ${
                          isSameDay(date, today) ? "text-indigo-600" : "text-slate-500"
                        }`}
                      >
                        {date.toLocaleDateString("en-IN", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                        {isSameDay(date, today) && " · Today"}
                      </div>
                      <div className="space-y-2">
                        {dayEvts.map((ev) => (
                          <CalendarEventCard
                            key={ev.id}
                            event={ev}
                            isSelected={featuredEvent?.id === ev.id}
                            onClick={handleSelectEvent}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── Bottom Quick Links Bar ─── */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Quick Links:</span>
            <button
              type="button"
              onClick={() => applyPresetFilter(["MY_CALENDAR", "FAMILY_CALENDAR"], "agenda")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-950 hover:border-indigo-200 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-indigo-600" />
              My Schedule
            </button>
            <button
              type="button"
              onClick={() =>
                applyPresetFilter(["COMMUNITY_CALENDAR", "SPORTS_CALENDAR", "TRIP_EVENT_CALENDAR"], "month")
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-950 hover:border-indigo-200 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-violet-600" />
              Discover Activities
            </button>
            <button
              type="button"
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-950 hover:border-indigo-200 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-blue-600" />
              Calendar Sync
            </button>
            <button
              type="button"
              onClick={() => {
                handleAllCalendars();
                setAgendaMode("history");
                setView("agenda");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-indigo-950 hover:border-indigo-200 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-emerald-600" />
              Event History
            </button>
          </div>
        </div>

        {/* ─── Right: Sticky Event Details Panel ─── */}
        <aside className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden xl:sticky xl:top-20">
          {selectedDay && selectedDayEvents.length > 1 && (
            <div className="border-b border-slate-100 bg-slate-50/90 px-4 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-indigo-950">
                <span>
                  On {selectedDay.toLocaleDateString("en-IN", { month: "short", day: "numeric" })} ({selectedDayEvents.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setViewDate(selectedDay);
                    setView("day");
                  }}
                  className="text-[10.5px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Open Day
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {selectedDayEvents.map((ev) => {
                  const active = featuredEvent?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleSelectEvent(ev)}
                      className={`max-w-full truncate rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-200"
                      }`}
                    >
                      {ev.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {featuredEvent ? (
            <>
              {/* Hero Banner */}
              <div
                className="relative h-28 px-4 py-3 flex flex-col justify-between text-white"
                style={{ background: featuredCfg.bannerGradient }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-2xs ${
                      featuredEvent.isCancelled
                        ? "bg-rose-500 text-white"
                        : featuredEvent.hasReminder
                          ? "bg-emerald-500 text-white"
                          : "bg-emerald-500 text-white"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    {featuredEvent.isCancelled
                      ? "Cancelled"
                      : featuredEvent.hasReminder
                        ? "Reminder Active"
                        : "Scheduled"}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setModalEvent(featuredEvent)}
                      title="Open modal view"
                      className="rounded-lg bg-black/25 hover:bg-black/40 p-1.5 text-white transition-colors cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    {panelEvent && (
                      <button
                        type="button"
                        onClick={() => setPanelEvent(null)}
                        title="Reset selection"
                        className="rounded-lg bg-black/25 hover:bg-black/40 p-1.5 text-white transition-colors cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className="text-[11px] font-semibold text-white/90 truncate">
                    {featuredEvent.eventSource.replace(/_/g, " ")}
                  </span>
                  <span className="text-2xl leading-none drop-shadow-xs">{featuredCfg.icon}</span>
                </div>
              </div>

              {/* Event Content */}
              <div className="p-4 space-y-3.5">
                <div>
                  <h3
                    className={`m-0 text-base font-extrabold text-indigo-950 leading-snug ${
                      featuredEvent.isCancelled ? "line-through opacity-60" : ""
                    }`}
                  >
                    {featuredEvent.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border"
                      style={{
                        backgroundColor: featuredCfg.pastelBg,
                        color: featuredCfg.pastelText,
                        borderColor: featuredCfg.pastelBorder,
                      }}
                    >
                      <span>{featuredCfg.icon}</span>
                      <span>{featuredCfg.label}</span>
                    </span>
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200">
                      {featuredEvent.allDay ? "All day" : "Timed Event"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-600 pt-1">
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-indigo-950">
                        {featuredEvent.allDay
                          ? `${(featuredParticularDate ?? new Date(featuredEvent.startTime)).toLocaleDateString("en-IN", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })} · All day`
                          : fmtDatetime(featuredEvent.startTime, featuredEvent.timezone)}
                      </div>
                      {!featuredEvent.allDay && (
                        <div className="text-[11px] text-slate-500">
                          to {fmtDatetime(featuredEvent.endTime, featuredEvent.timezone)}
                        </div>
                      )}
                      {featuredRangeLabel && (
                        <div className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-indigo-600">
                          <CalendarRange className="h-3 w-3 shrink-0" />
                          <span>Schedule window: {featuredRangeLabel}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {featuredEvent.location && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <span className="text-indigo-950 font-medium break-words">
                          {featuredEvent.location}
                        </span>
                        {isAddress(featuredEvent.location) && (
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(featuredEvent.location)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 ml-1.5 text-[11px] font-semibold text-indigo-600 hover:underline"
                          >
                            Map <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {featuredEvent.description && (
                  <div className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                    <p className={`m-0 ${!expandDesc && featuredEvent.description.length > 120 ? "line-clamp-3" : ""}`}>
                      {featuredEvent.description}
                    </p>
                    {featuredEvent.description.length > 120 && (
                      <button
                        type="button"
                        onClick={() => setExpandDesc((v) => !v)}
                        className="mt-1 text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {expandDesc ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}

                {/* Reminder Control */}
                <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-950">
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-indigo-600" />
                      Event Reminder
                    </span>
                    {reminderSaved && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold">
                        <Check className="h-3 w-3" /> Saved
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Reminder lead time"
                      value={reminderVal}
                      onChange={(e) => setReminderVal(Number(e.target.value))}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-indigo-950 outline-none focus:border-indigo-600"
                    >
                      {REMINDER_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveReminder}
                      disabled={savingReminder}
                      className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {savingReminder ? "Saving..." : "Save"}
                    </button>
                    {featuredEvent.hasReminder && (
                      <button
                        type="button"
                        onClick={handleRemoveReminder}
                        disabled={savingReminder}
                        title="Remove reminder"
                        className="rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        Off
                      </button>
                    )}
                  </div>
                  {reminderError && (
                    <div className="text-[11px] font-medium text-rose-600">{reminderError}</div>
                  )}
                </div>

                {actionError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                    {actionError}
                  </div>
                )}

                {/* Primary + Personal Event Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setModalEvent(featuredEvent)}
                    className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                  >
                    Open Event Details
                  </button>

                  {featuredDeepLink && (
                    <button
                      type="button"
                      onClick={() => navigate(featuredDeepLink.to)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 py-2 text-xs font-bold text-indigo-700 transition-colors cursor-pointer"
                    >
                      <span>{featuredDeepLink.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {featuredEvent.eventSource === "PERSONAL" && (
                    confirmDeleteId === featuredEvent.id ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleDelete(featuredEvent.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-700 py-2 text-xs font-bold text-white cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditEvent(featuredEvent)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 text-xs font-semibold text-indigo-950 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(featuredEvent.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 py-2 text-xs font-semibold text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    )
                  )}
                </div>

                {/* Secondary Action Utilities */}
                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleSingleIcs(featuredEvent)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer text-center"
                  >
                    <CalendarIcon className="h-4 w-4 text-indigo-600" />
                    <span>Add to Cal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareEvent(featuredEvent)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer text-center"
                  >
                    {copiedId === featuredEvent.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Share2 className="h-4 w-4 text-slate-500" />
                    )}
                    <span>{copiedId === featuredEvent.id ? "Copied!" : "Share"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const { particularDate } = getEventDateBounds(featuredEvent);
                      setViewDate(particularDate);
                      setSelectedDay(particularDate);
                      setView("day");
                    }}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-colors cursor-pointer text-center"
                  >
                    <CalendarDays className="h-4 w-4 text-slate-500" />
                    <span>View Day</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div>
                <h3 className="m-0 text-sm font-extrabold text-indigo-950">
                  No event selected
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Pick any event on the calendar or create a new activity for your household or community.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCreateDate(selectedDay ?? viewDate);
                  setShowCreate(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Event
              </button>
            </div>
          )}

          {/* Related / Upcoming Events List */}
          {relatedEvents.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-indigo-950">Related Events</span>
                <button
                  type="button"
                  onClick={() => setView("agenda")}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="space-y-2">
                {relatedEvents.map((ev) => {
                  const cfg = CALENDAR_CONFIG[ev.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleSelectEvent(ev)}
                      className="w-full text-left rounded-xl bg-white border border-slate-200/80 hover:border-indigo-200 p-2.5 flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      <div
                        className="h-9 w-9 rounded-lg flex items-center justify-center text-base shrink-0 border"
                        style={{ backgroundColor: cfg.pastelBg, borderColor: cfg.pastelBorder }}
                      >
                        {cfg.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-indigo-950 truncate">{ev.title}</div>
                        <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {getEventDateBounds(ev).particularDate.toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}
                          {!ev.allDay &&
                            ` · ${new Date(ev.startTime).toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                              timeZone: ev.timezone || "Asia/Kolkata",
                            })}`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
        </>
      )}

      {/* Modals */}
      {modalEvent && (
        <EventDetailModal
          event={modalEvent}
          onClose={() => setModalEvent(null)}
          onEdit={(e) => {
            setEditEvent(e);
            setModalEvent(null);
          }}
          onDelete={handleDelete}
          onReminderChanged={reload}
        />
      )}

      {(showCreate || editEvent) && (
        <PersonalEventModal
          event={editEvent}
          defaultDate={createDate}
          onClose={() => {
            setShowCreate(false);
            setEditEvent(undefined);
          }}
          onSaved={() => {
            setShowCreate(false);
            setEditEvent(undefined);
            reload();
          }}
        />
      )}
    </div>
  );
}
