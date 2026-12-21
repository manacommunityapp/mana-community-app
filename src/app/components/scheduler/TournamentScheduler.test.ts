import { describe, it, expect } from "vitest";
import { filterConfigsByStatusAndQuery } from "./TournamentScheduler";
import type { ConfigInfo } from "../../../services/sports/tournamentService";

const sampleConfigs: ConfigInfo[] = [
  {
    id: 1,
    tournamentName: "Monsoon Badminton Cup 2026",
    eventName: "Men's Doubles",
    sportName: "Badminton",
    tournamentType: "GROUP_KNOCKOUT",
    totalTeams: 16,
    status: "PUBLISHED",
    liveMatches: 0,
  } as ConfigInfo,
  {
    id: 2,
    tournamentName: "Community Cricket Premier League",
    eventName: "Open T20",
    sportName: "Cricket",
    tournamentType: "ROUND_ROBIN",
    totalTeams: 8,
    status: "LIVE",
    liveMatches: 2,
  } as ConfigInfo,
  {
    id: 3,
    tournamentName: "Summer Table Tennis Open",
    eventName: "Singles U-18",
    sportName: "Table Tennis",
    tournamentType: "KNOCKOUT",
    totalTeams: 32,
    status: "DRAFT",
    liveMatches: 0,
  } as ConfigInfo,
];

describe("filterConfigsByStatusAndQuery", () => {
  it("returns all configs when statusFilter is ALL and query is empty", () => {
    expect(filterConfigsByStatusAndQuery(sampleConfigs, "ALL", "")).toHaveLength(3);
  });

  it("filters DRAFT configs accurately", () => {
    const res = filterConfigsByStatusAndQuery(sampleConfigs, "DRAFT", "");
    expect(res.map((c) => c.id)).toEqual([3]);
  });

  it("filters PUBLISHED and ACTIVE configs accurately", () => {
    const res = filterConfigsByStatusAndQuery(sampleConfigs, "PUBLISHED", "");
    expect(res.map((c) => c.id)).toEqual([1]);
  });

  it("filters LIVE configs accurately", () => {
    const res = filterConfigsByStatusAndQuery(sampleConfigs, "LIVE", "");
    expect(res.map((c) => c.id)).toEqual([2]);
  });

  it("matches search query across tournamentName, sportName, and eventName", () => {
    expect(filterConfigsByStatusAndQuery(sampleConfigs, "ALL", "badminton").map((c) => c.id)).toEqual([1]);
    expect(filterConfigsByStatusAndQuery(sampleConfigs, "ALL", "open t20").map((c) => c.id)).toEqual([2]);
    expect(filterConfigsByStatusAndQuery(sampleConfigs, "DRAFT", "singles").map((c) => c.id)).toEqual([3]);
  });
});
