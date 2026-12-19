/**
 * Lightweight sports registration helpers extracted from SportsRegister so the
 * dashboard and other screens can use them without eagerly loading the full
 * registration form component and its heavy dependencies.
 */
import type { SportsEvent } from "../../../../types/api";
import { isTeamSport } from "./sportsConstants";
import { checkCategoryEligibility } from "./sportsEligibilityHelpers";

export function detectSport(name: string): string {
  const n = (name || "").toLowerCase();
  if (n.includes("cricket")) return "cricket";
  if (n.includes("football") || n.includes("soccer")) return "football";
  if (n.includes("volleyball")) return "volleyball";
  if (n.includes("basketball")) return "basketball";
  if (n.includes("badminton") || n.includes("shuttle")) return "badminton";
  if (n.includes("table tennis") || n.includes("tt") || n.includes("ping pong")) return "table tennis";
  if (n.includes("tennis")) return "tennis";
  if (n.includes("pickleball")) return "pickleball";
  if (n.includes("squash")) return "squash";
  if (n.includes("padel")) return "padel";
  if (n.includes("carrom")) return "carrom";
  if (n.includes("chess")) return "chess";
  if (n.includes("kabaddi")) return "kabaddi";
  if (n.includes("hockey")) return "hockey";
  if (n.includes("throwball")) return "throwball";
  if (n.includes("rugby")) return "rugby";
  return "generic";
}

export function getCategoryMatchScore(
  categoryOrEvent: { name?: string | null; categoryName?: string | null; gender?: string | null; minAge?: number | null; maxAge?: number | null } | null | undefined,
  participantAge: number,
  participantGender: string
): number {
  if (!categoryOrEvent) return -1;
  const elig = checkCategoryEligibility(categoryOrEvent, participantAge, participantGender);
  if (!elig.eligible) return -1;

  let score = 10;

  // Specific gender match bonus
  if (elig.requiredGender === "MALE" || elig.requiredGender === "FEMALE") {
    score += 25;
  }

  // Exact age bracket bonuses
  if (elig.minAge != null && elig.maxAge != null) {
    score += 45;
    const span = Math.max(1, elig.maxAge - elig.minAge);
    score += Math.max(0, 10 - span);
  } else if (elig.maxAge != null) {
    score += 35;
    score += Math.max(0, 30 - elig.maxAge);
  } else if (elig.minAge != null) {
    score += 35;
  }

  return score;
}

export function findBestMatchingCategory<T extends { name?: string | null; categoryName?: string | null; gender?: string | null; minAge?: number | null; maxAge?: number | null }>(
  categories: T[],
  participantAge: number,
  participantGender: string
): T | undefined {
  if (!categories || categories.length === 0) return undefined;

  let bestItem: T | undefined;
  let bestScore = -1;

  for (const cat of categories) {
    const score = getCategoryMatchScore(cat, participantAge, participantGender);
    if (score > bestScore) {
      bestScore = score;
      bestItem = cat;
    }
  }

  // Only return an item if it is actually eligible (score > -1)
  return bestScore > -1 ? bestItem : undefined;
}

function parseDobDate(dobString?: string | null): Date | null {
  if (!dobString) return null;
  const value = String(dobString).trim();
  if (!value) return null;

  const dmyMatch = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const date = new Date(year, month, day);
    if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) return date;
    return null;
  }

  const ymdMatch = value.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    const date = new Date(year, month, day);
    if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) return date;
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function calculateAge(dobString?: string | null): number | null {
  if (!dobString) return null;
  const dob = parseDobDate(dobString);
  if (!dob) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export function normalizeFormatList(raw: any): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(s => {
      if (typeof s === "object" && s !== null) {
        return String(s.name || s.format || s.value || s.type || "").trim().toUpperCase().replace(/\s+/g, "_");
      }
      return String(s).trim().toUpperCase().replace(/\s+/g, "_");
    }).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map(s => {
            if (typeof s === "object" && s !== null) {
              return String(s.name || s.format || s.value || s.type || "").trim().toUpperCase().replace(/\s+/g, "_");
            }
            return String(s).trim().toUpperCase().replace(/\s+/g, "_");
          }).filter(Boolean);
        }
      } catch {}
    }
    return trimmed.split(",").map(s => s.trim().toUpperCase().replace(/\s+/g, "_")).filter(Boolean);
  }
  return [];
}

