import type { AuctionConfigResponse, AuctionTeam, EventRegistration } from "../../../types/api";
import { isTeamSport } from "../sports/utils/sportsConstants";
import { isPlaceholderOrTbd } from "../../../utils/sportsValidationUtils";
import { getRegistrationFlatNumber } from "./doublesPairingUtils";

export type TeamSourceType =
  | "AUCTION"
  | "CONFIG_TEAMS"
  | "NOMINATED_CAPTAINS"
  | "TEAM_REGISTRATION";

export interface TeamParticipantItem {
  /** Numeric backend team ID if from AuctionTeam / TournamentTeam, else null */
  teamId: number | null;
  name: string;
  source: TeamSourceType;
  flatNumber?: string;
  phone?: string;
  rating?: number | null;
  seed?: number | null;
  captainName?: string;
  ownerName?: string;
  playerCount?: number;
  colorHex?: string;
}

/**
 * Determines whether a sports event is a team-wise event (e.g. Volleyball, Cricket,
 * Football, Basketball, Kabaddi, or any event explicitly configured with TEAM format
 * or minPlayers > 2 / auctionEnabled).
 * Singles (minPlayers=1) and Doubles (minPlayers=2, maxPlayers=2) return false.
 */
export function isTeamWiseEvent(
  eventObj?: {
    name?: string;
    sportName?: string;
    categoryName?: string;
    format?: string[] | string;
    formats?: string[];
    minPlayers?: number | null;
    maxPlayers?: number | null;
    isTeamSport?: boolean;
    teamSport?: boolean;
    eventType?: string;
    matchType?: string;
    auctionEnabled?: boolean;
    sport?: { name?: string };
  } | null,
  fullEvent?: {
    name?: string;
    sportName?: string;
    format?: string[] | string;
    formats?: string[];
    minPlayers?: number | null;
    maxPlayers?: number | null;
    isTeamSport?: boolean;
    teamSport?: boolean;
    eventType?: string;
    matchType?: string;
    auctionEnabled?: boolean;
    sport?: { name?: string };
  } | null
): boolean {
  if (!eventObj && !fullEvent) return false;

  const checkSingle = (ev: any): boolean => {
    if (!ev) return false;
    if (
      ev.isTeamSport ||
      ev.teamSport ||
      String(ev.eventType || "").toUpperCase() === "TEAM" ||
      String(ev.matchType || "").toUpperCase() === "TEAM" ||
      ev.auctionEnabled
    ) {
      return true;
    }

    const rawFmt = ev.formats || ev.format;
    const fmtList = Array.isArray(rawFmt) ? rawFmt : rawFmt ? [rawFmt] : [];
    if (fmtList.some((f: any) => String(f).toUpperCase().includes("TEAM"))) {
      return true;
    }

    if (ev.minPlayers != null && Number(ev.minPlayers) > 2) {
      return true;
    }

    if (
      isTeamSport(ev.sportName) ||
      isTeamSport(ev.sport?.name) ||
      isTeamSport(ev.categoryName) ||
      isTeamSport(ev.name)
    ) {
      return true;
    }

    return false;
  };

  return checkSingle(eventObj) || checkSingle(fullEvent);
}

/**
 * Finds auction configs belonging to the given eventId, falling back to
 * matching by eventName/seasonName + sportName when eventId is absent.
 */
export function findMatchingAuctionConfigs(
  allConfigs: AuctionConfigResponse[],
  eventId: number,
  eventObj?: { name?: string; sportName?: string; sportId?: number } | null
): AuctionConfigResponse[] {
  if (!Array.isArray(allConfigs) || allConfigs.length === 0) return [];

  const byEventId = allConfigs.filter(
    (cfg) => cfg.eventId != null && Number(cfg.eventId) === Number(eventId)
  );
  if (byEventId.length > 0) return byEventId;

  const targetName = (eventObj?.name || "").trim().toLowerCase();
  const targetSport = (eventObj?.sportName || "").trim().toLowerCase();
  if (!targetName) return [];

  return allConfigs.filter((cfg) => {
    const cfgEventName = (cfg.eventName || "").trim().toLowerCase();
    const cfgSeasonName = (cfg.seasonName || "").trim().toLowerCase();
    const nameMatches = cfgEventName === targetName || cfgSeasonName === targetName;
    if (!nameMatches) return false;
    if (targetSport && cfg.sportName) {
      return cfg.sportName.trim().toLowerCase() === targetSport;
    }
    return true;
  });
}

