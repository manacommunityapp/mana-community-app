import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestQueue, type QueuedRequest } from "./requestQueue";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
});

const signIn = (userId: string) => store.set("mana_user", JSON.stringify({ userId }));
const booking = (url: string) => ({ url, method: "POST" as const, body: {}, headers: {}, maxRetries: 2 });
const failWith = (status?: number) => vi.fn(async (_req: QueuedRequest) => { throw Object.assign(new Error("x"), { status }); });

describe("requestQueue", () => {
  beforeEach(() => { store.clear(); signIn("1"); });

  it("never sends one user's writes while another is signed in", async () => {
    await requestQueue.enqueue(booking("/a"));
    signIn("2");
    const send = vi.fn(async () => {});

    await requestQueue.processQueue(send);
    expect(send).not.toHaveBeenCalled();
    expect(await requestQueue.getAll()).toEqual([]);

    signIn("1");
    await requestQueue.processQueue(send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await requestQueue.getAll()).toEqual([]);
  });

  it("keeps a write through offline and signed-out errors", async () => {
    await requestQueue.enqueue(booking("/a"));
    for (const status of [undefined, 401, 503, undefined]) {
      await requestQueue.processQueue(failWith(status));
    }
    expect((await requestQueue.getAll())[0].retryCount).toBe(0);
  });

  it("keeps a write the server keeps refusing, and stops sending it", async () => {
    await requestQueue.enqueue(booking("/a"));
    await requestQueue.processQueue(failWith(400));
    await requestQueue.processQueue(failWith(400));
    const send = vi.fn(async () => {});
    await requestQueue.processQueue(send);

    expect(send).not.toHaveBeenCalled();
    expect(await requestQueue.getAll()).toEqual([]);
    expect(await requestQueue.getFailed()).toHaveLength(1);
  });

  it("reports a write it cannot store instead of dropping it", async () => {
    const full = vi.spyOn(localStorage, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
    await expect(requestQueue.enqueue(booking("/a"))).rejects.toThrow("QuotaExceededError");
    full.mockRestore();
  });

  it("does not send the same write twice when two flushes overlap", async () => {
    await requestQueue.enqueue(booking("/a"));
    const send = vi.fn(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
    await Promise.all([requestQueue.processQueue(send), requestQueue.processQueue(send)]);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
