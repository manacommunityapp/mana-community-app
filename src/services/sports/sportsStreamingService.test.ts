import { describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn() } }));
vi.mock("../chat/stompClient", () => ({ stompClient: { subscribe: vi.fn() } }));

import { apiClient } from "../common/apiClient";
import { applyStreamUpdate, makeDefaultStream, playerUrl, sportsStreamingService } from "./sportsStreamingService";

const message = (id: number) => ({ id, authorName: "A", text: "t", commentary: false, postedAt: "2026-12-23T10:00:00" });

describe("sportsStreamingService", () => {
  it("reports a failed load instead of showing the stream as offline", async () => {
    vi.mocked(apiClient.get).mockRejectedValue(new Error("down"));
    await expect(sportsStreamingService.getStream(1)).rejects.toThrow("down");
  });

  it("tells Twitch which site frames it and leaves YouTube alone", () => {
    expect(playerUrl("https://player.twitch.tv/?channel=x&parent=mana.community", "dev.manacommunityhub.com"))
      .toBe("https://player.twitch.tv/?channel=x&parent=dev.manacommunityhub.com");
    expect(playerUrl("https://www.youtube.com/embed/abc?rel=0", "localhost")).toBe("https://www.youtube.com/embed/abc?rel=0");
  });

  it("adds each chat message once and keeps the chat when the state changes", () => {
    const one = applyStreamUpdate(makeDefaultStream(1), { type: "MESSAGE", message: message(5) });
    expect(applyStreamUpdate(one, { type: "MESSAGE", message: message(5) })).toBe(one);

    const ended = applyStreamUpdate(one, {
      type: "STATE", stream: { matchId: 1, status: "ENDED", cameras: [], messages: null },
    });
    expect(ended.status).toBe("ENDED");
    expect(ended.chatMessages.map((m) => m.id)).toEqual(["5"]);
  });
});