/**
 * Normalizes AuctionTeam / TournamentTeam records into TeamParticipantItem[],
 * filtering out empty or placeholder names (TBD, BYE).
 */
export function normalizeAuctionTeams(
  teams: Array<Partial<AuctionTeam> & { id?: number | string; teamId?: number | string; name?: string; teamName?: string }>,
  source: TeamSourceType = "AUCTION"
): TeamParticipantItem[] {
  if (!Array.isArray(teams)) return [];
  const result: TeamParticipantItem[] = [];

  for (const t of teams) {
    const rawName = (t.teamName || t.name || "").trim();
    if (!rawName || isPlaceholderOrTbd(rawName) || rawName.toUpperCase() === "BYE") {
      continue;
    }
    const rawId = t.id ?? t.teamId;
    const numericId = rawId != null && !Number.isNaN(Number(rawId)) && Number(rawId) > 0
      ? Number(rawId)
      : null;

    result.push({
      teamId: numericId,
      name: rawName,
      source,
      flatNumber: t.captainUser?.flatNo || t.ownerUser?.flatNo || (t as any).flatNumber || undefined,
      phone: t.captainUser?.phone || t.ownerUser?.phone || undefined,
      captainName: t.captainUser?.fullName || undefined,
      ownerName: t.ownerName || t.ownerUser?.fullName || undefined,
      playerCount: Array.isArray(t.players) ? t.players.length : undefined,
      colorHex: t.colorHex || t.color || undefined,
      seed: (t as any).seed != null && !Number.isNaN(Number((t as any).seed)) ? Number((t as any).seed) : null,
      rating: (t as any).rating != null && !Number.isNaN(Number((t as any).rating)) ? Number((t as any).rating) : null,
    });
  }

  return result;
}

/**
 * Groups confirmed/registered EventRegistrations that carry a `proposedTeamName`
 * (e.g. created via SportsTeamRegistration / POST /api/sports/register-team)
 * into distinct teams rather than treating each squad member as a separate competitor.
 */
export function groupRegistrationsIntoTeams(
  registrations: EventRegistration[]
): TeamParticipantItem[] {
  if (!Array.isArray(registrations) || registrations.length === 0) return [];

  const confirmed = registrations.filter(
    (r) => r.status === "CONFIRMED" || r.status === "REGISTERED"
  );

  const grouped = new Map<string, { displayName: string; members: EventRegistration[] }>();

  for (const reg of confirmed) {
    const teamName = (reg.proposedTeamName || "").trim();
    if (!teamName || isPlaceholderOrTbd(teamName) || teamName.toUpperCase() === "BYE") {
      continue;
    }
    const key = teamName.toLowerCase();
    const existing = grouped.get(key);
    if (existing) {
      existing.members.push(reg);
    } else {
      grouped.set(key, { displayName: teamName, members: [reg] });
    }
  }

  const teams: TeamParticipantItem[] = [];
  for (const { displayName, members } of grouped.values()) {
    const captain = members.find((m) => m.captainConfirmation || m.captainNomination) || members[0];
    const ratings = members
      .map((m) => m.rating)
      .filter((r): r is number => r != null && !Number.isNaN(Number(r)));
    const avgRating =
      ratings.length > 0
        ? ratings.reduce((sum, r) => sum + Number(r), 0) / ratings.length
        : null;

    const seeds = members
      .map((m) => m.seed)
      .filter((s): s is number => s != null && !Number.isNaN(Number(s)));
    const minSeed = seeds.length > 0 ? Math.min(...seeds.map(Number)) : null;

    const rawTeamId = (captain as any)?.teamId;
    const teamId = rawTeamId != null && !Number.isNaN(Number(rawTeamId)) && Number(rawTeamId) > 0
      ? Number(rawTeamId)
      : null;

    teams.push({
      teamId,
      name: displayName,
      source: "TEAM_REGISTRATION",
      flatNumber: getRegistrationFlatNumber(captain),
      phone: captain.phone || captain.user?.phone || undefined,
      captainName: captain.playerName || captain.user?.fullName || undefined,
      playerCount: members.length,
      rating: avgRating,
      seed: minSeed,
    });
  }

  return teams;
}

/**
 * Resolves and deduplicates teams for a team-wise event across all available sources:
 * 1. Auction teams (includes auction-generated & manually created teams in Auction Hub)
 * 2. Tournament config teams (from an existing tournament config)
 * 3. Nominated/confirmed captain teams
 * 4. Manually registered teams from event registrations (grouped by proposedTeamName)
 */
