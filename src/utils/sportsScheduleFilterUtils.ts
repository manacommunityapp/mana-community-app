import type { SportsEvent } from "../types/api";
import type { ConfigInfo, EventInfo, TournamentDropdownItem } from "../services/sports/tournamentService";

export const SCHEDULE_TABS = [
  "Overview",
  "My Matches",
  "All Events",
  "Teams & Squads",
  "Leaderboard",
  "Brackets",
  "Tournament Operations",
  "Config",
  "Setup Schedule",
  "Manual",
  "Published Schedules",
  "Stage Manager",
  "Publication",
  "Schedule History",
] as const;

export type ScheduleTab = (typeof SCHEDULE_TABS)[number];

const TAB_TO_SLUG: Record<ScheduleTab, string> = {
  Overview: "overview",
  "My Matches": "my-matches",
  "All Events": "all-events",
  "Teams & Squads": "teams",
  Leaderboard: "leaderboard",
  Brackets: "brackets",
  "Tournament Operations": "operations",
  Config: "config",
  "Setup Schedule": "setup",
  Manual: "manual",
  "Published Schedules": "published",
  "Stage Manager": "stage-manager",
  Publication: "publication",
  "Schedule History": "history",
};

const ADMIN_ONLY_SLUGS = new Set([
  "operations",
  "config",
  "setup",
  "manual",
  "stage-manager",
  "publication",
  "history",
]);

const SLUG_TO_TAB: Record<string, ScheduleTab> = {
  overview: "Overview",
  "my-matches": "My Matches",
  mymatches: "My Matches",
  "all-events": "All Events",
  allevents: "All Events",
  all_events: "All Events",
  teams: "Teams & Squads",
  "teams-squads": "Teams & Squads",
  leaderboard: "Leaderboard",
  brackets: "Brackets",
  operations: "Tournament Operations",
  config: "Config",
  setup: "Setup Schedule",
  manual: "Manual",
  published: "Published Schedules",
  schedule: "Published Schedules",
  fixtures: "Published Schedules",
  "stage-manager": "Stage Manager",
  publication: "Publication",
  history: "Schedule History",
};

export function getScheduleTabSlug(tab: ScheduleTab): string {
  return TAB_TO_SLUG[tab] ?? "overview";
}

export function parseScheduleTabParam(
  tabParam: string | null | undefined,
  opts: { isAdmin: boolean; isSportsAdminOnly: boolean; eventId?: string }
): ScheduleTab {
  const normalized = String(tabParam || "").trim().toLowerCase();
  if (normalized) {
    if (["published", "schedule", "fixtures"].includes(normalized)) {
      return opts.isSportsAdminOnly ? "Published Schedules" : "Overview";
    }
    const matched = SLUG_TO_TAB[normalized];
    if (matched) {
      if (ADMIN_ONLY_SLUGS.has(normalized) && !opts.isAdmin) {
        return "Overview";
      }
      return matched;
    }
  }
  if (opts.eventId && opts.isAdmin) {
    return "Setup Schedule";
  }
  return "Overview";
}

export interface EnrichedSportsEvent extends EventInfo {
  categories: string[];
  categoriesLabel: string;
}

function normalizeLabel(value?: string | null): string {
  return String(value || "").trim();
}

function normalizeKey(value?: string | null): string {
  return normalizeLabel(value).toLowerCase();
}

