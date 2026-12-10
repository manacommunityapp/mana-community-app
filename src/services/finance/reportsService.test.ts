import { describe, expect, it } from "vitest";
import { financialYear } from "./reportsService";

describe("financialYear", () => {
  it("starts in April", () => {
    expect(financialYear(new Date(2026, 3, 1))).toBe("2026-27");
    expect(financialYear(new Date(2027, 2, 31))).toBe("2026-27");
  });

  it("writes the turn of the century with two digits", () => {
    expect(financialYear(new Date(2099, 5, 1))).toBe("2099-00");
  });
});
