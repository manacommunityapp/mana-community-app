import { describe, expect, it, vi } from "vitest";
import { createApiClient, ManaApiError } from "./http";

function jsonResponse(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { "content-type": "application/json", ...(init.headers ?? {}) },
  });
}

describe("@manacommunityapp/api-sdk http client", () => {
  it("sends portal, platform, credentials and request id headers", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: 1 }));
    const client = createApiClient({
      baseUrl: "/api",
      portal: "vendor",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      generateRequestId: () => "req-123",
    });

    const data = await client.get<{ id: number }>("/orders", { params: { page: 0, status: ["OPEN", "PAID"], empty: undefined } });

    expect(data).toEqual({ id: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/orders?page=0&status=OPEN&status=PAID");
    expect(init.credentials).toBe("include");
    const headers = init.headers as Record<string, string>;
    expect(headers["X-Platform"]).toBe("web");
    expect(headers["X-Mana-Portal"]).toBe("vendor");
    expect(headers["X-Request-Id"]).toBe("req-123");
    expect(headers["X-XSRF-TOKEN"]).toBeUndefined();
  });

  it("attaches the CSRF token on mutating requests", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: true }));
    const client = createApiClient({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      getCsrfToken: () => "csrf-abc",
    });

    await client.post("/orders", { itemId: 7 }, { idempotencyKey: "idem-1" });

    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers["X-XSRF-TOKEN"]).toBe("csrf-abc");
    expect(headers["X-Idempotency-Key"]).toBe("idem-1");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ itemId: 7 }));
  });

  it("unwraps the { success, data } response envelope", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ success: true, data: { id: 9 }, message: "ok" }));
    const client = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch });

    await expect(client.get("/orders/9")).resolves.toEqual({ id: 9 });
  });

  it("throws ManaApiError with backend message on failure", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ message: "Order already settled", errorCode: "ORDER_SETTLED" }, { status: 409, headers: { "X-Correlation-Id": "corr-1" } }),
    );
    const client = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch });

    const error = (await client.post("/orders/9/settle", {}).catch((err) => err)) as ManaApiError;
    expect(error).toBeInstanceOf(ManaApiError);
    expect(error.status).toBe(409);
    expect(error.code).toBe("ORDER_SETTLED");
    expect(error.message).toBe("Order already settled");
    expect(error.correlationId).toBe("corr-1");
    expect(error.isRetryable).toBe(false);
  });

  it("calls onUnauthorized for 401 responses on non-auth endpoints only", async () => {
    const onUnauthorized = vi.fn();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: "Unauthorized" }, { status: 401 }))
      .mockResolvedValueOnce(jsonResponse({ message: "Bad credentials" }, { status: 401 }));
    const client = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch, onUnauthorized });

    await expect(client.get("/orders")).rejects.toBeInstanceOf(ManaApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    await expect(client.post("/auth/login", { identifier: "a", password: "b" })).rejects.toBeInstanceOf(ManaApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("returns undefined for 204 responses", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 204 }));
    const client = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch });

    await expect(client.delete("/orders/1")).resolves.toBeUndefined();
  });

  it("wraps network failures as retryable ManaApiError", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const client = createApiClient({ fetchImpl: fetchImpl as unknown as typeof fetch });

    const error = (await client.get("/orders").catch((err) => err)) as ManaApiError;
    expect(error).toBeInstanceOf(ManaApiError);
    expect(error.status).toBe(0);
    expect(error.isNetworkError).toBe(true);
    expect(error.isRetryable).toBe(true);
  });
});
