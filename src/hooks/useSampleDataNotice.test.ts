import { describe, expect, it } from "vitest";
import { isSample } from "./useSampleDataNotice";

describe("isSample", () => {
  const sample = [{ id: 1 }, { id: 2 }];

  it("recognises the sample itself and a list still holding sample records", () => {
    const object = { total: 9 };
    expect(isSample(object, object)).toBe(true);
    expect(isSample(sample, sample)).toBe(true);
    expect(isSample([{ id: 3 }, sample[0]], sample)).toBe(true);
  });

  it("treats server data, and an empty sample, as not sample data", () => {
    expect(isSample({ total: 9 }, { total: 9 })).toBe(false);
    expect(isSample([{ id: 1 }], sample)).toBe(false);
    const empty: unknown[] = [];
    expect(isSample(empty, empty)).toBe(false);
  });
});
