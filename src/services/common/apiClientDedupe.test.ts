import { describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

describe("apiClient GET coalescing", () => {
  it("does not hand one caller's cancellable request to another", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { headers: { "Content-Type": "application/json" } })));
    const controller = new AbortController();

    const first = apiClient.get("/public/dedupe", { signal: controller.signal });
    const second = apiClient.get("/public/dedupe");

    expect(second).not.toBe(first);
    await Promise.allSettled([first, second]);
    vi.unstubAllGlobals();
  });
});
