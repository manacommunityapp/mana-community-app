import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockGet, mockPost, mockPut, mockDelete, mockPatch } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
  mockDelete: vi.fn(),
  mockPatch: vi.fn(),
}));

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: mockGet,
    post: mockPost,
    put: mockPut,
    delete: mockDelete,
    patch: mockPatch,
  },
}));

import { feedService, clearFeedBootstrapCache } from "./feedService";
import { notificationService, clearNotificationSummaryCache } from "../notices/notificationService";
import { communityPinService } from "../pins/communityPinService";

describe("Feed bootstrap API caching & in-flight deduplication", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockGet.mockReset();
    mockPost.mockReset();
    mockPut.mockReset();
    clearFeedBootstrapCache();
    clearNotificationSummaryCache();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("deduplicates concurrent and short-TTL calls to feedService.getTicker", async () => {
    mockGet.mockResolvedValueOnce({ events: [{ id: 1, title: "Fest" }], tournaments: [], notices: [] });

    const [a, b] = await Promise.all([
      feedService.getTicker({ includeEvents: true, includeSports: false, includeNotices: true }),
      feedService.getTicker({ includeEvents: true, includeSports: false, includeNotices: true }),
    ]);
    const c = await feedService.getTicker({ includeEvents: true, includeSports: false, includeNotices: true });

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith("/posts/ticker?includeEvents=true&includeSports=false&includeNotices=true");
    expect(a.events).toHaveLength(1);
    expect(b.events).toHaveLength(1);
    expect(c.events).toHaveLength(1);
  });

  it("deduplicates notificationService.getNotificationsSummary and invalidates on markAsRead", async () => {
    mockGet.mockResolvedValue({ content: [], totalElements: 0 });
    mockPut.mockResolvedValue({ updated: 1 });

    await Promise.all([
      notificationService.getNotificationsSummary(0, 50),
      notificationService.getNotificationsSummary(0, 50),
    ]);
    await notificationService.getNotificationsSummary(0, 50);
    expect(mockGet).toHaveBeenCalledTimes(1);

    await notificationService.markAsRead([10]);
    await notificationService.getNotificationsSummary(0, 50);
    expect(mockGet).toHaveBeenCalledTimes(2);
  });

  it("caches communityPinService.getPins briefly and invalidates on createPin", async () => {
    mockGet.mockResolvedValue([]);
    mockPost.mockResolvedValue({ id: 5 });

    await communityPinService.getPins(9, "ALL");
    await communityPinService.getPins(9, "ALL");
    expect(mockGet).toHaveBeenCalledTimes(1);

    await communityPinService.createPin(9, { category: "ALERTS", content: "Gate update" });
    await communityPinService.getPins(9, "ALL");
    expect(mockGet).toHaveBeenCalledTimes(2);
  });
});
