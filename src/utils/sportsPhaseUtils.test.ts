import { describe, it, expect } from "vitest";
import {
  getEventOperationalPhase,
  summarizeEventPhases,
  getEventScheduleProgressText,
} from "./sportsPhaseUtils";

describe("sportsPhaseUtils", () => {
  it("computes operational phases accurately when server phase is absent", () => {
    expect(getEventOperationalPhase({ status: "DRAFT" })).toBe("NOT_STARTED");
    expect(getEventOperationalPhase({ status: "REGISTRATION_OPEN" })).toBe("REGISTRATION_OPEN");
    expect(getEventOperationalPhase({ status: "REGISTRATION_CLOSED", auctionEnabled: true, auctionStatus: "ACTIVE" })).toBe("NEEDS_AUCTION");
    expect(getEventOperationalPhase({ status: "REGISTRATION_CLOSED" })).toBe("NEEDS_SCHEDULE");
    expect(
      getEventOperationalPhase({
        status: "REGISTRATION_CLOSED",
        scheduleSummary: { totalMatches: 4, draftMatches: 4, scheduledMatches: 0, liveMatches: 0, completedMatches: 0 },
      }),
    ).toBe("SCHEDULE_DRAFT");
    expect(
      getEventOperationalPhase({
        status: "REGISTRATION_CLOSED",
        scheduleSummary: { totalMatches: 4, draftMatches: 0, scheduledMatches: 4, liveMatches: 0, completedMatches: 0 },
      }),
    ).toBe("SCHEDULED");
    expect(
      getEventOperationalPhase({
        status: "LIVE",
        scheduleSummary: { totalMatches: 4, draftMatches: 0, scheduledMatches: 2, liveMatches: 1, completedMatches: 1 },
      }),
    ).toBe("RUNNING");
    expect(
      getEventOperationalPhase({
        status: "LIVE",
        scheduleSummary: { totalMatches: 4, draftMatches: 0, scheduledMatches: 0, liveMatches: 0, completedMatches: 4 },
      }),
    ).toBe("COMPLETED");
  });

  it("summarizes counts and formats schedule progress text", () => {
    const events = [
      { id: 1, operationalPhase: "NOT_STARTED" },
      { id: 2, operationalPhase: "NEEDS_SCHEDULE", registeredCount: 12 },
      { id: 3, operationalPhase: "SCHEDULED", scheduleSummary: { totalMatches: 6, scheduledMatches: 6 } },
      { id: 4, operationalPhase: "RUNNING", scheduleSummary: { totalMatches: 6, completedMatches: 2, liveMatches: 1, scheduledMatches: 3 } },
    ];
    const counts = summarizeEventPhases(events);
    expect(counts.total).toBe(4);
    expect(counts.notStarted).toBe(1);
    expect(counts.needsSchedule).toBe(1);
    expect(counts.scheduled).toBe(1);
    expect(counts.running).toBe(1);
    expect(counts.needsAction).toBe(2);

    expect(getEventScheduleProgressText(events[1])).toContain("12 registered");
    expect(getEventScheduleProgressText(events[3])).toBe("2/6 done • 1 live • 3 remaining");
  });
});
