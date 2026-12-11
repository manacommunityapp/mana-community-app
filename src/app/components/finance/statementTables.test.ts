import { describe, it, expect } from "vitest";
import { figureTable, toCsv, cashFlowTable } from "./statementTables";

describe("statement tables", () => {
  it("warns when a balance sheet does not balance", () => {
    expect(figureTable({ totalAssets: 100, totalLiabilitiesAndReserves: 90 }).warning).toBeDefined();
    expect(figureTable({ totalAssets: 100, totalLiabilitiesAndReserves: 100 }).warning).toBeUndefined();
  });

  it("neutralises spreadsheet formulas in exported text but keeps negative amounts", () => {
    const csv = toCsv({ columns: ["Name", "Amount"], rows: [["=SUM(A1)", -5]], totals: [] });

    expect(csv).toContain("\"'=SUM(A1)\",\"-5\"");
  });
});

describe("cashFlowTable", () => {
  it("lists each group's accounts followed by its total", () => {
    const table = cashFlowTable({
      from: "2026-12-01", to: "2026-12-31", opening: 1000, netChange: 300, closing: 1300,
      sections: [{ name: "Day to day running", total: 300, lines: [{ account: "Maintenance", amount: 500 }, { account: "Repairs", amount: -200 }] }],
    });
    expect(table.rows).toEqual([
      ["Day to day running", "Maintenance", 500],
      ["Day to day running", "Repairs", -200],
      ["Day to day running", "Total", 300],
    ]);
    expect(table.totals.map(([, value]) => value)).toEqual([1000, 300, 1300]);
  });
});
