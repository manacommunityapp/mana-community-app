import { describe, it, expect, vi, beforeEach } from "vitest";

const storageMap = new Map<string, string>([
  ["mana_token", "legacy-leaked-access-jwt"],
  ["mana_refresh_token", "legacy-leaked-refresh-jwt"],
]);

vi.stubGlobal("localStorage", {
  getItem: (k: string) => storageMap.get(k) ?? null,
  setItem: (k: string, v: string) => {
    storageMap.set(k, String(v));
  },
  removeItem: (k: string) => {
    storageMap.delete(k);
  },
  clear: () => {
    storageMap.clear();
  },
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
  get length() {
    return storageMap.size;
  },
});

let mockCookies = "XSRF-TOKEN=xsrf-token-initial";
vi.stubGlobal("document", {
  get cookie() {
    return mockCookies;
  },
  set cookie(val: string) {
    mockCookies = val;
  },
});

vi.stubGlobal("window", {
  location: { pathname: "/dashboard", href: "/dashboard" },
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

import {
  apiClient,
  authenticatedFetch,
  getToken,
  getRefreshToken,
  setToken,
  setRefreshToken,
  setTokens,
  storeUser,
  removeToken,
  hasAuthenticatedSession,
} from "./apiClient";
import { STORAGE_KEYS } from "../../utils/storage";
import { requestQueue } from "../../lib/requestQueue";

describe("Web HttpOnly Cookie Auth & CSRF Security", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockCookies = "XSRF-TOKEN=xsrf-token-initial";
    removeToken();
    (globalThis as any).window.location = { pathname: "/dashboard", href: "/dashboard" };
  });

  it("purges legacy localStorage JWTs and never writes access or refresh tokens to storage", () => {
    expect(storageMap.has(STORAGE_KEYS.TOKEN)).toBe(false);
    expect(storageMap.has(STORAGE_KEYS.REFRESH_TOKEN)).toBe(false);

    setToken("should-never-persist-access");
    setRefreshToken("should-never-persist-refresh");
    setTokens("jwt-a", "jwt-r");

    expect(getToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(storageMap.has(STORAGE_KEYS.TOKEN)).toBe(false);
    expect(storageMap.has(STORAGE_KEYS.REFRESH_TOKEN)).toBe(false);
  });

  it("sends credentials: include and X-Platform: web without Authorization Bearer, and attaches X-XSRF-TOKEN only on mutations", async () => {
    storeUser({ userId: "12", communityId: 5 });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ saved: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await apiClient.get("/users/me");
    const getInit = fetchSpy.mock.calls[0][1] as RequestInit;
    const getHeaders = getInit.headers as Record<string, string>;
    expect(getInit.credentials).toBe("include");
    expect(getHeaders["X-Platform"]).toBe("web");
    expect(getHeaders["Authorization"]).toBeUndefined();
    expect(getHeaders["X-XSRF-TOKEN"]).toBeUndefined();

    await apiClient.post("/bookings", { slotId: 7 });
    const postInit = fetchSpy.mock.calls[1][1] as RequestInit;
    const postHeaders = postInit.headers as Record<string, string>;
    expect(postInit.credentials).toBe("include");
    expect(postHeaders["X-Platform"]).toBe("web");
    expect(postHeaders["Authorization"]).toBeUndefined();
    expect(postHeaders["X-XSRF-TOKEN"]).toBe("xsrf-token-initial");
    expect(postHeaders["Idempotency-Key"]).toBeTruthy();
  });

  it("handles 401 by refreshing via HttpOnly cookies and CSRF header, then retrying without touching localStorage", async () => {
    storeUser({ userId: "42", communityId: 10 });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Expired" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ userId: "42", message: "Token refreshed" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 99, status: "CONFIRMED" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const res = await apiClient.post<{ id: number; status: string }>("/bookings", { slotId: 1 });
    expect(res).toEqual({ id: 99, status: "CONFIRMED" });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    const [refreshUrl, refreshInit] = fetchSpy.mock.calls[1];
    expect(refreshUrl).toBe("/api/auth/refresh");
    expect((refreshInit as RequestInit).credentials).toBe("include");
    expect((refreshInit as RequestInit).body).toBe("{}");
    const refreshHeaders = (refreshInit as RequestInit).headers as Record<string, string>;
    expect(refreshHeaders["X-XSRF-TOKEN"]).toBe("xsrf-token-initial");
    expect(refreshHeaders["X-Platform"]).toBe("web");
    expect(storageMap.has(STORAGE_KEYS.TOKEN)).toBe(false);
    expect(storageMap.has(STORAGE_KEYS.REFRESH_TOKEN)).toBe(false);
  });

  it("forces logout with CSRF header and clears user state when cookie refresh fails", async () => {
    storeUser({ userId: "42", communityId: 10 });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response("Logged out.", { status: 200 }));

    await expect(apiClient.get("/users/me")).rejects.toThrow(/Session expired/i);

    expect(fetchSpy.mock.calls[2][0]).toBe("/api/auth/logout");
    const logoutHeaders = (fetchSpy.mock.calls[2][1] as RequestInit).headers as Record<string, string>;
    expect(logoutHeaders["X-XSRF-TOKEN"]).toBe("xsrf-token-initial");
    expect(hasAuthenticatedSession()).toBe(false);
    expect(window.location.href).toBe("/login");
  });

  it("coalesces concurrent forceLogout calls into a single /api/auth/logout request", async () => {
    const testUser = { userId: "42", communityId: 10 };
    storeUser(testUser);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = String(input);
        if (url === "/api/auth/logout") {
          return new Response("Logged out.", { status: 200 });
        }
        return new Response(null, { status: 401 });
      });

    await Promise.allSettled([
      apiClient.get("/users/me"),
      apiClient.get(`/v1/communities/${testUser.communityId}/pilot-config`),
      apiClient.get("/community-modules/catalog"),
    ]);

    const logoutCalls = fetchSpy.mock.calls.filter(([u]) => u === "/api/auth/logout");
    expect(logoutCalls).toHaveLength(1);
  });

  it("never stores Authorization headers inside queued offline mutations", async () => {
    storeUser({ userId: "42", communityId: 10 });
    const enqueueSpy = vi.spyOn(requestQueue, "enqueue").mockResolvedValue("q-1");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiClient.queuedPost("/bookings", { slotId: 2 })).rejects.toThrow(/offline/i);
    expect(enqueueSpy).toHaveBeenCalledTimes(1);
    expect(enqueueSpy.mock.calls[0][0].headers).toEqual({});
  });

  it("authenticatedFetch adds credentials: include, X-Platform: web, and CSRF token on POST", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 200 }));

    await authenticatedFetch("/api/v1/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "hello" }),
    });

    const init = fetchSpy.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(init.credentials).toBe("include");
    expect(headers["X-Platform"]).toBe("web");
    expect(headers["X-XSRF-TOKEN"]).toBe("xsrf-token-initial");
    expect(headers["Authorization"]).toBeUndefined();
  });
});
