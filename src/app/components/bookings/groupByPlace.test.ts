import { describe, expect, it } from "vitest";
import { groupByPlace } from "./ResourceBookingDashboard";

const r = (name: string, building: string | null, location: string | null = null, floor: string | null = null) => ({ name, building, location, floor });

describe("groupByPlace", () => {
  it("leaves the list flat when amenities share one place or have none", () => {
    expect(groupByPlace([r("Gym", "Clubhouse"), r("Pool", "Clubhouse")])).toEqual([{ place: "", items: [r("Gym", "Clubhouse"), r("Pool", "Clubhouse")] }]);
    expect(groupByPlace([r("Gym", null), r("Pool", null)])).toHaveLength(1);
  });

  it("groups by building, falls back to location, puts unplaced ones last and orders floors numerically", () => {
    const groups = groupByPlace([
      r("Hall", null, "Podium"), r("Gym", "Clubhouse", null, "10"), r("Pool", "Clubhouse", null, "2"), r("Court", null, null),
    ]);
    expect(groups.map((g) => g.place)).toEqual(["Clubhouse", "Podium", "Other"]);
    expect(groups[0].items.map((i) => i.name)).toEqual(["Pool", "Gym"]);
  });
});
