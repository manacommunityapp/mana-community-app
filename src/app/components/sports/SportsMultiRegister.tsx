import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { useParams, useNavigate, useSearchParams, useLocation } from "react-router";
import {
  Loader2, ArrowLeft, CheckCircle2, Trophy,
  Calendar, Sparkles, Check, AlertCircle,
  Users, User, MapPin, ShieldCheck, ListChecks, Info, AlertTriangle, Search,
  ArrowUpRight, UserCheck, Plus, X, UserPlus, ChevronDown, ChevronUp, Edit3, Pencil, Crown,
  UserMinus, Lock, Eye, EyeOff
} from "lucide-react";
import { toast, Toaster } from "sonner";
import { sportsService } from "../../../services/sports/sportsService";
import { sportsDashboardService, type DashboardTournamentCard, type DashboardMyRegistration } from "../../../services/sports/sportsDashboardService";
import { auctionService } from "../../../services/sports/auctionService";
import { isTeamSport } from "./utils/sportsConstants";
import type { SelectedPartnerInfo } from "./SportsPartnerSelector";
import { familyService, type FamilyMember, type FamilyMemberSlim } from "../../../services/common/familyService";
import { userService } from "../../../services/common/userService";
import { useAuth } from "../../../contexts/AuthContext";
import { DatePicker, formatToDateString } from "../ui/date-picker";
import { format } from "date-fns";
import { isValidEmail, isValidIndianPhone } from "./sportsValidation";
import type { PlayerCategory, UserResponse } from "../../../types/api";
import { TournamentSponsorBanner, mapDbSponsorToTournamentSponsor } from "./sponsors";
import { inferGender, checkCategoryEligibility as checkDashboardEligibility } from "./utils/sportsEligibilityHelpers";
import { getFamilyMembersOnly, isRegistrationForMemberHelper } from "./utils/sportsMemberHelpers";
import { formatFlatLabel } from "../../../utils/sportsValidationUtils";
import { analyticsService } from "../../../services/analytics/analyticsService";

const SportsPartnerSelector = lazy(() =>
  import("./SportsPartnerSelector").then((m) => ({ default: m.SportsPartnerSelector }))
);

// ─── Sport Configs & Metadata ───────────────────────────────────────────────

interface CategoryOption {
  value: string;
  label: string;
  roles: string[];
}

interface SportConfig {
  categories: CategoryOption[];
}

function detectSport(name: string): string {
  const n = (name || "").toLowerCase();
  if (n.includes("cricket")) return "cricket";
  if (n.includes("football") || n.includes("soccer")) return "football";
  if (n.includes("volleyball")) return "volleyball";
  if (n.includes("basketball")) return "basketball";
  if (n.includes("badminton")) return "badminton";
  if (n.includes("kabaddi")) return "kabaddi";
  if (n.includes("hockey")) return "hockey";
  if (n.includes("throwball")) return "throwball";
  if (n.includes("table tennis") || n.includes("tt")) return "table tennis";
  if (n.includes("tennis")) return "tennis";
  if (n.includes("chess")) return "chess";
  if (n.includes("carrom")) return "carrom";
  if (n.includes("skating") || n.includes("skate")) return "skating";
  if (n.includes("swimming")) return "swimming";
  if (n.includes("running") || n.includes("athletics")) return "running";
  if (n.includes("cycling")) return "cycling";
  if (n.includes("billiard")) return "billiards";
  if (n.includes("snooker")) return "snooker";
  if (n.includes("bowling")) return "bowling";
  if (n.includes("squash")) return "squash";
  if (n.includes("pickleball")) return "pickleball";
  if (n.includes("padel")) return "padel";
  return "generic";
}

