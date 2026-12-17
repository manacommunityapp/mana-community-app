import { describe, expect, it } from "vitest";
import {
  buildCascadingScheduleData,
  buildConfigCascadingFilterData,
  enrichSportsEvents,
  getScheduleTabSlug,
  parseScheduleTabParam,
  SCHEDULE_TABS,
} from "./sportsScheduleFilterUtils";
import type { ConfigInfo, EventInfo, TournamentDropdownItem } from "../services/sports/tournamentService";

describe("sportsScheduleFilterUtils", () => {
  it("round-trips every tab through URL slugs and honors admin guards", () => {
    for (const tab of SCHEDULE_TABS) {
      const slug = getScheduleTabSlug(tab);
      const parsed = parseScheduleTabParam(slug, { isAdmin: true, isSportsAdminOnly: true });
      expect(parsed).toBe(tab);
    }

    expect(parseScheduleTabParam("all-events", { isAdmin: false, isSportsAdminOnly: false })).toBe("All Events");
    expect(parseScheduleTabParam("allevents", { isAdmin: false, isSportsAdminOnly: false })).toBe("All Events");
    expect(parseScheduleTabParam("brackets", { isAdmin: false, isSportsAdminOnly: false })).toBe("Brackets");
    expect(parseScheduleTabParam("config", { isAdmin: false, isSportsAdminOnly: false })).toBe("Overview");
    expect(parseScheduleTabParam("published", { isAdmin: true, isSportsAdminOnly: false })).toBe("Overview");
    expect(parseScheduleTabParam(null, { isAdmin: true, isSportsAdminOnly: true, eventId: "42" })).toBe("Setup Schedule");
  });

  const tournaments: TournamentDropdownItem[] = [
    { id: 1, name: "Winter Premier League", status: "ACTIVE", eventDateStart: "2026-12-01", eventDateEnd: "2026-12-15" },
    { id: 2, name: "Monsoon Racquet Open", status: "ACTIVE", eventDateStart: "2026-11-10", eventDateEnd: "2026-11-20" },
  ];

  const events: EventInfo[] = [
    {
      id: 10,
      name: "Premier Box Cricket",
      tournamentId: 1,
      tournamentName: "Winter Premier League",
      sportId: 1,
      sportName: "Cricket",
      communityId: 1,
      communityName: "Mana",
      eventDateStart: "2026-12-01",
      eventDateEnd: "2026-12-10",
      status: "ACTIVE",
      totalTeams: 8,
      categoryName: "Men's Open",
    },
    {
      id: 11,
      name: "Winter Badminton Singles",
      tournamentId: 1,
      tournamentName: "Winter Premier League",
      sportId: 2,
      sportName: "Badminton",
      communityId: 1,
      communityName: "Mana",
      eventDateStart: "2026-12-02",
      eventDateEnd: "2026-12-12",
      status: "ACTIVE",
      totalTeams: 16,
      categoryName: "Women's Singles",
    },
    {
      id: 20,
      name: "Monsoon Badminton Doubles",
      tournamentId: 2,
      tournamentName: "Monsoon Racquet Open",
      sportId: 2,
      sportName: "Badminton",
      communityId: 1,
      communityName: "Mana",
      eventDateStart: "2026-11-10",
      eventDateEnd: "2026-11-20",
      status: "PUBLISHED",
      totalTeams: 12,
      categoryName: "Mixed Doubles",
    },
  ];

  const configs: ConfigInfo[] = [
    { id: 100, tournamentName: "Winter Premier League", tournamentType: "GROUP_KNOCKOUT", eventName: "Premier Box Cricket", eventId: 10, sportName: "Cricket", totalTeams: 8, startDate: "2026-12-01", endDate: "2026-12-10", status: "ACTIVE" },
    { id: 101, tournamentName: "Winter Premier League", tournamentType: "KNOCKOUT", eventName: "Winter Badminton Singles", eventId: 11, sportName: "Badminton", totalTeams: 16, startDate: "2026-12-02", endDate: "2026-12-12", status: "ACTIVE" },
    { id: 200, tournamentName: "Monsoon Racquet Open", tournamentType: "KNOCKOUT", eventName: "Monsoon Badminton Doubles", eventId: 20, sportName: "Badminton", totalTeams: 12, startDate: "2026-11-10", endDate: "2026-11-20", status: "PUBLISHED" },
  ];

  const fixtures = [
    { configId: 100, sport: "Cricket", publishedSchedule: true },
    { configId: 101, sport: "Badminton", publishedSchedule: true },
    { configId: 200, sport: "Badminton", publishedSchedule: true },
  ];

  it("selectively cascades Tournament, Sport, Category, and Sports Event options", () => {
    const enriched = enrichSportsEvents(tournaments, events, [], configs);

    // Filter by Tournament 1 -> excludes Monsoon Badminton Doubles & Mixed Doubles
    const byTournament = buildCascadingScheduleData({
      tournaments,
      events: enriched,
      configs,
      fixtures,
      isAdmin: false,
      selectedTournamentId: 1,
      selectedSport: "All",
      selectedCategory: "All",
      selectedSportsEventId: null,
    });
    expect(byTournament.selectableSports.map(s => s.name)).toEqual(["Badminton", "Cricket"]);
    expect(byTournament.selectableCategories.map(c => c.name)).toEqual(["Men's Open", "Women's Singles"]);
    expect(byTournament.selectableEvents.map(e => e.event.name)).toEqual(["Premier Box Cricket", "Winter Badminton Singles"]);

    // Filter by Sport = Cricket -> narrows Tournament to Winter Premier League & Event to Premier Box Cricket
    const bySport = buildCascadingScheduleData({
      tournaments,
      events: enriched,
      configs,
      fixtures,
      isAdmin: false,
      selectedTournamentId: null,
      selectedSport: "Cricket",
      selectedCategory: "All",
      selectedSportsEventId: null,
    });
    expect(bySport.selectableTournaments.map(t => t.name)).toEqual(["Winter Premier League"]);
    expect(bySport.selectableCategories.map(c => c.name)).toEqual(["Men's Open"]);
    expect(bySport.selectableEvents.map(e => e.event.name)).toEqual(["Premier Box Cricket"]);

    // Filter by Category = Mixed Doubles -> narrows Tournament & Event accordingly
    const byCategory = buildCascadingScheduleData({
      tournaments,
      events: enriched,
      configs,
      fixtures,
      isAdmin: false,
      selectedTournamentId: null,
      selectedSport: "All",
      selectedCategory: "Mixed Doubles",
      selectedSportsEventId: null,
    });
    expect(byCategory.selectableTournaments.map(t => t.name)).toEqual(["Monsoon Racquet Open"]);
    expect(byCategory.selectableEvents.map(e => e.event.name)).toEqual(["Monsoon Badminton Doubles"]);
  });

  it("cascades Tournament, Sports, Gender, Format, and Sports Event filters for Config page", () => {
    const genderedEvents: EventInfo[] = [
      { ...events[0], gender: "MEN", format: ["TEAM"] },
      { ...events[1], gender: "WOMEN", format: ["SINGLES"] },
      { ...events[2], gender: "MIXED", format: ["DOUBLES"] },
    ];
    const enriched = enrichSportsEvents(tournaments, genderedEvents, [], configs);

    const all = buildConfigCascadingFilterData({
      tournaments,
      events: enriched,
      configs,
      selectedTournamentId: null,
      selectedSport: "All",
      selectedGender: "All",
      selectedFormat: "All",
      selectedSportsEventId: null,
    });
    expect(all.tournamentOptions.map(t => t.name)).toEqual(["Monsoon Racquet Open", "Winter Premier League"]);
    expect(all.sportOptions).toEqual(["Badminton", "Cricket"]);
    expect(all.genderOptions).toEqual(["MEN", "MIXED", "WOMEN"]);
    expect(all.formatOptions).toEqual(["DOUBLES", "SINGLES", "TEAM"]);
    expect(all.filteredConfigs.map(c => c.id)).toEqual([100, 101, 200]);

    const byTournamentAndSport = buildConfigCascadingFilterData({
      tournaments,
      events: enriched,
      configs,
      selectedTournamentId: 1,
      selectedSport: "Badminton",
      selectedGender: "All",
      selectedFormat: "All",
      selectedSportsEventId: null,
    });
    expect(byTournamentAndSport.genderOptions).toEqual(["WOMEN"]);
    expect(byTournamentAndSport.formatOptions).toEqual(["SINGLES"]);
    expect(byTournamentAndSport.eventOptions.map(o => o.event.name)).toEqual(["Winter Badminton Singles"]);
    expect(byTournamentAndSport.filteredConfigs.map(c => c.id)).toEqual([101]);

    const byEvent = buildConfigCascadingFilterData({
      tournaments,
      events: enriched,
      configs,
      selectedTournamentId: null,
      selectedSport: "All",
      selectedGender: "All",
      selectedFormat: "All",
      selectedSportsEventId: 20,
    });
    expect(byEvent.filteredConfigs.map(c => c.id)).toEqual([200]);
  });
});
