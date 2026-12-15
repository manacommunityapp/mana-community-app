import type { EventRegistration } from "../../../types/api";
import { getPartnerDetails } from "../sports/admin/sportsPartnerUtils";
import { extractContactDetails, extractFlatDetails, extractTeamNames } from "../sports/admin/ScheduleExportModal";

/**
 * Saved matches only carry participant names, so contact numbers have to be
 * joined in from the event registrations before a schedule can be exported.
 */

interface Contact {
  phone: string;
  flat: string;
}

type ContactDirectory = Map<string, Contact[]>;

const INACTIVE_STATUSES = new Set(["WITHDRAWN", "REJECTED", "CANCELLED"]);

const normalizeName = (name?: string | null) =>
  String(name || "").trim().replace(/\s+/g, " ").toLowerCase();

const normalizeFlat = (flat?: string | null) =>
  String(flat || "").toLowerCase().replace(/\b(block|tower|wing|flat)\b/g, "").replace(/[^a-z0-9]/g, "");

function addContact(directory: ContactDirectory, name: string | undefined, phone: string | undefined, flat?: string) {
  const key = normalizeName(name);
  const number = String(phone || "").trim();
  if (!key || !number) return;
  const entries = directory.get(key) || [];
  entries.push({ phone: number, flat: normalizeFlat(flat) });
  directory.set(key, entries);
}

function buildContactDirectory(registrations: EventRegistration[], event?: unknown) {
  const players: ContactDirectory = new Map();
  const teams: ContactDirectory = new Map();
  const active = registrations.filter(r => !INACTIVE_STATUSES.has(String(r.status || "").toUpperCase()));

  for (const reg of active) {
    const phone = reg.phone || reg.user?.phone;
    const flat = reg.flatNumber || reg.user?.flatNo;
    // A registration made for a family member belongs to that member, not to the account holder.
    const names = new Set(
      [reg.familyMember?.name, reg.playerName, reg.familyMember?.id ? undefined : reg.user?.fullName]
        .map(normalizeName)
        .filter(Boolean)
    );
    names.forEach(name => addContact(players, name, phone, flat));
    addContact(teams, reg.proposedTeamName, phone, flat);
  }

  // Partners without a registration of their own are only known through their partner's.
  for (const reg of active) {
    const partner = getPartnerDetails(reg as any, active as any, event);
    if (partner.hasPartner && !players.has(normalizeName(partner.name))) {
      addContact(players, partner.name, partner.phone, partner.flat);
    }
  }

  return { players, teams };
}

/** Returns "" when the name is unknown, or shared by people with different numbers that the flat can't separate. */
function pickPhone(entries: Contact[] | undefined, sideFlat: string): string {
  if (!entries?.length) return "";
  const unique = (list: Contact[]) => Array.from(new Set(list.map(c => c.phone)));
  const all = unique(entries);
  if (all.length === 1) return all[0];
  const flats = sideFlat.split("/").map(normalizeFlat).filter(Boolean);
  const sameFlat = unique(entries.filter(c => c.flat && flats.includes(c.flat)));
  return sameFlat.length === 1 ? sameFlat[0] : "";
}

function resolveSidePhone(
  sideName: string,
  sideFlat: string,
  { players, teams }: ReturnType<typeof buildContactDirectory>
): string {
  const whole = pickPhone(players.get(normalizeName(sideName)), sideFlat);
  if (whole) return whole;

  // "Team Name (Player One / Player Two)" or "Player One / Player Two"
  const wrapped = sideName.match(/^(.*?)\s*\((.+)\)\s*$/);
  const members = (wrapped ? wrapped[2] : sideName).split(/\s+\/\s+/);
  const phones = members.map(member => pickPhone(players.get(normalizeName(member)), sideFlat));
  if (phones.some(Boolean)) {
    return Array.from(new Set(phones.map(p => p || "—"))).join(" / ");
  }

  const teamEntries = teams.get(normalizeName(wrapped ? wrapped[1] : sideName)) || [];
  return Array.from(new Set(teamEntries.map(c => c.phone))).join(" / ");
}

/** Fills team1Phone / team2Phone on each match from the event's registrations. */
export function attachContactNumbers<T extends Record<string, any>>(
  matches: T[],
  registrations: EventRegistration[],
  event?: unknown
): Array<T & { team1Phone: string; team2Phone: string }> {
  const directory = buildContactDirectory(registrations, event);
  return matches.map(match => {
    const names = extractTeamNames(match);
    const flats = extractFlatDetails(match);
    const existing = extractContactDetails(match);
    return {
      ...match,
      team1Phone: existing.team1Phone || resolveSidePhone(String(names.team1), flats.team1Flat, directory),
      team2Phone: existing.team2Phone || resolveSidePhone(String(names.team2), flats.team2Flat, directory),
    };
  });
}
