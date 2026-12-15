import { describe, expect, it } from "vitest";
import { attachContactNumbers } from "./scheduleContacts";
import { prepareExportableMatches } from "../sports/admin/ScheduleExportModal";
import type { EventRegistration } from "../../../types/api";

const reg = (id: number, playerName: string, extra: Partial<EventRegistration> = {}): EventRegistration => ({
  id,
  playerName,
  status: "CONFIRMED",
  ...extra,
});

const match = (teamAName: string, teamBName: string, extra: Record<string, unknown> = {}) => ({
  matchNumber: 1,
  roundName: "Final",
  teamAName,
  teamBName,
  ...extra,
});

describe("attachContactNumbers", () => {
  it("fills singles contacts from registrations and survives export preparation", () => {
    const [result] = attachContactNumbers(
      [match("Asha Rao", "Vik  Shah")],
      [reg(1, "Asha Rao", { phone: "9000000001" }), reg(2, "Vik Shah", { user: { id: 2, phone: "9000000002" } as any })]
    );

    expect(result.team1Phone).toBe("9000000001");
    expect(result.team2Phone).toBe("9000000002");
    expect(prepareExportableMatches([result])[0]).toMatchObject({
      team1Phone: "9000000001",
      team2Phone: "9000000002",
    });
  });

  it("lists both doubles players, including a partner with no registration of their own", () => {
    const [result] = attachContactNumbers(
      [match("Asha Rao / Meena Iyer", "Smashers (Vik Shah / Dev Nair)")],
      [
        reg(1, "Asha Rao", { phone: "9000000001", partnerName: "Meena Iyer", partnerPhone: "9000000003" }),
        reg(2, "Vik Shah", { phone: "9000000002" }),
        reg(4, "Dev Nair", { phone: "9000000004" }),
      ]
    );

    expect(result.team1Phone).toBe("9000000001 / 9000000003");
    expect(result.team2Phone).toBe("9000000002 / 9000000004");
  });

  it("uses the flat to tell apart players who share a name, and leaves it blank otherwise", () => {
    const registrations = [
      reg(1, "Ravi Kumar", { phone: "9000000001", flatNumber: "A-101" }),
      reg(2, "Ravi Kumar", { phone: "9000000002", flatNumber: "B-202" }),
    ];

    const [withFlat] = attachContactNumbers(
      [match("Ravi Kumar", "TBD", { teamAFlat: "Block B, Flat 202" })],
      registrations
    );
    const [withoutFlat] = attachContactNumbers([match("Ravi Kumar", "TBD")], registrations);

    expect(withFlat.team1Phone).toBe("9000000002");
    expect(withoutFlat.team1Phone).toBe("");
  });

  it("matches a team by its proposed team name", () => {
    const [result] = attachContactNumbers(
      [match("Royal Strikers", "Winner of M2")],
      [reg(1, "Asha Rao", { phone: "9000000001", proposedTeamName: "Royal Strikers" })]
    );

    expect(result.team1Phone).toBe("9000000001");
    expect(result.team2Phone).toBe("");
  });

  it("ignores withdrawn registrations", () => {
    const [result] = attachContactNumbers(
      [match("Asha Rao", "BYE")],
      [reg(1, "Asha Rao", { phone: "9000000001", status: "WITHDRAWN" })]
    );

    expect(result.team1Phone).toBe("");
  });
});