export function resolveTeamsForEvent(params: {
  auctionTeams?: AuctionTeam[];
  configTeams?: any[];
  nominatedCaptainTeams?: AuctionTeam[];
  registrations?: EventRegistration[];
}): TeamParticipantItem[] {
  const merged: TeamParticipantItem[] = [];
  const seenKeys = new Set<string>();

  const addTeams = (items: TeamParticipantItem[]) => {
    for (const item of items) {
      const key = item.name.trim().toLowerCase();
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      merged.push(item);
    }
  };

  if (params.auctionTeams && params.auctionTeams.length > 0) {
    addTeams(normalizeAuctionTeams(params.auctionTeams, "AUCTION"));
  }

  if (params.configTeams && params.configTeams.length > 0) {
    addTeams(normalizeAuctionTeams(params.configTeams, "CONFIG_TEAMS"));
  }

  if (params.nominatedCaptainTeams && params.nominatedCaptainTeams.length > 0) {
    const validCaptains = params.nominatedCaptainTeams.filter(
      (t) => Boolean((t.teamName || t.name || "").trim())
    );
    addTeams(normalizeAuctionTeams(validCaptains, "NOMINATED_CAPTAINS"));
  }

  if (params.registrations && params.registrations.length > 0) {
    addTeams(groupRegistrationsIntoTeams(params.registrations));
  }

  return merged;
}

/**
 * Orders a list of round-robin matches so that no team/participant plays
 * back-to-back in consecutive slots wherever mathematically avoidable.
 * Uses a greedy lookahead that avoids teams from the immediately preceding match
 * and prefers teams that have waited the longest since their last match.
 */
export function orderRoundRobinMatchesAvoidingBackToBack<
  T extends { home: { id: string; name: string }; away: { id: string; name: string } }
>(matches: T[]): T[] {
  if (matches.length <= 2) return [...matches];

  // For typical group sizes (up to ~8 teams = 28 matches), try bounded backtracking
  // to guarantee a zero-back-to-back ordering whenever one exists (e.g. 5+ teams).
  if (matches.length <= 30) {
    const n = matches.length;
    const used = new Array<boolean>(n).fill(false);
    const path: T[] = [];
    let steps = 0;
    const MAX_STEPS = 5000;

    const dfs = (prevHomeId: string | null, prevAwayId: string | null): boolean => {
      if (path.length === n) return true;
      if (++steps > MAX_STEPS) return false;

      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        const m = matches[i];
        if (
          prevHomeId !== null &&
          (m.home.id === prevHomeId ||
            m.home.id === prevAwayId ||
            m.away.id === prevHomeId ||
            m.away.id === prevAwayId)
        ) {
          continue;
        }
        used[i] = true;
        path.push(m);
        if (dfs(m.home.id, m.away.id)) return true;
        path.pop();
        used[i] = false;
      }
      return false;
    };

    if (dfs(null, null)) {
      return path;
    }
  }

  const remaining = [...matches];
  const ordered: T[] = [];
  const lastPlayedIndex = new Map<string, number>();

  while (remaining.length > 0) {
    const slotIdx = ordered.length;
    const prevMatch = slotIdx > 0 ? ordered[slotIdx - 1] : null;
    const prevTeams = prevMatch ? new Set([prevMatch.home.id, prevMatch.away.id]) : new Set<string>();

    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const hId = candidate.home.id;
      const aId = candidate.away.id;

      const touchesPrev = prevTeams.has(hId) || prevTeams.has(aId);
      const hWait = lastPlayedIndex.has(hId) ? slotIdx - lastPlayedIndex.get(hId)! : 1000;
      const aWait = lastPlayedIndex.has(aId) ? slotIdx - lastPlayedIndex.get(aId)! : 1000;

      // Primary priority: avoid back-to-back with immediately previous match.
      // Secondary priority: maximize minimum rest since either team last played.
      const score = (touchesPrev ? -100000 : 0) + Math.min(hWait, aWait) * 100 + (hWait + aWait);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const [chosen] = remaining.splice(bestIdx, 1);
    ordered.push(chosen);
    lastPlayedIndex.set(chosen.home.id, slotIdx);
    lastPlayedIndex.set(chosen.away.id, slotIdx);
  }

  return ordered;
}