export function extractEventCategories(
  event: EventInfo,
  communityEvent?: SportsEvent,
  configsForEvent?: ConfigInfo[]
): string[] {
  const seen = new Map<string, string>();
  const addLabel = (raw?: string | null) => {
    const clean = normalizeLabel(raw);
    if (!clean) return;
    const upper = clean.toUpperCase();
    if (upper === "ALL" || upper === "ANY" || upper === "GENERAL" || upper === "NONE") return;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, clean);
    }
  };

  addLabel(event.categoryName);
  addLabel(communityEvent?.categoryName);

  if (Array.isArray(communityEvent?.categories)) {
    for (const cat of communityEvent.categories) {
      addLabel(cat?.name);
    }
  }

  const formatList = Array.isArray(communityEvent?.format) ? communityEvent.format : [];
  const genderRaw = normalizeLabel(event.gender || (communityEvent as any)?.gender);
  const prettyGender =
    genderRaw && !["ALL", "ANY", "OPEN"].includes(genderRaw.toUpperCase())
      ? genderRaw.charAt(0).toUpperCase() + genderRaw.slice(1).toLowerCase()
      : "";

  if (seen.size === 0) {
    if (prettyGender && formatList.length > 0) {
      for (const fmt of formatList) {
        const prettyFmt = normalizeLabel(fmt).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
        addLabel(`${prettyGender} ${prettyFmt}`);
      }
    } else if (prettyGender) {
      addLabel(prettyGender);
    } else if (formatList.length > 0) {
      for (const fmt of formatList) {
        addLabel(normalizeLabel(fmt).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase()));
      }
    }
  }

  if (event.minAge != null && event.maxAge != null) {
    addLabel(`${event.minAge}-${event.maxAge} yrs`);
  } else if (event.maxAge != null) {
    addLabel(`U-${event.maxAge}`);
  } else if (event.minAge != null) {
    addLabel(`${event.minAge}+ yrs`);
  }

  if (seen.size === 0 && configsForEvent && configsForEvent.length > 0) {
    for (const cfg of configsForEvent) {
      if (cfg.tournamentType) {
        addLabel(cfg.tournamentType.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase()));
      }
    }
  }

  return Array.from(seen.values());
}

export function enrichSportsEvents(
  tournaments: TournamentDropdownItem[],
  events: EventInfo[],
  communityEvents: SportsEvent[],
  tournamentConfigs: ConfigInfo[]
): EnrichedSportsEvent[] {
  const communityEventById = new Map(communityEvents.map(ev => [Number(ev.id), ev]));
  return events.map(event => {
    const communityEvent = communityEventById.get(Number(event.id));
    const configsForEvent = tournamentConfigs.filter(c => Number(c.eventId) === Number(event.id));
    const tournamentId = event.tournamentId ?? communityEvent?.tournament?.id ?? (communityEvent as any)?.tournamentId ?? null;
    const tournament = tournaments.find(item => Number(item.id) === Number(tournamentId));
    const resolvedSport =
      normalizeLabel(event.sportName) ||
      normalizeLabel(communityEvent?.sportName) ||
      normalizeLabel(communityEvent?.sport?.name) ||
      normalizeLabel(configsForEvent[0]?.sportName);
    const rawFormats = event.formats || event.format || communityEvent?.format;
    const formats = Array.isArray(rawFormats) ? rawFormats.map(String) : rawFormats ? [String(rawFormats)] : [];
    const categories = extractEventCategories(event, communityEvent, configsForEvent);
    return {
      ...event,
      tournamentId,
      tournamentName: communityEvent?.tournament?.name || tournament?.name || event.tournamentName,
      sportName: resolvedSport,
      gender: event.gender || communityEvent?.gender || "",
      format: event.format || communityEvent?.format,
      formats,
      categoryName: categories[0] || event.categoryName || communityEvent?.categoryName || "",
      categories,
      categoriesLabel: categories.join(", "),
      venueName: event.venueName || communityEvent?.venueName || "",
      eventDateStart: event.eventDateStart || communityEvent?.eventDateStart || "",
      eventDateEnd: event.eventDateEnd || communityEvent?.eventDateEnd || "",
    };
  });
}

export interface FixtureLike {
  configId?: number;
  sport: string;
  tournamentName?: string;
  eventName?: string;
  publishedSchedule?: boolean;
}

export interface TournamentOptionItem {
  id: number;
  name: string;
  tournament: TournamentDropdownItem;
  relatedEvents: EnrichedSportsEvent[];
  configs: ConfigInfo[];
  events: string[];
  eventCount: number;
  teamCount: number;
  savedMatchCount: number;
  sports: string[];
  categories: string[];
  formats: string[];
  startDate: string;
  endDate: string;
  status: string;
  searchValue: string;
}

export interface SelectableSportOption {
  name: string;
  eventCount: number;
  matchCount: number;
}

export interface SelectableCategoryOption {
  name: string;
  eventCount: number;
  matchCount: number;
}

