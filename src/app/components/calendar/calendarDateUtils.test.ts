import { describe, expect, it } from "vitest";
import type { CalendarEventDto } from "../../../services/calendar/calendarService";
import {
  buildSingleIcs,
  eventsOnDay,
  fmtLocalDate,
  formatEventDateRangeLabel,
  getEventDateBounds,
  getPersonalEventNumericId,
  isActionableEvent,
  isEventInMonth,
  isEventOnDay,
  resolveEventDeepLink,
} from "./calendarDateUtils";

function makeEvent(overrides: Partial<CalendarEventDto> = {}): CalendarEventDto {
  return {
    id: "SPORTS_EVENT:1",
    title: "Tournament: Cricket Premier League",
    startTime: "2026-12-10T00:00:00Z",
    endTime: "2026-12-26T00:00:00Z",
    allDay: true,
    timezone: "UTC",
    calendarType: "SPORTS_CALENDAR",
    eventSource: "SPORTS_EVENT",
    sourceId: "42",
    color: "#D97706",
    isCancelled: false,
    hasReminder: false,
    deepLinkType: "SPORTS_TOURNAMENT",
    deepLinkId: "9",
    ...overrides,
  };
}

describe("calendarDateUtils", () => {
  it("shows multi-day tournament only on its particular start date, not across start-to-end dates", () => {
    const tournament = makeEvent({
      startTime: "2026-12-10T00:00:00Z",
      endTime: "2026-12-26T00:00:00Z", // exclusive midnight after Dec 25
      allDay: true,
      timezone: "UTC",
    });

    const bounds = getEventDateBounds(tournament);
    expect(fmtLocalDate(bounds.startDay)).toBe("2026-12-10");
    expect(fmtLocalDate(bounds.endDay)).toBe("2026-12-25");
    expect(bounds.isMultiDay).toBe(true);

    expect(isEventOnDay(tournament, new Date(2026, 11, 10))).toBe(true);
    expect(isEventOnDay(tournament, new Date(2026, 11, 11))).toBe(false);
    expect(isEventOnDay(tournament, new Date(2026, 11, 18))).toBe(false);
    expect(isEventOnDay(tournament, new Date(2026, 11, 25))).toBe(false);
    expect(isEventOnDay(tournament, new Date(2026, 11, 26))).toBe(false);

    const rangeLabel = formatEventDateRangeLabel(tournament);
    expect(rangeLabel).not.toBeNull();
    expect(rangeLabel).toContain("10");
    expect(rangeLabel).toContain("25");
  });

  it("prevents single-day allDay UTC midnight events from spilling onto the next day", () => {
    const singleDay = makeEvent({
      id: "TRIP:7",
      title: "Trip: Weekend Trek",
      startTime: "2026-12-19T00:00:00Z",
      endTime: "2026-12-20T00:00:00Z",
      allDay: true,
      timezone: "UTC",
      calendarType: "TRIP_EVENT_CALENDAR",
      eventSource: "TRIP",
    });

    const bounds = getEventDateBounds(singleDay);
    expect(fmtLocalDate(bounds.startDay)).toBe("2026-12-19");
    expect(fmtLocalDate(bounds.endDay)).toBe("2026-12-19");
    expect(bounds.isMultiDay).toBe(false);
    expect(formatEventDateRangeLabel(singleDay)).toBeNull();

    expect(isEventOnDay(singleDay, new Date(2026, 11, 19))).toBe(true);
    expect(isEventOnDay(singleDay, new Date(2026, 11, 20))).toBe(false);
  });

  it("shows multi-day timed community events on their start date only", () => {
    const festival = makeEvent({
      id: "COMMUNITY_EVENT:12",
      title: "Winter Carnival",
      startTime: "2026-12-20T09:00:00Z",
      endTime: "2026-12-22T18:00:00Z",
      allDay: false,
      timezone: "Asia/Kolkata",
      calendarType: "COMMUNITY_CALENDAR",
      eventSource: "COMMUNITY_EVENT",
      deepLinkType: "EVENT",
    });

    expect(eventsOnDay([festival], new Date(2026, 11, 20))).toHaveLength(1);
    expect(eventsOnDay([festival], new Date(2026, 11, 21))).toHaveLength(0);
    expect(eventsOnDay([festival], new Date(2026, 11, 22))).toHaveLength(0);
    expect(isEventInMonth(festival, 2026, 11)).toBe(true);
  });

  it("extracts numeric personal event IDs from composite or recurring IDs", () => {
    expect(
      getPersonalEventNumericId(
        makeEvent({ id: "PERSONAL:123", sourceId: "123", eventSource: "PERSONAL" })
      )
    ).toBe("123");
    expect(
      getPersonalEventNumericId(
        makeEvent({ id: "PERSONAL:456:1734567890", sourceId: "", eventSource: "PERSONAL" })
      )
    ).toBe("456");
  });

  it("resolves deep links across all calendar domains", () => {
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "SPORTS_TOURNAMENT", sourceId: "42" }))?.to).toBe(
      "/sports/schedule/42"
    );
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "EVENT", calendarType: "COMMUNITY_CALENDAR" }))?.to).toBe(
      "/events"
    );
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "TRIP", calendarType: "TRIP_EVENT_CALENDAR" }))?.to).toBe(
      "/trips"
    );
    expect(
      resolveEventDeepLink(makeEvent({ deepLinkType: "HEALTH_APPOINTMENT", calendarType: "APPOINTMENT_CALENDAR" }))?.to
    ).toBe("/health");
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "PAYMENT_ORDER", calendarType: "PAYMENT_DUES" }))?.to).toBe(
      "/payments"
    );
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "RESOURCE_BOOKING", calendarType: "MY_CALENDAR" }))?.to).toBe(
      "/bookings"
    );
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "HOME_SERVICE", calendarType: "STAFF_SCHEDULE" }))?.to).toBe(
      "/home-services/bookings"
    );
    expect(resolveEventDeepLink(makeEvent({ deepLinkType: "PERSONAL_EVENT", calendarType: "MY_CALENDAR" }))).toBeNull();
  });

  it("formats allDay ICS with VALUE=DATE and escaped text", () => {
    const ics = buildSingleIcs(
      makeEvent({
        title: "Match, Finals; Day 1",
        allDay: true,
        startTime: "2026-12-19T00:00:00Z",
        endTime: "2026-12-20T00:00:00Z",
      })
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20261219");
    expect(ics).toContain("DTEND;VALUE=DATE:20261220");
    expect(ics).toContain("SUMMARY:Match\\, Finals\\; Day 1");
  });

  it("identifies actionable events consistently for KPI count and agenda filter", () => {
    expect(isActionableEvent(makeEvent({ hasReminder: true }))).toBe(true);
    expect(isActionableEvent(makeEvent({ calendarType: "PAYMENT_DUES" }))).toBe(true);
    expect(isActionableEvent(makeEvent({ calendarType: "APPOINTMENT_CALENDAR" }))).toBe(true);
    expect(isActionableEvent(makeEvent({ calendarType: "SPORTS_CALENDAR", hasReminder: false }))).toBe(false);
  });
});
