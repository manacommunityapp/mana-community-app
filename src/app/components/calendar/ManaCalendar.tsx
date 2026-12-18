import { useState, useMemo } from "react";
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
  RefreshCw,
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

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function fmtMonthYear(d: Date) {
  return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function fmtDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

function isAddress(loc?: string): boolean {
  if (!loc) return false;
  return loc.includes(",") || loc.toLowerCase().includes("block") || loc.length > 20;
}

function buildSingleIcs(event: CalendarEventDto): string {
  const fmtIcs = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ManaCommunity//Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@manacommunity.app`,
    `DTSTART:${fmtIcs(event.startTime)}`,
    `DTEND:${fmtIcs(event.endTime)}`,
    `SUMMARY:${event.title.replace(/\n/g, " ")}`,
    event.description ? `DESCRIPTION:${event.description.replace(/\n/g, "\\n")}` : "",
    event.location ? `LOCATION:${event.location.replace(/\n/g, " ")}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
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

function eventsOnDay(events: CalendarEventDto[], day: Date): CalendarEventDto[] {
  return events.filter((e) => {
    const start = new Date(e.startTime);
    const end = new Date(e.endTime);
    return (
      day >= new Date(start.getFullYear(), start.getMonth(), start.getDate()) &&
      day <= new Date(end.getFullYear(), end.getMonth(), end.getDate())
    );
  });
}

function agendaEvents(
  events: CalendarEventDto[],
  viewDate: Date,
  actionsOnly = false
): { date: Date; events: CalendarEventDto[] }[] {
  const start = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
  const end = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
  const source = actionsOnly
    ? events.filter(
        (e) =>
          e.hasReminder ||
          e.calendarType === "PAYMENT_DUES" ||
          e.calendarType === "APPOINTMENT_CALENDAR"
      )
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
  return days;
}

export function ManaCalendar() {
  const { viewDate, setViewDate, activeCalendars, setActiveCalendars, toggleCalendar, events, loading, error, reload } =
    useCalendar();
  const { isEventsAdmin, isSportsAdmin, hasMenuPermission } = useAuth();
  const [section, setSection] = useState<CalendarWorkspaceSection>("overview");
  const [view, setView] = useState<ViewMode>("month");
  const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
  const [panelEvent, setPanelEvent] = useState<CalendarEventDto | null>(null);
  const [modalEvent, setModalEvent] = useState<CalendarEventDto | null>(null);
  const [editEvent, setEditEvent] = useState<CalendarEventDto | undefined>(undefined);
  const [showCreate, setShowCreate] = useState(false);
  const [createDate, setCreateDate] = useState<Date | undefined>(undefined);
  const [showFilters, setShowFilters] = useState(false);
  const [actionsOnly, setActionsOnly] = useState(false);
  const [reminderVal, setReminderVal] = useState(30);
  const [savingReminder, setSavingReminder] = useState(false);
  const [reminderSaved, setReminderSaved] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandDesc, setExpandDesc] = useState(false);

  const canManageEvents = isEventsAdmin || hasMenuPermission("events", "update");
  const canManageSports = isSportsAdmin || hasMenuPermission("sports", "update");
  const canManageCalendar = canManageEvents || canManageSports;

  const cells = useMemo(() => getMonthCells(viewDate), [viewDate.getFullYear(), viewDate.getMonth()]);
  const today = new Date();
  const weekDays = useMemo(
    () => getWeekDays(viewDate),
    [viewDate.getFullYear(), viewDate.getMonth(), viewDate.getDate()]
  );
  const weekEnd = weekDays[6];

  const todayCount = eventsOnDay(events, today).length;
  const monthEvents = useMemo(() => {
    const startOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
    const endOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0, 23, 59, 59);
    return events.filter((event) => {
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      return start <= endOfMonth && end >= startOfMonth;
    });
  }, [events, viewDate.getFullYear(), viewDate.getMonth()]);

  const monthCount = monthEvents.length;
  const weekCount = events.filter((event) =>
    weekDays.some((day) => eventsOnDay([event], day).length > 0)
  ).length;
  const pendingActionCount = monthEvents.filter(
    (e) => e.hasReminder || e.calendarType === "PAYMENT_DUES"
  ).length;

  const handleAllCalendars = () => setActiveCalendars([]);

  const applyPresetFilter = (targets: CalendarType[], nextView?: ViewMode) => {
    setActiveCalendars(targets);
    setActionsOnly(false);
    if (nextView) setView(nextView);
  };

  const handleSectionChange = (next: CalendarWorkspaceSection) => {
    setSection(next);
    setActionsOnly(false);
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
        ? fmtDate(weekDays[0])
        : view === "day"
          ? fmtDate(viewDate)
          : fmtDate(new Date(viewDate.getFullYear(), viewDate.getMonth(), 1));
    const to =
      view === "week"
        ? fmtDate(weekEnd)
        : view === "day"
          ? fmtDate(viewDate)
          : fmtDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0));
    window.location.href = calendarService.exportIcsUrl(
      from,
      to,
      activeCalendars.length ? activeCalendars : undefined
    );
  };

  const handleDelete = async (id: string) => {
    try {
      await calendarService.deletePersonal(id);
      if (panelEvent?.id === id) setPanelEvent(null);
      if (modalEvent?.id === id) setModalEvent(null);
      reload();
    } catch {
      // silent
    }
  };

  const selectedDayEvents = selectedDay
    ? eventsOnDay(events, selectedDay).sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];
  const agendaDays = useMemo(
    () => agendaEvents(events, viewDate, actionsOnly),
    [events, viewDate.getFullYear(), viewDate.getMonth(), actionsOnly]
  );

  // Featured event shown in right-hand Event Details drawer
  const featuredEvent = useMemo(() => {
    if (panelEvent) {
      const fresh = events.find((e) => e.id === panelEvent.id);
      if (fresh) return fresh;
    }
    if (selectedDayEvents.length > 0) return selectedDayEvents[0];
    const now = Date.now();
    const upcoming = [...monthEvents]
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .find((e) => new Date(e.endTime).getTime() >= now);
    return upcoming ?? monthEvents[0] ?? events[0] ?? null;
  }, [panelEvent, selectedDayEvents, monthEvents, events]);

  const relatedEvents = useMemo(() => {
    return [...monthEvents]
      .filter((e) => e.id !== featuredEvent?.id)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .slice(0, 3);
  }, [monthEvents, featuredEvent]);

  const handleSelectEvent = (ev: CalendarEventDto) => {
    setPanelEvent(ev);
    setSelectedDay(new Date(ev.startTime));
    setExpandDesc(false);
    setReminderSaved(false);
  };

  const handleSaveReminder = async () => {
    if (!featuredEvent) return;
    setSavingReminder(true);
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
      // silent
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
  const sectionTitle = section === "my-schedule" ? "My Schedule" : section === "discover" ? "Discover Activities" : section === "admin" ? "Admin Calendar" : "Community Calendar";
  const sectionSubtitle = section === "admin" ? "Organizer tools for your source modules" : section === "my-schedule" ? "Your personal, family and registered activities" : section === "discover" ? "Explore what is happening in your community" : "Discover, plan and participate in community activities";

  return (
    <div className="max-w-[1440px] mx-auto px-2 sm:px-4 py-3 text-left font-sans space-y-4">
      {/* ─── Header Row ─── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#4F46E5] shadow-2xs shrink-0">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="m-0 text-xl sm:text-2xl font-extrabold text-[#1E255E] tracking-tight leading-tight truncate">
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
            className="inline-flex items-center justify-center h-9.5 w-9.5 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[#4F46E5] hover:border-indigo-200 transition-colors cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-[#4F46E5]" : ""}`} />
          </button>
          <button
            type="button"
            onClick={handleExportIcs}
            className="hidden sm:inline-flex items-center gap-1.5 h-9.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-[#4F46E5] transition-colors cursor-pointer shadow-2xs"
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
            className="inline-flex items-center gap-1.5 h-9.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 text-xs font-bold text-white shadow-sm shadow-indigo-500/20 transition-all cursor-pointer active:scale-[0.99]"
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
          onSelect={openCollectionEvent}
          onCreate={() => { setCreateDate(undefined); setShowCreate(true); }}
        />
      ) : section === "admin" && canManageCalendar ? (
        <AdminCalendarPage events={events} canManageEvents={canManageEvents} canManageSports={canManageSports} />
      ) : (
        <>

      {/* ─── 4 Pastel KPI Summary Cards ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Sky Blue */}
        <button
          type="button"
          onClick={() => {
            const now = new Date();
            setViewDate(now);
            setSelectedDay(now);
            setActionsOnly(false);
            setView("day");
          }}
          className="text-left rounded-2xl bg-[#EAF4FF] border border-[#CFE3FF] px-4 py-3.5 transition-all hover:shadow-sm hover:border-[#A7CCFF] cursor-pointer group"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#D6E9FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-slate-600 truncate">Today&apos;s Activities</div>
              <div className="text-2xl font-extrabold text-[#1E255E] leading-tight mt-0.5">{todayCount}</div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] mt-1 group-hover:translate-x-0.5 transition-transform">
                <span>View today</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </button>

        {/* Card 2: Mint Green */}
        <button
          type="button"
          onClick={() => {
            setActionsOnly(false);
            setView("week");
          }}
          className="text-left rounded-2xl bg-[#E7F9F1] border border-[#BBEBD5] px-4 py-3.5 transition-all hover:shadow-sm hover:border-[#8ADDB8] cursor-pointer group"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#CCF3E1] text-[#059669] flex items-center justify-center shrink-0">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-slate-600 truncate">This Week</div>
              <div className="text-2xl font-extrabold text-[#1E255E] leading-tight mt-0.5">{weekCount}</div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669] mt-1 group-hover:translate-x-0.5 transition-transform">
                <span>View week</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </button>

        {/* Card 3: Soft Lavender */}
        <button
          type="button"
          onClick={() => {
            setActionsOnly(false);
            setView("agenda");
          }}
          className="text-left rounded-2xl bg-[#F3EAFF] border border-[#DFCCFF] px-4 py-3.5 transition-all hover:shadow-sm hover:border-[#C7A8FF] cursor-pointer group"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#E5D5FF] text-[#6D28D9] flex items-center justify-center shrink-0">
              <ListChecks className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-slate-600 truncate">Community Activities</div>
              <div className="text-2xl font-extrabold text-[#1E255E] leading-tight mt-0.5">{monthCount}</div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D28D9] mt-1 group-hover:translate-x-0.5 transition-transform">
                <span>View month</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </button>

        {/* Card 4: Soft Peach */}
        <button
          type="button"
          onClick={() => {
            setActionsOnly(true);
            setView("agenda");
          }}
          className="text-left rounded-2xl bg-[#FFF2E2] border border-[#FEDCB8] px-4 py-3.5 transition-all hover:shadow-sm hover:border-[#FBC58B] cursor-pointer group"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#FFE3C2] text-[#EA580C] flex items-center justify-center shrink-0">
              <Bell className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-slate-600 truncate">Pending Actions</div>
              <div className="text-2xl font-extrabold text-[#1E255E] leading-tight mt-0.5">
                {pendingActionCount}
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#EA580C] mt-1 group-hover:translate-x-0.5 transition-transform">
                <span>View actions</span>
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </button>
      </div>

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
                  onClick={() => setViewDate(shiftDate(viewDate, view, -1))}
                  aria-label="Previous period"
                  className="p-1.5 text-slate-500 hover:text-[#1E255E] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="w-px h-4 bg-slate-200" />
                <button
                  type="button"
                  onClick={() => setViewDate(shiftDate(viewDate, view, 1))}
                  aria-label="Next period"
                  className="p-1.5 text-slate-500 hover:text-[#1E255E] hover:bg-slate-50 transition-colors cursor-pointer"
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
                className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#1E255E] transition-colors cursor-pointer"
              >
                Today
              </button>

              <h2 className="m-0 text-base sm:text-lg font-extrabold text-[#1E255E] ml-1">
                {rangeLabel}
              </h2>
              {loading && <Loader2 className="h-4 w-4 text-[#4F46E5] animate-spin" />}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* View Switcher */}
              <div className="inline-flex items-center rounded-xl bg-[#F4F6FB] border border-slate-200/80 p-1">
                {(["month", "week", "day", "agenda"] as ViewMode[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      if (v !== "agenda") setActionsOnly(false);
                      setView(v);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      view === v
                        ? "bg-[#4F46E5] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#1E255E]"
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
                    ? "bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5]"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeCalendars.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-[#4F46E5] text-white px-1.5 py-0.2 text-[10px] font-bold">
                    {activeCalendars.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Expandable Category Filters Bar */}
          {showFilters && (
            <div className="px-4 py-2.5 bg-[#FAFBFD] border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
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
              <div className="grid grid-cols-7 bg-[#F8FAFE] border-b border-slate-100">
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
                    ? eventsOnDay(events, day).sort((a, b) => a.startTime.localeCompare(b.startTime))
                    : [];

                  return (
                    <div
                      key={idx}
                      onClick={() => day && setSelectedDay(day)}
                      className={`min-h-[104px] sm:min-h-[118px] p-1.5 border-b border-r border-slate-100 flex flex-col gap-1 transition-colors ${
                        day ? "cursor-pointer" : "bg-slate-50/40"
                      } ${isSelected ? "bg-[#F4F6FF]" : day ? "bg-white hover:bg-[#FAFBFD]" : ""}`}
                    >
                      {day && (
                        <>
                          <div className="flex items-center justify-between px-0.5 mb-0.5">
                            <span
                              className={`inline-flex items-center justify-center text-xs font-bold ${
                                isToday
                                  ? "h-6 w-6 rounded-full bg-[#4F46E5] text-white shadow-xs"
                                  : isSelected
                                    ? "text-[#4F46E5]"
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
                                className="opacity-0 hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-[#4F46E5] text-xs font-bold px-1 rounded cursor-pointer"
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
                                className="w-full text-left px-1.5 text-[10px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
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
              events={events}
              onSelect={handleSelectEvent}
              onOpenDay={(day) => { setViewDate(day); setSelectedDay(day); setView("day"); }}
              onAdd={(day) => { setSelectedDay(day); setCreateDate(day); setShowCreate(true); }}
            />
          )}

          {/* ─── DAY VIEW ─── */}
          {view === "day" && (
            <CalendarTimeGrid
              days={[viewDate]}
              events={events}
              onSelect={handleSelectEvent}
              onOpenDay={() => undefined}
              onAdd={(day) => { setCreateDate(day); setShowCreate(true); }}
            />
          )}

          {/* ─── AGENDA VIEW ─── */}
          {view === "agenda" && (
            <div className="p-4 space-y-4">
              {actionsOnly && (
                <div className="rounded-xl bg-[#FFF2E2] border border-[#FEDCB8] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#C2410C]">
                    Showing events with reminders, payment dues & appointments
                  </span>
                  <button
                    type="button"
                    onClick={() => setActionsOnly(false)}
                    className="font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Show all
                  </button>
                </div>
              )}

              {agendaDays.length === 0 ? (
                <div className="py-12 text-center">
                  <CalendarDays className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-600 m-0">
                    {actionsOnly
                      ? `No pending actions or reminders in ${fmtMonthYear(viewDate)}`
                      : `No events scheduled in ${fmtMonthYear(viewDate)}`}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {agendaDays.map(({ date, events: dayEvts }) => (
                    <div key={date.toISOString()} className="space-y-2">
                      <div
                        className={`text-xs font-extrabold uppercase tracking-wider px-1 ${
                          isSameDay(date, today) ? "text-[#4F46E5]" : "text-slate-500"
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
          <div className="px-4 py-2.5 bg-[#FAFBFD] border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 mr-1">Quick Links:</span>
            <button
              type="button"
              onClick={() => applyPresetFilter(["MY_CALENDAR", "FAMILY_CALENDAR"], "agenda")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#1E255E] hover:border-indigo-200 hover:text-[#4F46E5] transition-colors cursor-pointer"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
              My Schedule
            </button>
            <button
              type="button"
              onClick={() =>
                applyPresetFilter(["COMMUNITY_CALENDAR", "SPORTS_CALENDAR", "TRIP_EVENT_CALENDAR"], "month")
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#1E255E] hover:border-indigo-200 hover:text-[#4F46E5] transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#7C3AED]" />
              Discover Activities
            </button>
            <button
              type="button"
              onClick={handleExportIcs}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#1E255E] hover:border-indigo-200 hover:text-[#4F46E5] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#2563EB]" />
              Calendar Sync
            </button>
            <button
              type="button"
              onClick={() => {
                handleAllCalendars();
                setActionsOnly(false);
                setView("agenda");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-[#1E255E] hover:border-indigo-200 hover:text-[#4F46E5] transition-colors cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-[#059669]" />
              Event History
            </button>
          </div>
        </div>

        {/* ─── Right: Sticky Event Details Panel ─── */}
        <aside className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden xl:sticky xl:top-20">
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
                    className={`m-0 text-base font-extrabold text-[#1E255E] leading-snug ${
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
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]">
                      {featuredEvent.allDay ? "All day" : "Timed Event"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-600 pt-1">
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1E255E]">
                        {featuredEvent.allDay
                          ? "All day event"
                          : fmtDatetime(featuredEvent.startTime, featuredEvent.timezone)}
                      </div>
                      {!featuredEvent.allDay && (
                        <div className="text-[11px] text-slate-500">
                          to {fmtDatetime(featuredEvent.endTime, featuredEvent.timezone)}
                        </div>
                      )}
                    </div>
                  </div>

                  {featuredEvent.location && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <span className="text-[#1E255E] font-medium break-words">
                          {featuredEvent.location}
                        </span>
                        {isAddress(featuredEvent.location) && (
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(featuredEvent.location)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 ml-1.5 text-[11px] font-semibold text-[#4F46E5] hover:underline"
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
                        className="mt-1 text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
                      >
                        {expandDesc ? "Show less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}

                {/* Reminder Control */}
                <div className="rounded-xl bg-[#F6F8FF] border border-indigo-100 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#1E255E]">
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-[#4F46E5]" />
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
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#1E255E] outline-none focus:border-[#4F46E5]"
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
                      className="rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {savingReminder ? "Saving..." : "Save"}
                    </button>
                  </div>
                </div>

                {/* Primary + Personal Event Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setModalEvent(featuredEvent)}
                    className="w-full rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                  >
                    Open Event Details
                  </button>

                  {featuredEvent.eventSource === "PERSONAL" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setEditEvent(featuredEvent)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 text-xs font-semibold text-[#1E255E] cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(featuredEvent.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 py-2 text-xs font-semibold text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Secondary Action Utilities */}
                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleSingleIcs(featuredEvent)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#4F46E5] transition-colors cursor-pointer text-center"
                  >
                    <CalendarIcon className="h-4 w-4 text-[#4F46E5]" />
                    <span>Add to Cal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareEvent(featuredEvent)}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#4F46E5] transition-colors cursor-pointer text-center"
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
                      const d = new Date(featuredEvent.startTime);
                      setViewDate(d);
                      setSelectedDay(d);
                      setView("day");
                    }}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-[#4F46E5] transition-colors cursor-pointer text-center"
                  >
                    <CalendarDays className="h-4 w-4 text-slate-500" />
                    <span>View Day</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div>
                <h3 className="m-0 text-sm font-extrabold text-[#1E255E]">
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Create Event
              </button>
            </div>
          )}

          {/* Related / Upcoming Events List */}
          {relatedEvents.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-3 bg-[#FAFBFD] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1E255E]">Related Events</span>
                <button
                  type="button"
                  onClick={() => setView("agenda")}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#4F46E5] hover:underline cursor-pointer"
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
                        <div className="text-xs font-bold text-[#1E255E] truncate">{ev.title}</div>
                        <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {new Date(ev.startTime).toLocaleDateString("en-IN", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}
                          {!ev.allDay &&
                            ` · ${new Date(ev.startTime).toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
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