function getSportMeta(sportName: string) {
  const n = (sportName || "").toLowerCase();
  if (n.includes("cricket")) return { emoji: "🏏", bg: "bg-amber-50 text-amber-700 border-amber-200" };
  if (n.includes("football") || n.includes("soccer")) return { emoji: "⚽", bg: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  if (n.includes("badminton")) return { emoji: "🏸", bg: "bg-blue-50 text-blue-700 border-blue-200" };
  if (n.includes("volleyball")) return { emoji: "🏐", bg: "bg-purple-50 text-purple-700 border-purple-200" };
  if (n.includes("basketball")) return { emoji: "🏀", bg: "bg-orange-50 text-orange-700 border-orange-200" };
  if (n.includes("kabaddi")) return { emoji: "🤼", bg: "bg-rose-50 text-rose-700 border-rose-200" };
  if (n.includes("hockey")) return { emoji: "🏑", bg: "bg-teal-50 text-teal-700 border-teal-200" };
  if (n.includes("throwball")) return { emoji: "🏐", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
  if (n.includes("table tennis") || n.includes("tt")) return { emoji: "🏓", bg: "bg-pink-50 text-pink-700 border-pink-200" };
  if (n.includes("tennis")) return { emoji: "🎾", bg: "bg-lime-50 text-lime-700 border-lime-200" };
  if (n.includes("chess")) return { emoji: "♟️", bg: "bg-slate-100 text-slate-700 border-slate-300" };
  if (n.includes("carrom")) return { emoji: "🎯", bg: "bg-amber-50 text-amber-800 border-amber-200" };
  return { emoji: "🏆", bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
}

function parseDobDate(dobString?: string | null): Date | null {
  if (!dobString) return null;
  const str = String(dobString).trim();
  if (!str) return null;

  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  const ymdMatch = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  const d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  return null;
}

export function synthesizeDobFromAge(age: number): string {
  const currentYear = new Date().getFullYear();
  const birthYear = currentYear - age;
  return `${birthYear}-01-01`;
}

export function calculateAge(dobString: string | null | undefined, explicitAge?: number | null): number | null {
  if (dobString) {
    const dob = parseDobDate(dobString);
    if (dob) {
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      if (age >= 0) return age;
    }
  }
  if (explicitAge != null && !isNaN(Number(explicitAge)) && Number(explicitAge) > 0) {
    return Number(explicitAge);
  }
  return null;
}

// ─── Eligibility Validator ──────────────────────────────────────────────────

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
  badgeText?: string;
}

export function normalizeGender(gender: string | null | undefined): "MALE" | "FEMALE" | "OTHER" | "" {
  if (!gender) return "";
  const g = String(gender).trim().toUpperCase();
  if (g === "MALE" || g === "M" || g === "MEN" || g === "MAN" || g === "BOY" || g === "BOYS") return "MALE";
  if (g === "FEMALE" || g === "F" || g === "WOMEN" || g === "WOMAN" || g === "GIRL" || g === "GIRLS" || g === "LADIES") return "FEMALE";
  return "OTHER";
}

export function checkCategoryEligibility(
  cat: PlayerCategory | undefined,
  age: number | null,
  gender: string
): EligibilityResult {
  if (!gender || !gender.trim()) {
    return {
      eligible: false,
      reason: "Gender is required to verify sports eligibility.",
      badgeText: "Missing Gender",
    };
  }

  if (!cat) return { eligible: true };

  const text = `${cat.name || ""} ${cat.description || ""}`.toLowerCase();

  // Extract min/max age if not explicitly configured in DB
  let minAge: number | null = cat.minAge != null && !isNaN(Number(cat.minAge)) ? Number(cat.minAge) : null;
  let maxAge: number | null = cat.maxAge != null && !isNaN(Number(cat.maxAge)) ? Number(cat.maxAge) : null;

  if (minAge == null && maxAge == null) {
    const underMatch = text.match(/(?:under|u-?|below|<|<=)\s*(\d+)/i);
    const plusMatch = text.match(/(?:above|over|>|>=)\s*(\d+)|(\d+)\s*(?:\+|plus|above|and above|and over|over|>|>=)/i);
    const rangeMatch = text.match(/(?:between\s*)?(\d+)\s*(?:-|–|to)\s*(\d+)/i);

    if (rangeMatch) {
      minAge = parseInt(rangeMatch[1], 10);
      maxAge = parseInt(rangeMatch[2], 10);
    } else if (underMatch) {
      maxAge = parseInt(underMatch[1], 10);
    } else if (plusMatch) {
      minAge = parseInt(plusMatch[1] || plusMatch[2], 10);
    } else if (/\b(kids?|childrens?)\b/i.test(text)) {
      maxAge = 16;
    } else if (/\b(seniors?|veterans?)\b/i.test(text)) {
      minAge = 45;
    }
  }

  // Age validation
  const pAge = Number(age) || 0;
  if (pAge > 0) {
    if (minAge != null && pAge < minAge) {
      return {
        eligible: false,
        reason: `Age ${pAge} yrs is below min required age (${minAge} yrs). Allowed: ${minAge}–${maxAge ?? 99} yrs.`,
        badgeText: `Ineligible: Min age ${minAge} yrs`,
      };
    }
    if (maxAge != null && pAge > maxAge) {
      return {
        eligible: false,
        reason: `Age ${pAge} yrs exceeds max allowed age (${maxAge} yrs). Allowed: ${minAge ?? 0}–${maxAge} yrs.`,
        badgeText: `Ineligible: Max age ${maxAge} yrs`,
      };
    }
    if (minAge == null && pAge < 4 && !/\b(baby|infant|toddler)\b/i.test(text)) {
      return {
        eligible: false,
        reason: `Age ${pAge} yrs is below minimum sports participation age (4+ yrs).`,
        badgeText: `Ineligible: Min age 4 yrs`,
      };
    }
  } else if (minAge != null && minAge > 0) {
    return {
      eligible: false,
      reason: `Participant age/DOB is required to meet the minimum age requirement (${minAge}+ yrs).`,
      badgeText: `Ineligible: Min age ${minAge} yrs`,
    };
  }

  // Gender validation
  let requiredGender: "MALE" | "FEMALE" | "MIXED" | "ALL" | null = null;
  const rawGender = normalizeGender(cat.gender);
  if (rawGender === "MALE") {
    requiredGender = "MALE";
  } else if (rawGender === "FEMALE") {
    requiredGender = "FEMALE";
  } else {
    // Female FIRST — handles womens/women's/woman/female/girl/girls/ladies
    const isFemale = /\b(womens?|woman|females?|girls?|ladies)('s)?\b/i.test(text);
    // Male — lookbehind prevents 'men' matching inside 'women'; handles mens/men's/man/male/boy/boys
    const isMale = !isFemale && /(?<![a-z])(mens?|man\b|males?|boys?|gentlemen)('s)?\b/i.test(text);
    const isMixed = /\b(mixed|mix)\b/i.test(text);

    if (isMixed) requiredGender = "MIXED";
    else if (isFemale) requiredGender = "FEMALE";
    else if (isMale) requiredGender = "MALE";
    else if (/\b(open|general|all)\b/i.test(text)) requiredGender = "ALL";
  }

  const pGender = normalizeGender(gender);
  if (pGender && requiredGender && requiredGender !== "MIXED" && requiredGender !== "ALL") {
    if (requiredGender === "MALE" && pGender !== "MALE") {
      return {
        eligible: false,
        reason: `Category is reserved for Male participants only (Selected: ${gender}).`,
        badgeText: "Ineligible: Male only",
      };
    }
    if (requiredGender === "FEMALE" && pGender !== "FEMALE") {
      return {
        eligible: false,
        reason: `Category is reserved for Female participants only (Selected: ${gender}).`,
        badgeText: "Ineligible: Female only",
      };
    }
  }

  return {
    eligible: true,
    badgeText: `Eligible (Age ${minAge ?? 0}–${maxAge ?? 99} yrs, ${requiredGender || "All"})`,
  };
}

function getEventCategoriesRaw(
  categories: PlayerCategory[],
  sportName: string,
  eventName?: string,
  eventCategoryName?: string
): PlayerCategory[] {
  if (!categories || categories.length === 0) return [];

  const eName = (eventName || "").toLowerCase();
  const sportKey = detectSport(sportName || eventName || "").toLowerCase();

  // Exclude categories explicitly belonging to other sports FIRST
  const ALL_OTHER_SPORTS = [
    "cricket", "football", "soccer", "volleyball", "basketball",
    "badminton", "kabaddi", "hockey", "throwball", "table tennis",
    "tennis", "chess", "carrom", "swimming", "pickleball", "padel", "squash",
    "skating", "running", "athletics", "cycling", "billiard", "snooker", "bowling",
    "pool", "rowing", "triathlon", "dart", "foosball", "golf", "karate", "taekwondo"
  ].filter(s => s !== sportKey && !sportKey.includes(s) && !s.includes(sportKey));

  const poolForSport = categories.filter(c => {
    const cName = (c.name || "").toLowerCase();
    const cDesc = (c.description || "").toLowerCase();
    return !ALL_OTHER_SPORTS.some(other => cName.includes(other) || cDesc.includes(other));
  });

  // Never fall back to categories of other sports if this sport has no categories in DB!
  const availableCategories = poolForSport;
  if (availableCategories.length === 0) return [];

  // 1. Direct match by event's configured categoryName from backend/service
  if (eventCategoryName) {
    const direct = availableCategories.filter(
      c => c.name.trim().toLowerCase() === eventCategoryName.trim().toLowerCase()
    );
    if (direct.length > 0) return direct;
  }

  // 2. Check if event name directly mentions a specific category name (e.g. "Under 18", "Above 18", "Men's Singles", "Kids", "Open")
  // Sort categories by name length descending so specific names like "Under 18" match before shorter sub-tokens
  const sortedCats = [...availableCategories].sort((a, b) => (b.name?.length || 0) - (a.name?.length || 0));
  const matchedDirectCats = sortedCats.filter(cat => {
    const cName = (cat.name || "").toLowerCase().trim();
    return cName && (eName.includes(cName) || (cName.length > 3 && cName.split(" ").every(w => eName.includes(w))));
  });
  if (matchedDirectCats.length > 0) {
    return matchedDirectCats;
  }

  // 3. Keyword-based age bracket matching from event title
  const ageKeywords = [
    { key: "under 18", match: (c: string) => c.includes("under 18") || c.includes("u-18") || c.includes("u18") || c.includes("below 18") },
    { key: "u-18", match: (c: string) => c.includes("under 18") || c.includes("u-18") || c.includes("u18") },
    { key: "u18", match: (c: string) => c.includes("under 18") || c.includes("u-18") || c.includes("u18") },
    { key: "above 18", match: (c: string) => c.includes("above 18") || c.includes("18+") || c.includes("adult") || c.includes("senior") },
    { key: "18+", match: (c: string) => c.includes("above 18") || c.includes("18+") || c.includes("adult") },
    { key: "under 14", match: (c: string) => c.includes("under 14") || c.includes("u-14") || c.includes("u14") },
    { key: "u-14", match: (c: string) => c.includes("under 14") || c.includes("u-14") || c.includes("u14") },
    { key: "u14", match: (c: string) => c.includes("under 14") || c.includes("u-14") || c.includes("u14") },
    { key: "under 12", match: (c: string) => c.includes("under 12") || c.includes("u-12") || c.includes("u12") || c.includes("kid") },
    { key: "u-12", match: (c: string) => c.includes("under 12") || c.includes("u-12") || c.includes("u12") },
    { key: "u12", match: (c: string) => c.includes("under 12") || c.includes("u-12") || c.includes("u12") },
    { key: "kids", match: (c: string) => c.includes("kid") || c.includes("under 12") || c.includes("u-12") },
    { key: "senior", match: (c: string) => c.includes("senior") || c.includes("55+") || c.includes("above") },
    { key: "mens", match: (c: string) => c.includes("men") || c.includes("male") },
    { key: "womens", match: (c: string) => c.includes("women") || c.includes("female") },
    { key: "open", match: (c: string) => c.includes("open") || c.includes("general") },
  ];

  for (const { key, match } of ageKeywords) {
    if (eName.includes(key)) {
      const matched = availableCategories.filter(c => match((c.name || "").toLowerCase()));
      if (matched.length > 0) return matched;
    }
  }

  // 4. Sport-specific category (categories that specifically mention this sport)
  const sportSpecific = availableCategories.filter(c => {
    const cName = (c.name || "").toLowerCase();
    const cDesc = (c.description || "").toLowerCase();
    return cName.includes(sportKey) || cDesc.includes(sportKey);
  });
  if (sportSpecific.length > 0) {
    return sportSpecific;
  }

  return availableCategories;
}

export interface EventEligibilityInput {
  name?: string | null;
  sportName?: string | null;
  categoryName?: string | null;
  categoryId?: number | null;
  categoryIds?: number[] | null;
  category?: any;
  playerCategory?: any;
  minAge?: number | null;
  maxAge?: number | null;
  gender?: string | null;
  allowedGenders?: string[] | null;
  categories?: any[] | null;
  playerCategories?: any[] | null;
  playerCategoryIds?: number[] | null;
  eventCategories?: any[] | null;
}

/**
 * Evaluates the event itself (name, category name, event min/max age, gender) with the exact validator
 * used by the sports dashboard, so both pages agree.
 */
export function getEventOwnEligibility(ev: EventEligibilityInput, age: number | null, gender: string) {
  const r = checkDashboardEligibility(
    {
      name: ev.name,
      categoryName: ev.categoryName,
      minAge: ev.minAge ?? null,
      maxAge: ev.maxAge ?? null,
      gender: ev.gender ?? null,
      allowedGenders: ev.allowedGenders ?? null,
      categories: ev.categories ?? null,
    },
    age ?? 0,
    gender
  );
  const hasOwnRestriction =
    r.minAge != null || r.maxAge != null || r.requiredGender === "MALE" || r.requiredGender === "FEMALE";
  let badgeText = "Ineligible";
  if (r.isAgeUnknown) badgeText = "Age/DOB required";
  else if (r.isUnderAge) badgeText = r.minAge != null ? `Ineligible: Min age ${r.minAge} yrs` : "Ineligible: Under age";
  else if (r.isOverAge) badgeText = `Ineligible: Max age ${r.maxAge} yrs`;
  else if (r.isGenderMismatch) badgeText = r.requiredGender === "FEMALE" ? "Ineligible: Female only" : "Ineligible: Male only";
  return { ...r, hasOwnRestriction, badgeText };
}

/** Category pool for an event, narrowed to the event's own age window / gender when it declares one. */
export function getEventCategories(
  categories: PlayerCategory[],
  sportName: string,
  eventName?: string,
  eventCategoryName?: string
): PlayerCategory[] {
  const pool = getEventCategoriesRaw(categories, sportName, eventName, eventCategoryName);
  if (pool.length <= 1) return pool;
  const own = getEventOwnEligibility({ name: eventName, categoryName: eventCategoryName }, null, "MALE");
  if (!own.hasOwnRestriction) return pool;
  const evMin = own.minAge;
  const evMax = own.maxAge;
  const narrowed = pool.filter(c => {
    const cMin = c.minAge != null && !isNaN(Number(c.minAge)) ? Number(c.minAge) : null;
    const cMax = c.maxAge != null && !isNaN(Number(c.maxAge)) ? Number(c.maxAge) : null;
    if (evMin != null && cMax != null && cMax < evMin) return false;
    if (evMax != null && cMin != null && cMin > evMax) return false;
    const cg = normalizeGender(c.gender);
    if ((own.requiredGender === "MALE" && cg === "FEMALE") || (own.requiredGender === "FEMALE" && cg === "MALE")) return false;
    return true;
  });
  return narrowed.length > 0 ? narrowed : pool;
}

function categoryGenderForEventMatch(category: PlayerCategory): "MALE" | "FEMALE" | "MIXED" | "ALL" | "" {
  const raw = String(category.gender || "").trim().toUpperCase();
  const type = String(category.categoryType || "").trim().toUpperCase();
  const text = `${category.name || ""} ${category.description || ""}`;
  if (raw === "MALE" || ["MENS", "BOYS"].includes(type)) return "MALE";
  if (raw === "FEMALE" || ["WOMENS", "GIRLS"].includes(type)) return "FEMALE";
  if (raw === "MIXED" || type === "MIXED" || /\bmixed\b/i.test(text)) return "MIXED";
  if (["ALL", "OPEN", "GENERAL"].includes(raw) || /\b(open|general|all ages|all genders)\b/i.test(text)) return "ALL";
  if (/\b(womens?|woman|females?|girls?|ladies)('s)?\b/i.test(text)) return "FEMALE";
  if (/(?<![a-z])(?:mens?|man\b|males?|boys?|gentlemen)('s)?\b/i.test(text)) return "MALE";
  return "";
}

function getEventCategoryGenderLabel(category: PlayerCategory, event?: SportEventSelection): string {
  const eventGender = String(event?.gender || "").trim().toUpperCase();
  const allowedGenders = (event?.allowedGenders || []).map(value => String(value).trim().toUpperCase());
  if (eventGender === "MIXED" || (allowedGenders.includes("MALE") && allowedGenders.includes("FEMALE"))) return "MIXED";
  const categoryGender = categoryGenderForEventMatch(category);
  if (categoryGender === "MIXED") return "MIXED";
  if (categoryGender === "ALL" || categoryGender === "") return "";
  return categoryGender;
}

function categoryMatchesEventRules(category: PlayerCategory, event: SportEventSelection): boolean {
  const eventMin = event.minAge != null && Number.isFinite(Number(event.minAge)) ? Number(event.minAge) : null;
  const eventMax = event.maxAge != null && Number.isFinite(Number(event.maxAge)) ? Number(event.maxAge) : null;
  const categoryMin = category.minAge != null && Number.isFinite(Number(category.minAge)) ? Number(category.minAge) : null;
  const categoryMax = category.maxAge != null && Number.isFinite(Number(category.maxAge)) ? Number(category.maxAge) : null;
  if (eventMin != null && categoryMin != null && categoryMin !== eventMin) return false;
  // Some event APIs encode “Under N” as maxAge N while category records store the inclusive N-1.
  if (eventMax != null && categoryMax != null && categoryMax !== eventMax && categoryMax !== eventMax - 1) return false;
  if ((eventMin != null && categoryMin == null) || (eventMax != null && categoryMax == null)) return false;

  const eventGender = String(event.gender || "").trim().toUpperCase();
  const allowed = (event.allowedGenders || []).map(value => String(value).trim().toUpperCase());
  const mixedEvent = ["MIXED", "ALL", "OPEN", "OPEN (ALL GENDERS)"].includes(eventGender) ||
    allowed.some(value => ["MIXED", "ALL", "OPEN", "OPEN (ALL GENDERS)"].includes(value)) ||
    (allowed.includes("MALE") && allowed.includes("FEMALE"));
  const categoryGender = categoryGenderForEventMatch(category);
  if (mixedEvent && ["MALE", "FEMALE"].includes(categoryGender)) return false;
  if (["MALE", "MEN", "BOYS"].includes(eventGender) && categoryGender === "FEMALE") return false;
  if (["FEMALE", "WOMEN", "GIRLS"].includes(eventGender) && categoryGender === "MALE") return false;
  return true;
}

function getMultiCategoryMatchScore(
  cat: PlayerCategory | undefined,
  age: number | null,
  gender: string
): number {
  if (!cat) return -1;
  const elig = checkCategoryEligibility(cat, age, gender);
  if (!elig.eligible) return -1;

  let score = 10;
  const text = `${cat.name || ""} ${cat.description || ""}`.toLowerCase();
  const rawGender = normalizeGender(cat.gender);
  const isFemale = rawGender === "FEMALE" || /\b(womens?|woman|females?|girls?|ladies)('s)?\b/i.test(text);
  const isMale = rawGender === "MALE" || (!isFemale && /(?<![a-z])(mens?|man\b|males?|boys?|gentlemen)('s)?\b/i.test(text));

  if (isFemale || isMale) score += 25;

  let minAge: number | null = cat.minAge ?? null;
  let maxAge: number | null = cat.maxAge ?? null;
  if (minAge == null && maxAge == null) {
    const underMatch = text.match(/(?:under|u-?|below|<|<=)\s*(\d+)/i);
    const plusMatch = text.match(/(?:above|over|>|>=)\s*(\d+)|(\d+)\s*(?:\+|plus|above|and above|and over|over|>|>=)/i);
    const rangeMatch = text.match(/(?:between\s*)?(\d+)\s*(?:-|–|to)\s*(\d+)/i);
    if (rangeMatch) { minAge = parseInt(rangeMatch[1], 10); maxAge = parseInt(rangeMatch[2], 10); }
    else if (underMatch) { maxAge = parseInt(underMatch[1], 10); }
    else if (plusMatch) { minAge = parseInt(plusMatch[1] || plusMatch[2], 10); }
  }

  if (minAge != null && maxAge != null) {
    score += 45;
  } else if (maxAge != null) {
    score += 35 + Math.max(0, 30 - maxAge);
  } else if (minAge != null) {
    score += 35;
  }

  return score;
}

export function findBestEligibleCategory(
  categories: PlayerCategory[],
  sportName: string,
  age: number | null,
  gender: string,
  eventName?: string,
  eventCategoryName?: string
): PlayerCategory | undefined {
  if (!categories || categories.length === 0) return undefined;
  const eventPool = getEventCategories(categories, sportName, eventName, eventCategoryName);
  if (eventPool.length === 0) return undefined;

  let best: PlayerCategory | undefined;
  let bestScore = -1;

  for (const cat of eventPool) {
    const score = getMultiCategoryMatchScore(cat, age, gender);
    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }

  // Only return if an eligible category was found (score > -1)
  return best;
}

/**
 * Eligibility of a whole event for a participant. Mirrors the sports dashboard: the event's own
 * name/category/min-max age/gender rules decide; the category bracket is only consulted for
 * events that declare no restrictions of their own.
 */
export function evaluateEventEligibility(
  ev: EventEligibilityInput,
  categories: PlayerCategory[],
  age: number | null,
  gender: string
): EligibilityResult & { category?: PlayerCategory } {
  if (!gender || !gender.trim()) {
    return { eligible: false, reason: "Gender is required to verify sports eligibility.", badgeText: "Missing Gender" };
  }
  const own = getEventOwnEligibility(ev, age, gender);
  if (!own.eligible) {
    return { eligible: false, reason: own.warningMsg, badgeText: own.badgeText };
  }
  const eventPool = getCategoriesForSelection(categories, {
    eventId: 0,
    name: ev.name || "",
    sportName: ev.sportName || ev.name || "",
    categoryName: ev.categoryName || undefined,
    categoryId: ev.categoryId ?? undefined,
    categoryIds: ev.categoryIds || ev.playerCategoryIds || null,
    category: ev.category || null,
    playerCategory: ev.playerCategory || null,
    minAge: ev.minAge ?? null,
    maxAge: ev.maxAge ?? null,
    gender: ev.gender ?? null,
    allowedGenders: ev.allowedGenders || null,
    categories: ev.categories || ev.playerCategories || ev.eventCategories || null,
    selected: false,
    matchType: "SINGLES",
    role: "",
  });
  const category = findBestEligibleCategory(eventPool, ev.sportName || ev.name || "", age, gender, ev.name || undefined, ev.categoryName || undefined);
  if (own.hasOwnRestriction) {
    if (eventPool.length === 0) {
      return { eligible: false, reason: "No category bracket matching this event’s age and gender rules is linked to the event.", badgeText: "Event category unavailable" };
    }
    if (!category) {
      return { eligible: false, reason: "Participant does not fit any category linked to this event.", badgeText: "Ineligible for event category" };
    }
    return { eligible: true, badgeText: "Eligible", category };
  }
  if (eventPool.length > 0 && !category) {
    return {
      eligible: false,
      reason: age != null ? `Participant (${age} yrs, ${gender}) is not eligible for any age/gender bracket in this event.` : "Age/DOB required to verify eligibility.",
      badgeText: "Ineligible for category",
    };
  }
  const catElig = checkCategoryEligibility(category, age, gender);
  return { ...catElig, category };
}


/** Submit-time check: event rules first, then the bracket the user actually chose. */
export function checkSelectionEligibility(
  ev: EventEligibilityInput,
  categories: PlayerCategory[],
  selectedCategory: PlayerCategory | undefined,
  age: number | null,
  gender: string
): EligibilityResult {
  const eventPool = getCategoriesForSelection(categories, ev as SportEventSelection);
  if (!selectedCategory || !eventPool.some(category => Number(category.id) === Number(selectedCategory.id))) {
    return { eligible: false, reason: "Selected category is not linked to this event.", badgeText: "Wrong event category" };
  }
  const own = getEventOwnEligibility(ev, age, gender);
  if (!own.eligible) return { eligible: false, reason: own.warningMsg, badgeText: own.badgeText };
  const categoryEligibility = checkCategoryEligibility(selectedCategory, age, gender);
  if (!categoryEligibility.eligible) return categoryEligibility;
  if (own.hasOwnRestriction) return { eligible: true };
  return categoryEligibility;
}

const SPORT_CONFIGS: Record<string, SportConfig> = {
  cricket: {
    categories: [
      { value: "BATSMEN", label: "Batsmen", roles: ["Right Hand Batsman", "Left Hand Batsman"] },
      { value: "BOWLERS", label: "Bowlers", roles: ["Right Arm Fast", "Right Arm Medium", "Right Arm Spin", "Left Arm Fast", "Left Arm Spin"] },
      { value: "ALL_ROUNDERS", label: "All-Rounders", roles: ["Batting All-Rounder", "Bowling All-Rounder"] },
      { value: "WICKET_KEEPERS", label: "Wicket-Keepers", roles: ["Wicketkeeper Batsman"] },
    ],
  },
  football: {
    categories: [
      { value: "GOALKEEPER", label: "Goalkeeper", roles: ["Goalkeeper"] },
      { value: "DEFENDER", label: "Defender", roles: ["Center Back", "Full Back", "Wing Back"] },
      { value: "MIDFIELDER", label: "Midfielder", roles: ["Central Midfielder", "Attacking Midfielder", "Defensive Midfielder"] },
      { value: "FORWARD", label: "Forward", roles: ["Striker", "Winger"] },
    ],
  },
  badminton: {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Men's Singles", "Women's Singles", "Singles Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Men's Doubles", "Women's Doubles", "Doubles Partner"] },
      { value: "MIXED_DOUBLES", label: "Mixed Doubles", roles: ["Mixed Doubles Partner"] },
    ],
  },
  tennis: {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Men's Singles", "Women's Singles", "Singles Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Men's Doubles", "Women's Doubles", "Doubles Partner"] },
      { value: "MIXED_DOUBLES", label: "Mixed Doubles", roles: ["Mixed Doubles Partner"] },
    ],
  },
  "table tennis": {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Men's Singles", "Women's Singles", "Singles Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Men's Doubles", "Women's Doubles", "Doubles Partner"] },
      { value: "MIXED_DOUBLES", label: "Mixed Doubles", roles: ["Mixed Doubles Partner"] },
    ],
  },
  pickleball: {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Men's Singles", "Women's Singles", "Singles Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Men's Doubles", "Women's Doubles", "Doubles Partner"] },
      { value: "MIXED_DOUBLES", label: "Mixed Doubles", roles: ["Mixed Doubles Partner"] },
    ],
  },
  squash: {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Men's Singles", "Women's Singles", "Singles Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Doubles Partner"] },
    ],
  },
  padel: {
    categories: [
      { value: "DOUBLES", label: "Doubles", roles: ["Doubles Partner"] },
      { value: "SINGLES", label: "Singles", roles: ["Singles Player"] },
    ],
  },
  carrom: {
    categories: [
      { value: "SINGLES", label: "Singles", roles: ["Singles Player", "Player"] },
      { value: "DOUBLES", label: "Doubles", roles: ["Doubles Partner", "Partner"] },
    ],
  },
  chess: {
    categories: [
      { value: "INDIVIDUAL", label: "Individual", roles: ["Player"] },
    ],
  },
  volleyball: {
    categories: [
      { value: "OUTSIDE_HITTER", label: "Outside Hitter", roles: ["Outside Hitter"] },
      { value: "MIDDLE_BLOCKER", label: "Middle Blocker", roles: ["Middle Blocker"] },
      { value: "SETTER", label: "Setter", roles: ["Setter"] },
      { value: "LIBERO", label: "Libero", roles: ["Libero"] },
      { value: "OPPOSITE_HITTER", label: "Opposite Hitter", roles: ["Opposite Hitter"] },
    ],
  },
  basketball: {
    categories: [
      { value: "POINT_GUARD", label: "Point Guard", roles: ["Point Guard"] },
      { value: "SHOOTING_GUARD", label: "Shooting Guard", roles: ["Shooting Guard"] },
      { value: "SMALL_FORWARD", label: "Small Forward", roles: ["Small Forward"] },
      { value: "POWER_FORWARD", label: "Power Forward", roles: ["Power Forward"] },
      { value: "CENTER", label: "Center", roles: ["Center"] },
    ],
  },
  kabaddi: {
    categories: [
      { value: "RAIDER", label: "Raider", roles: ["Main Raider", "Support Raider"] },
      { value: "DEFENDER", label: "Defender", roles: ["Left Corner", "Right Corner", "Cover"] },
      { value: "ALL_ROUNDER", label: "All-Rounder", roles: ["All-Rounder"] },
    ],
  },
  hockey: {
    categories: [
      { value: "GOALKEEPER", label: "Goalkeeper", roles: ["Goalkeeper"] },
      { value: "DEFENDER", label: "Defender", roles: ["Full Back", "Half Back"] },
      { value: "MIDFIELDER", label: "Midfielder", roles: ["Center Half", "Winger"] },
      { value: "FORWARD", label: "Forward", roles: ["Center Forward", "Striker"] },
    ],
  },
  throwball: {
    categories: [
      { value: "THROWER", label: "Thrower", roles: ["Lead Thrower", "Support Thrower"] },
      { value: "CATCHER", label: "Catcher", roles: ["Lead Catcher", "Support Catcher"] },
      { value: "UNIVERSAL", label: "Universal", roles: ["Universal Player"] },
    ],
  },
  generic: {
    categories: [
      { value: "PLAYER", label: "Player", roles: ["Standard Player", "Captain", "Vice Captain"] },
    ],
  },
};

function normalizeFormatList(raw: any): string[] {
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

function getAvailableEventFormats(
  ev: any,
  sportName: string,
  eventName: string,
  tournamentName?: string,
  metaList: any[] = []
): string[] {
  const sName = (sportName || "").toLowerCase();
  const eName = (eventName || "").toLowerCase();
  const tName = (tournamentName || "").toLowerCase();
  const catName = (ev?.categoryName || ev?.category?.name || "").toLowerCase();
  const gender = (ev?.gender || ev?.genderCategory || "").toLowerCase();
  const combined = `${sName} ${tName} ${eName} ${(ev?.name || "").toLowerCase()} ${catName}`;
  const sKey = detectSport(combined);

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

  // 1. Check if event or tournament explicitly specifies formats
  const rawExplicit =
    ev?.formats ||
    ev?.format ||
    ev?.matchFormat ||
    ev?.matchFormats ||
    ev?.matchTypes ||
    ev?.rawEvent?.formats ||
    ev?.rawEvent?.format ||
    ev?.rawEvent?.eventFormats ||
    ev?.sport?.formats ||
    ev?.sport?.format ||
    (ev as any)?.tournament?.format ||
    (ev as any)?.tournament?.formats;

  const parsedExplicit = normalizeFormatList(rawExplicit);
  if (parsedExplicit.length > 0) {
    // If explicit formats are specified (e.g. ["SINGLES", "DOUBLES"]), respect them directly!
    // Only restrict if the event name specifically targets ONLY a single sub-bracket (e.g. purely "Mixed Doubles")
    if ((eName.includes("mixed") || eName.includes("mixed doubles")) && parsedExplicit.length === 1 && parsedExplicit.includes("MIXED_DOUBLES")) {
      return ["MIXED_DOUBLES"];
    }
    // Filter out MIXED_DOUBLES if event is strictly gender-restricted to Men or Women
    if (isGenderRestricted && parsedExplicit.includes("MIXED_DOUBLES") && parsedExplicit.length > 1) {
      return parsedExplicit.filter(f => f !== "MIXED_DOUBLES");
    }
    return parsedExplicit;
  }

  const isTeam =
    Boolean((ev as any)?.isTeamSport || (ev as any)?.teamSport || (ev as any)?.eventType === "TEAM" || (ev as any)?.matchType === "TEAM") ||
    isTeamSport(sName || eName || combined) ||
    ["cricket", "football", "volleyball", "basketball", "kabaddi", "hockey", "throwball", "rugby", "soccer"].includes(sKey);

  if (isTeam) {
    return ["TEAM"];
  }

  // 2. Formats from sports metadata
  const meta = metaList.find((m: any) => m.name && (
    m.name.toLowerCase() === sName ||
    eName.includes(m.name.toLowerCase()) ||
    tName.includes(m.name.toLowerCase()) ||
    sName.includes(m.name.toLowerCase())
  ));
  if (meta?.formats) {
    const metaFormats = normalizeFormatList(meta.formats);
    if (metaFormats.length > 0) {
      return metaFormats;
    }
  }

  // 3. Check event name keywords if it explicitly says Singles & Doubles
  if (eName.includes("singles") && eName.includes("doubles")) {
    return (eName.includes("mixed") && !isGenderRestricted) ? ["SINGLES", "DOUBLES", "MIXED_DOUBLES"] : ["SINGLES", "DOUBLES"];
  }
  if (eName.includes("mixed") || eName.includes("mixed doubles")) {
    return ["MIXED_DOUBLES"];
  }
  if (eName.includes("doubles") && !eName.includes("singles")) {
    return ["DOUBLES"];
  }
  if (eName.includes("singles") && !eName.includes("doubles")) {
    return ["SINGLES"];
  }

  // 4. Default available formats based on sport type (racket/court/table sports support singles & doubles)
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
    combined.includes("athletics") ||
    combined.includes("track")
  ) {
    return ["INDIVIDUAL", "RELAY"];
  }

  if (sKey === "chess" || combined.includes("chess")) {
    return ["SINGLES"];
  }

  return ["SINGLES", "DOUBLES"];
}

export function getEventRoles(ev: any, participantGender?: string): string[] {
  if (!ev) return ["Player"];
  const sName = (ev.sportName || "").toLowerCase();
  const eName = (ev.name || "").toLowerCase();
  const cName = (ev.categoryName || "").toLowerCase();
  const combined = `${sName} ${eName} ${cName}`;
  const sportKey = detectSport(combined);
  const cfg = SPORT_CONFIGS[sportKey];

  // Team sports with specialized position roles (Cricket, Football, Volleyball, etc.)
  if (["cricket", "football", "volleyball", "basketball", "kabaddi", "hockey", "throwball"].includes(sportKey)) {
    return cfg ? cfg.categories.flatMap(c => c.roles) : ["Player"];
  }

  // Racket / Court / Board sports (Badminton, Tennis, Table Tennis, Pickleball, Squash, Padel, Carrom, Chess, etc.)
  const normGender = normalizeGender(participantGender); // "MALE" | "FEMALE" | "OTHER" | ""
  const formats: string[] = (ev.availableFormats && ev.availableFormats.length > 0)
    ? ev.availableFormats
    : (ev.matchTypes && ev.matchTypes.length > 0)
      ? ev.matchTypes
      : [ev.matchType || "SINGLES"];

  const hasMixedFormat = formats.some((f: string) => f.includes("MIXED")) || /mixed/i.test(combined);
  const hasDoublesFormat = formats.some((f: string) => f.includes("DOUBLE")) || /doubles?/i.test(combined);
  const hasSinglesFormat = formats.some((f: string) => f.includes("SINGLE")) || /singles?/i.test(combined);

  // If event specifically only mentions doubles (and not singles)
  const isStrictlyDoubles = (hasDoublesFormat || hasMixedFormat) && !hasSinglesFormat && !/singles?/i.test(combined);
  // If event specifically only mentions singles (and not doubles)
  const isStrictlySingles = hasSinglesFormat && !hasDoublesFormat && !hasMixedFormat && !/doubles?/i.test(combined);

  const roles: string[] = [];

  if (isStrictlyDoubles) {
    if (hasMixedFormat || /mixed/i.test(combined)) {
      roles.push("Mixed Doubles Partner");
    }
    if (!hasMixedFormat || hasDoublesFormat) {
      if (normGender === "MALE") {
        roles.push("Men's Doubles", "Doubles Partner");
      } else if (normGender === "FEMALE") {
        roles.push("Women's Doubles", "Doubles Partner");
      } else {
        roles.push("Men's Doubles", "Women's Doubles", "Doubles Partner");
      }
    }
    return roles.length > 0 ? roles : ["Doubles Partner"];
  }

  if (isStrictlySingles) {
    if (normGender === "MALE") {
      roles.push("Men's Singles", "Singles Player");
    } else if (normGender === "FEMALE") {
      roles.push("Women's Singles", "Singles Player");
    } else {
      roles.push("Men's Singles", "Women's Singles", "Singles Player");
    }
    return roles.length > 0 ? roles : ["Singles Player"];
  }

  // Mixed/both or unspecified formats: include singles & doubles filtered by gender
  if (normGender === "MALE") {
    roles.push("Men's Singles", "Singles Player", "Men's Doubles", "Doubles Partner");
  } else if (normGender === "FEMALE") {
    roles.push("Women's Singles", "Singles Player", "Women's Doubles", "Doubles Partner");
  } else {
    roles.push("Men's Singles", "Women's Singles", "Singles Player", "Men's Doubles", "Women's Doubles", "Doubles Partner");
  }
  if (hasMixedFormat || /mixed/i.test(combined)) {
    roles.push("Mixed Doubles Partner");
  }

  return roles.length > 0 ? Array.from(new Set(roles)) : (cfg ? cfg.categories.flatMap(c => c.roles) : ["Player"]);
}

interface SportEventSelection {
  eventId: number;
  uuid?: string;
  name: string;
  sportName: string;
  categoryName?: string;
  venueName?: string;
  eventDateStart?: string;
  eventDateEnd?: string;
  isRegistered?: boolean;
  registrationId?: number;
  selected: boolean;
  matchType: string;
  matchTypes?: string[];
  availableFormats?: string[];
  role: string;
  categoryId?: number;
  partnerUserId?: number | null;
  partnerInfo?: SelectedPartnerInfo | null;
  captainNomination?: boolean;
  captainNominationOpen?: boolean;
  proposedTeamName?: string;
  minAge?: number | null;
  maxAge?: number | null;
  allowHigherAgeCategory?: boolean;
  gender?: string | null;
  allowedGenders?: string[] | null;
  categories?: any[] | null;
  categoryIds?: number[] | null;
  playerCategories?: any[] | null;
  eventCategories?: any[] | null;
  eligibleCategories?: any[] | null;
  playerCategoryIds?: number[] | null;
  allowedCategoryIds?: number[] | null;
  category?: any;
  playerCategory?: any;
}

/** Prefer categories linked to this event; only infer from the global catalog for legacy events without links. */
function getCategoriesForSelection(categories: PlayerCategory[], event: SportEventSelection): PlayerCategory[] {
  const rawEvent = event as any;
  const rawIds = event.categoryIds || rawEvent.playerCategoryIds || rawEvent.allowedCategoryIds || [];
  const directId = rawEvent.categoryId ?? event.categoryId;
  const ids = [...rawIds, ...(directId != null ? [directId] : [])];
  const linkedCategories = event.categories || rawEvent.playerCategories || rawEvent.eventCategories || rawEvent.eligibleCategories || [];
  let linkedPool: PlayerCategory[] | null = null;

  if (ids.length > 0) {
    linkedPool = ids
      .map((id: any) => categories.find(category => Number(category.id) === Number(id)))
      .filter((category): category is PlayerCategory => Boolean(category));
  } else if (Array.isArray(linkedCategories) && linkedCategories.length > 0) {
    linkedPool = linkedCategories
      .map((linked: any) => {
        const id = typeof linked === "number" || typeof linked === "string" ? linked : linked?.id ?? linked?.categoryId;
        const name = typeof linked === "object" ? linked?.name : undefined;
        return categories.find(category =>
          (id != null && Number(category.id) === Number(id)) ||
          (name && category.name.trim().toLowerCase() === String(name).trim().toLowerCase())
        ) || (typeof linked === "object" && id != null && name ? linked as PlayerCategory : undefined);
      })
      .filter((category): category is PlayerCategory => Boolean(category));
  } else {
    const directCategory = rawEvent.category || rawEvent.playerCategory;
    if (directCategory) {
      const direct = categories.find(category =>
        (directCategory.id != null && Number(category.id) === Number(directCategory.id)) ||
        (directCategory.name && category.name.trim().toLowerCase() === String(directCategory.name).trim().toLowerCase())
      );
      if (direct) linkedPool = [direct];
    }
  }

  if (linkedPool !== null) {
    const filtered = linkedPool.filter(category => categoryMatchesEventRules(category, event));
    return filtered;
  }

  const exactName = event.categoryName
    ? categories.filter(category => category.name.trim().toLowerCase() === event.categoryName!.trim().toLowerCase())
    : [];
  if (exactName.length > 0) return exactName.filter(category => categoryMatchesEventRules(category, event));

  const hasEventRules = event.minAge != null || event.maxAge != null || event.gender != null || (event.allowedGenders?.length || 0) > 0;
  if (hasEventRules) {
    return categories.filter(category => categoryMatchesEventRules(category, event));
  }

  return getEventCategories(categories, event.sportName || event.name, event.name, event.categoryName);
}


function registrationEventId(registration: any): number {
  return Number(registration?.eventId ?? registration?.event?.id ?? registration?.sportsEvent?.id);
}

function registrationFamilyMemberId(registration: any): string | number | undefined {
  return registration?.familyMemberId ?? registration?.familyMember?.id ?? registration?.memberId ?? registration?.member?.id;
}

function registrationPlayerName(registration: any): string {
  return String(registration?.playerName ?? registration?.participantName ?? registration?.name ?? registration?.user?.fullName ?? "").trim();
}

function isActiveSportsRegistration(registration: any): boolean {
  const status = String(registration?.status ?? registration?.registrationStatus ?? registration?.registration?.status ?? "")
    .toUpperCase()
    .trim();
  return !["WITHDRAWN", "CANCELLED", "REJECTED"].includes(status);
}

function mergeSportsRegistrations(...lists: any[][]): any[] {
  const merged = new Map<string, any>();
  lists.flat().forEach((registration) => {
    if (!registration) return;
    const id = registration.id ?? registration.registrationId;
    const key = id != null ? String(id) : `${registrationEventId(registration)}:${registrationPlayerName(registration).toLowerCase()}:${registrationFamilyMemberId(registration) ?? ""}`;
    merged.set(key, { ...merged.get(key), ...registration });
  });
  return Array.from(merged.values());
}

async function getRegistrationsForEvents(
  tournamentId: number,
  eventIds: number[],
  participantUserId?: number | string
): Promise<any[]> {
  const uniqueEventIds = Array.from(new Set(eventIds.map(Number).filter(id => Number.isFinite(id) && id > 0)));
  try {
    const regs = await sportsService.getAllTournamentRegistrations(tournamentId, uniqueEventIds, {
      participantUserId,
      summary: true,
    });
    return mergeSportsRegistrations(regs || []);
  } catch {
    return [];
  }
}

export function SportsMultiRegister() {
  const { tournamentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedReturnTo = (location.state as { returnTo?: unknown } | null)?.returnTo;
  const backDestination = typeof requestedReturnTo === "string" && requestedReturnTo.startsWith("/")
    ? requestedReturnTo
    : "/sports";
  const { user, updateUser, isAdmin, isSportsAdmin, isSuperAdmin } = useAuth();
  const isSportsAdminUser = Boolean(isAdmin || isSportsAdmin || isSuperAdmin);
  const [searchParams] = useSearchParams();
  const queryFor = searchParams.get("for");
  const queryMemberId = searchParams.get("memberId");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tournament, setTournament] = useState<DashboardTournamentCard | null>(null);
  const [categories, setCategories] = useState<PlayerCategory[]>([]);
  const [eventSelections, setEventSelections] = useState<SportEventSelection[]>([]);
  const [tournamentRegistrations, setTournamentRegistrations] = useState<any[]>([]);
  const [unregisteringEventId, setUnregisteringEventId] = useState<number | null>(null);

  // User / Registrant details
  const [liveUser, setLiveUser] = useState<any>(user);
  const [regType, setRegType] = useState<"self" | "family">(() => queryFor === "family" || queryFor === "community" ? "family" : "self");
  const [playerName, setPlayerName] = useState(() => queryFor === "community" ? "" : user?.fullName || "");
  const [email, setEmail] = useState(() => queryFor === "community" ? "" : user?.email || "");
  const [gender, setGender] = useState(() => queryFor === "community" ? "" : normalizeGender((user as any)?.gender) || "");
  const [dateOfBirth, setDateOfBirth] = useState(() => queryFor === "community" ? "" : (user as any)?.dateOfBirth || (user as any)?.dob || "");
  const [explicitAge, setExplicitAge] = useState<number | null>(null);
  const [relation, setRelation] = useState("");
  const [flatNumber, setFlatNumber] = useState(() => queryFor === "community" ? "" : (user as any)?.flatNo || (user as any)?.flatNumber || (user as any)?.unitNumber || "");
  const [familyMemberId, setFamilyMemberId] = useState<number | string | undefined>();
  const [savedFamilyMembers, setSavedFamilyMembers] = useState<FamilyMember[]>([]);
  const [communitySearch, setCommunitySearch] = useState("");
  const [communityResults, setCommunityResults] = useState<UserResponse[]>([]);
  const [communitySearching, setCommunitySearching] = useState(false);
  const [selectedCommunityResident, setSelectedCommunityResident] = useState<UserResponse | null>(null);
  const [communityFamilyMembers, setCommunityFamilyMembers] = useState<FamilyMemberSlim[]>([]);
  const [communityFamilyLoading, setCommunityFamilyLoading] = useState(false);
  const selectedParticipantKey = selectedCommunityResident
    ? `community:${selectedCommunityResident.id}:${familyMemberId ?? "self"}`
    : regType === "family"
      ? `family:${familyMemberId ?? "unselected"}`
      : `self:${user?.userId ?? "current"}`;
  const lastRegistrationParticipantKey = useRef(selectedParticipantKey);
  const registrationsCacheRef = useRef<Map<string, any[]>>(new Map());
  const hasLoadedOwnProfileRef = useRef(false);
  const hasLoadedOwnFamilyRef = useRef(false);

  const userProfileName = liveUser?.fullName || user?.fullName || "";
  const userProfileGender = normalizeGender(liveUser?.gender || (user as any)?.gender) || "";
  const userProfileDob = liveUser?.dateOfBirth || (liveUser as any)?.dob || (user as any)?.dateOfBirth || (user as any)?.dob || "";
  
  const userBlock = liveUser?.block || (liveUser as any)?.tower || (liveUser as any)?.wing || user?.block || (user as any)?.tower || (user as any)?.wing || "";
  const rawUserFlat =
    liveUser?.flatNo ||
    (liveUser as any)?.flat_no ||
    (liveUser as any)?.flatNumber ||
    (liveUser as any)?.flat ||
    (liveUser as any)?.unitNumber ||
    user?.flatNo ||
    (user as any)?.flat_no ||
    (user as any)?.flatNumber ||
    (user as any)?.flat ||
    (user as any)?.unitNumber ||
    "";

  const userProfileFlat = useMemo(() => {
    const b = userBlock?.trim() || "";
    const f = (rawUserFlat?.trim() || flatNumber?.trim()) || "";
    return formatFlatLabel(f, b);
  }, [userBlock, rawUserFlat, flatNumber]);

  const missingProfileFields = useMemo(() => {
    const missing: string[] = [];
    if (!userProfileName?.trim()) missing.push("Full Name");
    if (!userProfileGender?.trim()) missing.push("Gender");
    if (!userProfileDob?.trim()) missing.push("Date of Birth");
    if (!userProfileFlat?.trim()) missing.push("Block & Flat");
    return missing;
  }, [userProfileName, userProfileGender, userProfileDob, userProfileFlat]);

  const familyMembersOnly = useMemo(() => {
    return getFamilyMembersOnly(savedFamilyMembers, user?.fullName);
  }, [savedFamilyMembers, user?.fullName]);

  useEffect(() => {
    if (regType !== "family" || communitySearch.trim().length < 2) return;
    let isActive = true;
    const timer = setTimeout(async () => {
      setCommunitySearching(true);
      try {
        const results = await userService.searchUsersGlobal(communitySearch.trim(), user?.communityId);
        if (isActive) setCommunityResults(results.filter(resident => String(resident.id) !== String(user?.userId)));
      } catch (error) {
        console.warn("Failed to search community residents for sports registration:", error);
        if (isActive) setCommunityResults([]);
      } finally {
        if (isActive) setCommunitySearching(false);
      }
    }, 300);
    return () => { isActive = false; clearTimeout(timer); };
  }, [communitySearch, regType, user?.communityId, user?.userId]);

  // Unified Edit / Add Details Modal State (Self or Family Member)
  // Unified Edit / Add Details Modal State (Self, Coordinator Family, Community Resident, or Community Family Member)
  const [profileModalState, setProfileModalState] = useState<{
    open: boolean;
    mode: "self" | "family_edit" | "family_add" | "community_resident" | "community_family_edit";
    memberId?: number | string;
    residentId?: number | string;
    name: string;
    relation: string;
    gender: string;
    dob: string;
    phone: string;
    flatNo?: string;
    gotram?: string;
    bloodGroup?: string;
  }>({
    open: false,
    mode: "self",
    name: "",
    relation: "Son",
    gender: "Male",
    dob: "",
    phone: "",
    flatNo: "",
    gotram: "",
    bloodGroup: "",
  });

  const [savingProfileModal, setSavingProfileModal] = useState(false);

  const openParticipantUpdateModal = (
    mode?: "self" | "family_edit" | "family_add" | "community_resident" | "community_family_edit",
    targetMemberId?: number | string
  ) => {
    // 1. Explicit family_add (adding a family member for coordinator/self)
    if (mode === "family_add") {
      setProfileModalState({
        open: true,
        mode: "family_add",
        name: "",
        relation: "Son",
        gender: "Male",
        dob: "",
        phone: "",
        flatNo: userProfileFlat,
        gotram: "",
        bloodGroup: "",
      });
      return;
    }

    // 2. Community registration mode: for=community or a resident is selected
    if (queryFor === "community" || selectedCommunityResident) {
      if (!selectedCommunityResident) {
        toast.info("Please search and select a community resident first.");
        return;
      }

      const activeMemberId = targetMemberId || familyMemberId;
      if (mode === "community_family_edit" || activeMemberId) {
        const mem = communityFamilyMembers.find(m => String(m.id) === String(activeMemberId)) || communityFamilyMembers[0];
        if (mem) {
          const rawGen = mem.gender || gender || "";
          const normGen = rawGen ? (rawGen.charAt(0).toUpperCase() + rawGen.slice(1).toLowerCase()) : "Male";
          setProfileModalState({
            open: true,
            mode: "community_family_edit",
            memberId: mem.id,
            residentId: selectedCommunityResident.id,
            name: mem.name || "",
            relation: mem.relation || "Son",
            gender: normGen,
            dob: formatToDateString(mem.dob || ""),
            phone: mem.phone || "",
            flatNo: flatNumber || selectedCommunityResident.flatNo,
            gotram: "",
            bloodGroup: "",
          });
          return;
        }
      }

      // If no family member selected, edit the selected resident
      const rawGen = selectedCommunityResident.gender || gender || "";
      const normGen = rawGen ? (rawGen.charAt(0).toUpperCase() + rawGen.slice(1).toLowerCase()) : "Male";
      setProfileModalState({
        open: true,
        mode: "community_resident",
        residentId: selectedCommunityResident.id,
        name: selectedCommunityResident.fullName || playerName || "",
        relation: "SELF",
        gender: normGen,
        dob: formatToDateString(selectedCommunityResident.dateOfBirth || dateOfBirth || ""),
        phone: selectedCommunityResident.phone || "",
        flatNo: selectedCommunityResident.flatNo || flatNumber || "",
        gotram: "",
        bloodGroup: "",
      });
      return;
    }

    // 3. Coordinator/User's own family member
    if (regType === "family" || mode === "family_edit") {
      const activeMemberId = targetMemberId || familyMemberId;
      const mem = familyMembersOnly.find(m => String(m.id) === String(activeMemberId)) || familyMembersOnly[0];
      if (mem) {
        const rawGen = mem.gender || "";
        const normGen = rawGen ? (rawGen.charAt(0).toUpperCase() + rawGen.slice(1).toLowerCase()) : "Male";
        setProfileModalState({
          open: true,
          mode: "family_edit",
          memberId: mem.id,
          name: mem.name || "",
          relation: mem.relation || (mem as any).relationship || "Son",
          gender: normGen,
          dob: formatToDateString(mem.dob || (mem as any).dateOfBirth || (mem as any).birthDate || ""),
          phone: mem.phone || "",
          flatNo: userProfileFlat,
          gotram: mem.gotram || "",
          bloodGroup: mem.bloodGroup || "",
        });
        return;
      } else {
        openParticipantUpdateModal("family_add");
        return;
      }
    }

    // 4. Default: Self (logged-in coordinator/user)
    const rawGen = gender || userProfileGender || "";
    const normGen = rawGen ? (rawGen.charAt(0).toUpperCase() + rawGen.slice(1).toLowerCase()) : "Male";
    setProfileModalState({
      open: true,
      mode: "self",
      name: playerName || userProfileName || user?.fullName || "",
      relation: "SELF",
      gender: normGen,
      dob: formatToDateString(dateOfBirth || userProfileDob || ""),
      phone: liveUser?.phone || user?.phone || "",
      flatNo: flatNumber || userProfileFlat || "",
      gotram: "",
      bloodGroup: "",
    });
  };

  const openUpdateDetailsModal = openParticipantUpdateModal;

  const handleProfileModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileModalState.name.trim()) {
      toast.error("Please enter full name");
      return;
    }
    if (!profileModalState.gender) {
      toast.error("Please select a gender");
      return;
    }
    if (!profileModalState.dob) {
      toast.error("Please select Date of Birth");
      return;
    }
    if (profileModalState.phone?.trim() && !isValidIndianPhone(profileModalState.phone)) {
      toast.error("Please enter a valid 10-digit Indian mobile number");
      return;
    }

    setSavingProfileModal(true);
    try {
      const computedAge = calculateAge(profileModalState.dob) || 18;

      if (profileModalState.mode === "community_resident") {
        const targetResidentId = Number(profileModalState.residentId || selectedCommunityResident?.id);
        if (!targetResidentId) {
          toast.error("Community resident ID not found");
          return;
        }

        const updatePayload: Partial<UserResponse> = {
          fullName: profileModalState.name.trim(),
          gender: profileModalState.gender,
          dateOfBirth: profileModalState.dob,
          flatNo: profileModalState.flatNo?.trim() || undefined,
          phone: profileModalState.phone?.trim() || undefined,
        };

        await userService.updateUser(targetResidentId, updatePayload);

        // Update selectedCommunityResident in state
        setSelectedCommunityResident(prev => prev ? {
          ...prev,
          fullName: updatePayload.fullName || prev.fullName,
          gender: updatePayload.gender || prev.gender,
          dateOfBirth: updatePayload.dateOfBirth || prev.dateOfBirth,
          flatNo: updatePayload.flatNo || prev.flatNo,
          phone: updatePayload.phone || prev.phone,
        } : prev);

        // Update active participant form fields (WITHOUT touching AuthContext / coordinator profile)
        setPlayerName(updatePayload.fullName || "");
        setGender(updatePayload.gender || "");
        setDateOfBirth(updatePayload.dateOfBirth || "");
        setExplicitAge(calculateAge(updatePayload.dateOfBirth || "") || null);
        if (updatePayload.flatNo) setFlatNumber(updatePayload.flatNo);

        setFormErrors({});
        setEventErrors({});
        toast.success(`Resident "${updatePayload.fullName}" updated successfully!`);
      } else if (profileModalState.mode === "community_family_edit") {
        const targetMemberId = profileModalState.memberId;
        if (!targetMemberId) {
          toast.error("Family member ID not found");
          return;
        }

        const payload = {
          name: profileModalState.name.trim(),
          relation: profileModalState.relation,
          dob: profileModalState.dob,
          gender: profileModalState.gender,
          phone: profileModalState.phone?.trim() || undefined,
          gotram: profileModalState.gotram?.trim() || undefined,
          bloodGroup: profileModalState.bloodGroup?.trim() || undefined,
          age: computedAge,
          status: "ACTIVE",
        };

        await familyService.updateFamilyMemberForUser(targetMemberId, payload);

        // Refresh community resident's family members list
        if (selectedCommunityResident?.id) {
          try {
            const refreshed = await sportsService.getCommunityResidentFamilyMembers(Number(selectedCommunityResident.id));
            setCommunityFamilyMembers(refreshed || []);
          } catch (err) {
            console.warn("Could not reload community family members:", err);
          }
        }

        // Update active participant form fields (WITHOUT touching AuthContext / coordinator profile)
        setPlayerName(payload.name);
        setGender(payload.gender);
        setDateOfBirth(payload.dob);
        setExplicitAge(computedAge || calculateAge(payload.dob) || null);
        setRelation(payload.relation);

        setFormErrors({});
        setEventErrors({});
        toast.success(`Family member "${payload.name}" updated successfully!`);
      } else if (profileModalState.mode === "self") {
        if (user?.userId) {
          try {
            await userService.updateUser(Number(user.userId), {
              gender: profileModalState.gender,
              dateOfBirth: profileModalState.dob,
              fullName: profileModalState.name.trim(),
              flatNo: profileModalState.flatNo?.trim() || undefined,
            });
          } catch (apiErr) {
            console.warn("Could not save to userService.updateUser directly, fallback to context sync:", apiErr);
          }
        }
        updateUser({
          gender: profileModalState.gender,
          dateOfBirth: profileModalState.dob,
          fullName: profileModalState.name.trim(),
          flatNo: profileModalState.flatNo?.trim(),
        });
        familyService.syncUserProfile(
          profileModalState.name.trim(),
          profileModalState.dob,
          profileModalState.gender,
          profileModalState.phone?.trim() || user?.phone,
          user?.email
        );
        setPlayerName(profileModalState.name.trim());
        setGender(profileModalState.gender);
        setDateOfBirth(profileModalState.dob);
        setExplicitAge(calculateAge(profileModalState.dob) || null);
        if (profileModalState.flatNo) setFlatNumber(profileModalState.flatNo.trim());
        setFormErrors({});
        setEventErrors({});
        toast.success("Profile details updated successfully!");
      } else if (profileModalState.mode === "family_edit") {
        const payload = {
          name: profileModalState.name.trim(),
          relation: profileModalState.relation,
          dob: profileModalState.dob,
          gender: profileModalState.gender,
          phone: profileModalState.phone?.trim() || undefined,
          gotram: profileModalState.gotram?.trim() || undefined,
          bloodGroup: profileModalState.bloodGroup?.trim() || undefined,
          age: computedAge,
          status: "ACTIVE",
        };
        await familyService.updateFamilyMember(profileModalState.memberId!, payload);
        const refreshed = await familyService.getFamilyMembers(true);
        setSavedFamilyMembers(refreshed);
        setPlayerName(payload.name);
        setGender(payload.gender);
        setDateOfBirth(payload.dob);
        setExplicitAge(computedAge || calculateAge(payload.dob) || null);
        setRelation(payload.relation);
        setFormErrors({});
        setEventErrors({});
        toast.success(`Family member "${payload.name}" updated successfully!`);
      } else {
        const payload = {
          name: profileModalState.name.trim(),
          relation: profileModalState.relation,
          dob: profileModalState.dob,
          gender: profileModalState.gender,
          phone: profileModalState.phone?.trim() || undefined,
          gotram: profileModalState.gotram?.trim() || undefined,
          bloodGroup: profileModalState.bloodGroup?.trim() || undefined,
          age: computedAge,
          status: "ACTIVE",
        };
        const saved = await familyService.addFamilyMember(payload);
        const refreshed = await familyService.getFamilyMembers(true);
        setSavedFamilyMembers(refreshed);
        setPlayerName(payload.name);
        setFamilyMemberId(saved.id);
        setGender(payload.gender);
        setDateOfBirth(payload.dob);
        setRelation(payload.relation);
        setFormErrors({});
        setEventErrors({});
        toast.success(`Family member "${payload.name}" added successfully!`);
      }

      setProfileModalState(prev => ({ ...prev, open: false }));
    } catch (err: any) {
      toast.error(err?.message || "Failed to update details");
    } finally {
      setSavingProfileModal(false);
    }
  };

  // Validation errors
  const [formErrors, setFormErrors] = useState<{ playerName?: string; gender?: string; dateOfBirth?: string }>({});
  const [eventErrors, setEventErrors] = useState<Record<number, string>>({});
  // Accordion toggle state for sport groups: true means open (expanded by default)
  const [expandedSports, setExpandedSports] = useState<Record<string, boolean>>({});
  // Toggle state for Ineligible Events (hidden by default; users can show/hide globally or per sport)
  const [showAllIneligible, setShowAllIneligible] = useState(false);
  const [expandedIneligibleSports, setExpandedIneligibleSports] = useState<Record<string, boolean>>({});

  // Inline Mobile Dropdown Picker state (full width within parent div)
  const [openInlinePicker, setOpenInlinePicker] = useState<{
    eventId: number;
    type: "role" | "category";
  } | null>(null);

  const toggleInlinePicker = (eventId: number, type: "role" | "category") => {
    setOpenInlinePicker(prev =>
      prev?.eventId === eventId && prev?.type === type ? null : { eventId, type }
    );
  };

  const toggleSportCollapse = (sportName: string) => {
    setExpandedSports(prev => ({
      ...prev,
      [sportName]: prev[sportName] === false ? true : false,
    }));
  };

  const toggleIneligibleCollapse = (sportName: string) => {
    setExpandedIneligibleSports(prev => {
      const currentlyShown = prev[sportName] !== undefined ? prev[sportName] : showAllIneligible;
      return {
        ...prev,
        [sportName]: !currentlyShown,
      };
    });
  };

  const currentAge = useMemo(() => calculateAge(dateOfBirth, explicitAge), [dateOfBirth, explicitAge]);

  const ensureOwnProfileLoaded = useCallback((force = false) => {
    const hasCoreFields = Boolean(
      (user as any)?.gender &&
      ((user as any)?.dateOfBirth || (user as any)?.dob) &&
      ((user as any)?.flatNo || (user as any)?.flatNumber || (user as any)?.unitNumber)
    );
    if (!force && (hasLoadedOwnProfileRef.current || hasCoreFields)) {
      hasLoadedOwnProfileRef.current = true;
      return;
    }
    hasLoadedOwnProfileRef.current = true;
    userService.getMe().then((me) => {
      setLiveUser(me);
      const userGenderVal = me.gender || "";
      const userDobVal = me.dateOfBirth || (me as any).dob || "";
      const userFlatVal = me.flatNo || (me as any).flatNumber || (me as any).unitNumber || "";
      const userNameVal = me.fullName || "";

      if (me.gender || me.dateOfBirth || userFlatVal) {
        updateUser({
          gender: me.gender,
          dateOfBirth: me.dateOfBirth || (me as any).dob,
        });
      }

      if (regType === "self" && queryFor !== "community" && !selectedCommunityResident) {
        if (userNameVal) setPlayerName(userNameVal);
        if (userGenderVal) setGender(userGenderVal);
        if (userDobVal) setDateOfBirth(userDobVal);
        if (userFlatVal) setFlatNumber(userFlatVal);
        if (me.email) setEmail(me.email);
      }
    }).catch((err) => {
      console.warn("Could not fetch latest user profile:", err);
    });
  }, [updateUser, regType, queryFor, selectedCommunityResident, user]);

  const ensureOwnFamilyLoaded = useCallback((forceRefresh = false) => {
    if (!forceRefresh && hasLoadedOwnFamilyRef.current) return;
    hasLoadedOwnFamilyRef.current = true;
    familyService.getFamilyMembers(forceRefresh).then(setSavedFamilyMembers).catch(() => {});
  }, []);

  // Load caller profile & family members only when actually needed (skip redundant calls in ?for=community mode)
  useEffect(() => {
    if (queryFor !== "community") {
      ensureOwnProfileLoaded();
      ensureOwnFamilyLoaded();
    }

    const handleFamilyUpdated = (e: any) => {
      if (Array.isArray(e.detail)) {
        hasLoadedOwnFamilyRef.current = true;
        setSavedFamilyMembers(e.detail);
      } else {
        ensureOwnFamilyLoaded(true);
      }
    };
    window.addEventListener("mana_family_updated", handleFamilyUpdated);
    return () => window.removeEventListener("mana_family_updated", handleFamilyUpdated);
  }, [queryFor, ensureOwnProfileLoaded, ensureOwnFamilyLoaded]);

  // Keep active family member form data in sync if savedFamilyMembers or communityFamilyMembers change
  useEffect(() => {
    if (selectedCommunityResident && familyMemberId && communityFamilyMembers.length > 0) {
      const activeMember = communityFamilyMembers.find(m => String(m.id) === String(familyMemberId));
      if (activeMember) {
        let activeDob = formatToDateString(activeMember.dob || "");
        const rawAge = activeMember.age ?? (activeMember as any).approxAge ?? null;
        const memberAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
        if (!activeDob && memberAgeNum) {
          activeDob = synthesizeDobFromAge(memberAgeNum);
        }
        if (memberAgeNum !== null && explicitAge !== memberAgeNum) {
          setExplicitAge(memberAgeNum);
        }
        if (activeDob && (!dateOfBirth || dateOfBirth !== activeDob)) {
          setDateOfBirth(activeDob);
        }
        if (activeMember.gender && (!gender || gender !== activeMember.gender.toUpperCase())) {
          setGender(activeMember.gender.toUpperCase());
        }
      }
    } else if (regType === "family" && familyMemberId && savedFamilyMembers.length > 0) {
      const activeMember = savedFamilyMembers.find(m => String(m.id) === String(familyMemberId));
      if (activeMember) {
        let activeDob = formatToDateString(activeMember.dob || (activeMember as any).dateOfBirth || (activeMember as any).birthDate || "");
        const rawAge = activeMember.age ?? (activeMember as any).approxAge ?? null;
        const memberAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
        if (!activeDob && memberAgeNum) {
          activeDob = synthesizeDobFromAge(memberAgeNum);
        }
        if (memberAgeNum !== null && explicitAge !== memberAgeNum) {
          setExplicitAge(memberAgeNum);
        }
        if (activeDob && (!dateOfBirth || dateOfBirth !== activeDob)) {
          setDateOfBirth(activeDob);
          if (!gender && activeMember.gender) {
            setGender(activeMember.gender);
          }
        }
      }
    }
  }, [savedFamilyMembers, communityFamilyMembers, selectedCommunityResident, regType, familyMemberId, dateOfBirth, gender, explicitAge]);

  useEffect(() => {
    if (queryFor === "family") {
      const targetMember = queryMemberId
        ? familyMembersOnly.find(m => String(m.id) === String(queryMemberId))
        : familyMembersOnly[0];
      setRegType("family");
      if (targetMember) {
        setPlayerName(targetMember.name);
        setEmail(targetMember.email || "");
        setGender(normalizeGender(inferGender(targetMember, userProfileGender)) || normalizeGender(targetMember.gender) || "");
        setDateOfBirth(formatToDateString(targetMember.dob || (targetMember as any).dateOfBirth || (targetMember as any).birthDate || ""));
        setRelation(targetMember.relation || (targetMember as any).relationship || "");
        setFamilyMemberId(targetMember.id);
      } else {
        setPlayerName("");
        setEmail("");
        setGender("");
        setDateOfBirth("");
        setRelation("");
        setFamilyMemberId(undefined);
      }
    } else if (queryFor === "self") {
      setRegType("self");
      setPlayerName(userProfileName);
      setEmail(liveUser?.email || user?.email || "");
      setGender(normalizeGender(userProfileGender) || "");
      setDateOfBirth(userProfileDob);
      setRelation("");
      setFamilyMemberId(undefined);
    }
  }, [queryFor, queryMemberId, familyMembersOnly, userProfileName, userProfileGender, userProfileDob, liveUser?.email, user?.email]);

  // Load tournament, metadata, and participant registrations directly without redundant fan-outs
  useEffect(() => {
    const fetchTournamentData = async () => {
      setLoading(true);
      try {
        const numericTournamentId = Number(tournamentId);
        const initialUserId = queryFor === "community" ? undefined : (user?.userId || (user as any)?.id);
        const shouldPrefetchInitialRegs = Boolean(tournamentId) && queryFor !== "community";

        const [cats, metaList, directTourney, initialRegs] = await Promise.all([
          sportsService.getCategories().catch(() => [] as PlayerCategory[]),
          sportsService.getSportsMeta().catch(() => [] as any[]),
          tournamentId ? sportsService.getTournamentById(numericTournamentId).catch(() => null) : Promise.resolve(null),
          shouldPrefetchInitialRegs && initialUserId != null
            ? sportsService.getAllTournamentRegistrations(numericTournamentId, undefined, {
                participantUserId: initialUserId,
                summary: true,
              }).catch(() => [] as any[])
            : Promise.resolve([] as any[]),
        ]);
        setCategories(cats);

        const seededRegs = mergeSportsRegistrations(initialRegs || []);
        if (shouldPrefetchInitialRegs && initialUserId != null) {
          registrationsCacheRef.current.set(`user:${initialUserId}`, seededRegs);
        }
        setTournamentRegistrations(seededRegs);

        let targetTourney: DashboardTournamentCard | undefined;

        if (!directTourney) {
          const openTourneys = await sportsDashboardService.getOpenTournaments().catch(() => [] as DashboardTournamentCard[]);
          targetTourney = openTourneys.find(t => String(t.id) === String(tournamentId));
        } else {
          const rawTourney = directTourney;
          const childEvents = (rawTourney as any).childEvents || (rawTourney as any).events || (rawTourney as any).sportsEvents;
          targetTourney = {
            id: rawTourney.id,
            name: rawTourney.name,
            bannerImage: (rawTourney as any).bannerImage || null,
            eventDateStart: rawTourney.eventDateStart || null,
            eventDateEnd: rawTourney.eventDateEnd || null,
            registrationStatus: rawTourney.registrationStatus || (rawTourney as any).status || "REGISTRATION_OPEN",
            communityId: (rawTourney as any).communityId || null,
            communityName: (rawTourney as any).community?.name || (rawTourney as any).communityName || null,
            events: childEvents && childEvents.length > 0
              ? childEvents
                  .filter((ce: any) => String(ce.registrationStatus || ce.status || "").toUpperCase().trim() !== "DRAFT")
                  .map((ce: any) => ({
                    id: ce.id,
                    uuid: ce.uuid || null,
                    name: ce.name,
                    eventDateStart: ce.eventDateStart || null,
                    eventDateEnd: ce.eventDateEnd || null,
                    sportName: ce.sportName || ce.sport?.name || (rawTourney as any).sportName || (rawTourney as any).sport?.name || rawTourney.name || null,
                    categoryName: ce.categoryName || ce.category?.name || ce.playerCategory?.name || null,
                    venueName: ce.venueName || ce.venue?.name || null,
                    maxParticipants: ce.maxParticipants || null,
                    registrationStatus: ce.registrationStatus || ce.status || null,
                    auctionStatus: ce.auctionStatus || null,
                    teamSport: Boolean(ce.teamSport),
                    format: ce.format || ce.formats || (rawTourney as any).format || (rawTourney as any).formats || null,
                    formats: ce.formats || ce.format || (rawTourney as any).formats || (rawTourney as any).format || null,
                    myRegistrationId: ce.myRegistrationId || null,
                    myRegistrationStatus: ce.myRegistrationStatus || null,
                    minAge: ce.minAge != null && !isNaN(Number(ce.minAge)) ? Number(ce.minAge) : null,
                    maxAge: ce.maxAge != null && !isNaN(Number(ce.maxAge)) ? Number(ce.maxAge) : null,
                    gender: ce.gender || (ce as any).genderCategory || null,
                    allowedGenders: ce.allowedGenders || null,
                    categories: Array.isArray(ce.categories)
                      ? ce.categories
                      : (ce.playerCategories || ce.eventCategories || ce.eligibleCategories || null),
                    categoryIds: ce.categoryIds || ce.playerCategoryIds || ce.allowedCategoryIds || (ce.categoryId != null ? [ce.categoryId] : null),
                  }))
              : [{
                    id: rawTourney.id,
                    uuid: (rawTourney as any).uuid || null,
                    name: rawTourney.name,
                    eventDateStart: rawTourney.eventDateStart || null,
                    eventDateEnd: rawTourney.eventDateEnd || null,
                    sportName: (rawTourney as any).sportName || (rawTourney as any).sport?.name || rawTourney.name || null,
                    categoryName: (rawTourney as any).categoryName || (rawTourney as any).category?.name || (rawTourney as any).playerCategory?.name || null,
                    venueName: (rawTourney as any).venueName || (rawTourney as any).venue?.name || null,
                    maxParticipants: rawTourney.maxParticipants || null,
                    registrationStatus: rawTourney.registrationStatus || (rawTourney as any).status || null,
                    auctionStatus: (rawTourney as any).auctionStatus || null,
                    teamSport: Boolean((rawTourney as any).teamSport),
                    format: (rawTourney as any).format || (rawTourney as any).formats || null,
                    formats: (rawTourney as any).formats || (rawTourney as any).format || null,
                    myRegistrationId: null,
                    myRegistrationStatus: null,
                    minAge: (rawTourney as any).minAge != null && !isNaN(Number((rawTourney as any).minAge)) ? Number((rawTourney as any).minAge) : null,
                    maxAge: (rawTourney as any).maxAge != null && !isNaN(Number((rawTourney as any).maxAge)) ? Number((rawTourney as any).maxAge) : null,
                    gender: (rawTourney as any).gender || (rawTourney as any).genderCategory || null,
                    allowedGenders: (rawTourney as any).allowedGenders || null,
                    categories: Array.isArray((rawTourney as any).categories)
                      ? (rawTourney as any).categories
                      : ((rawTourney as any).playerCategories || (rawTourney as any).eventCategories || (rawTourney as any).eligibleCategories || null),
                    categoryIds: (rawTourney as any).categoryIds || (rawTourney as any).playerCategoryIds || (rawTourney as any).allowedCategoryIds || ((rawTourney as any).categoryId != null ? [(rawTourney as any).categoryId] : null),
                  }],
          };
        }

        if (targetTourney) {
          // Only hydrate from registration-details when the tournament payload omitted categories completely
          const hydratedEvents = await Promise.all(targetTourney.events.map(async (event: any) => {
            const hasCategoryPayload =
              Array.isArray(event.categories) ||
              Array.isArray(event.playerCategories) ||
              Array.isArray(event.eventCategories) ||
              (Array.isArray(event.categoryIds) && event.categoryIds.length > 0) ||
              (Array.isArray(event.playerCategoryIds) && event.playerCategoryIds.length > 0) ||
              event.categoryId != null || Boolean(event.category?.id || event.playerCategory?.id);
            if (hasCategoryPayload || !(event.uuid || event.id)) return event;
            try {
              const details = await sportsService.getRegistrationDetails(event.uuid || event.id);
              const detailedEvent = (details?.event || {}) as any;
              return {
                ...event,
                ...detailedEvent,
                id: event.id ?? detailedEvent.id,
                uuid: event.uuid ?? detailedEvent.uuid,
                name: event.name || detailedEvent.name,
                sportName: event.sportName || detailedEvent.sportName || detailedEvent.sport?.name,
                categoryName: event.categoryName || detailedEvent.categoryName || detailedEvent.category?.name,
                categories: event.categories || event.playerCategories || detailedEvent.categories || detailedEvent.playerCategories || details?.categories || null,
                categoryIds: event.categoryIds || event.playerCategoryIds || detailedEvent.categoryIds || detailedEvent.playerCategoryIds || (detailedEvent.categoryId != null ? [detailedEvent.categoryId] : null),
                minAge: event.minAge ?? detailedEvent.minAge ?? detailedEvent.category?.minAge,
                maxAge: event.maxAge ?? detailedEvent.maxAge ?? detailedEvent.category?.maxAge,
                gender: event.gender || event.genderCategory || detailedEvent.gender || detailedEvent.genderCategory || detailedEvent.category?.gender,
                allowedGenders: event.allowedGenders || detailedEvent.allowedGenders,
              };
            } catch {
              return event;
            }
          }));
          const hydratedTourney = { ...targetTourney, events: hydratedEvents };
          targetTourney = hydratedTourney;

          let combinedRegs = seededRegs;
          if (shouldPrefetchInitialRegs && initialUserId == null) {
            const eventIds = Array.from(new Set(hydratedTourney.events.map(event => Number(event.id)).filter(id => Number.isFinite(id) && id > 0)));
            const [fallbackMyRegs, fallbackEventRegs] = await Promise.all([
              sportsDashboardService.getMyRegistrations().catch(() => [] as DashboardMyRegistration[]),
              getRegistrationsForEvents(numericTournamentId, eventIds.length > 0 ? eventIds : [numericTournamentId]),
            ]);
            combinedRegs = mergeSportsRegistrations(fallbackMyRegs || [], fallbackEventRegs || []);
            setTournamentRegistrations(combinedRegs);
          }
          setTournament(hydratedTourney);
          const initialAge = calculateAge(dateOfBirth);

          const initialSelections: SportEventSelection[] = hydratedTourney.events.map(ev => {
            const resolvedSportName = ev.sportName || (hydratedTourney as any).sportName || (hydratedTourney as any).sport?.name || hydratedTourney.name || "Sports";
            const sportKey = detectSport(`${resolvedSportName} ${hydratedTourney.name} ${ev.name}`);
            const cfg = SPORT_CONFIGS[sportKey] || SPORT_CONFIGS.generic;

            const matchedRegs = combinedRegs.filter(r => {
              const rEvId = registrationEventId(r);
              if (rEvId !== ev.id) return false;
              if (!isActiveSportsRegistration(r)) return false;

              if (queryFor === "community" || selectedCommunityResident) {
                if (regType === "family" && familyMemberId) {
                  const mFamId = registrationFamilyMemberId(r);
                  if (mFamId && String(mFamId) === String(familyMemberId)) return true;
                  const regName = registrationPlayerName(r);
                  if (playerName && regName && regName.toLowerCase() === playerName.trim().toLowerCase() && !mFamId) return true;
                  return false;
                } else {
                  const resUserId = Number(selectedCommunityResident?.id);
                  const regUserId = Number(r.user?.id ?? r.participantUserId ?? r.registeredForUserId ?? r.residentId ?? r.userId);
                  const mFamId = registrationFamilyMemberId(r);
                  const regName = registrationPlayerName(r);
                  if (resUserId && regUserId && resUserId === regUserId && !mFamId) return true;
                  if (selectedCommunityResident?.fullName && regName && regName.toLowerCase() === selectedCommunityResident.fullName.trim().toLowerCase() && !mFamId) return true;
                  if (playerName && regName && regName.toLowerCase() === playerName.trim().toLowerCase() && !mFamId) return true;
                  return false;
                }
              }

              if (regType === "family" && familyMemberId) {
                return isRegistrationForMemberHelper({
                  ...r,
                  playerName: registrationPlayerName(r),
                  familyMemberId: registrationFamilyMemberId(r),
                  relation: r.relation || r.relationship,
                }, familyMemberId, familyMembersOnly, userProfileName || user?.fullName, user?.userId);
              }

              return isRegistrationForMemberHelper({
                ...r,
                playerName: registrationPlayerName(r),
                familyMemberId: registrationFamilyMemberId(r),
                relation: r.relation || r.relationship,
              }, "self", familyMembersOnly, userProfileName || user?.fullName, user?.userId);
            });

            const matchedReg = matchedRegs[0];
            const isCurrentUserTarget = regType === "self" && queryFor !== "community" && !selectedCommunityResident;
            const isAlreadyRegistered = Boolean(
              matchedReg ||
              (isCurrentUserTarget && ev.myRegistrationId && isActiveSportsRegistration({ status: ev.myRegistrationStatus }))
            );
            const resolvedRegId = matchedReg?.id ? Number(matchedReg.id) : (ev.myRegistrationId ? Number(ev.myRegistrationId) : undefined);

            // Find single related category from service categories for this specific event
            const evAny = ev as any;
            const toNum = (v: any) => (v != null && v !== "" && !isNaN(Number(v)) ? Number(v) : null);
            const evMinAge = toNum(evAny.minAge ?? evAny.category?.minAge ?? evAny.playerCategory?.minAge);
            const evMaxAge = toNum(evAny.maxAge ?? evAny.category?.maxAge ?? evAny.playerCategory?.maxAge);
            const evGender = evAny.gender || evAny.genderCategory || evAny.category?.gender || evAny.playerCategory?.gender || null;
            const evAllowedGenders = evAny.allowedGenders || null;
            const eventCategoryPool = getCategoriesForSelection(cats, {
              eventId: ev.id,
              name: ev.name,
              sportName: resolvedSportName,
              categoryName: ev.categoryName || evAny.category?.name || evAny.playerCategory?.name || undefined,
              categories: evAny.categories || evAny.playerCategories || evAny.eventCategories || evAny.eligibleCategories || null,
              categoryIds: evAny.categoryIds || evAny.playerCategoryIds || evAny.allowedCategoryIds || (evAny.categoryId != null ? [evAny.categoryId] : null),
              minAge: evMinAge,
              maxAge: evMaxAge,
              gender: evGender,
              allowedGenders: evAllowedGenders,
              selected: false,
              matchType: "SINGLES",
              role: "",
            });
            const matchedCategory = findBestEligibleCategory(eventCategoryPool, resolvedSportName || ev.name, initialAge, gender, ev.name, ev.categoryName || undefined);
            const isEligible = evaluateEventEligibility(
              { name: ev.name, sportName: resolvedSportName, categoryName: ev.categoryName || evAny.category?.name || evAny.playerCategory?.name, minAge: evMinAge, maxAge: evMaxAge, gender: evGender, allowedGenders: evAllowedGenders, categories: evAny.categories || evAny.playerCategories || evAny.eventCategories || evAny.eligibleCategories, categoryIds: evAny.categoryIds || evAny.playerCategoryIds || evAny.allowedCategoryIds, categoryId: evAny.categoryId },
              eventCategoryPool, initialAge, gender
            ).eligible;

            // Detect available participation formats (e.g. Singles, Doubles, Mixed Doubles)
            const availableFormats = getAvailableEventFormats(ev, resolvedSportName, ev.name, hydratedTourney.name, metaList);
            const defaultFormat = availableFormats[0] || "SINGLES";
            const eventRoles = getEventRoles({ ...ev, availableFormats, matchType: defaultFormat }, gender);
            const defaultRole = eventRoles[0] || cfg.categories[0]?.roles[0] || "Player";

            return {
              eventId: ev.id,
              uuid: ev.uuid ?? undefined,
              name: ev.name,
              sportName: resolvedSportName,
              categoryName: ev.categoryName || evAny.category?.name || evAny.playerCategory?.name || undefined,
              venueName: ev.venueName || undefined,
              eventDateStart: ev.eventDateStart || undefined,
              eventDateEnd: ev.eventDateEnd || undefined,
              isRegistered: isAlreadyRegistered,
              registrationId: resolvedRegId,
              selected: !isAlreadyRegistered && isEligible, // Pre-select only eligible un-registered events
              matchType: defaultFormat,
              matchTypes: availableFormats.length > 0 ? [defaultFormat] : ["SINGLES"],
              availableFormats: availableFormats,
              role: defaultRole,
              categoryId: matchedCategory?.id,
              categoryIds: evAny.categoryIds || evAny.playerCategoryIds || evAny.allowedCategoryIds || (evAny.categoryId != null ? [evAny.categoryId] : null),
              minAge: evMinAge,
              maxAge: evMaxAge,
              gender: evGender,
              allowedGenders: evAllowedGenders,
              categories: evAny.categories || evAny.playerCategories || evAny.eventCategories || evAny.eligibleCategories || null,
              allowHigherAgeCategory: (ev as any).allowHigherAgeCategory ?? true,
              captainNominationOpen: Boolean((ev as any).captainNominationOpen ?? (ev as any).rawEvent?.captainNominationOpen),
            };
          });
          setEventSelections(initialSelections);

        } else {
          toast.error("Tournament not found or no longer open for registration");
        }
      } catch (err: any) {
        toast.error("Failed to load tournament events: " + (err?.message || ""));
      } finally {
        setLoading(false);
      }
    };

    if (tournamentId) {
      fetchTournamentData();
    }
  }, [tournamentId]);

  // Fetch active registrations once per user/resident using batched summary query + in-memory cache.
  useEffect(() => {
    if (!tournamentId || !tournament) return;
    if (queryFor === "community" && !selectedCommunityResident) {
      lastRegistrationParticipantKey.current = selectedParticipantKey;
      setTournamentRegistrations([]);
      return;
    }

    const targetUserId = selectedCommunityResident
      ? Number(selectedCommunityResident.id)
      : (user?.userId || (user as any)?.id);
    const cacheKey = targetUserId != null ? `user:${targetUserId}` : selectedParticipantKey;

    if (lastRegistrationParticipantKey.current === cacheKey && registrationsCacheRef.current.has(cacheKey)) {
      return;
    }
    lastRegistrationParticipantKey.current = cacheKey;

    if (registrationsCacheRef.current.has(cacheKey)) {
      setTournamentRegistrations(registrationsCacheRef.current.get(cacheKey) || []);
      return;
    }

    let isActive = true;
    const refreshParticipantRegistrations = async () => {
      const eventIds = tournament?.events
        ? Array.from(new Set(tournament.events.map(e => Number(e.id)).filter(id => Number.isFinite(id) && id > 0)))
        : [Number(tournamentId)];
      const batchedRegs = await getRegistrationsForEvents(Number(tournamentId), eventIds, targetUserId);
      registrationsCacheRef.current.set(cacheKey, batchedRegs);
      if (isActive) {
        setTournamentRegistrations(batchedRegs);
      }
    };

    void refreshParticipantRegistrations();
    return () => { isActive = false; };
  }, [tournamentId, selectedParticipantKey, tournament, queryFor, selectedCommunityResident, user?.userId]);

  // Auto-adjust categories when age or gender changes to ensure participant is assigned to an eligible category
  useEffect(() => {
    if (categories.length === 0 || eventSelections.length === 0) return;
    const age = calculateAge(dateOfBirth, explicitAge);

    setEventSelections(prev => prev.map(ev => {
      let catId = ev.categoryId;
      const pool = getCategoriesForSelection(categories, ev);
      const currentCat = pool.find(c => Number(c.id) === Number(ev.categoryId));
      const currentInPool = Boolean(currentCat && pool.some(c => c.id === currentCat.id));
      const currentOk = currentInPool && checkCategoryEligibility(currentCat, age, gender).eligible;

      // Keep the user's bracket only if it belongs to this event's pool and fits; otherwise pick the best one
      const evaluation = evaluateEventEligibility(ev, categories, age, gender);
      if (!currentOk && evaluation.category && evaluation.category.id !== ev.categoryId) {
        catId = evaluation.category.id;
      }
      const isEligible = evaluation.eligible;

      // If ineligible or already registered, uncheck it
      const shouldBeSelected = ev.isRegistered ? false : (isEligible ? ev.selected : false);

      return {
        ...ev,
        categoryId: catId,
        selected: shouldBeSelected,
      };
    }));

    // Clear event errors when user updates participant demographic details
    setEventErrors({});
  }, [dateOfBirth, explicitAge, gender, categories]);

  const findAllRegistrationsForParticipant = useCallback((eventId: number) => {
    return tournamentRegistrations.filter(r => {
      const regEvId = registrationEventId(r);
      if (regEvId !== eventId) return false;
      if (!isActiveSportsRegistration(r)) return false;

      if (queryFor === "community" || selectedCommunityResident) {
        if (regType === "family" && familyMemberId) {
          const matchFamId = registrationFamilyMemberId(r);
          if (matchFamId && String(matchFamId) === String(familyMemberId)) return true;
          const regName = registrationPlayerName(r);
          if (playerName && regName && regName.toLowerCase() === playerName.trim().toLowerCase() && !matchFamId) return true;
          return false;
        } else {
          const resUserId = Number(selectedCommunityResident?.id);
          const regUserId = Number(r.user?.id ?? r.participantUserId ?? r.registeredForUserId ?? r.residentId ?? r.userId);
          const mFamId = registrationFamilyMemberId(r);
          const regName = registrationPlayerName(r);
          if (resUserId && regUserId && resUserId === regUserId && !mFamId) return true;
          if (selectedCommunityResident?.fullName && regName && regName.toLowerCase() === selectedCommunityResident.fullName.trim().toLowerCase() && !mFamId) return true;
          if (playerName && regName && regName.toLowerCase() === playerName.trim().toLowerCase() && !mFamId) return true;
          return false;
        }
      }

      if (regType === "family" && familyMemberId) {
        return isRegistrationForMemberHelper({
          ...r,
          playerName: registrationPlayerName(r),
          familyMemberId: registrationFamilyMemberId(r),
          relation: r.relation || r.relationship,
        }, familyMemberId, familyMembersOnly, userProfileName || user?.fullName, user?.userId);
      }

      return isRegistrationForMemberHelper({
        ...r,
        playerName: registrationPlayerName(r),
        familyMemberId: registrationFamilyMemberId(r),
        relation: r.relation || r.relationship,
      }, "self", familyMembersOnly, userProfileName || user?.fullName, user?.userId);
    });
  }, [tournamentRegistrations, queryFor, selectedCommunityResident, regType, familyMemberId, playerName, familyMembersOnly, userProfileName, user?.fullName, user?.userId]);

  // Synchronize eventSelections whenever active participant or registrations change
  useEffect(() => {
    if (eventSelections.length === 0) return;

    setEventSelections(prev => prev.map(ev => {
      const activeRegs = findAllRegistrationsForParticipant(ev.eventId);
      const isAlreadyRegistered = activeRegs.length > 0;
      const regId = activeRegs[0] ? Number(activeRegs[0].id) : undefined;

      if (ev.isRegistered !== isAlreadyRegistered || (regId && ev.registrationId !== regId)) {
        return {
          ...ev,
          isRegistered: isAlreadyRegistered,
          registrationId: regId,
          selected: isAlreadyRegistered ? false : ev.selected,
        };
      }
      return ev;
    }));
  }, [findAllRegistrationsForParticipant]);

  // Handle registrant type switch
  const handleRegTypeChange = (type: "self" | "family") => {
    ensureOwnProfileLoaded();
    ensureOwnFamilyLoaded();
    setSelectedCommunityResident(null);
    setCommunityFamilyMembers([]);
    setCommunitySearch("");
    setCommunityResults([]);
    setRegType(type);
    setFormErrors({});
    setEventErrors({});
    if (type === "self") {
      setPlayerName(userProfileName);
      setEmail(liveUser?.email || user?.email || "");
      setGender(normalizeGender(userProfileGender) || "");
      setDateOfBirth(userProfileDob);
      setFlatNumber(userProfileFlat);
      setRelation("");
      setFamilyMemberId(undefined);
    } else {
      setFlatNumber(userProfileFlat);
      if (familyMembersOnly.length > 0) {
        const first = familyMembersOnly[0];
        let firstDob = formatToDateString(first.dob || (first as any).dateOfBirth || (first as any).birthDate || "");
        const rawAge = first.age ?? (first as any).approxAge ?? null;
        const memberAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
        if (!firstDob && memberAgeNum) {
          firstDob = synthesizeDobFromAge(memberAgeNum);
        }
        setExplicitAge(memberAgeNum);
        setPlayerName(first.name);
        setEmail(first.email || "");
        setGender(normalizeGender(first.gender) || normalizeGender(inferGender(first, userProfileGender)) || "");
        setDateOfBirth(firstDob);
        setRelation(first.relation || (first as any).relationship || "");
        setFamilyMemberId(first.id);
      } else {
        setExplicitAge(null);
        setPlayerName("");
        setEmail("");
        setGender("");
        setDateOfBirth("");
        setRelation("");
        setFamilyMemberId(undefined);
      }
    }
  };

  const handleFamilyMemberSelect = (memberId: string | number) => {
    const member = familyMembersOnly.find(m => String(m.id) === String(memberId));
    if (member) {
      setSelectedCommunityResident(null);
      setCommunityFamilyMembers([]);
      let memberDob = formatToDateString(member.dob || (member as any).dateOfBirth || (member as any).birthDate || "");
      const rawAge = member.age ?? (member as any).approxAge ?? null;
      const memberAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
      if (!memberDob && memberAgeNum) {
        memberDob = synthesizeDobFromAge(memberAgeNum);
      }
      const memberGender = normalizeGender(member.gender) || normalizeGender(inferGender(member, userProfileGender)) || "";
      const memberAge = calculateAge(memberDob, memberAgeNum);

      setExplicitAge(memberAgeNum);
      setPlayerName(member.name);
      setEmail(member.email || "");
      setGender(memberGender);
      setDateOfBirth(memberDob);
      setRelation(member.relation || (member as any).relationship || "");
      setFlatNumber(userProfileFlat);
      setFamilyMemberId(member.id);
      setFormErrors({});
      setEventErrors({});

      setEventSelections(prev => prev.map(ev => {
        const best = findBestEligibleCategory(getCategoriesForSelection(categories, ev), ev.sportName || ev.name, memberAge, memberGender, ev.name, ev.categoryName);
        const isElig = evaluateEventEligibility(ev, categories, memberAge, memberGender).eligible;
        return {
          ...ev,
          categoryId: best ? best.id : ev.categoryId,
          selected: isElig && !ev.isRegistered,
        };
      }));
    }
  };

  const handleCommunityResidentSelect = async (resident: UserResponse) => {
    const residentDetails = resident as UserResponse & { wing?: string; flatNumber?: string; flat?: string; age?: number };
    const block = resident.block || resident.tower || residentDetails.wing || "";
    const flat = resident.flatNo || residentDetails.flatNumber || residentDetails.flat || "";
    const residentFlat = formatFlatLabel(flat, block);
    let dob = resident.dateOfBirth || (resident as any).dob || "";
    const rawAge = residentDetails.age ?? (resident as any).approxAge ?? null;
    const residentAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
    if (!dob && residentAgeNum) {
      dob = synthesizeDobFromAge(residentAgeNum);
    }
    const residentAge = calculateAge(dob, residentAgeNum);
    const residentGender = resident.gender?.toUpperCase() || "";

    setExplicitAge(residentAgeNum);
    setSelectedCommunityResident(resident);
    setCommunitySearch("");
    setCommunityResults([]);
    setCommunityFamilyMembers([]);
    setPlayerName(resident.fullName || "");
    setEmail(resident.email || "");
    setGender(residentGender);
    setDateOfBirth(dob);
    setRelation("SELF");
    setFlatNumber(residentFlat);
    setFamilyMemberId(undefined);
    setFormErrors({});
    setEventErrors({});

    setEventSelections(prev => prev.map(ev => {
      const best = findBestEligibleCategory(getCategoriesForSelection(categories, ev), ev.sportName || ev.name, residentAge, residentGender, ev.name, ev.categoryName);
      const isElig = evaluateEventEligibility(ev, categories, residentAge, residentGender).eligible;
      return {
        ...ev,
        categoryId: best ? best.id : ev.categoryId,
        selected: isElig && !ev.isRegistered,
      };
    }));

    setCommunityFamilyLoading(true);
    try {
      const members = await sportsService.getCommunityResidentFamilyMembers(Number(resident.id));
      setCommunityFamilyMembers(members || []);
    } catch (error) {
      console.warn("Failed to load this resident's family members:", error);
      setCommunityFamilyMembers([]);
    } finally {
      setCommunityFamilyLoading(false);
    }
  };

  const handleCommunityFamilyMemberSelect = (member: FamilyMemberSlim) => {
    let memberDob = member.dob || (member as any).dateOfBirth || (member as any).birthDate || "";
    const rawAge = member.age ?? (member as any).approxAge ?? null;
    const memberAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
    if (!memberDob && memberAgeNum) {
      memberDob = synthesizeDobFromAge(memberAgeNum);
    }
    const memberGender = normalizeGender(member.gender) || normalizeGender(inferGender(member, selectedCommunityResident?.gender)) || "";
    const memberAge = calculateAge(memberDob, memberAgeNum);

    setExplicitAge(memberAgeNum);
    setPlayerName(member.name);
    setEmail(member.email || selectedCommunityResident?.email || "");
    setGender(memberGender);
    setDateOfBirth(memberDob);
    setRelation(member.relation || "Family Member");
    setFamilyMemberId(member.id);
    setFormErrors({});
    setEventErrors({});

    setEventSelections(prev => prev.map(ev => {
      const best = findBestEligibleCategory(getCategoriesForSelection(categories, ev), ev.sportName || ev.name, memberAge, memberGender, ev.name, ev.categoryName);
      const isElig = evaluateEventEligibility(ev, categories, memberAge, memberGender).eligible;
      return {
        ...ev,
        categoryId: best ? best.id : ev.categoryId,
        selected: isElig && !ev.isRegistered,
      };
    }));
  };

  const toggleEventSelection = (eventId: number) => {
    setEventSelections(prev => prev.map(ev => {
      if (ev.eventId === eventId) {
        if (ev.isRegistered) return ev;
        const eventCats = getCategoriesForSelection(categories, ev);
        const selectedCat = eventCats.find(c => Number(c.id) === Number(ev.categoryId)) || eventCats[0];
        const isEligible = checkCategoryEligibility(selectedCat, currentAge, gender).eligible;
        if (!isEligible) {
          return { ...ev, selected: false };
        }
        return { ...ev, selected: !ev.selected };
      }
      return ev;
    }));
    // Clear error on toggle
    setEventErrors(prev => {
      const copy = { ...prev };
      delete copy[eventId];
      return copy;
    });
  };

  const updateEventField = (eventId: number, field: "role" | "matchType" | "categoryId", value: any) => {
    setEventSelections(prev => prev.map(ev => {
      if (ev.eventId === eventId) {
        const updated = { ...ev, [field]: value };
        if (field === "categoryId") {
          const selectedCat = getCategoriesForSelection(categories, ev).find(c => Number(c.id) === Number(value));
          const isEligible = Boolean(selectedCat && checkCategoryEligibility(selectedCat, currentAge, gender).eligible);
          if (!isEligible) {
            updated.selected = false;
          }
        }
        return updated;
      }
      return ev;
    }));
    // Clear error on field update
    setEventErrors(prev => {
      const copy = { ...prev };
      delete copy[eventId];
      return copy;
    });
  };

  const toggleEventFormat = (eventId: number, formatToToggle: string) => {
    const activeRegs = findAllRegistrationsForParticipant(eventId);
    const isFmtReg = activeRegs.some(r => {
      const rawFmt = (typeof r.matchType === "string" ? r.matchType : Array.isArray(r.matchType) ? r.matchType.join(" ") : String(r.matchType || (r as any).format || "")).toUpperCase().trim();
      return rawFmt === formatToToggle.toUpperCase() || (formatToToggle.toUpperCase().includes("DOUBLES") && Boolean(r.partnerId || r.partnerFamilyMemberId));
    });
    if (isFmtReg) {
      toast.info(`${formatToToggle.replace(/_/g, " ").toLowerCase()} format is already registered`);
      return;
    }
    setEventSelections(prev => prev.map(ev => {
      if (ev.eventId === eventId) {
        const current = ev.matchTypes && ev.matchTypes.length > 0 ? ev.matchTypes : [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")];
        const isAlready = current.some(f => f.toUpperCase() === formatToToggle.toUpperCase());
        let nextFormats: string[];
        if (isAlready) {
          if (current.length === 1) {
            toast.error("At least one participant format must be selected");
            return ev;
          }
          nextFormats = current.filter(f => f.toUpperCase() !== formatToToggle.toUpperCase());
        } else {
          nextFormats = [...current, formatToToggle];
        }
        return {
          ...ev,
          matchTypes: nextFormats,
          matchType: nextFormats[0] || formatToToggle,
        };
      }
      return ev;
    }));
  };

  const [registeringEventId, setRegisteringEventId] = useState<number | null>(null);

  // Direct Unregister / Withdrawal Handler
  const handleUnregister = async (eventId: number, passedRegId?: number) => {
    const ev = eventSelections.find(e => e.eventId === eventId);
    const checkClosed = (st?: string | null) => {
      if (!st) return false;
      const s = String(st).toUpperCase().trim();
      return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
    };
    const isClosed = checkClosed((ev as any)?.registrationStatus)
      || checkClosed(tournament?.registrationStatus)
      || checkClosed((tournament as any)?.status);

    if (isClosed && !isSportsAdminUser) {
      toast.error("Registration is closed for this event. Unregistering is not allowed.");
      return;
    }

    const regsToWithdraw = findAllRegistrationsForParticipant(eventId);
    const targetRegIds: number[] = [];

    if (passedRegId && !targetRegIds.includes(passedRegId)) targetRegIds.push(passedRegId);
    if (ev?.registrationId && !targetRegIds.includes(ev.registrationId)) targetRegIds.push(ev.registrationId);
    regsToWithdraw.forEach(r => {
      const id = Number(r.id);
      if (id && !targetRegIds.includes(id)) targetRegIds.push(id);
    });

    if (targetRegIds.length === 0) {
      toast.error("Registration ID not found for this event.");
      return;
    }

    const participantLabel = playerName?.trim() || "this participant";
    const eventName = ev?.name || "this sports event";
    const confirmed = window.confirm(
      `Are you sure you want to unregister ${participantLabel} from ${eventName}? You will lose your reserved spot.`
    );
    if (!confirmed) return;

    setUnregisteringEventId(eventId);
    try {
      for (const rId of targetRegIds) {
        await sportsService.withdraw(rId);
      }
      toast.success(`Successfully unregistered from ${eventName}!`);

      // Update local registrations list & cache: mark as WITHDRAWN
      setTournamentRegistrations(prev => {
        const next = prev.map(r => targetRegIds.includes(Number(r.id)) ? { ...r, status: "WITHDRAWN" } : r);
        const activeUserId = selectedCommunityResident ? Number(selectedCommunityResident.id) : (user?.userId || (user as any)?.id);
        if (activeUserId != null) {
          registrationsCacheRef.current.set(`user:${activeUserId}`, next);
        }
        return next;
      });

      // Update eventSelections: mark as not registered and re-enable selection if eligible
      setEventSelections(prev => prev.map(e => {
        if (e.eventId === eventId) {
          const age = calculateAge(dateOfBirth, explicitAge);
          const isElig = evaluateEventEligibility(e, categories, age, gender).eligible;
          return {
            ...e,
            isRegistered: false,
            registrationId: undefined,
            selected: isElig,
          };
        }
        return e;
      }));

      window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || `Failed to unregister from ${eventName}`;
      toast.error(msg);
    } finally {
      setUnregisteringEventId(null);
    }
  };

  // Single Event Direct Registration Handler
  const handleSingleRegister = async (eventId: number) => {
    if (queryFor === "community" && !selectedCommunityResident) {
      toast.error("Please search and select a community resident first.");
      return;
    }
    if (regType === "family" && !familyMemberId && !selectedCommunityResident) {
      toast.error("Select or add a family member before registering.");
      return;
    }
    let effectiveDob = dateOfBirth;
    if (!effectiveDob && explicitAge !== null && explicitAge > 0) {
      effectiveDob = synthesizeDobFromAge(explicitAge);
      setDateOfBirth(effectiveDob);
    }
    if (!gender || (!effectiveDob && explicitAge === null)) {
      openParticipantUpdateModal();
      toast.error("Please update Gender and Date of Birth to proceed with registration.");
      return;
    }

    const errors: { playerName?: string; gender?: string; dateOfBirth?: string } = {};
    if (!playerName.trim()) errors.playerName = "Participant name is required";
    if (!gender) errors.gender = "Gender is required";
    if (!effectiveDob && explicitAge === null) errors.dateOfBirth = "Date of birth is mandatory for category validation";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please complete the required participant information first");
      return;
    }
    setFormErrors({});

    const ev = eventSelections.find(e => e.eventId === eventId);
    if (!ev) return;

    const checkClosed = (st?: string | null) => {
      if (!st) return false;
      const s = String(st).toUpperCase().trim();
      return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
    };
    const isClosed = checkClosed((ev as any)?.registrationStatus)
      || checkClosed(tournament?.registrationStatus)
      || checkClosed((tournament as any)?.status);
    if (isClosed && !isSportsAdminUser) {
      toast.error("Registration is closed for this event.");
      return;
    }

    const eventCats = getCategoriesForSelection(categories, ev);
    const selectedCategory = eventCats.find(c => Number(c.id) === Number(ev.categoryId));
    if (!selectedCategory) {
      setEventErrors(prev => ({ ...prev, [eventId]: "Please select a category bracket" }));
      toast.error("Please select a category bracket for this sport");
      return;
    }

    if (email.trim() && !isValidEmail(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    const calculatedAge = currentAge !== null ? currentAge : 25;
    const eligibility = checkSelectionEligibility(ev, categories, selectedCategory, currentAge, gender);
    if (!eligibility.eligible) {
      setEventErrors(prev => ({ ...prev, [eventId]: eligibility.reason || "Ineligible for selected category" }));
      toast.error(`Ineligible: ${eligibility.reason}`);
      return;
    }

    setRegisteringEventId(eventId);
    setEventErrors(prev => {
      const copy = { ...prev };
      delete copy[eventId];
      return copy;
    });

    const formatsToRegister = (ev.matchTypes && ev.matchTypes.length > 0) ? ev.matchTypes : [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")];
    const isDoublesInFormats = formatsToRegister.some(f => f.toUpperCase().includes("DOUBLES"));
    if (isDoublesInFormats && !ev.partnerInfo && !ev.partnerUserId && !(ev as any).partnerFamilyMemberId) {
      setEventErrors(prev => ({ ...prev, [eventId]: "Doubles partner is mandatory. Please choose a partner or select Open Pool." }));
      toast.error(`Doubles partner is mandatory for ${ev.name}. Please select a partner.`);
      return;
    }

    analyticsService.track("sports_registration_started", {
      eventId: ev.eventId,
      categoryId: selectedCategory.id,
      matchTypes: formatsToRegister,
      regType,
    });

    try {
      const createdRegs: any[] = [];
      for (const fmt of formatsToRegister) {
        const isDoubles = fmt.toUpperCase().includes("DOUBLES");
        const registrationRequest = {
          eventId: ev.eventId,
          categoryId: selectedCategory.id,
          matchType: fmt,
          role: ev.role || "Player",
          age: calculatedAge,
          gender: gender || undefined,
          dateOfBirth: dateOfBirth,
          playerName: playerName.trim(),
          email: email.trim() || undefined,
          relation: relation || undefined,
          flatNumber: flatNumber || undefined,
          familyMemberId: regType === "family" && familyMemberId && !isNaN(Number(familyMemberId)) ? Number(familyMemberId) : undefined,
          participantUserId: selectedCommunityResident ? Number(selectedCommunityResident.id) : undefined,
          partnerUserId: isDoubles && (ev.partnerInfo?.userId || ev.partnerUserId) ? (ev.partnerInfo?.userId || ev.partnerUserId) : undefined,
          partnerFamilyMemberId: isDoubles && (ev.partnerInfo?.familyMemberId || (ev as any).partnerFamilyMemberId) ? Number(ev.partnerInfo?.familyMemberId || (ev as any).partnerFamilyMemberId) : undefined,
          captainNomination: ev.captainNomination || undefined,
          proposedTeamName: ev.captainNomination && ev.proposedTeamName ? ev.proposedTeamName.trim() : undefined,
        };
        const regRes = await (selectedCommunityResident
          ? sportsService.registerForOthers(registrationRequest)
          : regType === "family" && familyMemberId
            ? sportsService.registerForFamilyMember(registrationRequest)
            : sportsService.registerForEvent(registrationRequest));
        if (regRes) {
          createdRegs.push(regRes);
        }
      }

      if (createdRegs.length > 0) {
        setTournamentRegistrations(prev => {
          const next = [...createdRegs, ...prev];
          const activeUserId = selectedCommunityResident ? Number(selectedCommunityResident.id) : (user?.userId || (user as any)?.id);
          if (activeUserId != null) {
            registrationsCacheRef.current.set(`user:${activeUserId}`, next);
          }
          return next;
        });
      }

      const primaryRegId = createdRegs[0]?.id ? Number(createdRegs[0].id) : undefined;

      if (ev.captainNomination && ev.eventId && !selectedCommunityResident && regType === "self") {
        try {
          await auctionService.nominateCaptain(ev.eventId, true, ev.proposedTeamName?.trim());
        } catch (capErr) {
          console.warn("Auction captain nomination hook error (non-fatal):", capErr);
        }
      }

      analyticsService.track("sports_registration_completed", {
        eventId: ev.eventId,
        categoryId: selectedCategory.id,
        matchTypes: formatsToRegister,
        regType,
        registeredCount: createdRegs.length,
      });

      const formatText = formatsToRegister.length > 1
        ? ` (${formatsToRegister.map(f => f.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase())).join(", ")})`
        : "";
      toast.success(`Successfully registered for ${ev.name}${formatText}!`);
      if (ev.captainNomination && !selectedCommunityResident && regType === "self") {
        toast.info(`Captain nomination recorded for ${ev.name}${ev.proposedTeamName ? ` (Team: "${ev.proposedTeamName.trim()}")` : ""}.`);
      }

      // Update state: mark this event as registered and unselect from batch
      setEventSelections(prev => prev.map(e => {
        if (e.eventId === eventId) {
          return {
            ...e,
            isRegistered: true,
            registrationId: primaryRegId || e.registrationId,
            selected: false
          };
        }
        return e;
      }));
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || `Failed to register for ${ev.name}`;
      analyticsService.track("sports_registration_failed", {
        eventId: ev.eventId,
        categoryId: selectedCategory?.id,
        reason: errMsg,
        regType,
      });
      setEventErrors(prev => ({ ...prev, [eventId]: errMsg }));
      toast.error(errMsg);
    } finally {
      setRegisteringEventId(null);
    }
  };

  const selectedEvents = useMemo(() => {
    return eventSelections.filter(e => e.selected && !e.isRegistered);
  }, [eventSelections]);

  const selectedCount = selectedEvents.length;

  const registeredCount = useMemo(() => eventSelections.filter(e => e.isRegistered).length, [eventSelections]);

  // Distinct sport category counts (e.g. Cricket, Badminton, Football count as 1 sport each)
  const totalSportsCount = useMemo(() => {
    const set = new Set<string>();
    eventSelections.forEach(e => set.add(e.sportName || "Other"));
    return set.size;
  }, [eventSelections]);

  const selectedSportsCount = useMemo(() => {
    const set = new Set<string>();
    eventSelections.forEach(e => {
      if (e.selected && !e.isRegistered) {
        set.add(e.sportName || "Other");
      }
    });
    return set.size;
  }, [eventSelections]);

  const registeredSportsCount = useMemo(() => {
    const set = new Set<string>();
    eventSelections.forEach(e => {
      if (e.isRegistered) {
        set.add(e.sportName || "Other");
      }
    });
    return set.size;
  }, [eventSelections]);

  const sportGroups = useMemo(() => {
    const groups = new Map<string, SportEventSelection[]>();
    eventSelections.forEach(ev => {
      const key = ev.sportName || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(ev);
    });

    return Array.from(groups.entries()).map(([sportName, events]) => {
      const meta = getSportMeta(sportName);
      const eligible: SportEventSelection[] = [];
      const ineligible: SportEventSelection[] = [];
      const registered: SportEventSelection[] = [];

      events.forEach(ev => {
        if (ev.isRegistered) {
          registered.push(ev);
        } else {
          const elig = evaluateEventEligibility(ev, categories, currentAge, gender);
          if (elig.eligible) {
            eligible.push(ev);
          } else {
            ineligible.push(ev);
          }
        }
      });

      return {
        sportName,
        emoji: meta.emoji,
        bgClass: meta.bg,
        venueName: events.find(e => e.venueName)?.venueName,
        dateStart: events.find(e => e.eventDateStart)?.eventDateStart,
        eligible,
        ineligible,
        registered,
        allEvents: events,
      };
    }).filter(group => group.eligible.length > 0 || group.registered.length > 0 || group.ineligible.length > 0);
  }, [eventSelections, categories, currentAge, gender]);

  const selectAll = () => {
    let effectiveDob = dateOfBirth;
    if (!effectiveDob && explicitAge !== null && explicitAge > 0) {
      effectiveDob = synthesizeDobFromAge(explicitAge);
      setDateOfBirth(effectiveDob);
    }
    if (!gender || (!effectiveDob && explicitAge === null) || currentAge === null) {
      toast.error("Please provide Gender and Date of Birth to select sports events.");
      openParticipantUpdateModal();
      return;
    }
    setEventSelections(prev => prev.map(e => {
      if (e.isRegistered) return e;
      const evaluation = evaluateEventEligibility(e, categories, currentAge, gender);
      const best = evaluation.category;
      const isEligible = evaluation.eligible;
      if (isEligible && best) return { ...e, categoryId: best.id, selected: true };
      return { ...e, selected: isEligible };
    }));
  };

  const toggleSportSelectAll = (sportName: string, select: boolean) => {
    let effectiveDob = dateOfBirth;
    if (!effectiveDob && explicitAge !== null && explicitAge > 0) {
      effectiveDob = synthesizeDobFromAge(explicitAge);
      setDateOfBirth(effectiveDob);
    }
    if (select && (!gender || (!effectiveDob && explicitAge === null) || currentAge === null)) {
      toast.error("Please provide Gender and Date of Birth to select sports events.");
      openParticipantUpdateModal();
      return;
    }
    setEventSelections(prev => prev.map(e => {
      if ((e.sportName || "Other") !== sportName || e.isRegistered) return e;
      if (!select) return { ...e, selected: false };
      const evaluation = evaluateEventEligibility(e, categories, currentAge, gender);
      const best = evaluation.category;
      const isEligible = evaluation.eligible;
      if (isEligible && best) return { ...e, categoryId: best.id, selected: true };
      return { ...e, selected: isEligible };
    }));
  };

  const deselectAll = () => {
    setEventSelections(prev => prev.map(e => ({ ...e, selected: false })));
  };

  // Comprehensive Submission Handler with Client-Side Eligibility Validation
  const handleSubmit = async () => {
    if (queryFor === "community" && !selectedCommunityResident) {
      toast.error("Please search and select a community resident first.");
      return;
    }
    if (regType === "family" && !familyMemberId && !selectedCommunityResident) {
      toast.error("Select or add a family member before registering.");
      return;
    }
    let effectiveDob = dateOfBirth;
    if (!effectiveDob && explicitAge !== null && explicitAge > 0) {
      effectiveDob = synthesizeDobFromAge(explicitAge);
      setDateOfBirth(effectiveDob);
    }
    if (!gender || (!effectiveDob && explicitAge === null) || currentAge === null) {
      toast.error("Please provide Gender and Date of Birth to proceed with sports registration.");
      openParticipantUpdateModal();
      return;
    }

    const errors: { playerName?: string; gender?: string; dateOfBirth?: string; email?: string } = {};
    if (!playerName.trim()) errors.playerName = "Participant name is required";
    if (!gender) errors.gender = "Gender is required";
    if (!effectiveDob && explicitAge === null) errors.dateOfBirth = "Date of birth is mandatory for category validation";
    if (email.trim() && !isValidEmail(email)) errors.email = "Please enter a valid email address";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error(errors.email || "Please complete the required participant information");
      return;
    }
    setFormErrors({});

    if (selectedEvents.length === 0) {
      toast.error("Please select at least one sport event to register");
      return;
    }

    // Validate Category Eligibility for ALL Selected Events
    const calculatedAge = currentAge !== null ? currentAge : 25;
    const newEventErrors: Record<number, string> = {};
    let hasEligibilityIssues = false;

    for (const ev of selectedEvents) {
      const checkClosed = (st?: string | null) => {
        if (!st) return false;
        const s = String(st).toUpperCase().trim();
        return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
      };
      const isClosed = checkClosed((ev as any)?.registrationStatus)
        || checkClosed(tournament?.registrationStatus)
        || checkClosed((tournament as any)?.status);
      if (isClosed && !isSportsAdminUser) {
        newEventErrors[ev.eventId] = "Registration is closed for this event";
        hasEligibilityIssues = true;
        continue;
      }

      const eventCats = getCategoriesForSelection(categories, ev);
      const selectedCategory = eventCats.find(c => Number(c.id) === Number(ev.categoryId));
      if (!selectedCategory) {
        newEventErrors[ev.eventId] = "Choose a category linked to this event. The selected category is not available for this event.";
        hasEligibilityIssues = true;
        continue;
      }
      const eligibility = checkSelectionEligibility(ev, categories, selectedCategory, currentAge, gender);
      if (!eligibility.eligible) {
        newEventErrors[ev.eventId] = eligibility.reason || "Ineligible for selected category";
        hasEligibilityIssues = true;
      }
      const formatsToRegister = (ev.matchTypes && ev.matchTypes.length > 0) ? ev.matchTypes : [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")];
      const isDoublesInFormats = formatsToRegister.some(f => f.toUpperCase().includes("DOUBLES"));
      if (isDoublesInFormats && !ev.partnerInfo && !ev.partnerUserId && !(ev as any).partnerFamilyMemberId) {
        newEventErrors[ev.eventId] = "Doubles partner is mandatory. Please select a partner or choose Open Pool.";
        hasEligibilityIssues = true;
      }
    }

    if (hasEligibilityIssues) {
      setEventErrors(newEventErrors);
      toast.error("Please complete the required details for the highlighted sports.");
      return;
    }

    setSubmitting(true);
    setEventErrors({});
    let successCount = 0;
    let failedCount = 0;
    const submissionErrors: Record<number, string> = {};

    analyticsService.track("sports_registration_started", {
      selectedCount: selectedEvents.length,
      regType,
      isBatch: true,
    });

    for (const ev of selectedEvents) {
      const catId = ev.categoryId || categories[0]?.id || 1;
      const formatsToRegister = (ev.matchTypes && ev.matchTypes.length > 0) ? ev.matchTypes : [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")];
      for (const fmt of formatsToRegister) {
        const isDoubles = fmt.toUpperCase().includes("DOUBLES");
        try {
          const registrationRequest = {
            eventId: ev.eventId,
            categoryId: catId,
            matchType: fmt,
            role: ev.role || "Player",
            age: calculatedAge,
            gender: gender || undefined,
            dateOfBirth: dateOfBirth,
            playerName: playerName.trim(),
            email: email.trim() || undefined,
            relation: relation || undefined,
            flatNumber: flatNumber || undefined,
            familyMemberId: regType === "family" && familyMemberId && !isNaN(Number(familyMemberId)) ? Number(familyMemberId) : undefined,
            participantUserId: selectedCommunityResident ? Number(selectedCommunityResident.id) : undefined,
            partnerUserId: isDoubles && (ev.partnerInfo?.userId || ev.partnerUserId) ? (ev.partnerInfo?.userId || ev.partnerUserId) : undefined,
            partnerFamilyMemberId: isDoubles && (ev.partnerInfo?.familyMemberId || (ev as any).partnerFamilyMemberId) ? Number(ev.partnerInfo?.familyMemberId || (ev as any).partnerFamilyMemberId) : undefined,
            captainNomination: ev.captainNomination || undefined,
            proposedTeamName: ev.captainNomination && ev.proposedTeamName ? ev.proposedTeamName.trim() : undefined,
          };
          await (selectedCommunityResident
            ? sportsService.registerForOthers(registrationRequest)
            : regType === "family" && familyMemberId
              ? sportsService.registerForFamilyMember(registrationRequest)
              : sportsService.registerForEvent(registrationRequest));
          successCount++;
        } catch (err: any) {
          const fmtLabel = fmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
          const errMsg = err?.response?.data?.message || err?.message || `Failed to register for ${ev.name} (${fmtLabel})`;
          submissionErrors[ev.eventId] = errMsg;
          console.error(`Failed to register for ${ev.name}:`, err);
          failedCount++;
        }
      }

      if (ev.captainNomination && ev.eventId && !selectedCommunityResident && regType === "self") {
        try {
          await auctionService.nominateCaptain(ev.eventId, true, ev.proposedTeamName?.trim());
        } catch (capErr) {
          console.warn("Auction captain nomination hook error (non-fatal):", capErr);
        }
      }
    }

    setSubmitting(false);

    if (successCount > 0) {
      const activeUserId = selectedCommunityResident ? Number(selectedCommunityResident.id) : (user?.userId || (user as any)?.id);
      if (activeUserId != null) {
        registrationsCacheRef.current.delete(`user:${activeUserId}`);
      }
    }

    if (failedCount > 0) {
      setEventErrors(submissionErrors);
    }

    const nominatedCount = selectedEvents.filter(e => e.captainNomination).length;
    if (successCount > 0 && failedCount === 0) {
      analyticsService.track("sports_multi_registration_completed", {
        successCount,
        nominatedCount,
        regType,
      });
      analyticsService.track("sports_registration_completed", {
        registeredCount: successCount,
        isBatch: true,
        regType,
      });
      toast.success(`Successfully registered for ${successCount} sport${successCount > 1 ? "s" : ""}!`);
      if (nominatedCount > 0 && !selectedCommunityResident && regType === "self") {
        toast.info(`Captain nomination recorded for ${nominatedCount} event${nominatedCount > 1 ? "s" : ""}.`);
      }
      window.dispatchEvent(new CustomEvent("mana_registrations_updated"));
      navigate("/sports");
    } else if (successCount > 0 && failedCount > 0) {
      analyticsService.track("sports_registration_completed", {
        registeredCount: successCount,
        failedCount,
        isBatch: true,
        regType,
      });
      toast.warning(`Registered for ${successCount} event(s), but ${failedCount} failed. Please check errors.`);
    } else if (failedCount > 0) {
      analyticsService.track("sports_registration_failed", {
        failedCount,
        isBatch: true,
        regType,
      });
      toast.error("Failed to register. Please review the errors below.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-4 p-8">
        <div className="relative">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
          </div>
          <Sparkles className="w-4 h-4 text-amber-500 absolute -top-1 -right-1 animate-pulse" />
        </div>
        <div className="text-center">
          <h3 className="text-xs font-semibold text-slate-800">Loading Tournament Details</h3>
          <p className="text-sm text-slate-500 mt-1">Fetching events and categories...</p>
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="text-center py-12 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 max-w-md mx-auto my-6">
        <div className="w-14 h-14 bg-amber-50 border border-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-amber-600 shadow-sm">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-xs font-semibold text-slate-900 mb-1">Tournament Not Available</h2>
        <p className="text-sm text-slate-500 mb-5 leading-relaxed">
          This tournament does not have open events or registrations have closed.
        </p>
        <button
          onClick={() => navigate(backDestination)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-base font-semibold rounded-xl hover:opacity-95 shadow-md shadow-indigo-500/20 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Sports Hub
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pb-24 md:pb-8 max-w-7xl mx-auto px-2 sm:px-3">
      {/* ── Top Navigation Bar with Tournament Title ──────────────────── */}
      <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
        <button
          onClick={() => navigate(backDestination)}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-200 text-xs font-medium text-slate-700 hover:text-indigo-600 transition-all cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{backDestination.startsWith("/sports/tournaments") ? "Back to Tournaments" : "Back to Hub"}</span>
          <span className="sm:hidden">Back</span>
        </button>

        <div className="flex items-center gap-2 min-w-0 px-1 text-center">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-2xs">
            <Trophy className="h-3.5 w-3.5 text-white" />
          </div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate leading-tight">
            {tournament.name}
          </h2>
          {tournament.events && (
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-semibold shrink-0">
              {tournament.events.length} sports
            </span>
          )}
        </div>

        <span className="hidden sm:flex px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold uppercase tracking-wider items-center gap-1 shadow-2xs shrink-0">
          <Sparkles className="w-3 h-3 text-indigo-500 animate-spin-slow" />
          <span className="hidden md:inline">Multi-Sport Registration</span>
          <span className="md:hidden">Register</span>
        </span>
      </div>

      {/* Tournament Sponsor Strip Banner */}
      {tournament?.sponsors && tournament.sponsors.length > 0 && (
        <TournamentSponsorBanner
          sponsors={tournament.sponsors.map((s: any) => mapDbSponsorToTournamentSponsor(s, tournament.id))}
          tournamentName={tournament.name}
          variant="strip"
        />
      )}

      {/* ── Main Layout: Participant Info (Col 4) & Sports Selection (Col 8) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-start">
        {/* ── Left Column: Participant Information (4 cols) ─────────── */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="bg-white border border-slate-200/80 rounded-xl p-3 sm:p-3.5 shadow-2xs">
            <div className="flex items-center justify-between mb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
                <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5 shrink-0 m-0 mb-0">
                  <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shadow-2xs">1</span>
                  <span>Participant Details</span>
                </h3>
                {playerName && (
                  <span className="text-[10px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 truncate max-w-[120px] sm:max-w-[160px]">
                    {playerName}
                  </span>
                )}
                {currentAge !== null && (
                  <span className="text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                    Age: {currentAge} Yrs
                  </span>
                )}
              </div>
              <span className="hidden sm:inline text-[10px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">Required</span>
            </div>

            {/* Self vs Family Member Toggle */}
            {queryFor !== "community" && <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100/90 rounded-lg mb-2.5">
              <button
                type="button"
                onClick={() => handleRegTypeChange("self")}
                className={`min-h-[38px] py-1.5 px-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer text-[13px] sm:text-sm font-semibold ${
                  regType === "self"
                    ? "bg-white text-indigo-700 shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                }`}
              >
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span>Myself</span>
              </button>
              <button
                type="button"
                onClick={() => handleRegTypeChange("family")}
                className={`min-h-[38px] py-1.5 px-2.5 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer text-[13px] sm:text-sm font-semibold ${
                  regType === "family"
                    ? "bg-white text-indigo-700 shadow-2xs font-bold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                }`}
              >
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span>Family</span>
              </button>
            </div>}

            {/* Quick Family Member Pills & Add Button */}
            {regType === "family" && (
              <div className="mb-2.5 p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-lg">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-indigo-900">
                    Select a participant
                  </label>
                  {!selectedCommunityResident && (
                    <button
                      type="button"
                      onClick={() => openUpdateDetailsModal("family_add")}
                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-md shadow-2xs flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Member</span>
                    </button>
                  )}
                </div>
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    autoFocus={queryFor === "community"}
                    value={communitySearch}
                    onChange={e => {
                      const value = e.target.value;
                      setCommunitySearch(value);
                      setCommunityResults([]);
                      setCommunitySearching(false);
                    }}
                    placeholder="Search community by name, block, or flat…"
                    aria-label="Search community residents by name, block, or flat"
                    className="w-full rounded-lg border border-indigo-100 bg-white py-2 pl-8 pr-9 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/10"
                  />
                  {communitySearching && <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-indigo-600" />}
                  {!communitySearching && communitySearch && (
                    <button type="button" aria-label="Clear community search" onClick={() => { setCommunitySearch(""); setCommunityResults([]); setCommunitySearching(false); }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"><X className="h-3.5 w-3.5" /></button>
                  )}
                  {communityResults.length > 0 && (
                    <div className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                      {communityResults.slice(0, 8).map(resident => {
                        const residentDetails = resident as UserResponse & { wing?: string; flatNumber?: string; flat?: string };
                        const block = resident.block || resident.tower || residentDetails.wing || "";
                        const flat = resident.flatNo || residentDetails.flatNumber || residentDetails.flat || "";
                        const location = formatFlatLabel(flat, block);
                        return (
                          <button key={resident.id} type="button" onClick={() => void handleCommunityResidentSelect(resident)} className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-indigo-50/60">
                            <span className="min-w-0">
                              <span className="block truncate text-xs font-semibold text-slate-800">{resident.fullName}</span>
                              <span className="mt-0.5 block truncate text-[10px] text-slate-500">{location || resident.email || "Community resident"}</span>
                            </span>
                            <span className="shrink-0 text-[10px] font-bold text-indigo-600">Select</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {communitySearch.trim().length >= 2 && !communitySearching && communityResults.length === 0 && (
                    <p className="mt-1 rounded-lg bg-white px-2.5 py-2 text-[10px] text-slate-500">No community resident found. Try a name, block, or flat number.</p>
                  )}
                </div>
                {selectedCommunityResident ? (
                  <div className="mb-2 space-y-2 rounded-lg border border-indigo-200 bg-white p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">{selectedCommunityResident.fullName}</p>
                        <p className="truncate text-[10px] text-slate-500">{flatNumber || "Community resident"}</p>
                      </div>
                      <button type="button" onClick={() => { setSelectedCommunityResident(null); setCommunityFamilyMembers([]); setFamilyMemberId(undefined); setPlayerName(""); setEmail(""); setGender(""); setDateOfBirth(""); setRelation(""); setFlatNumber(""); setEventSelections(prev => prev.map(e => ({ ...e, selected: false, isRegistered: false, registrationId: undefined }))); }} className="shrink-0 text-[10px] font-semibold text-indigo-600 hover:text-indigo-800">Change resident</button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                      <div className="inline-flex items-center">
                        <button
                          type="button"
                          onClick={() => {
                            const resident = selectedCommunityResident;
                            const residentDetails = resident as any;
                            let dob = resident.dateOfBirth || residentDetails?.dob || "";
                            const rawAge = residentDetails?.age ?? residentDetails?.approxAge ?? null;
                            const residentAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
                            if (!dob && residentAgeNum) {
                              dob = synthesizeDobFromAge(residentAgeNum);
                            }
                            const residentAge = calculateAge(dob, residentAgeNum);
                            const residentGender = resident.gender?.toUpperCase() || "";

                            setExplicitAge(residentAgeNum);
                            setPlayerName(resident.fullName || "");
                            setEmail(resident.email || "");
                            setGender(residentGender);
                            setDateOfBirth(dob);
                            setRelation("SELF");
                            setFamilyMemberId(undefined);
                            setFormErrors({});
                            setEventErrors({});

                            setEventSelections(prev => prev.map(ev => {
                              const best = findBestEligibleCategory(getCategoriesForSelection(categories, ev), ev.sportName || ev.name, residentAge, residentGender, ev.name, ev.categoryName);
                              const isElig = evaluateEventEligibility(ev, categories, residentAge, residentGender).eligible;
                              return {
                                ...ev,
                                categoryId: best ? best.id : ev.categoryId,
                                selected: isElig && !ev.isRegistered,
                              };
                            }));
                          }}
                          className={`rounded-l-md border border-r-0 px-2.5 py-1.5 text-[11px] font-semibold transition ${
                            !familyMemberId
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
                          }`}
                        >
                          {selectedCommunityResident.fullName} · Self
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const resident = selectedCommunityResident;
                            const residentDetails = resident as any;
                            let dob = resident.dateOfBirth || residentDetails?.dob || "";
                            const rawAge = residentDetails?.age ?? residentDetails?.approxAge ?? null;
                            const residentAgeNum = rawAge != null && !isNaN(Number(rawAge)) && Number(rawAge) > 0 ? Number(rawAge) : null;
                            if (!dob && residentAgeNum) {
                              dob = synthesizeDobFromAge(residentAgeNum);
                            }
                            setExplicitAge(residentAgeNum);
                            setPlayerName(resident.fullName || "");
                            setEmail(resident.email || "");
                            setGender(resident.gender?.toUpperCase() || "");
                            setDateOfBirth(dob);
                            setRelation("SELF");
                            setFamilyMemberId(undefined);
                            openParticipantUpdateModal("community_resident");
                          }}
                          title={`Edit ${selectedCommunityResident.fullName} details`}
                          className={`rounded-r-md border px-1.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                            !familyMemberId
                              ? "border-indigo-600 bg-indigo-700 text-white hover:bg-indigo-800"
                              : "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                          }`}
                        >
                          ✏️
                        </button>
                      </div>
                      {communityFamilyLoading ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Loader2 className="h-3 w-3 animate-spin" />Loading family…</span>
                      ) : communityFamilyMembers.map(member => (
                        <div key={member.id} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => handleCommunityFamilyMemberSelect(member)}
                            className={`rounded-l-md border border-r-0 px-2.5 py-1.5 text-[11px] font-semibold transition ${
                              String(familyMemberId) === String(member.id)
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
                            }`}
                          >
                            {member.relation ? `${member.relation}: ` : ""}{member.name}{member.age ? ` · ${member.age} yrs` : ""}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCommunityFamilyMemberSelect(member);
                              openParticipantUpdateModal("community_family_edit", member.id);
                            }}
                            title={`Edit ${member.name} details`}
                            className={`rounded-r-md border px-1.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                              String(familyMemberId) === String(member.id)
                                ? "border-indigo-600 bg-indigo-700 text-white hover:bg-indigo-800"
                                : "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                            }`}
                          >
                            ✏️
                          </button>
                        </div>
                      ))}
                      {!communityFamilyLoading && communityFamilyMembers.length === 0 && <span className="text-[10px] text-slate-500">No family members listed for this resident.</span>}
                    </div>
                  </div>
                ) : queryFor === "community" ? (
                  <div className="rounded-lg border border-dashed border-indigo-200 bg-white/80 px-3 py-3 text-center text-[10px] text-slate-500">
                    Search for a community resident above to choose who to register.
                  </div>
                ) : familyMembersOnly.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {familyMembersOnly.map((m) => {
                      const isSelected = String(familyMemberId) === String(m.id);
                      const dobVal = m.dob || (m as any).dateOfBirth;
                      let formattedDob = "";
                      if (dobVal) {
                        try {
                          formattedDob = format(new Date(dobVal), "dd MMM yyyy");
                        } catch {
                          formattedDob = String(dobVal);
                        }
                      }
                      const isMissingDetails = !dobVal || !m.gender;

                      return (
                        <div
                          key={m.id}
                          onClick={() => handleFamilyMemberSelect(m.id)}
                          className={`min-h-[32px] text-xs px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1 cursor-pointer border flex-wrap select-none ${
                            isSelected
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                              : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                          }`}
                        >
                          <span className="font-semibold">{m.name}</span>
                          {(m.relation || (m as any).relationship) && (
                            <span className={`text-[10px] px-1 py-0.2 rounded font-normal ${isSelected ? "bg-indigo-700/60 text-indigo-100" : "bg-slate-100 text-slate-500"}`}>
                              {m.relation || (m as any).relationship}
                            </span>
                          )}
                          {formattedDob ? (
                            <span className={`text-[10px] px-1 py-0.2 rounded font-normal ${isSelected ? "bg-indigo-700/60 text-indigo-100" : "bg-slate-100 text-slate-500"}`}>
                              DOB: {formattedDob}
                            </span>
                          ) : isMissingDetails ? (
                            <span className="text-[10px] text-amber-500 font-bold">⚠️ Incomplete</span>
                          ) : null}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openParticipantUpdateModal("family_edit", m.id);
                            }}
                            title="Edit details"
                            className={`ml-0.5 p-0.5 rounded text-xs transition ${
                              isSelected ? "hover:bg-indigo-700/80 text-white" : "hover:bg-slate-100 text-slate-500"
                            }`}
                          >
                            ✏️
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500 py-0.5">
                    No family members added yet. Click &quot;Add Member&quot; to add details.
                  </div>
                )}

                {playerName && (!gender || (!dateOfBirth && explicitAge === null)) && (
                  <div className="mt-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-2 flex items-center justify-between gap-2 text-left animate-in fade-in">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <p className="text-xs text-amber-800 dark:text-amber-200 font-medium">
                        Missing {(!gender && !dateOfBirth && explicitAge === null) ? "Gender & DOB" : !gender ? "Gender" : "Date of Birth"} for {playerName}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openParticipantUpdateModal()}
                      className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-md transition shadow-2xs flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    >
                      <span>Update</span>
                      <ArrowUpRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Profile Incomplete Banner for Self */}
            {regType === "self" && missingProfileFields.length > 0 && (
              <div className="mb-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-left shadow-2xs">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 rounded-lg flex-shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wide">
                      Profile Incomplete: {missingProfileFields.join(", ")} Required
                    </h4>
                    <p className="text-xs text-amber-800 dark:text-amber-300 font-medium mt-0.5 leading-relaxed">
                      Your profile is missing {missingProfileFields.join(", ")}. Please update your profile before registering.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openParticipantUpdateModal("self")}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <span>Update Profile</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Registrant Details Display */}
            {regType === "family" ? (
              playerName ? (
                <div className="block bg-slate-50/70 border border-slate-200 rounded-xl p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-2 items-start">
                    {/* Participant Full Name */}
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5 truncate">
                        Participant Name
                      </label>
                      <div className="w-full h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-900 flex items-center justify-between truncate">
                        <span className="truncate">{playerName}</span>
                        <button
                          type="button"
                          onClick={() => openParticipantUpdateModal()}
                          className="text-xs font-bold text-indigo-600 hover:underline shrink-0 ml-1 cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    {/* Relationship */}
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5 truncate">
                        Relationship
                      </label>
                      <div className="w-full h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-900 flex items-center truncate">
                        {relation || "Family Member"}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 items-start">
                    {/* Gender */}
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5 truncate">
                        Gender
                      </label>
                      <div className="w-full h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-900 flex items-center justify-between truncate">
                        <span className="truncate">{gender ? gender.toUpperCase() : "Not specified"}</span>
                        {!gender && (
                          <button
                            type="button"
                            onClick={() => openParticipantUpdateModal()}
                            className="text-xs font-bold text-amber-600 hover:underline shrink-0 ml-1 cursor-pointer"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>

                    {/* DOB & Age */}
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5 truncate">
                        DOB / Age
                      </label>
                      <div className="w-full h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-900 flex items-center justify-between truncate">
                        <span className="truncate">
                          {dateOfBirth ? (() => {
                            const d = parseDobDate(dateOfBirth);
                            return d ? (
                              <span>{format(d, "dd MMM yyyy")} {currentAge !== null ? `(${currentAge}y)` : ""}</span>
                            ) : (
                              <span>{dateOfBirth} {currentAge !== null ? `(${currentAge}y)` : ""}</span>
                            );
                          })() : currentAge !== null ? (
                            <span>Approx. {currentAge} yrs</span>
                          ) : (
                            <span className="text-amber-600 font-semibold">Not provided</span>
                          )}
                        </span>
                        {!dateOfBirth && explicitAge === null && (
                          <button
                            type="button"
                            onClick={() => openParticipantUpdateModal()}
                            className="text-xs font-bold text-amber-600 hover:underline shrink-0 ml-1 cursor-pointer"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Block & Flat */}
                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5 truncate">
                        Block & Flat
                      </label>
                      <div className="w-full h-8 text-xs font-medium border border-slate-200 rounded-lg px-2.5 bg-white text-slate-900 flex items-center truncate">
                        {formatFlatLabel(flatNumber || userProfileFlat, userBlock) || "Not specified"}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="hidden md:block p-3 bg-indigo-50/30 border border-dashed border-indigo-200 rounded-xl text-center space-y-1.5">
                  <p className="text-xs font-medium text-slate-600">
                    Please select a family member above or click &quot;Add Member&quot; to register them.
                  </p>
                </div>
              )
            ) : (
              /* Self Registration Details */
              <div className="hidden md:block space-y-2.5">
                {/* Row 1: Full Name & Gender */}
                <div className="grid grid-cols-2 gap-2 items-start">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between h-4 mb-1">
                      <label className="text-xs font-medium text-slate-700 truncate">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => openUpdateDetailsModal("self")}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>{!userProfileName ? "⚠️ Add" : "Edit"}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={userProfileName}
                      readOnly
                      placeholder={userProfileName || "Missing in Profile"}
                      className={`w-full h-8 text-xs border rounded-lg px-2.5 transition shadow-2xs ${
                        userProfileName
                          ? "bg-slate-100/70 border-slate-200 text-slate-800 cursor-not-allowed"
                          : "bg-amber-50/50 border-amber-300 text-amber-900"
                      }`}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between h-4 mb-1">
                      <label className="text-xs font-medium text-slate-700 truncate">
                        Gender <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => openUpdateDetailsModal("self")}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>{!userProfileGender ? "⚠️ Add" : "Edit"}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <div className={`w-full h-8 text-xs border rounded-lg px-2.5 flex items-center justify-between ${
                      userProfileGender
                        ? "bg-slate-100/70 border-slate-200 text-slate-800 cursor-not-allowed"
                        : "bg-amber-50/50 border-amber-300 text-amber-800"
                    }`}>
                      <span className="font-medium truncate">{userProfileGender ? userProfileGender.toUpperCase() : "Missing in Profile"}</span>
                      {!userProfileGender && (
                        <button
                          type="button"
                          onClick={() => openUpdateDetailsModal("self")}
                          className="text-xs font-bold text-amber-600 hover:underline cursor-pointer ml-1"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Row 2: DOB & Flat */}
                <div className="grid grid-cols-2 gap-2 items-start">
                  <div className="min-w-0">
                    <div className="flex items-center justify-between h-4 mb-1">
                      <label className="text-xs font-medium text-slate-700 truncate">
                        DOB <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-1">
                        {currentAge !== null && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                            {currentAge}y
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openUpdateDetailsModal("self")}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>{!userProfileDob ? "⚠️ Add" : "Edit"}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className={`w-full h-8 text-xs border rounded-lg px-2.5 flex items-center justify-between ${
                      userProfileDob
                        ? "bg-slate-100/70 border-slate-200 text-slate-800 cursor-not-allowed"
                        : "bg-amber-50/50 border-amber-300 text-amber-800"
                    }`}>
                      <span className="font-medium truncate">
                        {userProfileDob ? format(new Date(userProfileDob), "dd MMM yyyy") : "Missing in Profile"}
                      </span>
                      {!userProfileDob && (
                        <button
                          type="button"
                          onClick={() => openUpdateDetailsModal("self")}
                          className="text-xs font-bold text-amber-600 hover:underline cursor-pointer ml-1"
                        >
                          Add
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between h-4 mb-1">
                      <label className="text-xs font-medium text-slate-700 truncate">
                        Block & Flat <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => openUpdateDetailsModal("self")}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>{!userProfileFlat ? "⚠️ Add" : "Edit"}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={userProfileFlat || flatNumber}
                      readOnly
                      placeholder={userProfileFlat || "Missing in Profile"}
                      className={`w-full h-8 text-xs border rounded-lg px-2.5 transition shadow-2xs ${
                        userProfileFlat
                          ? "bg-slate-100/70 border-slate-200 text-slate-800 cursor-not-allowed"
                          : "bg-amber-50/50 border-amber-300 text-amber-900"
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Summary & Submit Card */}
          <div className="bg-gradient-to-br from-indigo-50/90 via-violet-50/60 to-purple-50/40 border border-indigo-100/90 rounded-xl p-3 shadow-2xs hidden md:block">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold text-slate-800">Summary:</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shadow-2xs">
                {selectedCount} Selected
              </span>
            </div>

            {selectedCount > 0 ? (
              <div className="mb-2.5 space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {selectedEvents.map(e => {
                  const meta = getSportMeta(e.sportName || e.name);
                  const selCat = getCategoriesForSelection(categories, e).find(c => Number(c.id) === Number(e.categoryId));
                  const el = evaluateEventEligibility(e, categories, currentAge, gender);

                  return (
                    <div
                      key={e.eventId}
                      className={`flex flex-col gap-0.5 text-xs p-2 rounded-lg border ${
                        !el.eligible || eventErrors[e.eventId]
                          ? "bg-rose-50/80 border-rose-200 text-rose-900"
                          : "bg-white/90 border-indigo-100/60 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold truncate flex items-center gap-1">
                          <span>{meta.emoji}</span>
                          <span className="truncate">{e.name}</span>
                        </span>
                        <span className="text-[10px] text-indigo-600 font-bold shrink-0">
                          {e.role}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="truncate font-medium text-slate-600">
                          {selCat ? selCat.name : "No category"}
                        </span>
                        {!el.eligible ? (
                          <span className="text-rose-600 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Ineligible
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" /> Eligible
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 mb-2.5 flex items-center gap-1.5 bg-white/70 p-2 rounded-lg border border-slate-200/60">
                <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Select sports from the right.
              </p>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedCount === 0 || !gender || (!dateOfBirth && explicitAge === null) || currentAge === null}
              className="w-full min-h-[40px] py-2 px-3.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Submitting ({selectedCount})...</span>
                </>
              ) : !gender || (!dateOfBirth && explicitAge === null) || currentAge === null ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                  <span>Provide DOB &amp; Gender to Register</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm &amp; Register ({selectedCount})</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Right Column: Available Sports Selection (8 cols) ──────── */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="bg-white border border-slate-200/80 rounded-xl p-3 sm:p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shadow-2xs shrink-0">2</span>
                <h3 className="text-xs font-semibold text-slate-900 m-0 mb-0">Choose Sports</h3>
                <span className="text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                  {selectedSportsCount}/{sportGroups.length > 0 ? sportGroups.length : totalSportsCount}
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(() => {
                  const totalIneligibleCount = sportGroups.reduce((acc, g) => acc + g.ineligible.length, 0);
                  if (totalIneligibleCount === 0) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllIneligible(prev => !prev);
                        setExpandedIneligibleSports({});
                      }}
                      aria-pressed={showAllIneligible}
                      className={`min-h-[32px] text-xs font-semibold px-2.5 py-1 rounded-lg border transition cursor-pointer inline-flex items-center gap-1.5 ${
                        showAllIneligible
                          ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                      title={showAllIneligible ? "Hide ineligible events" : "Show ineligible events"}
                    >
                      {showAllIneligible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showAllIneligible ? "Hide" : "Show"} Ineligible ({totalIneligibleCount})</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={selectAll}
                  disabled={!gender || (!dateOfBirth && explicitAge === null) || currentAge === null}
                  className="min-h-[32px] text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="min-h-[32px] text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Progress bar */}
            {(sportGroups.length > 0 ? sportGroups.length : totalSportsCount) > 0 && (
              <div className="mb-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
                  <span>{registeredSportsCount} of {sportGroups.length > 0 ? sportGroups.length : totalSportsCount} registered</span>
                  <span>{Math.round((registeredSportsCount / (sportGroups.length > 0 ? sportGroups.length : totalSportsCount)) * 100)}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${(registeredSportsCount / (sportGroups.length > 0 ? sportGroups.length : totalSportsCount)) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Registration Disabled Banner if Gender or DOB missing */}
            {(!gender || (!dateOfBirth && explicitAge === null) || currentAge === null) && (
              <div className="mb-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-left shadow-2xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-400 rounded-lg shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wide">
                      Sports Event Registration Disabled
                    </h4>
                    <p className="text-xs text-amber-800 dark:text-amber-300 font-medium mt-0.5 leading-relaxed">
                      Please provide {(!gender && !dateOfBirth && explicitAge === null) ? "Gender and Date of Birth" : !gender ? "Gender" : "Date of Birth"} to verify category eligibility and unlock event registration.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openParticipantUpdateModal()}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition-all shadow-2xs flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <span>Update Details</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Grouped sport cards */}
            <div className="space-y-2.5">
              {sportGroups.map((group) => {
                const sportKey = detectSport(group.sportName);
                const cfg = SPORT_CONFIGS[sportKey] || SPORT_CONFIGS.generic;
                const roles = cfg.categories.flatMap(c => c.roles);
                const isExpanded = expandedSports[group.sportName] !== false; // expanded by default
                const isIneligibleExpanded = expandedIneligibleSports[group.sportName] !== undefined
                  ? expandedIneligibleSports[group.sportName]
                  : showAllIneligible;
                const eligibleSelectedCount = group.eligible.filter(e => e.selected).length;
                const isAllEligibleSelected = group.eligible.length > 0 && eligibleSelectedCount === group.eligible.length;

                return (
                  <div key={group.sportName} className="rounded-xl border border-slate-200/80 shadow-2xs">
                    {/* Sport Group Header */}
                    <div
                      className={`px-2.5 py-2.5 sm:px-3 sm:py-2.5 ${group.bgClass} ${isExpanded ? "rounded-t-xl border-b" : "rounded-xl"} flex items-center justify-between gap-2 cursor-pointer select-none transition-colors hover:brightness-98`}
                      onClick={() => toggleSportCollapse(group.sportName)}
                    >
                      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                        {group.eligible.length > 0 && (
                          <div
                            className="flex items-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isAllEligibleSelected}
                              ref={el => {
                                if (el) {
                                  el.indeterminate = eligibleSelectedCount > 0 && !isAllEligibleSelected;
                                }
                              }}
                              onChange={(e) => toggleSportSelectAll(group.sportName, e.target.checked)}
                              title={isAllEligibleSelected ? "Deselect all categories in this sport" : "Select all eligible categories"}
                              className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0"
                            />
                          </div>
                        )}

                        <span className="text-[10px] shrink-0">{group.emoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <h3 className="text-xs font-bold truncate">{group.sportName}</h3>
                            {eligibleSelectedCount > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-600 text-white shadow-2xs">
                                {eligibleSelectedCount} selected
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs opacity-75 mt-0.5">
                            {group.venueName && (
                              <span className="flex items-center gap-0.5">
                                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {group.venueName}
                              </span>
                            )}
                            {group.dateStart && (
                              <span className="flex items-center gap-0.5">
                                <Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {format(new Date(group.dateStart), "MMM d")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        {group.registered.length > 0 && (
                          <span className="hidden sm:inline text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                            {group.registered.length} Reg
                          </span>
                        )}
                        {group.eligible.length + group.registered.length > 0 ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-white/70 border text-slate-700">
                            {group.eligible.length + group.registered.length} {group.eligible.length + group.registered.length === 1 ? "Cat" : "Cats"}
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100/90 border border-slate-200 text-slate-500">
                            {group.ineligible.length} Ineligible
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={isExpanded ? "Collapse sport" : "Expand sport"}
                          className="p-0.5 sm:p-1 rounded-md hover:bg-black/5 text-slate-600 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Category Rows */}
                    {isExpanded && (
                      <div className="divide-y divide-slate-100 bg-white rounded-b-xl">
                        {/* Eligible categories */}
                        {group.eligible.map((ev) => {
                          const eventCats = getCategoriesForSelection(categories, ev);
                          const selectedCat = eventCats.find(c => Number(c.id) === Number(ev.categoryId)) || eventCats[0];
                          const hasError = Boolean(eventErrors[ev.eventId]);
                          const checkClosed = (st?: string | null) => {
                            if (!st) return false;
                            const s = String(st).toUpperCase().trim();
                            return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
                          };
                          const isEvClosed = checkClosed((ev as any)?.registrationStatus)
                            || checkClosed(tournament?.registrationStatus)
                            || checkClosed((tournament as any)?.status);

                          return (
                            <div key={ev.eventId} className={`px-2.5 py-2 sm:px-3 sm:py-2.5 transition-colors ${
                              ev.selected ? "bg-indigo-50/40" : hasError ? "bg-rose-50/30" : "hover:bg-slate-50/50"
                            }`}>
                              <div className="flex items-center gap-2 sm:gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={ev.selected}
                                  disabled={isEvClosed && !isSportsAdminUser}
                                  onChange={() => toggleEventSelection(ev.eventId)}
                                  className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer accent-indigo-600 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                />

                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                                    <span className="text-[10px] font-semibold text-slate-900">{ev.name}</span>
                                    {selectedCat && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium whitespace-nowrap">
                                        {getEventCategoryGenderLabel(selectedCat, ev) ? `${getEventCategoryGenderLabel(selectedCat, ev)} · ` : ""}
                                        {selectedCat.minAge != null && selectedCat.maxAge != null
                                          ? (selectedCat.maxAge >= 90 ? `${selectedCat.minAge}+` : selectedCat.minAge <= 0 ? `U-${selectedCat.maxAge}` : `${selectedCat.minAge}–${selectedCat.maxAge}`)
                                          : (selectedCat.minAge != null ? `${selectedCat.minAge}+` : selectedCat.maxAge != null ? `U-${selectedCat.maxAge}` : "All Ages")
                                        } yrs
                                      </span>
                                    )}
                                  </div>
                                  {eventErrors[ev.eventId] && (
                                    <p className="text-xs text-rose-600 mt-0.5 flex items-center gap-1">
                                      <AlertCircle className="w-3 h-3" /> {eventErrors[ev.eventId]}
                                    </p>
                                  )}
                                </div>

                                <select
                                  value={ev.role}
                                  onChange={(e) => updateEventField(ev.eventId, "role", e.target.value)}
                                  className="hidden sm:block h-8 text-xs font-medium border border-slate-200 rounded-lg px-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-32 shrink-0"
                                >
                                  {roles.map(r => (
                                    <option key={r} value={r}>{r}</option>
                                  ))}
                                </select>

                                {isEvClosed && !isSportsAdminUser ? (
                                  <button
                                    type="button"
                                    disabled
                                    title="Registration is closed for this event"
                                    className="min-h-[32px] px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-xs font-bold cursor-not-allowed opacity-75 flex items-center gap-1 shrink-0"
                                  >
                                    <Lock className="w-3 h-3 text-slate-400" />
                                    <span className="hidden sm:inline">Closed</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleSingleRegister(ev.eventId)}
                                    disabled={registeringEventId === ev.eventId}
                                    className="min-h-[32px] px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition shrink-0"
                                  >
                                    {registeringEventId === ev.eventId ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="w-3 h-3" />
                                    )}
                                    <span className="hidden sm:inline">Register</span>
                                  </button>
                                )}
                              </div>
                              {/* Dropdowns & Options section (participant formats, category bracket & mobile role) */}
                              <div className="mt-1.5 pl-6 sm:pl-6 space-y-2 w-full max-w-full overflow-visible">
                                {/* Participant Type (Format Multi-selection, e.g. Singles, Doubles, Mixed Doubles) */}
                                {ev.availableFormats && ev.availableFormats.length > 0 && (
                                  <div className="w-full max-w-full">
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide">
                                        Participant Type:
                                      </label>
                                      {ev.availableFormats.length > 1 && (
                                        <span className="text-[10px] text-slate-400 font-normal">
                                          (Select one or more)
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {ev.availableFormats.map((fmt) => {
                                        const selectedList = ev.matchTypes || [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")];
                                        const isFmtSelected = selectedList.some(f => f.toUpperCase() === fmt.toUpperCase());
                                        const activeRegs = findAllRegistrationsForParticipant(ev.eventId);
                                        const isFmtRegistered = activeRegs.some(r => {
                                          const rawFmt = (typeof r.matchType === "string" ? r.matchType : Array.isArray(r.matchType) ? r.matchType.join(" ") : String(r.matchType || (r as any).format || "")).toUpperCase().trim();
                                          return rawFmt === fmt.toUpperCase() || (fmt.toUpperCase().includes("DOUBLES") && Boolean(r.partnerId || r.partnerFamilyMemberId));
                                        });
                                        const formatLabel = fmt.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
                                        return (
                                          <button
                                            key={fmt}
                                            type="button"
                                            disabled={isFmtRegistered}
                                            onClick={() => toggleEventFormat(ev.eventId, fmt)}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition select-none border ${
                                              isFmtRegistered
                                                ? "bg-emerald-50 border-emerald-200 text-emerald-800 opacity-80 cursor-not-allowed"
                                                : isFmtSelected
                                                  ? "bg-indigo-50 border-indigo-300 text-indigo-700 shadow-xs cursor-pointer"
                                                  : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                                            }`}
                                            title={isFmtRegistered ? `${formatLabel} format is already registered or confirmed` : undefined}
                                          >
                                            <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition ${
                                              isFmtRegistered
                                                ? "border-emerald-600 bg-emerald-600 text-white"
                                                : isFmtSelected
                                                  ? "bg-indigo-600 border-indigo-600 text-white"
                                                  : "border-slate-300 bg-white"
                                            }`}>
                                              {(isFmtSelected || isFmtRegistered) && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                            </div>
                                            <span>{formatLabel}</span>
                                            {isFmtRegistered && (
                                              <span className="text-[9px] px-1 py-0.2 rounded font-bold uppercase bg-emerald-100 text-emerald-700">
                                                Registered
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                                {/* Doubles / Mixed Doubles Partner Selection */}
                                {((ev.matchTypes && ev.matchTypes.length > 0 ? ev.matchTypes : [ev.matchType || (ev.availableFormats?.[0] || "SINGLES")]).some(f => f.toUpperCase().includes("DOUBLES"))) && (
                                  <div className="w-full mt-2 pt-2 border-t border-slate-100">
                                    <Suspense fallback={<div className="py-1.5 text-xs text-slate-400">Loading partner selector...</div>}>
                                      <SportsPartnerSelector
                                        selectedPartner={ev.partnerInfo}
                                        onChange={(partner) => {
                                          setEventSelections(prev => prev.map(item => {
                                            if (item.eventId === ev.eventId) {
                                              return {
                                                ...item,
                                                partnerInfo: partner,
                                                partnerUserId: partner?.userId || null,
                                                partnerFamilyMemberId: partner?.familyMemberId ? Number(partner.familyMemberId) : null,
                                              };
                                            }
                                            return item;
                                          }));
                                        }}
                                        matchType={
                                          (ev.matchTypes && ev.matchTypes.find(f => f.toUpperCase().includes("DOUBLES"))) ||
                                          (ev.matchType && ev.matchType.toUpperCase().includes("DOUBLES") ? ev.matchType : "DOUBLES")
                                        }
                                        currentGender={gender}
                                        currentUserId={selectedCommunityResident ? Number(selectedCommunityResident.id) : (user?.userId || (user as any)?.id)}
                                        currentFamilyMemberId={selectedCommunityResident ? (familyMemberId ? Number(familyMemberId) : undefined) : (regType === "family" ? familyMemberId : undefined)}
                                        currentUserName={playerName || selectedCommunityResident?.fullName || user?.fullName}
                                        communityId={(selectedCommunityResident as any)?.communityId ?? liveUser?.communityId ?? user?.communityId ?? (tournament as any)?.communityId}
                                        familyMembers={selectedCommunityResident ? communityFamilyMembers : savedFamilyMembers}
                                        disabled={submitting || registeringEventId === ev.eventId}
                                        eventId={ev.eventId}
                                        minAge={ev.minAge}
                                        maxAge={ev.maxAge}
                                        allowHigherAgeCategory={ev.allowHigherAgeCategory ?? true}
                                      />
                                    </Suspense>
                                  </div>
                                )}
                                {/* Team Captain Nomination (Cricket, Football, and other Team Sports) */}
                                {!selectedCommunityResident && regType === "self" && isTeamSport(ev.sportName || ev.name) && (
                                  <div className="w-full mt-2 pt-2 border-t border-slate-100">
                                    <div className="bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-orange-500/5 border border-amber-500/30 rounded-xl p-3 space-y-2.5">
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2">
                                          <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                                            <Crown className="w-3.5 h-3.5 text-amber-600" />
                                          </div>
                                          <div>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="text-[10px] font-bold text-slate-800">
                                                Nominate as Team Captain
                                              </span>
                                              {ev.captainNominationOpen ? (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                                                  Optional
                                                </span>
                                              ) : (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                                                  Closed
                                                </span>
                                              )}
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  toast.info(ev.captainNominationOpen
                                                    ? "Lead a team & participate in the player auction/draft"
                                                    : "Captain nominations are currently closed for this event.");
                                                }}
                                                className="inline-flex text-slate-400 hover:text-amber-600 cursor-pointer p-0.5 active:scale-95"
                                                title="Team Captain Information"
                                                aria-label="Captain nomination information"
                                              >
                                                <Info className="w-3.5 h-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                        </div>

                                        {ev.captainNominationOpen ? (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEventSelections(prev => prev.map(item => {
                                                if (item.eventId === ev.eventId) {
                                                  return { ...item, captainNomination: !item.captainNomination };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                              ev.captainNomination ? "bg-amber-600" : "bg-slate-300"
                                            }`}
                                          >
                                            <span
                                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                                ev.captainNomination ? "translate-x-4" : "translate-x-0"
                                              }`}
                                            />
                                          </button>
                                        ) : (
                                          <span className="text-[11px] font-medium text-slate-400 italic">
                                            Nominations closed
                                          </span>
                                        )}
                                      </div>

                                      {ev.captainNominationOpen && ev.captainNomination && (
                                        <div className="pt-2 border-t border-amber-500/20 animate-in fade-in slide-in-from-top-1 duration-150 space-y-1.5">
                                          <label className="block text-xs font-bold text-slate-700">
                                            Proposed Team Name <span className="text-slate-400 font-normal">(Optional)</span>
                                          </label>
                                          <input
                                            type="text"
                                            placeholder="e.g. Royal Strikers"
                                            value={ev.proposedTeamName || ""}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              setEventSelections(prev => prev.map(item => {
                                                if (item.eventId === ev.eventId) {
                                                  return { ...item, proposedTeamName: val };
                                                }
                                                return item;
                                              }));
                                            }}
                                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-amber-300/80 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {/* Category selection for multi-category events (filtered to only eligible brackets) */}
                                {(() => {
                                  const eligibleEventCats = eventCats.filter(c => checkCategoryEligibility(c, currentAge, gender).eligible);
                                  const displayEventCats = eligibleEventCats.length > 0 ? eligibleEventCats : eventCats;
                                  if (displayEventCats.length <= 1) return null;

                                  return (
                                    <div className="w-full max-w-full">
                                      <label className="sm:hidden block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5">
                                        Age Bracket:
                                      </label>
                                      {/* Desktop Select */}
                                      <select
                                        value={ev.categoryId || ""}
                                        onChange={(e) => updateEventField(ev.eventId, "categoryId", Number(e.target.value))}
                                        className="hidden sm:block box-border h-8 text-xs font-medium border border-slate-200 rounded-lg px-2 bg-white text-slate-700 w-auto min-w-[180px] max-w-full truncate focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                                      >
                                        {displayEventCats.map(c => {
                                          const ageLabel = c.minAge != null && c.maxAge != null
                                            ? (c.maxAge >= 90 ? `${c.minAge}+` : c.minAge <= 0 ? `U-${c.maxAge}` : `${c.minAge}–${c.maxAge}`)
                                            : (c.minAge != null ? `${c.minAge}+` : c.maxAge != null ? `U-${c.maxAge}` : "All");
                                          return (
                                            <option key={c.id} value={c.id} className="text-xs truncate">
                                              {c.name} ({ageLabel} yrs)
                                            </option>
                                          );
                                        })}
                                      </select>
                                      {/* Mobile Custom Trigger Button */}
                                      <button
                                        type="button"
                                        onClick={() => toggleInlinePicker(ev.eventId, "category")}
                                        className="sm:hidden w-full h-8 px-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-300 rounded-lg text-xs font-medium text-slate-800 flex items-center justify-between gap-1.5 transition text-left"
                                      >
                                        <span className="truncate">
                                          {selectedCat?.name || "Select Category"}
                                        </span>
                                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${openInlinePicker?.eventId === ev.eventId && openInlinePicker?.type === "category" ? "rotate-180 text-indigo-600" : ""}`} />
                                      </button>

                                      {/* Full-width inline category options list inside parent div */}
                                      {openInlinePicker?.eventId === ev.eventId && openInlinePicker?.type === "category" && (
                                        <div className="sm:hidden mt-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-xs space-y-1 w-full max-h-56 overflow-y-auto">
                                          {displayEventCats.map(c => {
                                            const isSelected = (ev.categoryId || displayEventCats[0]?.id) === c.id;
                                            const ageLabel = c.minAge != null && c.maxAge != null
                                              ? (c.maxAge >= 90 ? `${c.minAge}+` : c.minAge <= 0 ? `U-${c.maxAge}` : `${c.minAge}–${c.maxAge}`)
                                              : (c.minAge != null ? `${c.minAge}+` : c.maxAge != null ? `U-${c.maxAge}` : "All");
                                            return (
                                              <button
                                                key={c.id}
                                                type="button"
                                                onClick={() => {
                                                  updateEventField(ev.eventId, "categoryId", c.id);
                                                  setOpenInlinePicker(null);
                                                }}
                                                className={`w-full p-2 rounded-lg text-left transition flex items-center justify-between gap-2 ${
                                                  isSelected
                                                    ? "bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold"
                                                    : "hover:bg-slate-50 text-slate-800 border border-transparent"
                                                }`}
                                              >
                                                <div className="min-w-0 flex-1">
                                                  <div className="text-xs font-semibold truncate leading-tight">
                                                    {c.name}
                                                  </div>
                                                  <div className="text-xs mt-0.5 text-slate-500">
                                                    {ageLabel} yrs · Eligible
                                                  </div>
                                                </div>
                                                {isSelected && (
                                                  <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 stroke-[2.5]" />
                                                )}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}

                                {/* Mobile role selection */}
                                <div className="sm:hidden w-full max-w-full">
                                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-0.5">
                                    Playing Role:
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => toggleInlinePicker(ev.eventId, "role")}
                                    className="w-full h-8 px-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-300 rounded-lg text-xs font-medium text-slate-800 flex items-center justify-between gap-1.5 transition text-left"
                                  >
                                    <span className="truncate">
                                      {ev.role || roles[0] || "Select Role"}
                                    </span>
                                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${openInlinePicker?.eventId === ev.eventId && openInlinePicker?.type === "role" ? "rotate-180 text-indigo-600" : ""}`} />
                                  </button>

                                  {/* Full-width inline role options list inside parent div */}
                                  {openInlinePicker?.eventId === ev.eventId && openInlinePicker?.type === "role" && (
                                    <div className="mt-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-xs space-y-1 w-full max-h-56 overflow-y-auto">
                                      {roles.map(r => {
                                        const isSelected = (ev.role || roles[0]) === r;
                                        return (
                                          <button
                                            key={r}
                                            type="button"
                                            onClick={() => {
                                              updateEventField(ev.eventId, "role", r);
                                              setOpenInlinePicker(null);
                                            }}
                                            className={`w-full p-2 rounded-lg text-left transition flex items-center justify-between gap-2 ${
                                              isSelected
                                                ? "bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold"
                                                : "hover:bg-slate-50 text-slate-800 border border-transparent"
                                            }`}
                                          >
                                            <span className="text-[10px] truncate flex-1">{r}</span>
                                            {isSelected && (
                                              <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 stroke-[2.5]" />
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Registered categories */}
                        {group.registered.map((ev) => {
                          const eventCats = getCategoriesForSelection(categories, ev);
                          const selectedCat = eventCats.find(c => Number(c.id) === Number(ev.categoryId)) || eventCats[0];
                          const participantRegs = findAllRegistrationsForParticipant(ev.eventId);
                          const regFormats = participantRegs
                            .map(r => r.matchType || (r as any).format)
                            .filter(Boolean)
                            .map(f => String(f).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase()));
                          const formatBadgeText = regFormats.length > 0 ? regFormats.join(", ") : null;

                          return (
                            <div key={ev.eventId} className="px-2.5 py-2 sm:px-3 sm:py-2.5 bg-emerald-50/30">
                              <div className="flex items-center gap-2 sm:gap-2.5">
                                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                                    <span className="text-[10px] font-semibold text-slate-700">{ev.name}</span>
                                    {selectedCat && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 font-medium whitespace-nowrap">
                                        {getEventCategoryGenderLabel(selectedCat, ev) ? `${getEventCategoryGenderLabel(selectedCat, ev)} · ` : ""}
                                        {selectedCat.minAge != null && selectedCat.maxAge != null
                                          ? (selectedCat.maxAge >= 90 ? `${selectedCat.minAge}+` : selectedCat.minAge <= 0 ? `U-${selectedCat.maxAge}` : `${selectedCat.minAge}–${selectedCat.maxAge}`)
                                          : (selectedCat.minAge != null ? `${selectedCat.minAge}+` : selectedCat.maxAge != null ? `U-${selectedCat.maxAge}` : "All Ages")
                                        } yrs
                                      </span>
                                    )}
                                    {formatBadgeText && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-300 font-semibold whitespace-nowrap">
                                        {formatBadgeText}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                                    <Check className="w-3 h-3 stroke-[2.5]" /> Registered
                                  </span>
                                  {(() => {
                                    const checkClosed = (st?: string | null) => {
                                      if (!st) return false;
                                      const s = String(st).toUpperCase().trim();
                                      return s === "REGISTRATION_CLOSED" || s === "CLOSED" || s === "COMPLETED" || s === "CANCELLED";
                                    };
                                    const isEvClosed = checkClosed((ev as any)?.registrationStatus)
                                      || checkClosed(tournament?.registrationStatus)
                                      || checkClosed((tournament as any)?.status);

                                    if (isEvClosed && !isSportsAdminUser) {
                                      return (
                                        <span
                                          className="px-2 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 text-[10px] font-semibold flex items-center gap-1"
                                          title="Registration is closed for this event"
                                        >
                                          <Lock className="w-3 h-3 text-slate-400" />
                                          <span>Registration Closed</span>
                                        </span>
                                      );
                                    }

                                    return (
                                      <button
                                        type="button"
                                        onClick={() => handleUnregister(ev.eventId, ev.registrationId)}
                                        disabled={unregisteringEventId === ev.eventId}
                                        title="Unregister from this sports event"
                                        className="min-h-[28px] px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 transition active:scale-95"
                                      >
                                        {unregisteringEventId === ev.eventId ? (
                                          <Loader2 className="w-3 h-3 animate-spin text-rose-600" />
                                        ) : (
                                          <UserMinus className="w-3 h-3 text-rose-600" />
                                        )}
                                        <span>Unregister</span>
                                      </button>
                                    );
                                  })()}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Ineligible categories / events for participant */}
                        {group.ineligible.length > 0 && (
                          <div className="border-t border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 rounded-b-xl space-y-2">
                            <button
                              type="button"
                              onClick={() => toggleIneligibleCollapse(group.sportName)}
                              aria-expanded={isIneligibleExpanded}
                              className="w-full flex items-center justify-between gap-2 text-[11px] text-slate-500 font-medium cursor-pointer hover:text-slate-800 transition-colors text-left"
                            >
                              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                <span>Ineligible Events ({group.ineligible.length})</span>
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-600">
                                  {isIneligibleExpanded ? "Hide" : "Show"}
                                </span>
                              </span>
                              <span className="flex items-center gap-1.5 text-[10px] text-slate-400 shrink-0">
                                <span className="hidden sm:inline">
                                  Age: {currentAge !== null ? `${currentAge} yrs` : "Not set"} · Gender: {gender || "Not set"}
                                </span>
                                {isIneligibleExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                                )}
                              </span>
                            </button>
                            {isIneligibleExpanded && (
                              <div className="space-y-1.5 pt-1">
                                {group.ineligible.map((ev) => {
                                  const eventCats = getCategoriesForSelection(categories, ev);
                                  const selectedCat = eventCats.find(c => Number(c.id) === Number(ev.categoryId)) || eventCats[0];
                                  const el = evaluateEventEligibility(ev, categories, currentAge, gender);
                                  return (
                                    <div
                                      key={ev.eventId}
                                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80 text-xs"
                                    >
                                      <div className="min-w-0">
                                        <span className="font-semibold text-slate-800 truncate block sm:inline">{ev.name}</span>
                                        {(ev.categoryName || selectedCat?.name) && (
                                          <span className="text-[10px] text-slate-500 sm:ml-1.5">
                                            ({ev.categoryName || selectedCat?.name})
                                          </span>
                                        )}
                                      </div>
                                      <span
                                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shrink-0"
                                        title={el.reason}
                                      >
                                        {el.badgeText || el.reason || "Ineligible"}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}

                      </div>
                    )}
                  </div>
                );
              })}

              {sportGroups.length === 0 && (
                <div className="p-6 sm:p-8 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-2.5">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 mb-1">
                    {!gender || (!dateOfBirth && explicitAge === null) ? "Participant Details Needed" : "No Eligible Sports Available"}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mb-3">
                    {!gender || (!dateOfBirth && explicitAge === null)
                      ? "Please provide Gender and Date of Birth to check eligibility and view eligible sports."
                      : `There are currently no sports events matching this participant's age (${currentAge ?? "?"} yrs) and gender (${gender || "Not specified"}).`}
                  </p>
                  {(!gender || (!dateOfBirth && explicitAge === null)) && (
                    <button
                      type="button"
                      onClick={() => openParticipantUpdateModal()}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg transition shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Provide Gender &amp; DOB</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky Bottom Bar on Mobile for Instant Registration ── */}
      <div className="fixed bottom-0 left-0 right-0 px-3 py-2.5 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg z-30 md:hidden safe-area-bottom">
        <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
          <div className="min-w-0">
            <div className="text-[13px] font-bold text-slate-900">
              {selectedCount} Sport{selectedCount !== 1 ? "s" : ""} Selected
            </div>
            <div className="text-xs text-slate-500 truncate">
              {playerName || "Participant"} {currentAge !== null ? `· ${currentAge} yrs` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || selectedCount === 0 || !gender || (!dateOfBirth && explicitAge === null) || currentAge === null}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[13px] font-bold shadow-md shadow-indigo-500/20 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0 active:scale-95"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : !gender || (!dateOfBirth && explicitAge === null) || currentAge === null ? (
              <AlertTriangle className="w-4 h-4 text-amber-300" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{!gender || (!dateOfBirth && explicitAge === null) || currentAge === null ? "Provide DOB & Gender" : "Register Now"}</span>
          </button>
        </div>
      </div>

      {/* ── Unified Update Details / Add Family Modal ── */}
      {profileModalState.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 border border-slate-100 relative my-8">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl ${
                  profileModalState.mode === "self" || profileModalState.mode === "community_resident"
                    ? "bg-indigo-50 text-indigo-600"
                    : profileModalState.mode === "family_edit" || profileModalState.mode === "community_family_edit"
                    ? "bg-amber-50 text-amber-600"
                    : "bg-emerald-50 text-emerald-600"
                }`}>
                  {profileModalState.mode === "self" || profileModalState.mode === "community_resident" ? (
                    <User className="w-5 h-5" />
                  ) : profileModalState.mode === "family_edit" || profileModalState.mode === "community_family_edit" ? (
                    <Edit3 className="w-5 h-5" />
                  ) : (
                    <UserPlus className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-sans font-bold text-slate-900 m-0 mb-0">
                    {profileModalState.mode === "self"
                      ? "Update Your Details (Self)"
                      : profileModalState.mode === "community_resident"
                      ? "Update Resident Details"
                      : profileModalState.mode === "family_edit" || profileModalState.mode === "community_family_edit"
                      ? "Update Family Member Details"
                      : "Add Family Member"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {profileModalState.mode === "self" || profileModalState.mode === "community_resident"
                      ? "Gender & DOB are required to verify sports category eligibility"
                      : profileModalState.mode === "family_edit" || profileModalState.mode === "community_family_edit"
                      ? `Update Gender & DOB for ${profileModalState.name || "member"}`
                      : "Add details to register them for sports"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalState(prev => ({ ...prev, open: false }))}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleProfileModalSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="multi-profile-modal-full-name" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="multi-profile-modal-full-name"
                  name="multiProfileFullName"
                  type="text"
                  required
                  value={profileModalState.name}
                  onChange={(e) => setProfileModalState({ ...profileModalState, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full h-10 text-sm border border-slate-200 rounded-xl px-3 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                />
              </div>

              {profileModalState.mode !== "self" && profileModalState.mode !== "community_resident" ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="multi-profile-modal-relation" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                      Relationship <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="multi-profile-modal-relation"
                      name="multiProfileRelation"
                      value={profileModalState.relation}
                      onChange={(e) => {
                        const rel = e.target.value;
                        let autoGender = profileModalState.gender;
                        if (rel === "Wife" || rel === "Mother" || rel === "Daughter" || rel === "Sister") {
                          autoGender = "Female";
                        } else if (rel === "Husband" || rel === "Father" || rel === "Son" || rel === "Brother") {
                          autoGender = "Male";
                        }
                        setProfileModalState({ ...profileModalState, relation: rel, gender: autoGender });
                      }}
                      className="w-full h-10 text-sm border border-slate-200 rounded-xl px-2.5 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
                    >
                      <option value="Son">Son</option>
                      <option value="Daughter">Daughter</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Wife">Wife</option>
                      <option value="Husband">Husband</option>
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Brother">Brother</option>
                      <option value="Sister">Sister</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="multi-profile-modal-gender-member" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                      Gender <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="multi-profile-modal-gender-member"
                      name="multiProfileGender"
                      value={profileModalState.gender}
                      onChange={(e) => setProfileModalState({ ...profileModalState, gender: e.target.value })}
                      className="w-full h-10 text-sm border border-slate-200 rounded-xl px-2.5 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="multi-profile-modal-gender-self" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Gender <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="multi-profile-modal-gender-self"
                    name="multiProfileGender"
                    value={profileModalState.gender}
                    onChange={(e) => setProfileModalState({ ...profileModalState, gender: e.target.value })}
                    className="w-full h-10 text-sm border border-slate-200 rounded-xl px-2.5 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition cursor-pointer"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                    Date of Birth <span className="text-rose-500">*</span>
                  </label>
                  {profileModalState.dob && calculateAge(profileModalState.dob) !== null && (
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {calculateAge(profileModalState.dob)} yrs old
                    </span>
                  )}
                </div>
                <DatePicker
                  value={profileModalState.dob}
                  onChange={(val) => setProfileModalState(prev => ({ ...prev, dob: val || "" }))}
                  max={new Date().toISOString().split("T")[0]}
                  presets={false}
                  placeholder="Select Date of Birth"
                  className="h-10 text-sm rounded-xl px-2.5 bg-slate-50/50 border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="multi-profile-modal-phone" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Phone Number
                  </label>
                  <input
                    id="multi-profile-modal-phone"
                    name="multiProfilePhone"
                    type="tel"
                    value={profileModalState.phone}
                    onChange={(e) => setProfileModalState({ ...profileModalState, phone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full h-10 text-sm border border-slate-200 rounded-xl px-3 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                  />
                </div>

                {profileModalState.mode === "self" || profileModalState.mode === "community_resident" ? (
                  <div>
                    <label htmlFor="multi-profile-modal-flat-no" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                      Flat / Villa No.
                    </label>
                    <input
                      id="multi-profile-modal-flat-no"
                      name="multiProfileFlatNo"
                      type="text"
                      value={profileModalState.flatNo || ""}
                      onChange={(e) => setProfileModalState({ ...profileModalState, flatNo: e.target.value })}
                      placeholder="e.g. A-402"
                      className="w-full h-10 text-sm border border-slate-200 rounded-xl px-3 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="multi-profile-modal-blood-group" className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
                      Blood Group
                    </label>
                    <input
                      id="multi-profile-modal-blood-group"
                      name="multiProfileBloodGroup"
                      type="text"
                      value={profileModalState.bloodGroup || ""}
                      onChange={(e) => setProfileModalState({ ...profileModalState, bloodGroup: e.target.value })}
                      placeholder="e.g. O+, B+"
                      className="w-full h-10 text-sm border border-slate-200 rounded-xl px-3 bg-slate-50/50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
                    />
                  </div>
                )}
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={() => setProfileModalState(prev => ({ ...prev, open: false }))}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfileModal}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
                >
                  {savingProfileModal ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>
                        {profileModalState.mode === "self"
                          ? "Save Profile"
                          : profileModalState.mode === "community_resident"
                          ? "Save Resident Details"
                          : "Save Details"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Toaster richColors position="top-right" />
    </div>
  );
}
