import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient, storeUser } from "../common/apiClient";
import { safeStorage, STORAGE_KEYS } from "../../utils/storage";
import { clearEventsCache, eventService, parseNumericId } from "./eventService";

describe("parseNumericId", () => {
  it("accepts positive numbers and plain numeric strings", () => {
    expect(parseNumericId(12)).toBe(12);
    expect(parseNumericId("12")).toBe(12);
    expect(parseNumericId("  42 ")).toBe(42);
  });

  it("accepts a single known entity prefix", () => {
    expect(parseNumericId("event-12")).toBe(12);
    expect(parseNumericId("pooja_7")).toBe(7);
    expect(parseNumericId("ev-3")).toBe(3);
    expect(parseNumericId("meal-9")).toBe(9);
    expect(parseNumericId("comp-4")).toBe(4);
    expect(parseNumericId("food-5")).toBe(5);
    expect(parseNumericId("cult-6")).toBe(6);
  });

  it("rejects ambiguous or invalid ids instead of stripping all non-digits", () => {
    expect(parseNumericId("event-2026-1")).toBeNull();
    expect(parseNumericId("unknown-5")).toBeNull();
    expect(parseNumericId("0")).toBeNull();
    expect(parseNumericId(-5)).toBeNull();
    expect(parseNumericId("abc")).toBeNull();
    expect(parseNumericId("")).toBeNull();
    expect(parseNumericId(null)).toBeNull();
    expect(parseNumericId(undefined)).toBeNull();
  });
});

describe("eventService hardening", () => {
  beforeEach(() => {
    clearEventsCache();
  });

  afterEach(() => {
    clearEventsCache();
    safeStorage.removeItem(STORAGE_KEYS.USER);
    vi.restoreAllMocks();
  });

  it("rejects invalid ids before making an API call", async () => {
    const get = vi.spyOn(apiClient, "get");
    await expect(eventService.getById("event-2026-1")).rejects.toThrow("Invalid event ID");
    expect(get).not.toHaveBeenCalled();
  });

  it("returns an empty list for malformed category responses instead of fabricating data", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ nope: true } as any);
    await expect(eventService.getPoojaTypes()).resolves.toEqual([]);
    await expect(eventService.getCulturalCategories()).resolves.toEqual([]);
    await expect(eventService.getCulturalPerformanceTypes()).resolves.toEqual([]);
    await expect(eventService.getCompetitionCategories()).resolves.toEqual([]);
    expect(get).toHaveBeenCalledTimes(4);
  });

  it("propagates backend errors for category lookups", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("network down"));
    await expect(eventService.getPoojaTypes()).rejects.toThrow("network down");
  });

  it("dedupes getAllEvents within the cache window and clears on demand", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue([{ id: 1 }] as any);
    const first = await eventService.getAllEvents();
    const second = await eventService.getAllEvents();
    expect(first).toBe(second);
    expect(get).toHaveBeenCalledTimes(1);

    clearEventsCache();
    await eventService.getAllEvents();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("does not serve cached events across user/community scopes", async () => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue([] as any);
    storeUser({ userId: 1, communityId: 10 } as any);
    await eventService.getAllEvents();
    expect(get).toHaveBeenCalledTimes(1);

    storeUser({ userId: 2, communityId: 10 } as any);
    await eventService.getAllEvents();
    expect(get).toHaveBeenCalledTimes(2);

    storeUser({ userId: 2, communityId: 11 } as any);
    await eventService.getAllEvents();
    expect(get).toHaveBeenCalledTimes(3);
  });

  it("does not cache failed getAllEvents requests", async () => {
    const get = vi
      .spyOn(apiClient, "get")
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce([{ id: 1 }] as any);
    await expect(eventService.getAllEvents()).rejects.toThrow("boom");
    await expect(eventService.getAllEvents()).resolves.toEqual([{ id: 1 }]);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
