import { describe, expect, it } from "vitest";
import {
  isTeamWiseEvent,
  findMatchingAuctionConfigs,
  normalizeAuctionTeams,
  groupRegistrationsIntoTeams,
  resolveTeamsForEvent,
} from "./teamScheduleUtils";
import type { AuctionConfigResponse, AuctionTeam, EventRegistration } from "../../../types/api";

describe("SetupSchedule - Team-Wise Event Scheduling (Volleyball, Cricket, etc.)", () => {
  describe("isTeamWiseEvent", () => {
    it("identifies Volleyball and Cricket as team-wise events", () => {
      expect(isTeamWiseEvent({ name: "Men's Volleyball", sportName: "Volleyball" })).toBe(true);
      expect(isTeamWiseEvent({ name: "Box Cricket League", sportName: "Cricket" })).toBe(true);
      expect(isTeamWiseEvent({ name: "Football 7s", sportName: "Football" })).toBe(true);
    });

    it("identifies events with TEAM format, minPlayers > 2, or auctionEnabled", () => {
      expect(isTeamWiseEvent({ name: "Custom Event", formats: ["TEAM"] })).toBe(true);
      expect(isTeamWiseEvent({ name: "Throwball", minPlayers: 6, maxPlayers: 9 })).toBe(true);
      expect(isTeamWiseEvent({ name: "Premier League" }, { auctionEnabled: true } as any)).toBe(true);
    });

    it("returns false for Singles and Doubles events", () => {
      expect(isTeamWiseEvent({ name: "Badminton Singles", sportName: "Badminton", minPlayers: 1, maxPlayers: 1 })).toBe(false);
      expect(isTeamWiseEvent({ name: "Badminton Doubles", sportName: "Badminton", formats: ["DOUBLES"], minPlayers: 2, maxPlayers: 2 })).toBe(false);
      expect(isTeamWiseEvent({ name: "Table Tennis Mixed Doubles", sportName: "Table Tennis", formats: ["MIXED_DOUBLES"] })).toBe(false);
    });
  });

  describe("findMatchingAuctionConfigs", () => {
    const configs: AuctionConfigResponse[] = [
      {
        id: 10,
        eventId: 101,
        eventName: "Box Cricket",
        sportName: "Cricket",
        seasonName: "Season 1",
        auctionFormat: "SNAKE",
        totalTeams: 4,
        totalPlayers: 44,
        budgetPerTeam: 10000,
        basePrice: 100,
        bidIncrementDefault: 50,
        bidIncrementThreshold: 500,
        bidIncrementAbove: 100,
        bidTimerSeconds: 30,
        rtmEnabled: false,
        unsoldRule: "REQUEUE",
        status: "COMPLETED",
        categories: [],
        committeeMembers: [],
      },
      {
        id: 11,
        eventName: "Community Volleyball",
        sportName: "Volleyball",
        seasonName: "Community Volleyball",
        auctionFormat: "SNAKE",
        totalTeams: 6,
        totalPlayers: 36,
        budgetPerTeam: 5000,
        basePrice: 100,
        bidIncrementDefault: 50,
        bidIncrementThreshold: 500,
        bidIncrementAbove: 100,
        bidTimerSeconds: 30,
        rtmEnabled: false,
        unsoldRule: "REQUEUE",
        status: "ACTIVE",
        categories: [],
        committeeMembers: [],
      },
    ];

    it("matches by eventId when present", () => {
      const matched = findMatchingAuctionConfigs(configs, 101, { name: "Box Cricket", sportName: "Cricket" });
      expect(matched).toHaveLength(1);
      expect(matched[0].id).toBe(10);
    });

    it("falls back to eventName + sportName when eventId is missing on auction config", () => {
      const matched = findMatchingAuctionConfigs(configs, 202, { name: "Community Volleyball", sportName: "Volleyball" });
      expect(matched).toHaveLength(1);
      expect(matched[0].id).toBe(11);
    });
  });

  describe("normalizeAuctionTeams", () => {
    it("normalizes auction and manually created teams and filters placeholders", () => {
      const rawTeams: Partial<AuctionTeam>[] = [
        { id: 1, teamName: "Royal Strikers", ownerName: "Arjun", totalBudget: 1000, budget: 1000, remainingBudget: 500, spent: 500, captainNomination: false, captainConfirmation: true, eventId: 101, players: [{ id: 1 }, { id: 2 }] },
        { id: 2, teamName: "  Mana Titans ", captainUser: { id: 9, fullName: "Kiran", flatNo: "A-204", phone: "9999999999" } as any, totalBudget: 1000, budget: 1000, remainingBudget: 500, spent: 500, captainNomination: false, captainConfirmation: true, eventId: 101 },
        { id: 3, teamName: "TBD" } as any,
        { id: 4, teamName: "BYE" } as any,
        { id: 5, teamName: "   " } as any,
      ];

      const normalized = normalizeAuctionTeams(rawTeams, "AUCTION");
      expect(normalized).toHaveLength(2);
      expect(normalized[0]).toMatchObject({
        teamId: 1,
        name: "Royal Strikers",
        source: "AUCTION",
        ownerName: "Arjun",
        playerCount: 2,
      });
      expect(normalized[1]).toMatchObject({
        teamId: 2,
        name: "Mana Titans",
        source: "AUCTION",
        captainName: "Kiran",
        flatNumber: "A-204",
        phone: "9999999999",
      });
    });
  });

  describe("groupRegistrationsIntoTeams", () => {
    it("groups multiple player registrations sharing proposedTeamName into one team", () => {
      const regs: EventRegistration[] = [
        { id: 1, status: "CONFIRMED", playerName: "Player 1", proposedTeamName: "Thunderbolts", flatNumber: "B-101", rating: 4.0, seed: 2, captainConfirmation: true },
        { id: 2, status: "CONFIRMED", playerName: "Player 2", proposedTeamName: "thunderbolts", flatNumber: "B-102", rating: 5.0, seed: 3 },
        { id: 3, status: "REGISTERED", playerName: "Player 3", proposedTeamName: "Sky Hawks", flatNumber: "C-301", rating: 3.5, seed: 1 },
        { id: 4, status: "CONFIRMED", playerName: "Solo Auction Player" },
        { id: 5, status: "WITHDRAWN", playerName: "Withdrawn", proposedTeamName: "Ghost Team" },
      ];

      const teams = groupRegistrationsIntoTeams(regs);
      expect(teams).toHaveLength(2);
      expect(teams[0]).toMatchObject({
        name: "Thunderbolts",
        source: "TEAM_REGISTRATION",
        playerCount: 2,
        rating: 4.5,
        seed: 2,
        captainName: "Player 1",
        flatNumber: "Block B, Flat 101",
      });
      expect(teams[1]).toMatchObject({
        name: "Sky Hawks",
        source: "TEAM_REGISTRATION",
        playerCount: 1,
        rating: 3.5,
        seed: 1,
      });
    });
  });

  describe("resolveTeamsForEvent", () => {
    it("merges auction teams, config teams, nominated captains, and registered teams without duplicates", () => {
      const resolved = resolveTeamsForEvent({
        auctionTeams: [
          { id: 11, teamName: "Volley Kings", totalBudget: 1000, budget: 1000, remainingBudget: 1000, spent: 0, captainNomination: false, captainConfirmation: true, eventId: 50 },
          { id: 12, teamName: "Net Masters", totalBudget: 1000, budget: 1000, remainingBudget: 1000, spent: 0, captainNomination: false, captainConfirmation: true, eventId: 50 },
        ],
        configTeams: [
          { id: 11, name: "volley kings" },
          { id: 13, name: "Spike Force" },
        ],
        nominatedCaptainTeams: [
          { id: 14, teamName: "Ace Blockers", totalBudget: 0, budget: 0, remainingBudget: 0, spent: 0, captainNomination: true, captainConfirmation: true, eventId: 50 },
        ],
        registrations: [
          { id: 100, status: "CONFIRMED", playerName: "P1", proposedTeamName: "Spike Force" },
          { id: 101, status: "CONFIRMED", playerName: "P2", proposedTeamName: "Court Crushers" },
        ],
      });

      expect(resolved.map(t => t.name)).toEqual([
        "Volley Kings",
        "Net Masters",
        "Spike Force",
        "Ace Blockers",
        "Court Crushers",
      ]);
      expect(resolved[0].source).toBe("AUCTION");
      expect(resolved[2].source).toBe("CONFIG_TEAMS");
      expect(resolved[3].source).toBe("NOMINATED_CAPTAINS");
      expect(resolved[4].source).toBe("TEAM_REGISTRATION");
    });
  });
});
