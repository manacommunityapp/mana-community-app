import { describe, it, expect } from "vitest";
import { figureTable, toCsv } from "./statementTables";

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
