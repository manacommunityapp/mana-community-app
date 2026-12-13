import { describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { replayQueuedRequest } from "./replayQueuedRequest";

const queued = (method: "POST" | "PUT" | "PATCH" | "DELETE") =>
  ({ id: "1", url: "/items/5", method, body: { a: 1 }, headers: { "X-K": "v" }, retryCount: 0, maxRetries: 3, createdAt: "" });

describe("replayQueuedRequest", () => {
  it.each(["POST", "PUT", "PATCH", "DELETE"] as const)("replays a %s as a %s", async (method) => {
    const spies = (["post", "put", "patch", "delete"] as const)
      .map(name => [name, vi.spyOn(apiClient, name).mockResolvedValue(undefined as never)] as const);

    await replayQueuedRequest(queued(method));

    for (const [name, spy] of spies) {
      expect(spy).toHaveBeenCalledTimes(name === method.toLowerCase() ? 1 : 0);
      spy.mockRestore();
    }
  });
});
