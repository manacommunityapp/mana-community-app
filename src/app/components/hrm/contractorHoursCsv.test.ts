import { describe, expect, it } from "vitest";
import { hoursCsv } from "./ContractorWorkforceManagement";

describe("hoursCsv", () => {
  it("quotes names and stops a spreadsheet formula", () => {
    const csv = hoursCsv([
      { agencyId: 1, agencyName: '=cmd "x"', billingPeriod: "2026-11", hours: 16.5, hourlyRate: 100, amount: 1650, unclosedShifts: 1 },
    ]);

    expect(csv.split("\n")[1]).toBe(`"'=cmd ""x""","2026-11","16.5","100","1650","1"`);
  });
});
