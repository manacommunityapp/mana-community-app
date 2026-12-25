import { describe, expect, it } from "vitest";
import {
  findGatePassMatch,
  mapRegistrationToGatePass,
  type GatePassRecord,
} from "./GatePassModal";

describe("GatePassModal helpers", () => {
  it("excludes cancelled or rejected registrations and maps active registration fields", () => {
    expect(mapRegistrationToGatePass({ id: 1, status: "CANCELLED" })).toBeNull();
    expect(mapRegistrationToGatePass({ id: 2, status: "REJECTED" })).toBeNull();

    const mapped = mapRegistrationToGatePass({
      id: 42,
      regCode: "EVT-0042",
      participantName: "Anita Rao",
      phone: "+91 98450 00001",
      activityTitle: "Annual General Meeting",
      eventDate: "2026-12-28",
      eventTime: "10:00 AM",
      venue: "Clubhouse Hall",
      devoteeCount: 2,
      status: "CONFIRMED",
      gateCheckedIn: false,
    });

    expect(mapped).toEqual({
      id: "EVT-0042",
      category: "event",
      eventTitle: "Annual General Meeting",
      primaryName: "Anita Rao",
      phone: "+91 98450 00001",
      email: "",
      city: "Clubhouse Hall",
      gate: "Clubhouse Hall",
      timeSlot: "2026-12-28 • 10:00 AM",
      attendeesCount: 2,
      qrCodeData: "EVT-0042",
      status: "active",
      scanTime: undefined,
      prasadTokensCount: undefined,
    });
  });

  it("maps checked-in registrations as scanned and matches real passes without falling back to samples", () => {
    const passes: GatePassRecord[] = [
      mapRegistrationToGatePass({
        id: 77,
        regCode: "EVT-0077",
        participantName: "Kiran Nair",
        phone: "9900112233",
        activityTitle: "Community Yoga",
        gateCheckedIn: true,
        gateCheckedInAt: "2026-12-25T08:30:00Z",
        status: "CONFIRMED",
      })!,
    ];

    expect(passes[0].status).toBe("scanned");
    expect(findGatePassMatch(passes, "evt-0077")?.primaryName).toBe("Kiran Nair");
    expect(findGatePassMatch(passes, "99001 12233")?.id).toBe("EVT-0077");
    expect(findGatePassMatch(passes, "GU2026-FAM-88492")).toBeNull();
  });
});
