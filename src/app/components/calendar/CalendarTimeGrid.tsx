import { useEffect, useMemo, useState } from "react";
import { CalendarEventDto } from "../../../services/calendar/calendarService";
import { CALENDAR_CONFIG } from "./calendarConfig";

interface Props {
  days: Date[];
  events: CalendarEventDto[];
  onSelect: (event: CalendarEventDto) => void;
  onOpenDay?: (day: Date) => void;
  onAdd: (day: Date) => void;
}

const HOUR_HEIGHT = 56;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function eventMinutes(event: CalendarEventDto, day: Date) {
  const start = new Date(event.startTime);
  const end = new Date(event.endTime);
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const startMinutes = start < dayStart ? 0 : start.getHours() * 60 + start.getMinutes();
  const endMinutes = end >= dayEnd ? 24 * 60 : end.getHours() * 60 + end.getMinutes();
  return { start: startMinutes, end: Math.max(endMinutes, startMinutes + 30) };
}

function assignLanes(events: CalendarEventDto[], day: Date) {
  const sorted = events
    .filter((event) => !event.allDay)
    .map((event) => ({ event, ...eventMinutes(event, day), lane: 0 }))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const laneEnds: number[] = [];
  for (const item of sorted) {
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane === -1) lane = laneEnds.length;
    item.lane = lane;
    laneEnds[lane] = item.end;
  }
  return { items: sorted, laneCount: Math.max(1, laneEnds.length) };
}

export function CalendarTimeGrid({ days, events, onSelect, onOpenDay, onAdd }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  const today = now;
  const dayData = useMemo(() => days.map((day) => {
    const dayEvents = events.filter((event) => {
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      const dateStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
      const dateEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
      return start < dateEnd && end >= dateStart;
    });
    return { day, allDay: dayEvents.filter((event) => event.allDay), ...assignLanes(dayEvents, day) };
  }), [days, events]);

  const gridHeight = HOURS.length * HOUR_HEIGHT;
  const columns = `56px repeat(${days.length}, minmax(100px, 1fr))`;
  const hasOverlaps = dayData.some(({ laneCount }) => laneCount > 1);

  return (
    <div className="overflow-auto rounded-b-2xl" aria-label={days.length === 1 ? "Day schedule" : "Week schedule"}>
      {hasOverlaps && <div role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">Overlapping activities are shown side by side. Check times and locations before planning around both.</div>}
      <div className="min-w-[760px]">
        <div className="sticky top-0 z-20 grid border-b border-slate-200 bg-white" style={{ gridTemplateColumns: columns }}>
          <div className="border-r border-slate-100" />
          {dayData.map(({ day, allDay }) => (
            <div key={day.toISOString()} className={`border-r border-slate-100 px-2 py-2 text-center ${sameDay(day, today) ? "bg-indigo-50/60" : ""}`}>
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{DAY_NAMES[day.getDay()]}</div>
              {days.length > 1 ? <button type="button" onClick={() => onOpenDay?.(day)} aria-label={`Open ${day.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" })}`} className={`mx-auto mt-1 grid h-7 w-7 place-items-center rounded-full text-sm font-extrabold ${sameDay(day, today) ? "bg-indigo-600 text-white" : "text-[#1E255E]"}`}>{day.getDate()}</button> : <div className={`mx-auto mt-1 grid h-7 w-7 place-items-center rounded-full text-sm font-extrabold ${sameDay(day, today) ? "bg-indigo-600 text-white" : "text-[#1E255E]"}`}>{day.getDate()}</div>}
              <button type="button" onClick={() => onAdd(day)} className="mt-1 text-[10px] font-semibold text-indigo-600 hover:underline">+ Add</button>
              {allDay.length > 0 && <div className="mt-1 space-y-1 text-left">{allDay.map((event) => {
                const cfg = CALENDAR_CONFIG[event.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR;
                return <button key={event.id} type="button" onClick={() => onSelect(event)} className="block w-full truncate rounded-md border px-1.5 py-1 text-left text-[10px] font-bold" style={{ color: cfg.pastelText, borderColor: cfg.pastelBorder, background: cfg.pastelBg }}>{event.title}</button>;
              })}</div>}
            </div>
          ))}
        </div>

        <div className="grid" style={{ gridTemplateColumns: columns }}>
          <div className="relative border-r border-slate-100" style={{ height: gridHeight }}>
            {HOURS.map((hour) => <div key={hour} className="absolute right-2 -translate-y-1/2 text-[10px] text-slate-400" style={{ top: hour * HOUR_HEIGHT }}>{hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`}</div>)}
          </div>
          {dayData.map(({ day, items, laneCount }) => {
            const showNow = sameDay(day, today);
            const nowTop = (today.getHours() * 60 + today.getMinutes()) / 60 * HOUR_HEIGHT;
            return <div key={day.toISOString()} className={`relative border-r border-slate-100 ${showNow ? "bg-indigo-50/20" : ""}`} style={{ height: gridHeight }}>
              {HOURS.map((hour) => <div key={hour} className="absolute inset-x-0 border-t border-slate-100" style={{ top: hour * HOUR_HEIGHT }} />)}
              {showNow && <div className="absolute inset-x-0 z-10 border-t-2 border-rose-500" style={{ top: nowTop }}><span className="absolute -left-1.5 -top-[5px] h-2.5 w-2.5 rounded-full bg-rose-500" /></div>}
              {items.map(({ event, start, end, lane }) => {
                const cfg = CALENDAR_CONFIG[event.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR;
                const top = (start / 60) * HOUR_HEIGHT;
                const height = Math.max(((end - start) / 60) * HOUR_HEIGHT, 30);
                const width = 100 / laneCount;
                return <button key={event.id} type="button" onClick={() => onSelect(event)} title={`${event.title} · ${new Date(event.startTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`} className="absolute z-[5] overflow-hidden rounded-lg border px-1.5 py-1 text-left shadow-xs hover:brightness-[0.98]" style={{ top, height, left: `calc(${lane * width}% + 2px)`, width: `calc(${width}% - 4px)`, background: cfg.pastelBg, borderColor: cfg.pastelBorder, color: cfg.pastelText }}>
                  <span className="block truncate text-[10px] font-extrabold">{event.title}</span>
                  {height >= 44 && <span className="block truncate text-[9px]">{new Date(event.startTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}{event.location ? ` · ${event.location}` : ""}</span>}
                </button>;
              })}
            </div>;
          })}
        </div>
      </div>
    </div>
  );
}
