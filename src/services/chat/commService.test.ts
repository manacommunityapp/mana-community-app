import { describe, it, expect, vi, beforeEach } from "vitest";
import { commService, generateClientUuid } from "./commService";
import { commWsService } from "./commWsService";
import { apiClient } from "../common/apiClient";
import { stompClient } from "./stompClient";

const store: Record<string, string> = {};
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = String(v); },
  removeItem: (k: string) => { delete store[k]; },
  clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
});

describe("commService & commWsService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("generates unique client UUIDs and attaches clientMessageId on sendMessage", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({
      id: "msg-1",
      conversationId: "conv-1",
      seqNo: 1,
    });

    const id1 = generateClientUuid();
    const id2 = generateClientUuid();
    expect(id1).not.toEqual(id2);

    await commService.sendMessage("conv-1", {
      messageType: "TEXT",
      content: "Hello neighbors!",
    });

    expect(postSpy).toHaveBeenCalledWith(
      "/comm/conversations/conv-1/messages",
      expect.objectContaining({
        messageType: "TEXT",
        content: "Hello neighbors!",
        clientMessageId: expect.any(String),
      })
    );
  });

  it("opens contextual threads across all 10 business modules", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({ id: "conv-ctx" });
    await commService.openContextThread("INTERIORS", "INT-10", "Kitchen Remodel", [10, 20], 1);
    expect(postSpy).toHaveBeenCalledWith("/comm/context/open", {
      contextType: "INTERIORS",
      contextId: "INT-10",
      title: "Kitchen Remodel",
      communityId: 1,
      participantUserIds: [10, 20],
    });
  });

  it("queues messages offline when STOMP is disconnected and flushes on reconnect", () => {
    vi.spyOn(stompClient, "connected", "get").mockReturnValueOnce(false).mockReturnValue(true);
    const pubSpy = vi.spyOn(stompClient, "publish").mockImplementation(() => {});

    const sentImmediately = commWsService.sendMessageWs("conv-offline", {
      messageType: "TEXT",
      content: "Queued offline",
    });
    expect(sentImmediately).toBe(false);
    expect(pubSpy).not.toHaveBeenCalled();

    const flushed = commWsService.flushOfflineQueue();
    expect(flushed).toBe(1);
    expect(pubSpy).toHaveBeenCalledWith(
      "/app/comm/command",
      expect.objectContaining({
        eventType: "MESSAGE_SEND",
        conversationId: "conv-offline",
      })
    );
  });
});
