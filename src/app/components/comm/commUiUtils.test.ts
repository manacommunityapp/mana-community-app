import { describe, expect, it } from "vitest";
import { formatChatDateLabel } from "./CommThreadView";

describe("Community Chat UI utilities", () => {
  it("formats today's ISO timestamp as Today", () => {
    const nowIso = new Date().toISOString();
    expect(formatChatDateLabel(nowIso)).toBe("Today");
  });

  it("formats yesterday's ISO timestamp as Yesterday", () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    expect(formatChatDateLabel(d.toISOString())).toBe("Yesterday");
  });

  it("falls back gracefully on invalid date strings", () => {
    expect(formatChatDateLabel("not-a-date")).toBe("Recent");
  });
});
