import type { CalendarEventDto } from "../../../services/calendar/calendarService";

const UTC_MIDNIGHT_RE = /T00:00:00(?:\.000)?Z$/;

export function fmtLocalDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Resolves the inclusive local start date, inclusive local end date, and particular
 * calendar date on which an event should be displayed.
 *
 * Backend adapters emit `allDay` UTC events with exclusive midnight `endTime`
 * (`eventEnd.plusDays(1)` at 00:00Z). Normalizing exclusive midnight prevents a
 * single-day event from spilling onto the next day in positive timezones (e.g. IST),
 * and anchoring multi-day tournaments/events to their start date ensures they appear
 * on their particular date rather than flooding every day from start to end date.
 */
export function getEventDateBounds(event: CalendarEventDto): {
  startDay: Date;
  endDay: Date;
  particularDate: Date;
  isMultiDay: boolean;
} {
  const startRaw = new Date(event.startTime);
  const endRaw = new Date(event.endTime || event.startTime);

  if (Number.isNaN(startRaw.getTime())) {
    const fallback = startOfLocalDay(new Date());
    return { startDay: fallback, endDay: fallback, particularDate: fallback, isMultiDay: false };
  }

  const useUtcCalendarDate =
    event.allDay &&
    (event.timezone === "UTC" || UTC_MIDNIGHT_RE.test(event.startTime));

  if (useUtcCalendarDate) {
    const startDay = new Date(
      startRaw.getUTCFullYear(),
      startRaw.getUTCMonth(),
      startRaw.getUTCDate()
    );
    const validEnd = Number.isNaN(endRaw.getTime()) ? startRaw : endRaw;
    const isExclusiveMidnight =
      validEnd.getTime() > startRaw.getTime() &&
      validEnd.getUTCHours() === 0 &&
      validEnd.getUTCMinutes() === 0 &&
      validEnd.getUTCSeconds() === 0 &&
      validEnd.getUTCMilliseconds() === 0;
    const adjustedEnd = isExclusiveMidnight
      ? new Date(validEnd.getTime() - 1)
      : validEnd;
    const endDay = new Date(
      adjustedEnd.getUTCFullYear(),
      adjustedEnd.getUTCMonth(),
      adjustedEnd.getUTCDate()
    );
    const normalizedEnd = endDay < startDay ? startDay : endDay;
    return {
      startDay,
      endDay: normalizedEnd,
      particularDate: startDay,
      isMultiDay: normalizedEnd.getTime() > startDay.getTime(),
    };
  }

  const startDay = startOfLocalDay(startRaw);
  const validEnd = Number.isNaN(endRaw.getTime()) ? startRaw : endRaw;
  const isExclusiveLocalMidnight =
    event.allDay &&
    validEnd.getTime() > startRaw.getTime() &&
    validEnd.getHours() === 0 &&
    validEnd.getMinutes() === 0 &&
    validEnd.getSeconds() === 0 &&
    validEnd.getMilliseconds() === 0;
  const adjustedEnd = isExclusiveLocalMidnight
    ? new Date(validEnd.getTime() - 1)
    : validEnd;
  const endDay = startOfLocalDay(adjustedEnd);
  const normalizedEnd = endDay < startDay ? startDay : endDay;

  return {
    startDay,
    endDay: normalizedEnd,
    particularDate: startDay,
    isMultiDay: normalizedEnd.getTime() > startDay.getTime(),
  };
}

export function isEventOnDay(event: CalendarEventDto, day: Date): boolean {
  const { particularDate } = getEventDateBounds(event);
  return isSameDay(particularDate, day);
}

export function eventsOnDay(events: CalendarEventDto[], day: Date): CalendarEventDto[] {
  return events.filter((e) => isEventOnDay(e, day));
}

export function isEventInMonth(event: CalendarEventDto, year: number, month: number): boolean {
  const { particularDate } = getEventDateBounds(event);
  return particularDate.getFullYear() === year && particularDate.getMonth() === month;
}

