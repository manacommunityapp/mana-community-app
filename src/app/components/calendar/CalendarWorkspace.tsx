import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Compass, ShieldCheck, Search } from "lucide-react";
import { Link } from "react-router";
import { CalendarEventDto, CalendarType } from "../../../services/calendar/calendarService";
import { CalendarEventCard } from "./CalendarEventCard";
import { CALENDAR_CONFIG } from "./calendarConfig";
import { getEventDateBounds } from "./calendarDateUtils";

export type CalendarWorkspaceSection = "overview" | "calendar" | "my-schedule" | "discover" | "admin";

const SECTIONS: { id: CalendarWorkspaceSection; label: string; icon: typeof CalendarDays }[] = [
  { id: "overview", label: "Overview", icon: CalendarDays },
  { id: "calendar", label: "Calendar", icon: CalendarCheck },
  { id: "my-schedule", label: "My Schedule", icon: CalendarCheck },
  { id: "discover", label: "Discover", icon: Compass },
];

interface NavigationProps {
  active: CalendarWorkspaceSection;
  canManage: boolean;
  onChange: (section: CalendarWorkspaceSection) => void;
}

export function CalendarWorkspaceNavigation({ active, canManage, onChange }: NavigationProps) {
  const sections = canManage ? [...SECTIONS, { id: "admin" as const, label: "Admin Calendar", icon: ShieldCheck }] : SECTIONS;
  return (
    <nav aria-label="Calendar sections" className="flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
      {sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={active === id ? "page" : undefined} onClick={() => onChange(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${active === id ? "bg-[#4F46E5] text-white shadow-xs" : "text-slate-600 hover:bg-slate-50 hover:text-[#1E255E]"}`}><Icon className="h-3.5 w-3.5" />{label}</button>)}
    </nav>
  );
}

interface CollectionProps {
  section: "my-schedule" | "discover";
  events: CalendarEventDto[];
  loading: boolean;
  rangeLabel?: string;
  onPrevPeriod?: () => void;
  onNextPeriod?: () => void;
  onToday?: () => void;
  onSelect: (event: CalendarEventDto) => void;
  onCreate: () => void;
}

export function CalendarCollectionPage({ section, events, loading, rangeLabel, onPrevPeriod, onNextPeriod, onToday, onSelect, onCreate }: CollectionProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CalendarType | "ALL">("ALL");
  const discovery = section === "discover";
  const visibleEvents = useMemo(() => events
    .filter((event) => category === "ALL" || event.calendarType === category)
    .filter((event) => !query.trim() || `${event.title} ${event.description ?? ""} ${event.location ?? ""}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.startTime.localeCompare(b.startTime)), [events, category, query]);
  const availableCategories = [...new Set(events.map((event) => event.calendarType))];

  return (
    <section className="space-y-4" aria-labelledby="calendar-collection-title">
      <div className={`rounded-2xl border p-5 sm:p-6 ${discovery ? "border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50" : "border-indigo-200 bg-gradient-to-r from-indigo-50 to-sky-50"}`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-indigo-600">{discovery ? "Community activities" : "Your calendar"}</div>
            <h2 id="calendar-collection-title" className="mb-1 mt-1 text-xl font-extrabold text-[#1E255E]">{discovery ? "Discover activities" : "My Schedule"}</h2>
            <p className="m-0 max-w-2xl text-xs leading-relaxed text-slate-600">{discovery ? "Browse events, sports and trips published by the modules you already use." : "See your personal and family events alongside activities you have registered for."}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {rangeLabel && onPrevPeriod && onNextPeriod && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-white/80 bg-white/90 px-1.5 py-1 text-xs font-bold text-[#1E255E]">
                <button type="button" onClick={onPrevPeriod} aria-label="Previous month" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-700 cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
                <span className="px-1.5">{rangeLabel}</span>
                <button type="button" onClick={onNextPeriod} aria-label="Next month" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-700 cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
                {onToday && <button type="button" onClick={onToday} className="ml-1 rounded-lg border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer">Today</button>}
              </div>
            )}
            {!discovery && <div className="rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-600"><span className="font-extrabold text-[#1E255E]">{visibleEvents.length}</span> items in this period</div>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="relative min-w-[210px] flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={discovery ? "Search activities" : "Search your schedule"} className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-[#1E255E] outline-none focus:border-indigo-400" />
          </label>
          <select aria-label="Filter by calendar category" value={category} onChange={(event) => setCategory(event.target.value as CalendarType | "ALL")} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#1E255E] outline-none focus:border-indigo-400">
            <option value="ALL">All categories</option>
            {availableCategories.map((type) => <option key={type} value={type}>{CALENDAR_CONFIG[type]?.label ?? type}</option>)}
          </select>
          {discovery && <button type="button" onClick={onCreate} className="rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4338CA]">Add personal event</button>}
        </div>
      </div>

      {loading ? <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">Loading calendar activities…</div> : visibleEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <CalendarDays className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mb-1 mt-3 text-sm font-bold text-[#1E255E]">{discovery ? "No activities match those filters" : "Nothing on your schedule yet"}</p>
          <p className="m-0 text-xs text-slate-500">{discovery ? "Try another category or search term." : "Personal, family, sports and appointment calendars appear here when they have events."}</p>
          {!discovery && <button type="button" onClick={onCreate} className="mt-4 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white">Create a personal event</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{visibleEvents.map((event) => {
          const { particularDate } = getEventDateBounds(event);
          const dateBadge = particularDate.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" });
          return <article key={event.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs transition-shadow hover:shadow-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full px-2.5 py-1 text-[10px] font-extrabold" style={{ background: CALENDAR_CONFIG[event.calendarType]?.pastelBg, color: CALENDAR_CONFIG[event.calendarType]?.pastelText }}>{CALENDAR_CONFIG[event.calendarType]?.icon} {CALENDAR_CONFIG[event.calendarType]?.label}</span>
              <span className="text-[11px] font-bold text-slate-500">{dateBadge}</span>
            </div>
            {event.hasReminder && <span className="text-[10px] font-semibold text-emerald-700">Reminder set</span>}
          </div>
          <CalendarEventCard event={event} onClick={onSelect} />
          {event.isCancelled && <div className="mt-1 text-[10px] font-bold uppercase tracking-wide text-rose-600">Cancelled by organizer</div>}
        </article>;
        })}</div>
      )}
    </section>
  );
}

interface AdminProps {
  events: CalendarEventDto[];
  canManageEvents: boolean;
  canManageSports: boolean;
}

export function AdminCalendarPage({ events, canManageEvents, canManageSports }: AdminProps) {
  const counts = useMemo(() => events.reduce((acc, event) => {
    acc[event.calendarType] = (acc[event.calendarType] ?? 0) + 1;
    return acc;
  }, {} as Partial<Record<CalendarType, number>>), [events]);
  const modules = [
    { title: "Community events", detail: "Create events, review registrations and update published schedules.", href: "/events", visible: canManageEvents, type: "COMMUNITY_CALENDAR" as CalendarType },
    { title: "Sports schedule", detail: "Manage tournaments, fixtures and player registrations.", href: "/sports", visible: canManageSports, type: "SPORTS_CALENDAR" as CalendarType },
  ].filter((module) => module.visible);

  return <section className="space-y-4" aria-labelledby="admin-calendar-title">
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><ShieldCheck className="h-5 w-5" /></span><div><h2 id="admin-calendar-title" className="m-0 text-xl font-extrabold text-[#1E255E]">Organizer calendar</h2><p className="mb-0 mt-1 text-xs text-slate-500">Manage activities in their source modules. Calendar aggregates schedules and keeps registrations with their owning module.</p></div></div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">{modules.map((module) => <div key={module.href} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between gap-2"><div className="text-sm font-extrabold text-[#1E255E]">{module.title}</div><span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500">{counts[module.type] ?? 0} calendar items</span></div>
        <p className="mb-3 mt-1 text-xs leading-relaxed text-slate-500">{module.detail}</p>
        <Link to={module.href} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800">Open module <ArrowUpRight className="h-3.5 w-3.5" /></Link>
      </div>)}</div>
      {modules.length === 0 && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">Your account does not have an event-management permission.</div>}
    </div>
    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs leading-relaxed text-indigo-900">Approvals, venue conflicts, attendee lists and audit history remain managed by the existing Events and Sports workflows. This calendar does not create duplicate records or grant additional permissions.</div>
  </section>;
}
