import { describe, it, expect, vi, beforeEach } from "vitest";

const memoryStore = new Map<string, string>();
const mockLocalStorage = {
  getItem: (k: string) => (memoryStore.has(k) ? memoryStore.get(k)! : null),
  setItem: (k: string, v: string) => {
    memoryStore.set(k, String(v));
  },
  removeItem: (k: string) => {
    memoryStore.delete(k);
  },
  clear: () => {
    memoryStore.clear();
  },
};

vi.stubGlobal("localStorage", mockLocalStorage);

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { apiClient } from "../common/apiClient";
import { feedService } from "./feedService";
import { eventService } from "../events/eventService";
import { healthService } from "../healthService";

describe("Phase 2 Community Feed, Events & Health Fixes", () => {
  beforeEach(() => {
    memoryStore.clear();
    vi.clearAllMocks();
  });

  it("paginates getCursorFeed sequentially against /posts/stream and stops when last=true", async () => {
    vi.mocked(apiClient.get)
      .mockResolvedValueOnce({
        content: [{ id: 101, content: "Page 0 post" }],
        last: false,
      })
      .mockResolvedValueOnce({
        content: [{ id: 102, content: "Page 1 post" }],
        last: true,
      });

    const page0 = await feedService.getCursorFeed(null, 20);
    expect(apiClient.get).toHaveBeenNthCalledWith(1, "/posts/stream?page=0&size=20");
    expect(page0.items.map((i) => i.id)).toEqual([101]);
    expect(page0.nextCursor).toBe("page:1");

    const page1 = await feedService.getCursorFeed(page0.nextCursor, 20);
    expect(apiClient.get).toHaveBeenNthCalledWith(2, "/posts/stream?page=1&size=20");
    expect(page1.items.map((i) => i.id)).toEqual([102]);
    expect(page1.nextCursor).toBeNull();
  });

  it("throws from getDashboardStats when both /dashboard and /posts/summary-counts fail", async () => {
    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(new Error("404 dashboard"))
      .mockRejectedValueOnce(new Error("503 summary unavailable"));

    await expect(feedService.getDashboardStats()).rejects.toThrow("503 summary unavailable");
  });

  it("throws from eventService.getMyRegistrations when all registration endpoints reject", async () => {
    vi.mocked(apiClient.get)
      .mockRejectedValueOnce(new Error("500 general"))
      .mockRejectedValueOnce(new Error("500 pooja"))
      .mockRejectedValueOnce(new Error("500 cultural"));

    await expect(eventService.getMyRegistrations()).rejects.toThrow(/Unable to load your event registrations/);
  });

  it("marks healthService as local preview and scopes storage per community and user", () => {
    expect(healthService.isLocalPreview).toBe(true);

    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 11, communityId: 1 }));
    const keyUser1 = healthService.getScopedStorageKey("mana_health_medical_records");
    expect(keyUser1).toBe("mana_health_medical_records:c_1_u_11");

    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 22, communityId: 2 }));
    const keyUser2 = healthService.getScopedStorageKey("mana_health_medical_records");
    expect(keyUser2).toBe("mana_health_medical_records:c_2_u_22");
  });
});
