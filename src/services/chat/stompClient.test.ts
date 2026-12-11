import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const memoryStore = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => (memoryStore.has(key) ? memoryStore.get(key)! : null),
  setItem: (key: string, value: string) => {
    memoryStore.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => {
    memoryStore.clear();
  },
};

const mockFetch = vi.fn(async (_url: string, _init?: RequestInit) => ({
  ok: true,
  status: 200,
}));

vi.stubGlobal("localStorage", mockLocalStorage);
vi.stubGlobal("fetch", mockFetch);
vi.stubGlobal("window", {
  location: { protocol: "https:", host: "manacommunityhub.com" },
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

const createdClients: Array<{
  active: boolean;
  connected: boolean;
  activate: ReturnType<typeof vi.fn>;
  deactivate: ReturnType<typeof vi.fn>;
  subscribe: ReturnType<typeof vi.fn>;
  publish: ReturnType<typeof vi.fn>;
  onConnect?: () => void;
  onStompError?: (frame: { headers?: Record<string, string>; body?: string }) => void;
  onWebSocketError?: (event: unknown) => void;
  onWebSocketClose?: (event: unknown) => void;
  onDisconnect?: () => void;
}> = [];

vi.mock("@stomp/stompjs", () => {
  class MockClient {
    active = false;
    connected = false;
    activate = vi.fn(() => {
      this.active = true;
    });
    deactivate = vi.fn(async () => {
      this.active = false;
      this.connected = false;
    });
    subscribe = vi.fn(() => ({ unsubscribe: vi.fn() }));
    publish = vi.fn();
    onConnect?: () => void;
    onStompError?: (frame: { headers?: Record<string, string>; body?: string }) => void;
    onWebSocketError?: (event: unknown) => void;
    onWebSocketClose?: (event: unknown) => void;
    onDisconnect?: () => void;

    constructor(config: Record<string, unknown>) {
      Object.assign(this, config);
      createdClients.push(this);
    }
  }

  return { Client: MockClient };
});

import { stompClient, MAX_RECONNECT_ATTEMPTS } from "./stompClient";
import { createLogger } from "../../utils/logger";

describe("stompClient reconnect capping, session gating & logger dedup", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    memoryStore.clear();
    mockFetch.mockClear();
    createdClients.length = 0;
    stompClient.disconnect();
  });

  afterEach(() => {
    stompClient.disconnect();
    vi.useRealTimers();
  });

  it("does not activate WebSocket connection when user session is absent", () => {
    const unsub = stompClient.subscribe("/topic/test", () => {});
    expect(createdClients.length).toBe(0);
    expect(stompClient.state).toBe("IDLE");

    stompClient.publish("/app/test", { ping: true });
    expect(createdClients.length).toBe(0);
    expect(stompClient.state).toBe("IDLE");

    unsub();
  });

  it("caps reconnect attempts at MAX_RECONNECT_ATTEMPTS and does not flood /api/frontend-logs on WS errors", async () => {
    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 42 }));

    const unsub = stompClient.subscribe("/topic/chat/1", () => {});
    expect(createdClients.length).toBe(1);
    expect(stompClient.state).toBe("CONNECTING");

    for (let i = 0; i < MAX_RECONNECT_ATTEMPTS + 2; i++) {
      const client = createdClients[createdClients.length - 1];
      client.onWebSocketError?.(new Error("WebSocket handshake failed"));
      client.onWebSocketClose?.({ code: 1006, reason: "abnormal" });
      await vi.advanceTimersByTimeAsync(120_000);
    }

    expect(stompClient.attemptCount).toBe(MAX_RECONNECT_ATTEMPTS);
    expect(stompClient.state).toBe("DISCONNECTED");
    expect(createdClients.length).toBe(MAX_RECONNECT_ATTEMPTS + 1);
    expect(mockFetch).not.toHaveBeenCalled();

    unsub();
  });

  it("deduplicates repeated identical error logs within the 30s flush window", async () => {
    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 42 }));
    const log = createLogger("STOMP_TEST");

    log.error("WebSocket transport error", { code: 1006 });
    log.error("WebSocket transport error", { code: 1006 });
    log.error("WebSocket transport error", { code: 1006 });

    vi.advanceTimersByTime(30_000);
    await Promise.resolve();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const call = mockFetch.mock.calls[0];
    const payload = JSON.parse(String(call[1]?.body));
    expect(Array.isArray(payload)).toBe(true);
    expect(payload).toHaveLength(1);
    expect(payload[0].message).toBe("WebSocket transport error");
  });
});
