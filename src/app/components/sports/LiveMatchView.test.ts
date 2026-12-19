import { describe, expect, it } from "vitest";
import liveMatchViewSource from "./LiveMatchView.tsx?raw";
import {
  formatCricketScore,
  getMatchContextNarrative,
  isPendingCricketScore,
} from "../community/feed/LiveMatchesStrip";

describe("LiveMatchView header & viewer redesign", () => {
  it("renders a single unified Close Scorecard button in the main modal header", () => {
    const closeHandlers = liveMatchViewSource.match(/title="Close Scorecard"/g) ?? [];
    expect(closeHandlers).toHaveLength(1);

    const dialogStart = liveMatchViewSource.indexOf("aria-label={`${state.teamAName} vs ${state.teamBName} Live Scorecard`}");
    const heroStart = liveMatchViewSource.indexOf("Hero Scoreboard (Light Indigo & White)");
    const headerSlice = liveMatchViewSource.slice(dialogStart, heroStart);

    const headerButtonsWithOnClose = headerSlice.match(/onClick=\{onClose\}/g) ?? [];
    expect(headerButtonsWithOnClose).toHaveLength(1);
    expect(headerSlice).toContain("from-indigo-50/90");
    expect(headerSlice).toContain("Watch Live");
    expect(headerSlice).toContain("Story Card");
    expect(headerSlice).toContain("Export Scorecard CSV");
    expect(headerSlice).toContain("Print / Export Scorecard PDF");
  });

  it("applies font-sans text-left and dialog semantics across viewer overlays", () => {
    expect(liveMatchViewSource).toContain('role="dialog"');
    expect(liveMatchViewSource).toContain('aria-modal="true"');
    expect(liveMatchViewSource).toContain("font-sans text-left");
  });

  it("provides a helpful empty overs timeline state with a quick action back to Live Center", () => {
    expect(liveMatchViewSource).toContain("No deliveries bowled yet");
    expect(liveMatchViewSource).toContain("View Live Center");
  });
});

describe("LiveMatchesStrip cricket score formatting & live narrative", () => {
  it("treats Pending, Yet to bat, 0, dash, and empty strings as pending cricket scores", () => {
    expect(isPendingCricketScore("Pending")).toBe(true);
    expect(isPendingCricketScore("yet to bat")).toBe(true);
    expect(isPendingCricketScore("0")).toBe(true);
    expect(isPendingCricketScore("—")).toBe(true);
    expect(isPendingCricketScore("")).toBe(true);
    expect(isPendingCricketScore(null)).toBe(true);

    expect(isPendingCricketScore("0/0 (0.0 ov)")).toBe(false);
    expect(isPendingCricketScore("68/2 (6.4 ov)")).toBe(false);
  });

  it("formats pending scores softly on live matches and keeps real innings scores intact", () => {
    expect(formatCricketScore("Pending", true)).toBe("Yet to bat");
    expect(formatCricketScore("Pending", false)).toBe("—");
    expect(formatCricketScore("94/6 (10.0 ov)", true)).toBe("94/6 (10.0 ov)");
  });

  it("does not report a 2nd innings chase when one side is still Pending", () => {
    const baseMatch = {
      matchId: 493,
      sportName: "Cricket",
      teamAName: "Breeze Blasters",
      teamBName: "Imperial Strikers",
      status: "IN_PROGRESS",
      scoreTeamA: "0/0 (0.0 ov)",
      scoreTeamB: "Pending",
    } as any;

    expect(getMatchContextNarrative(baseMatch, true).text).toBe("1st Innings in progress");

    const chaseMatch = {
      ...baseMatch,
      scoreTeamA: "68/2 (6.4 ov)",
      scoreTeamB: "94/6 (10.0 ov)",
    };
    expect(getMatchContextNarrative(chaseMatch, true)).toEqual({
      text: "2nd Innings in progress · Chase on",
      highlight: true,
    });
  });
});