export interface SelectableEventOption {
  event: EnrichedSportsEvent;
  config?: ConfigInfo;
  sport: string;
  categories: string[];
  categoriesLabel: string;
  matchCount: number;
  teamCount: number;
  searchValue: string;
}

const ACTIVE_CONFIG_STATUSES = new Set(["PUBLISHED", "ACTIVE", "COMPLETED"]);

export function buildCascadingScheduleData<TFixture extends FixtureLike>(params: {
  tournaments: TournamentDropdownItem[];
  events: EnrichedSportsEvent[];
  configs: ConfigInfo[];
  fixtures: TFixture[];
  isAdmin: boolean;
  selectedTournamentId: number | null;
  selectedSport: string;
  selectedCategory: string;
  selectedSportsEventId: number | null;
}) {
  const {
    tournaments,
    events,
    configs,
    fixtures,
    isAdmin,
    selectedTournamentId,
    selectedSport,
    selectedCategory,
    selectedSportsEventId,
  } = params;

  const matchCountByConfig = new Map<number, number>();
  for (const fixture of fixtures) {
    if (fixture.configId != null) {
      matchCountByConfig.set(fixture.configId, (matchCountByConfig.get(fixture.configId) || 0) + 1);
    }
  }

  const activeConfigByEventId = new Map<number, ConfigInfo>();
  for (const cfg of configs) {
    const eid = Number(cfg.eventId);
    if (!Number.isFinite(eid) || eid <= 0) continue;
    const prev = activeConfigByEventId.get(eid);
    const isActive = ACTIVE_CONFIG_STATUSES.has(String(cfg.status || "").toUpperCase());
    const prevActive = prev ? ACTIVE_CONFIG_STATUSES.has(String(prev.status || "").toUpperCase()) : false;
    if (!prev || (isActive && !prevActive)) {
      activeConfigByEventId.set(eid, cfg);
    }
  }

  const allTournamentOptions: TournamentOptionItem[] = tournaments.map(tournament => {
    const name = normalizeLabel(tournament.name);
    const relatedEvents = events.filter(event =>
      (event.tournamentId != null && Number(event.tournamentId) === Number(tournament.id)) ||
      (name && normalizeKey(event.tournamentName) === normalizeKey(name))
    );
    const eventIds = new Set(relatedEvents.map(event => Number(event.id)));
    const relatedConfigs = configs.filter(config => eventIds.has(Number(config.eventId)));
    const dates = [tournament.eventDateStart, ...relatedEvents.map(event => event.eventDateStart)].filter(Boolean).sort();
    const endDates = [tournament.eventDateEnd, ...relatedEvents.map(event => event.eventDateEnd)].filter(Boolean).sort();
    const sports = Array.from(new Set(relatedEvents.map(event => event.sportName).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const categories = Array.from(new Set(relatedEvents.flatMap(event => event.categories))).sort((a, b) => a.localeCompare(b));
    const formats = Array.from(new Set(relatedConfigs.map(config => config.tournamentType).filter(Boolean)));
    const savedMatchCount = relatedConfigs.reduce((total, config) => total + (matchCountByConfig.get(config.id) || 0), 0);

    return {
      id: Number(tournament.id),
      name,
      tournament,
      relatedEvents,
      configs: relatedConfigs,
      events: relatedEvents.map(event => event.name).filter(Boolean),
      eventCount: relatedEvents.length,
      teamCount: relatedEvents.reduce((total, event) => {
        const config = relatedConfigs.find(item => Number(item.eventId) === Number(event.id));
        return total + (Number(event.totalTeams) || Number(config?.totalTeams) || 0);
      }, 0),
      savedMatchCount,
      sports,
      categories,
      formats,
      startDate: dates[0] || "",
      endDate: endDates[endDates.length - 1] || "",
      status: tournament.status || "",
      searchValue: [name, ...relatedEvents.map(event => event.name), ...sports, ...categories, ...formats].filter(Boolean).join(" "),
    };
  }).filter(option => {
    const hasPublishedConfig = option.configs.some(config => ACTIVE_CONFIG_STATUSES.has(String(config.status || "").toUpperCase()));
    const hasPublishedFixtures = fixtures.some(match =>
      match.configId != null && option.configs.some(config => config.id === match.configId) && match.publishedSchedule
    );
    return hasPublishedConfig || hasPublishedFixtures || (isAdmin && option.configs.length > 0);
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Filter events that are actually active/configured or belong to an eligible tournament
  const eligibleTournamentIds = new Set(allTournamentOptions.map(t => t.id));
  const selectiveBaseEvents = events.filter(event => {
    if (String(event.status || "").toUpperCase() === "CANCELLED") return false;
    const cfg = activeConfigByEventId.get(Number(event.id));
    const hasMatches = cfg ? (matchCountByConfig.get(cfg.id) || 0) > 0 : false;
    const hasPublishedCfg = cfg ? ACTIVE_CONFIG_STATUSES.has(String(cfg.status || "").toUpperCase()) : false;
    const inTournament = event.tournamentId != null && eligibleTournamentIds.has(Number(event.tournamentId));
    return hasMatches || hasPublishedCfg || inTournament || (isAdmin && Boolean(cfg));
  });

  const normalizedSport = normalizeKey(selectedSport);
  const hasSportFilter = normalizedSport !== "" && normalizedSport !== "all";
  const normalizedCategory = normalizeKey(selectedCategory);
  const hasCategoryFilter = normalizedCategory !== "" && normalizedCategory !== "all";

  const eventMatchesTournament = (event: EnrichedSportsEvent, tournamentId: number | null) => {
    if (tournamentId === null) return true;
    const tOpt = allTournamentOptions.find(t => t.id === tournamentId);
    if (!tOpt) return Number(event.tournamentId) === tournamentId;
    return (
      (event.tournamentId != null && Number(event.tournamentId) === tournamentId) ||
      (tOpt.name !== "" && normalizeKey(event.tournamentName) === normalizeKey(tOpt.name))
    );
  };

  const eventMatchesSport = (event: EnrichedSportsEvent) => {
    if (!hasSportFilter) return true;
    return normalizeKey(event.sportName).includes(normalizedSport);
  };

  const eventMatchesCategory = (event: EnrichedSportsEvent) => {
    if (!hasCategoryFilter) return true;
    return event.categories.some(cat => normalizeKey(cat) === normalizedCategory);
  };

  // 1. Tournament options narrowed by Sport & Category (always retain active selection if any)
  const selectableTournaments = allTournamentOptions.filter(option => {
    if (selectedTournamentId === option.id) return true;
    if (!hasSportFilter && !hasCategoryFilter) return true;
    return option.relatedEvents.some(ev => eventMatchesSport(ev) && eventMatchesCategory(ev));
  });

  // 2. Sports options narrowed by Tournament & Category (+ fallback from scoped fixtures)
  const eventsForSportCounts = selectiveBaseEvents.filter(
    ev => eventMatchesTournament(ev, selectedTournamentId) && eventMatchesCategory(ev)
  );
  const sportMap = new Map<string, { name: string; eventCount: number; matchCount: number }>();
  for (const ev of eventsForSportCounts) {
    const sName = normalizeLabel(ev.sportName);
    if (!sName) continue;
    const cfg = activeConfigByEventId.get(Number(ev.id));
    const matchesForEvent = cfg ? (matchCountByConfig.get(cfg.id) || 0) : 0;
    const key = normalizeKey(sName);
    const cur = sportMap.get(key);
    if (cur) {
      cur.eventCount += 1;
      cur.matchCount += matchesForEvent;
    } else {
      sportMap.set(key, { name: sName, eventCount: 1, matchCount: matchesForEvent });
    }
  }
  // Ensure fixture-only sports are also selectable when no tournament/category excludes them
  const scopedConfigsForTournament = selectedTournamentId === null
    ? configs
    : allTournamentOptions.find(t => t.id === selectedTournamentId)?.configs || [];
  const allowedConfigIdsForTournament = new Set(scopedConfigsForTournament.map(c => c.id));
  for (const fx of fixtures) {
    if (selectedTournamentId !== null && !allowedConfigIdsForTournament.has(fx.configId ?? -1)) continue;
    if (hasCategoryFilter) continue;
    const sName = normalizeLabel(fx.sport);
    if (!sName || sName.toLowerCase() === "tournament") continue;
    const key = normalizeKey(sName);
    if (!sportMap.has(key)) {
      sportMap.set(key, { name: sName, eventCount: 0, matchCount: 1 });
    }
  }
  const selectableSports: SelectableSportOption[] = Array.from(sportMap.values())
    .sort((a, b) => (b.matchCount - a.matchCount) || a.name.localeCompare(b.name));

  // 3. Category options narrowed by Tournament & Sport
  const eventsForCategoryCounts = selectiveBaseEvents.filter(
    ev => eventMatchesTournament(ev, selectedTournamentId) && eventMatchesSport(ev)
  );
  const categoryMap = new Map<string, { name: string; eventCount: number; matchCount: number }>();
  for (const ev of eventsForCategoryCounts) {
    const cfg = activeConfigByEventId.get(Number(ev.id));
    const matchesForEvent = cfg ? (matchCountByConfig.get(cfg.id) || 0) : 0;
    for (const cat of ev.categories) {
      const key = normalizeKey(cat);
      const cur = categoryMap.get(key);
      if (cur) {
        cur.eventCount += 1;
        cur.matchCount += matchesForEvent;
      } else {
        categoryMap.set(key, { name: cat, eventCount: 1, matchCount: matchesForEvent });
      }
    }
  }
  const selectableCategories: SelectableCategoryOption[] = Array.from(categoryMap.values())
    .sort((a, b) => (b.matchCount - a.matchCount) || a.name.localeCompare(b.name));

  // 4. Sports Events narrowed by Tournament + Sport + Category
  const filteredEvents = selectiveBaseEvents.filter(ev => {
    if (selectedSportsEventId === Number(ev.id)) return true;
    return eventMatchesTournament(ev, selectedTournamentId) && eventMatchesSport(ev) && eventMatchesCategory(ev);
  });

  const selectableEvents: SelectableEventOption[] = filteredEvents.map(ev => {
    const cfg = activeConfigByEventId.get(Number(ev.id));
    const matchCount = cfg ? (matchCountByConfig.get(cfg.id) || 0) : 0;
    const teamCount = Number(ev.totalTeams ?? cfg?.totalTeams) || 0;
    return {
      event: ev,
      config: cfg,
      sport: ev.sportName || cfg?.sportName || "Sport",
      categories: ev.categories,
      categoriesLabel: ev.categoriesLabel || cfg?.tournamentType || "Open",
      matchCount,
      teamCount,
      searchValue: [ev.name, ev.sportName, ev.categoriesLabel, ev.tournamentName, cfg?.tournamentType].filter(Boolean).join(" "),
    };
  }).sort((a, b) => {
    const activeDiff = (b.matchCount > 0 ? 1 : 0) - (a.matchCount > 0 ? 1 : 0);
    if (activeDiff !== 0) return activeDiff;
    return a.event.name.localeCompare(b.event.name);
  });

  // Lookup map from configId -> event categories so fixtures can be filtered by selectedCategory
  const categoriesByConfigId = new Map<number, string[]>();
  for (const cfg of configs) {
    const ev = events.find(e => Number(e.id) === Number(cfg.eventId));
    if (ev && ev.categories.length > 0) {
      categoriesByConfigId.set(cfg.id, ev.categories.map(c => normalizeKey(c)));
    } else if (cfg.tournamentType) {
      const label = cfg.tournamentType.replace(/_/g, " ").toLowerCase();
      categoriesByConfigId.set(cfg.id, [label]);
    }
  }

  return {
    allTournamentOptions,
    selectableTournaments,
    selectableSports,
    selectableCategories,
    selectableEvents,
    categoriesByConfigId,
  };
}

export function normalizeScheduleFilterValue(value: unknown): string {
  return String(value ?? "").trim().toUpperCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

export function formatScheduleFilterLabel(value: string): string {
  return value.toLowerCase().replace(/\b\w/g, character => character.toUpperCase());
}

export function getEventFormatValues(event: Pick<EnrichedSportsEvent, "formats" | "format">): string[] {
  const raw = event.formats || event.format;
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return Array.from(new Set(values.map(normalizeScheduleFilterValue).filter(Boolean)));
}

export function getEventGenderValue(event: Pick<EnrichedSportsEvent, "gender">): string {
  return normalizeScheduleFilterValue(event.gender);
}

export interface ConfigTournamentOption {
  id: number;
  name: string;
  eventCount: number;
  configCount: number;
  sports: string[];
  searchValue: string;
}

export interface ConfigEventOption {
  event: EnrichedSportsEvent;
  detail: string;
  searchValue: string;
}

/**
 * Computes cascading Tournament -> Sports -> Gender -> Format -> Sports Event
 * options and the resulting filtered `ConfigInfo[]` list for the Schedule Config page.
 */
export function buildConfigCascadingFilterData(params: {
  tournaments: TournamentDropdownItem[];
  events: EnrichedSportsEvent[];
  configs: ConfigInfo[];
  selectedTournamentId: number | null;
  selectedSport: string;
  selectedGender: string;
  selectedFormat: string;
  selectedSportsEventId: number | null;
}) {
  const {
    tournaments,
    events,
    configs,
    selectedTournamentId,
    selectedSport,
    selectedGender,
    selectedFormat,
    selectedSportsEventId,
  } = params;

  const eventById = new Map<number, EnrichedSportsEvent>();
  for (const ev of events) {
    eventById.set(Number(ev.id), ev);
  }

  const tournamentById = new Map<number, TournamentDropdownItem>();
  for (const t of tournaments) {
    tournamentById.set(Number(t.id), t);
  }

  const configMetaList = configs.map(config => {
    const ev = config.eventId ? eventById.get(Number(config.eventId)) : undefined;
    const tournamentId = ev?.tournamentId ?? config.tournamentId ?? null;
    const matchedTournament =
      tournamentId != null ? tournamentById.get(Number(tournamentId)) : undefined;
    const tournamentName =
      normalizeLabel(ev?.tournamentName) ||
      normalizeLabel(matchedTournament?.name);
    const sport =
      normalizeLabel(ev?.sportName) ||
      normalizeLabel(config.sportName);
    const gender = ev ? getEventGenderValue(ev) : "";
    const eventFormats = ev ? getEventFormatValues(ev) : [];
    const formats =
      eventFormats.length > 0
        ? eventFormats
        : config.tournamentType
          ? [normalizeScheduleFilterValue(config.tournamentType)]
          : [];
    return {
      config,
      event: ev,
      tournamentId: tournamentId != null ? Number(tournamentId) : null,
      tournamentName,
      sport,
      gender,
      formats,
    };
  });

  const tournamentOptions: ConfigTournamentOption[] = tournaments
    .map(tournament => {
      const tid = Number(tournament.id);
      const tName = normalizeLabel(tournament.name);
      const relatedEvents = events.filter(
        ev =>
          (ev.tournamentId != null && Number(ev.tournamentId) === tid) ||
          (tName !== "" && normalizeKey(ev.tournamentName) === normalizeKey(tName))
      );
      const relatedEventIds = new Set(relatedEvents.map(ev => Number(ev.id)));
      const relatedConfigs = configMetaList.filter(
        item =>
          (item.tournamentId != null && item.tournamentId === tid) ||
          (item.config.eventId != null && relatedEventIds.has(Number(item.config.eventId))) ||
          (tName !== "" && normalizeKey(item.tournamentName) === normalizeKey(tName))
      );
      const sports = Array.from(
        new Set([
          ...relatedEvents.map(ev => normalizeLabel(ev.sportName)),
          ...relatedConfigs.map(item => item.sport),
        ].filter(Boolean))
      ).sort((a, b) => a.localeCompare(b));
      return {
        id: tid,
        name: tName,
        eventCount: relatedEvents.length,
        configCount: relatedConfigs.length,
        sports,
        searchValue: [tName, ...relatedEvents.map(ev => ev.name), ...sports].filter(Boolean).join(" "),
      };
    })
    .filter(opt => opt.configCount > 0 || opt.eventCount > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  const selectedTournamentObj =
    selectedTournamentId != null ? tournamentById.get(selectedTournamentId) : undefined;
  const selectedTournamentNameKey = normalizeKey(selectedTournamentObj?.name);

  const matchesTournament = (tournamentId: number | null, tournamentName: string) => {
    if (selectedTournamentId === null) return true;
    return (
      (tournamentId != null && tournamentId === selectedTournamentId) ||
      (selectedTournamentNameKey !== "" && normalizeKey(tournamentName) === selectedTournamentNameKey)
    );
  };

  const tournamentScopedItems = configMetaList.filter(item =>
    matchesTournament(item.tournamentId, item.tournamentName)
  );
  const tournamentScopedEvents = events.filter(ev => {
    if (String(ev.status || "").toUpperCase() === "CANCELLED") return false;
    return matchesTournament(ev.tournamentId ?? null, ev.tournamentName || "");
  });

  const sportOptions = Array.from(
    new Set([
      ...tournamentScopedItems.map(item => item.sport),
      ...tournamentScopedEvents.map(ev => normalizeLabel(ev.sportName)),
    ].filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const normalizedSelectedSport = normalizeScheduleFilterValue(selectedSport);
  const hasSportFilter = selectedSport !== "All" && normalizedSelectedSport !== "";
  const matchesSport = (sport: string) =>
    !hasSportFilter || normalizeScheduleFilterValue(sport) === normalizedSelectedSport;

  const sportScopedItems = tournamentScopedItems.filter(item => matchesSport(item.sport));
  const sportScopedEvents = tournamentScopedEvents.filter(ev => matchesSport(ev.sportName));

  const genderOptions = Array.from(
    new Set([
      ...sportScopedItems.map(item => item.gender),
      ...sportScopedEvents.map(getEventGenderValue),
    ].filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const normalizedSelectedGender = normalizeScheduleFilterValue(selectedGender);
  const hasGenderFilter = selectedGender !== "All" && normalizedSelectedGender !== "";
  const matchesGender = (gender: string) =>
    !hasGenderFilter || normalizeScheduleFilterValue(gender) === normalizedSelectedGender;

  const genderScopedItems = sportScopedItems.filter(item => matchesGender(item.gender));
  const genderScopedEvents = sportScopedEvents.filter(ev => matchesGender(getEventGenderValue(ev)));

  const formatOptions = Array.from(
    new Set([
      ...genderScopedItems.flatMap(item => item.formats),
      ...genderScopedEvents.flatMap(getEventFormatValues),
    ].filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const normalizedSelectedFormat = normalizeScheduleFilterValue(selectedFormat);
  const hasFormatFilter = selectedFormat !== "All" && normalizedSelectedFormat !== "";
  const matchesFormat = (formats: string[]) =>
    !hasFormatFilter || formats.includes(normalizedSelectedFormat);

  const formatScopedItems = genderScopedItems.filter(item => matchesFormat(item.formats));
  const formatScopedEvents = genderScopedEvents.filter(ev => matchesFormat(getEventFormatValues(ev)));

  const configCountByEventId = new Map<number, number>();
  for (const item of configMetaList) {
    const eid = Number(item.config.eventId);
    if (Number.isFinite(eid) && eid > 0) {
      configCountByEventId.set(eid, (configCountByEventId.get(eid) || 0) + 1);
    }
  }

  const eventOptions: ConfigEventOption[] = formatScopedEvents
    .filter(ev => configCountByEventId.has(Number(ev.id)) || ev.scheduleConfigured)
    .map(event => {
      const cfgCount = configCountByEventId.get(Number(event.id)) || 0;
      const detail = [
        getEventGenderValue(event) ? formatScheduleFilterLabel(getEventGenderValue(event)) : "",
        getEventFormatValues(event).map(formatScheduleFilterLabel).join(" / "),
        event.categoriesLabel,
        `${cfgCount} config${cfgCount === 1 ? "" : "s"}`,
      ]
        .filter(Boolean)
        .join(" · ");
      return {
        event,
        detail,
        searchValue: [
          event.name,
          event.sportName,
          event.gender,
          ...getEventFormatValues(event),
          event.categoriesLabel,
          event.tournamentName,
        ]
          .filter(Boolean)
          .join(" "),
      };
    })
    .sort((a, b) => a.event.name.localeCompare(b.event.name));

  const filteredConfigs = formatScopedItems
    .filter(item => selectedSportsEventId === null || Number(item.config.eventId) === selectedSportsEventId)
    .map(item => item.config);

  return {
    tournamentOptions,
    sportOptions,
    genderOptions,
    formatOptions,
    eventOptions,
    filteredConfigs,
  };
}
