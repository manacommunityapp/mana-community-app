import { MapPin, Clock, Bell, CalendarRange } from "lucide-react";
import { CalendarEventDto } from "../../../services/calendar/calendarService";
import { CALENDAR_CONFIG } from "./calendarConfig";
import { formatEventDateRangeLabel } from "./calendarDateUtils";

interface Props {
  event: CalendarEventDto;
  compact?: boolean;
  isSelected?: boolean;
  onClick: (event: CalendarEventDto) => void;
}

function fmtTime(iso: string, tz: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: tz || "Asia/Kolkata",
    });
  } catch {
    return "";
  }
}

export function CalendarEventCard({ event, compact = false, isSelected = false, onClick }: Props) {
  const cfg = CALENDAR_CONFIG[event.calendarType] ?? CALENDAR_CONFIG.COMMUNITY_CALENDAR;
  const accentColor = event.color || cfg.color;
  const startLabel = event.allDay ? "All day" : fmtTime(event.startTime, event.timezone);
  const rangeLabel = formatEventDateRangeLabel(event);

  if (compact) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick(event);
        }}
        title={`${event.title}${startLabel ? ` · ${startLabel}` : ""}${rangeLabel ? ` (${rangeLabel})` : ""}`}
        className={`w-full text-left rounded-[7px] px-1.5 py-1 border transition-all cursor-pointer group ${
          isSelected ? "ring-2 ring-[#4F46E5] ring-offset-1" : "hover:brightness-97"
        }`}
        style={{
          backgroundColor: cfg.pastelBg,
          borderColor: cfg.pastelBorder,
          borderLeftWidth: 3,
          borderLeftColor: accentColor,
          opacity: event.isCancelled ? 0.55 : 1,
        }}
      >
        <div
          className={`flex items-center gap-1 text-[11px] font-semibold leading-tight truncate ${
            event.isCancelled ? "line-through" : ""
          }`}
          style={{ color: cfg.pastelText }}
        >
          <span className="truncate flex-1">{event.title}</span>
          {event.hasReminder && <Bell className="h-2.5 w-2.5 shrink-0 opacity-80" />}
        </div>
        {(startLabel || rangeLabel) && (
          <div className="text-[9.5px] font-medium opacity-80 truncate leading-tight mt-0.5" style={{ color: cfg.pastelText }}>
            {rangeLabel ? `${startLabel} · ${rangeLabel}` : startLabel}
          </div>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onClick(event)}
      className={`w-full text-left rounded-xl p-3 border transition-all cursor-pointer flex items-start gap-3 bg-white ${
        isSelected
          ? "border-[#4F46E5] ring-2 ring-[#4F46E5]/15 shadow-sm"
          : "border-slate-200/85 hover:border-indigo-200 hover:shadow-xs"
      }`}
      style={{
        borderLeftWidth: 4,
        borderLeftColor: accentColor,
        opacity: event.isCancelled ? 0.65 : 1,
      }}
    >
      <div
        className="h-9 w-9 rounded-lg flex items-center justify-center text-sm shrink-0 border"
        style={{ backgroundColor: cfg.pastelBg, borderColor: cfg.pastelBorder }}
      >
        {cfg.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
            style={{ backgroundColor: cfg.pastelBg, color: cfg.pastelText, borderColor: cfg.pastelBorder }}
          >
            {cfg.label}
          </span>
          {event.isCancelled && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
              Cancelled
            </span>
          )}
          {event.hasReminder && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4F46E5] bg-[#EEF2FF] px-1.5 py-0.5 rounded-full">
              <Bell className="h-2.5 w-2.5" /> Reminder
            </span>
          )}
        </div>

        <div
          className={`text-sm font-bold text-[#1E255E] mt-1 truncate ${
            event.isCancelled ? "line-through" : ""
          }`}
        >
          {event.title}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3 text-slate-400" />
            {event.allDay
              ? "All day"
              : `${fmtTime(event.startTime, event.timezone)} – ${fmtTime(event.endTime, event.timezone)}`}
          </span>
          {rangeLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              <CalendarRange className="h-2.5 w-2.5 text-slate-400" />
              {rangeLabel}
            </span>
          )}
          {event.location && (
            <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
              <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
              <span className="truncate">{event.location}</span>
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