export function formatEventDateRangeLabel(event: CalendarEventDto): string | null {
  const { startDay, endDay, isMultiDay } = getEventDateBounds(event);
  if (!isMultiDay) return null;
  const sameYear = startDay.getFullYear() === endDay.getFullYear();
  const startLabel = startDay.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
  const endLabel = endDay.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `${startLabel} – ${endLabel}`;
}

export function isActionableEvent(event: CalendarEventDto): boolean {
  return (
    event.hasReminder ||
    event.calendarType === "PAYMENT_DUES" ||
    event.calendarType === "APPOINTMENT_CALENDAR"
  );
}

export function isAddress(loc?: string): boolean {
  if (!loc) return false;
  return (
    loc.includes(",") ||
    loc.toLowerCase().includes("block") ||
    /^\d|^[A-Z][a-z]+,/.test(loc) ||
    loc.length > 20
  );
}

export function buildSingleIcs(event: CalendarEventDto): string {
  const esc = (s: string) => s.replace(/[,;\\]/g, "\\$&").replace(/\n/g, "\\n");
  const dtFmt = (iso: string) =>
    new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

  const { startDay, endDay } = getEventDateBounds(event);
  const nextAfterEnd = new Date(endDay.getFullYear(), endDay.getMonth(), endDay.getDate() + 1);
  const ymd = (d: Date) => fmtLocalDate(d).replace(/-/g, "");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ManaCommunity//Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${event.id.replace(/:/g, "-")}@manacommunity.app`,
    `DTSTAMP:${dtFmt(new Date().toISOString())}`,
    event.allDay ? `DTSTART;VALUE=DATE:${ymd(startDay)}` : `DTSTART:${dtFmt(event.startTime)}`,
    event.allDay ? `DTEND;VALUE=DATE:${ymd(nextAfterEnd)}` : `DTEND:${dtFmt(event.endTime)}`,
    `SUMMARY:${esc(event.title)}`,
    event.description ? `DESCRIPTION:${esc(event.description)}` : "",
    event.location ? `LOCATION:${esc(event.location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}

export function getPersonalEventNumericId(event: CalendarEventDto): string {
  if (event.sourceId && /^\d+$/.test(event.sourceId)) return event.sourceId;
  const parts = (event.id || "").split(":");
  if (parts.length >= 2 && /^\d+$/.test(parts[1])) return parts[1];
  return event.sourceId || event.id;
}

export interface EventDeepLink {
  to: string;
  label: string;
}

export function resolveEventDeepLink(event: CalendarEventDto): EventDeepLink | null {
  const type = (event.deepLinkType || "").toUpperCase();
  if (type === "SPORTS_TOURNAMENT" || event.calendarType === "SPORTS_CALENDAR") {
    const numericSource = /^\d+$/.test(event.sourceId || "") ? event.sourceId : "";
    return {
      to: numericSource ? `/sports/schedule/${numericSource}` : "/sports/schedule",
      label: "Open Sports Schedule",
    };
  }
  if (type === "EVENT" || event.calendarType === "COMMUNITY_CALENDAR") {
    return { to: "/events", label: "Open Events" };
  }
  if (type === "TRIP" || event.calendarType === "TRIP_EVENT_CALENDAR") {
    return { to: "/trips", label: "Open Trips" };
  }
  if (type === "HEALTH_APPOINTMENT" || event.calendarType === "APPOINTMENT_CALENDAR") {
    return { to: "/health", label: "Open Appointments" };
  }
  if (type === "PAYMENT_ORDER" || event.calendarType === "PAYMENT_DUES") {
    return { to: "/payments", label: "Open Payments" };
  }
  if (type === "RESOURCE_BOOKING") {
    return { to: "/bookings", label: "Open Bookings" };
  }
  if (type === "HOME_SERVICE" || event.calendarType === "STAFF_SCHEDULE") {
    return { to: "/home-services/bookings", label: "Open Service Bookings" };
  }
  return null;
}
