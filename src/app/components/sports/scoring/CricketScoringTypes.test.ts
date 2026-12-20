import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MatchLiveTabs, ScoreboardHero } from "./ScoringConsoleSections";
import {
  calculateProjectedScore,
  calculateOverRuns,
  computeExtraImpact,
  calculateCurrentPartnership,
  mapTeamsToPlayerOptions,
  oversStringToBalls,
} from "./CricketScoringTypes";

describe("CricketScoringTypes helpers", () => {
  it("converts overs strings to total balls bowled", () => {
    expect(oversStringToBalls("0.0")).toBe(0);
    expect(oversStringToBalls("16.4")).toBe(100);
    expect(oversStringToBalls("20.0")).toBe(120);
  });

  it("calculates projected score accurately from current overs and runs", () => {
    expect(calculateProjectedScore(0, "0.0", 20)).toBeNull();
    // 100 balls bowled (16.4), 150 runs -> 1.5 RPB * 120 balls = 180
    expect(calculateProjectedScore(150, "16.4", 20, 6)).toBe(180);
  });

  it("calculates current over runs from ball chips", () => {
    expect(calculateOverRuns(["1", "4", "Wd", "•", "6"])).toBe(12);
    expect(calculateOverRuns(["Wd+2", "Nb+4", "W"])).toBe(8);
  });

  it("computes extra delivery impact for Wide, No Ball, Bye, Leg Bye, and Penalty", () => {
    expect(computeExtraImpact("WIDE", 1, false, false)).toEqual({
      teamRuns: 2,
      batterRuns: 0,
      bowlerRuns: 2,
      isLegalDelivery: false,
      grantsFreeHit: false,
    });

    expect(computeExtraImpact("NO_BALL", 4, false, false)).toEqual({
      teamRuns: 5,
      batterRuns: 4,
      bowlerRuns: 5,
      isLegalDelivery: false,
      grantsFreeHit: true,
    });

    expect(computeExtraImpact("NO_BALL", 4, true, true)).toEqual({
      teamRuns: 4,
      batterRuns: 4,
      bowlerRuns: 4,
      isLegalDelivery: false,
      grantsFreeHit: false,
    });

    expect(computeExtraImpact("LEG_BYE", 2, false, false)).toEqual({
      teamRuns: 2,
      batterRuns: 0,
      bowlerRuns: 0,
      isLegalDelivery: true,
      grantsFreeHit: false,
    });

    expect(computeExtraImpact("PENALTY", 5, false, false)).toEqual({
      teamRuns: 5,
      batterRuns: 0,
      bowlerRuns: 0,
      isLegalDelivery: false,
      grantsFreeHit: false,
    });
  });

  it("calculates current partnership since last wicket from recentBalls", () => {
    const recentBalls = [
      { id: 1, matchId: 1, inningsNumber: 1, overNumber: 0, ballNumber: 1, deliveryNumber: 1, runsScored: 4, isBoundary: true, isSix: false, extrasRuns: 0, isWicket: false, batsmanId: 1, batsmanName: "A", bowlerId: 10, bowlerName: "B", totalRuns: 4, totalWickets: 0, totalOvers: "0.1" },
      { id: 2, matchId: 1, inningsNumber: 1, overNumber: 0, ballNumber: 2, deliveryNumber: 2, runsScored: 0, isBoundary: false, isSix: false, extrasRuns: 0, isWicket: true, batsmanId: 1, batsmanName: "A", bowlerId: 10, bowlerName: "B", totalRuns: 4, totalWickets: 1, totalOvers: "0.2" },
      { id: 3, matchId: 1, inningsNumber: 1, overNumber: 0, ballNumber: 3, deliveryNumber: 3, runsScored: 6, isBoundary: true, isSix: true, extrasRuns: 0, isWicket: false, batsmanId: 2, batsmanName: "C", bowlerId: 10, bowlerName: "B", totalRuns: 10, totalWickets: 1, totalOvers: "0.3" },
      { id: 4, matchId: 1, inningsNumber: 1, overNumber: 0, ballNumber: 3, deliveryNumber: 4, runsScored: 0, isBoundary: false, isSix: false, extrasType: "WIDE", extrasRuns: 1, isWicket: false, batsmanId: 2, batsmanName: "C", bowlerId: 10, bowlerName: "B", totalRuns: 11, totalWickets: 1, totalOvers: "0.3" },
    ];
    expect(calculateCurrentPartnership(recentBalls, 1)).toEqual({ runs: 7, balls: 1 });
  });
});

