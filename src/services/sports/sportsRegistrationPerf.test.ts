import { describe, it, expect, vi, beforeEach } from "vitest";
import { apiClient } from "../common/apiClient";
import { playerCategoryService } from "./playerCategoryService";
import { sportsMetaService } from "./sportsMetaService";
import { sportsEventService } from "./sportsEventService";
import {
  inferGender,
  checkCategoryEligibility,
} from "../../app/components/sports/utils/sportsEligibilityHelpers";

describe("sports registration optimizations", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    playerCategoryService.invalidateCategoriesCache();
    sportsMetaService.invalidateSportsMetaCache();
  });

  it("caches player categories across repeated calls and invalidates on mutation", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue([{ id: 1, name: "Men's Open" }] as any);
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ id: 2, name: "Women's Open" } as any);

    const first = await playerCategoryService.getCategories();
    const second = await playerCategoryService.getCategories();

    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(getSpy).toHaveBeenCalledTimes(1);

    await playerCategoryService.createCategory({ name: "Women's Open" } as any);
    await playerCategoryService.getCategories();

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(getSpy).toHaveBeenCalledTimes(2);
  });

  it("deduplicates concurrent sports meta requests in-flight", async () => {
    let resolveMeta!: (value: any) => void;
    const deferred = new Promise((resolve) => {
      resolveMeta = resolve;
    });
    const getSpy = vi.spyOn(apiClient, "get").mockReturnValue(deferred as Promise<any>);

    const p1 = sportsMetaService.getSportsMeta();
    const p2 = sportsMetaService.getSportsMeta();
    resolveMeta([{ id: 10, name: "Badminton" }]);

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toHaveLength(1);
    expect(r2).toHaveLength(1);
    expect(getSpy).toHaveBeenCalledTimes(1);
  });

  it("serializes participantUserId and summary=true on batch all-registrations requests", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue([] as any);

    await sportsEventService.getAllTournamentRegistrations(6, [10, 11], {
      participantUserId: 42,
      summary: true,
    });

    expect(getSpy).toHaveBeenCalledWith(
      "/sports/tournaments/6/all-registrations?eventIds=10%2C11&participantUserId=42&summary=true"
    );
  });

  it("evaluates gender inference and category eligibility cleanly via shared helper", () => {
    expect(inferGender({ relation: "Daughter" })).toBe("Female");
    expect(inferGender({ relation: "Spouse" }, "Male")).toBe("Female");

    const eligible = checkCategoryEligibility({ name: "Women's Singles", maxAge: 40 }, 30, "FEMALE");
    const wrongGender = checkCategoryEligibility({ name: "Women's Singles", maxAge: 40 }, 30, "MALE");

    expect(eligible.eligible).toBe(true);
    expect(wrongGender.eligible).toBe(false);
    expect(wrongGender.isGenderMismatch).toBe(true);
  });
});
