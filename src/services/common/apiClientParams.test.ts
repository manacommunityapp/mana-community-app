import { beforeEach, describe, expect, it, vi } from "vitest";

const storageMap = new Map<string, string>();
const memStorage = {
  getItem: (k: string) => storageMap.get(k) ?? null,
  setItem: (k: string, v: string) => { storageMap.set(k, String(v)); },
  removeItem: (k: string) => { storageMap.delete(k); },
  clear: () => { storageMap.clear(); },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
  get length() { return storageMap.size; },
};

vi.stubGlobal("localStorage", memStorage);
vi.stubGlobal("sessionStorage", memStorage);
vi.stubGlobal("document", { cookie: "XSRF-TOKEN=test-csrf-token" });
vi.stubGlobal("window", { location: { pathname: "/" }, addEventListener: vi.fn(), removeEventListener: vi.fn() });

const fetchMock = vi.fn();

describe("apiClient query parameter and cache key isolation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storageMap.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("document", { cookie: "XSRF-TOKEN=test-csrf-token" });
  });

  it("keys GET dedupe cache by serialized query params and passes CSRF/params on POST and DELETE", async () => {
    const { apiClient, storeUser } = await import("./apiClient");
    storeUser({ id: 1, email: "admin@mana.test", role: "ADMIN", roles: ["ADMIN"], communityId: 1 } as any);
    apiClient.clearCache();

    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ k: 1 }), { status: 200, headers: { "Content-Type": "application/json" } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ k: 2 }), { status: 200, headers: { "Content-Type": "application/json" } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ keysInvalidated: 3 }), { status: 200, headers: { "Content-Type": "application/json" } })
      );

    const r1 = await apiClient.get<{ k: number }>("/api/dsa/stream/top-k", { params: { k: 1 } });
    const r2 = await apiClient.get<{ k: number }>("/api/dsa/stream/top-k", { params: { k: 2 } });
    expect(r1.k).toBe(1);
    expect(r2.k).toBe(2);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/dsa/stream/top-k?k=1",
      expect.objectContaining({ method: "GET", credentials: "include" })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/dsa/stream/top-k?k=2",
      expect.objectContaining({ method: "GET", credentials: "include" })
    );

    await apiClient.post("/api/parking-ev/ev/auto-cutoff", undefined, { params: { communityId: 42 } });
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      "/api/parking-ev/ev/auto-cutoff?communityId=42",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: expect.objectContaining({ "X-XSRF-TOKEN": "test-csrf-token", "X-Platform": "web" }),
      })
    );

    await apiClient.delete("/api/dsa/cache/invalidate-tag", { params: { tag: "notices" } });
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      "/api/dsa/cache/invalidate-tag?tag=notices",
      expect.objectContaining({
        method: "DELETE",
        credentials: "include",
        headers: expect.objectContaining({ "X-XSRF-TOKEN": "test-csrf-token" }),
      })
    );
  });
});