describe("MatchLiveTabs Bowler tab", () => {
  it("renders the Bowler tab beside Timeline and displays bowling figures with Active highlight", () => {
    const html = renderToStaticMarkup(
      React.createElement(MatchLiveTabs, {
        activeTab: "bowler",
        onChangeTab: () => {},
        innings: {
          battingTeamId: 10,
          battingTeamName: "Breeze Blasters",
          totalRuns: 68,
          totalWickets: 2,
          totalOvers: "6.4",
          runRate: "10.20",
          thisOver: ["•", "4", "1", "6"],
          batters: [],
          bowlers: [
            { playerId: 91, playerName: "Vikram Nair", overs: "2.4", runs: 21, wickets: 1, maidens: 0, economy: "7.88", dots: 6 },
            { playerId: 92, playerName: "Karan Patel", overs: "2.0", runs: 19, wickets: 1, maidens: 0, economy: "9.50", dots: 4 },
          ],
        },
        inningsNumber: 1,
        recentBalls: [],
        partnership: { runs: 24, balls: 15 },
        auditLogs: [],
        queuedEvents: [],
        currentBowlerId: 91,
        maxOversPerBowler: 4,
      })
    );

    const timelineIdx = html.indexOf("Timeline (0)");
    const bowlerTabIdx = html.indexOf(">Bowler</button>");
    expect(timelineIdx).toBeGreaterThan(-1);
    expect(bowlerTabIdx).toBeGreaterThan(timelineIdx);

    expect(html).toContain("Bowling Figures");
    expect(html).toContain("Max 4 ov/bowler");
    expect(html).toContain("Vikram Nair");
    expect(html).toContain("Active");
    expect(html).toContain("7.88");
    expect(html).toContain("Karan Patel");
  });

  it("renders empty bowling figures message when no bowlers have bowled yet", () => {
    const html = renderToStaticMarkup(
      React.createElement(MatchLiveTabs, {
        activeTab: "bowler",
        onChangeTab: () => {},
        innings: null,
        inningsNumber: 2,
        recentBalls: [],
        partnership: { runs: 0, balls: 0 },
        auditLogs: [],
        queuedEvents: [],
      })
    );

    expect(html).toContain("No bowling stats recorded yet for Innings 2.");
  });
});

describe("Captain visibility and delivery edit controls", () => {
  it("flags captain entries from team captainName or playerRole", () => {
    const players = mapTeamsToPlayerOptions([
      {
        id: 492,
        captainName: "Vijay L",
        players: [
          { id: 1, playerName: "Vijay L", playerRole: "Captain" },
          { id: 2, playerName: "Sahishnu", playerRole: "" },
        ],
      },
      {
        id: 493,
        ownerName: "Shreyansh",
        players: [{ id: 3, playerName: "Shreyansh" }],
      },
    ]);

    expect(players).toEqual([
      { id: 1, name: "Vijay L", teamId: 492, role: "Captain", isCaptain: true },
      { id: 2, name: "Sahishnu", teamId: 492, role: undefined, isCaptain: false },
      { id: 3, name: "Shreyansh", teamId: 493, role: undefined, isCaptain: true },
    ]);
  });

  it("displays team captain names in ScoreboardHero and Edit buttons in Commentary", () => {
    const state = {
      matchId: 508,
      status: "LIVE",
      currentInnings: 1,
      teamAId: 493,
      teamBId: 492,
      teamAName: "Shreyansh Team",
      teamBName: "Vijay Team",
      teamACaptainName: "Shreyansh",
      teamBCaptainName: "Vijay L",
      teamAColor: "#6366f1",
      teamBColor: "#f97316",
      oversLimit: 8,
      ballsPerOver: 6,
      maxOversPerBowler: 2,
      innings1: {
        battingTeamId: 493,
        battingTeamName: "Shreyansh Team",
        totalRuns: 10,
        totalWickets: 0,
        totalOvers: "0.2",
        runRate: "30.00",
        batters: [],
        bowlers: [],
        thisOver: ["4", "6"],
      },
      innings2: {
        battingTeamId: 492,
        battingTeamName: "Vijay Team",
        totalRuns: 0,
        totalWickets: 0,
        totalOvers: "0.0",
        runRate: "0.00",
        batters: [],
        bowlers: [],
        thisOver: [],
      },
      recentBalls: [],
    };

    const heroHtml = renderToStaticMarkup(
      React.createElement(ScoreboardHero, {
        state,
        innings: state.innings1,
        inningsNumber: 1,
        battingTeamName: "Shreyansh Team",
        bowlingTeamName: "Vijay Team",
        battingTeamColor: "#6366f1",
        partnership: { runs: 10, balls: 2 },
        runsNeeded: null,
        ballsRemaining: 46,
        requiredRate: null,
      })
    );
    expect(heroHtml).toContain("Shreyansh");
    expect(heroHtml).toContain("Vijay L");

    const tabsHtml = renderToStaticMarkup(
      React.createElement(MatchLiveTabs, {
        activeTab: "commentary",
        onChangeTab: () => {},
        innings: state.innings1,
        inningsNumber: 1,
        recentBalls: [
          {
            id: 77,
            matchId: 508,
            inningsNumber: 1,
            overNumber: 0,
            ballNumber: 1,
            deliveryNumber: 1,
            runsScored: 4,
            isBoundary: true,
            isSix: false,
            extrasRuns: 0,
            isWicket: false,
            batsmanId: 438,
            batsmanName: "Shreyansh Pola",
            bowlerId: 411,
            bowlerName: "Sahishnu",
            totalRuns: 4,
            totalWickets: 0,
            totalOvers: "0.1",
          },
        ],
        partnership: { runs: 4, balls: 1 },
        auditLogs: [],
        queuedEvents: [],
        onEditBall: () => {},
      })
    );
    expect(tabsHtml).toContain("Edit over 1.1");
  });
});
