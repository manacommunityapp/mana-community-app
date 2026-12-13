import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { setServerGrants } from "../../utils/permissionUtils";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
});

describe("apiClient permission pre-check", () => {
  const fetchSpy = vi.fn(async () => new Response("{}", { headers: { "Content-Type": "application/json" } }));

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchSpy);
    fetchSpy.mockClear();
    apiClient.clearCache();
    // A blob edited in DevTools to claim no rights must not decide anything.
    store.set("mana_user", JSON.stringify({ userId: "1", role: "MEMBER", permissions: [] }));
  });

  it("leaves the decision to the server until it has reported the user's rights", async () => {
    setServerGrants(null);
    await apiClient.get("/notices");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("blocks a request the server-reported rights do not allow", async () => {
    setServerGrants({ userId: "1", role: "MEMBER", permissions: ["View Events"], enabledModules: ["NOTICES"] });
    await expect(apiClient.get("/notices")).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
    setServerGrants(null);
  });
});