export function getEventFormats(event: SportsEvent | null): string[] {
  if (!event) return [];
  const eName = (event.name || "").toLowerCase();
  const sName = (event.sport?.name || (event as any).sportName || "").toLowerCase();
  const tName = ((event as any).tournamentName || (event as any).tournament?.name || "").toLowerCase();
  const catName = ((event as any).categoryName || (event as any).category?.name || "").toLowerCase();
  const gender = ((event as any).gender || (event as any).genderCategory || "").toLowerCase();
  const combined = `${sName} ${tName} ${eName} ${catName}`;
  const sKey = detectSport(combined);

  const isTeam =
    Boolean((event as any).isTeamSport || (event as any).teamSport || (event as any).eventType === "TEAM" || (event as any).matchType === "TEAM") ||
    isTeamSport(sName || eName || combined) ||
    ["cricket", "football", "volleyball", "basketball", "kabaddi", "hockey", "throwball", "rugby", "soccer"].includes(sKey);

  // Gender check: Men-only or Women-only events/categories CANNOT have MIXED_DOUBLES
  const isGenderRestricted =
    gender === "male" ||
    gender === "female" ||
    gender === "men" ||
    gender === "women" ||
    gender === "boys" ||
    gender === "girls" ||
    catName.includes("men") ||
    catName.includes("women") ||
    catName.includes("boys") ||
    catName.includes("girls") ||
    eName.includes("men") ||
    eName.includes("women") ||
    eName.includes("boys") ||
    eName.includes("girls");

  // If category name or event name specifically indicates a single format, prioritize it over tournament defaults
  if (catName.includes("singles") && !catName.includes("doubles")) {
    return ["SINGLES"];
  }
  if (catName.includes("mixed") || catName.includes("mixed doubles")) {
    return ["MIXED_DOUBLES"];
  }
  if (catName.includes("doubles") && !catName.includes("singles")) {
    return ["DOUBLES"];
  }

  if (eName.includes("singles") && !eName.includes("doubles")) {
    return ["SINGLES"];
  }
  if (eName.includes("mixed") || eName.includes("mixed doubles")) {
    return ["MIXED_DOUBLES"];
  }
  if (eName.includes("doubles") && !eName.includes("singles")) {
    return ["DOUBLES"];
  }

  // 1. Check if event explicitly specifies formats
  const rawExplicit =
    event.format ||
    (event as any).formats ||
    (event as any).rawEvent?.formats ||
    (event as any).rawEvent?.format ||
    (event as any).rawEvent?.eventFormats ||
    event.sport?.formats ||
    (event.sport as any)?.format ||
    (event as any).tournament?.format ||
    (event as any).tournament?.formats;

  const parsedExplicit = normalizeFormatList(rawExplicit);
  if (parsedExplicit.length > 0) {
    if ((eName.includes("mixed") || eName.includes("mixed doubles") || catName.includes("mixed")) && parsedExplicit.length === 1 && parsedExplicit.includes("MIXED_DOUBLES")) {
      return ["MIXED_DOUBLES"];
    }
    // Filter out MIXED_DOUBLES if event is strictly gender-restricted to Men or Women
    if (isGenderRestricted && parsedExplicit.includes("MIXED_DOUBLES") && parsedExplicit.length > 1) {
      return parsedExplicit.filter(f => f !== "MIXED_DOUBLES");
    }
    return parsedExplicit;
  }

  // If this is a team sport event, default to TEAM format
  if (isTeam) {
    return ["TEAM"];
  }

  // 2. Check event name keywords for combined formats
  if ((eName.includes("singles") || catName.includes("singles")) && (eName.includes("doubles") || catName.includes("doubles"))) {
    return ((eName.includes("mixed") || catName.includes("mixed")) && !isGenderRestricted) ? ["SINGLES", "DOUBLES", "MIXED_DOUBLES"] : ["SINGLES", "DOUBLES"];
  }

  // 3. Default available formats based on sport type
  if (
    ["badminton", "table tennis", "tennis", "pickleball"].includes(sKey) ||
    combined.includes("badminton") ||
    combined.includes("tennis") ||
    combined.includes("table tennis") ||
    combined.includes("pickleball") ||
    combined.includes("shuttle") ||
    combined.includes("tt")
  ) {
    const hasMixedKeyword = combined.includes("mixed") || combined.includes("co-ed");
    if (hasMixedKeyword && !isGenderRestricted) {
      return ["SINGLES", "DOUBLES", "MIXED_DOUBLES"];
    }
    return ["SINGLES", "DOUBLES"];
  }

  if (
    ["squash", "padel", "carrom"].includes(sKey) ||
    combined.includes("squash") ||
    combined.includes("padel") ||
    combined.includes("carrom")
  ) {
    return ["SINGLES", "DOUBLES"];
  }

  if (
    ["swimming", "athletics"].includes(sKey) ||
    combined.includes("swimming") ||
    combined.includes("athletics")
  ) {
    return ["INDIVIDUAL", "RELAY"];
  }

  if (sKey === "chess" || combined.includes("chess")) {
    return ["SINGLES"];
  }

  return ["SINGLES", "DOUBLES"];
}
