import { describe, expect, it } from "vitest";
import { parseBulkRows } from "./bulkRows";

describe("parseBulkRows", () => {
  it("reads rows, skips the header and blank lines, and keeps quoted commas", () => {
    const rows = parseBulkRows('Date,Debit,Credit,Amount,Narration\n2026-12-01,1001,4001,"1,250.50","Hall rent, A block"\n\n2026-12-02,1002,4001,300,\n');
    expect(rows).toEqual([
      { date: "2026-12-01", debitCode: "1001", creditCode: "4001", amount: 1250.5, narration: "Hall rent, A block" },
      { date: "2026-12-02", debitCode: "1002", creditCode: "4001", amount: 300, narration: undefined },
    ]);
  });

  it("keeps a bad amount as NaN so the server can point at the row", () => {
    expect(parseBulkRows("2026-12-01,1001,4001,abc")[0].amount).toBeNaN();
  });
});
