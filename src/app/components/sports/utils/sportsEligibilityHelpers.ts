/**
 * Shared sports participant gender inference & category eligibility helpers.
 * Extracted from SportsRegister so SportsMultiRegister can load without bundling SportsRegister.
 */

export interface CategoryEligibilityResult {
  eligible: boolean;
  isGenderMismatch: boolean;
  isOverAge: boolean;
  isUnderAge: boolean;
  isAgeUnknown: boolean;
  minAge: number | null;
  maxAge: number | null;
  requiredGender: "MALE" | "FEMALE" | "MIXED" | "ALL" | null;
  warningMsg: string;
}

export function normalizeGender(gender: string | null | undefined): "MALE" | "FEMALE" | "OTHER" | "" {
  if (!gender) return "";
  const g = String(gender).trim().toUpperCase();
  if (["MALE", "M", "MEN", "MENS", "MEN'S", "MAN", "BOY", "BOYS", "GENTLEMEN"].includes(g)) return "MALE";
  if (["FEMALE", "F", "WOMEN", "WOMENS", "WOMEN'S", "WOMAN", "GIRL", "GIRLS", "LADIES"].includes(g)) return "FEMALE";
  return "OTHER";
}

export function inferGender(
  member?: { gender?: string | null; relation?: string | null; name?: string | null } | null,
  primaryUserGender?: string | null
): string {
  if (!member) return "";
  const rel = (member.relation || "").trim().toLowerCase();

  if (member.gender && String(member.gender).trim()) {
    const norm = normalizeGender(member.gender);
    if (norm === "FEMALE") return "Female";
    if (norm === "MALE") return "Male";
    return String(member.gender).trim();
  }

  const femaleRelations = [
    "wife", "mother", "daughter", "sister", "grandmother", "aunt", "niece", "mom",
    "sister-in-law", "daughter-in-law", "mother-in-law", "girl", "female", "lady", "woman", "women"
  ];
  if (femaleRelations.some(r => rel.includes(r))) {
    return "Female";
  }

  const maleRelations = [
    "husband", "father", "son", "brother", "grandfather", "uncle", "nephew", "dad",
    "brother-in-law", "son-in-law", "father-in-law", "boy", "male", "gentleman", "man", "men"
  ];
  if (maleRelations.some(r => rel.includes(r))) {
    return "Male";
  }

  if (rel.includes("spouse") || rel.includes("partner")) {
    const pGen = (primaryUserGender || "Male").toLowerCase();
    return pGen.startsWith("m") ? "Female" : "Male";
  }

  const nameLower = (member.name || "").trim().toLowerCase();
  if (nameLower) {
    if (nameLower.includes("(female)") || nameLower.includes("(f)") || nameLower.includes("(girl)") || /\b(female|girl|women|woman)\b/i.test(nameLower)) {
      return "Female";
    }
    if (nameLower.includes("(male)") || nameLower.includes("(m)") || nameLower.includes("(boy)") || /\b(male|boy|men|man)\b/i.test(nameLower)) {
      return "Male";
    }
  }

  return "";
}

export function checkCategoryEligibility(
  categoryOrEvent: {
    name?: string | null;
    categoryName?: string | null;
    gender?: string | null;
    minAge?: number | null;
    maxAge?: number | null;
    categories?: any[] | null;
    allowedGenders?: string[] | null;
  } | null | undefined,
  participantAge: number,
  participantGender: string
): CategoryEligibilityResult {
  if (!categoryOrEvent) {
    return {
      eligible: true,
      isGenderMismatch: false,
      isOverAge: false,
      isUnderAge: false,
      isAgeUnknown: false,
      minAge: null,
      maxAge: null,
      requiredGender: null,
      warningMsg: "",
    };
  }

  const text = `${categoryOrEvent.categoryName || ""} ${categoryOrEvent.name || ""}`.toLowerCase();

  // 1. Parse Min & Max Age (convert any string/number safely)
  let minAge: number | null = categoryOrEvent.minAge != null && !isNaN(Number(categoryOrEvent.minAge))
    ? Number(categoryOrEvent.minAge)
    : null;
  let maxAge: number | null = categoryOrEvent.maxAge != null && !isNaN(Number(categoryOrEvent.maxAge))
    ? Number(categoryOrEvent.maxAge)
    : null;

  if (minAge == null && maxAge == null) {
    const catText = (categoryOrEvent.categoryName || "").toLowerCase();
    const underMatch = catText.match(/(?:under|below|u)[-_\s]*(\d+)|(?:<|<=)\s*(\d+)/i) || text.match(/(?:under|below|u)[-_\s]*(\d+)|(?:<|<=)\s*(\d+)/i);
    const plusMatch = catText.match(/(?:above|over|>|>=)[-_\s]*(\d+)|(\d+)[-_\s]*(?:\+|plus|above|and above|and over|& above|& over|over|>|>=)/i) || text.match(/(?:above|over|>|>=)[-_\s]*(\d+)|(\d+)[-_\s]*(?:\+|plus|above|and above|and over|& above|& over|over|>|>=)/i);
    const rangeMatch = catText.match(/(?:between\s+)?(\d+)\s*(?:-|–|to)\s*(\d+)/i) || text.match(/(?:between\s+)?(\d+)\s*(?:-|–|to)\s*(\d+)/i);

    if (rangeMatch) {
      minAge = parseInt(rangeMatch[1], 10);
      maxAge = parseInt(rangeMatch[2], 10);
    } else if (underMatch) {
      maxAge = parseInt(underMatch[1] || underMatch[2], 10);
    } else if (plusMatch) {
      minAge = parseInt(plusMatch[1] || plusMatch[2], 10);
    } else if (/\b(kids?|childrens?)\b/i.test(catText || text)) {
      maxAge = 16;
    } else if (/\b(seniors?|veterans?)\b/i.test(catText || text)) {
      minAge = 45;
    }
  }

  // 2. Parse Required Gender
  let requiredGender: "MALE" | "FEMALE" | "MIXED" | "ALL" | null = null;
  const rawGender = normalizeGender(categoryOrEvent.gender);
  if (rawGender === "MALE") {
    requiredGender = "MALE";
  } else if (rawGender === "FEMALE") {
    requiredGender = "FEMALE";
  } else if (Array.isArray(categoryOrEvent.allowedGenders) && categoryOrEvent.allowedGenders.length > 0) {
    const normAllowed = categoryOrEvent.allowedGenders.map(g => normalizeGender(g)).filter(Boolean);
    if (normAllowed.length === 1 && (normAllowed[0] === "MALE" || normAllowed[0] === "FEMALE")) {
      requiredGender = normAllowed[0];
    }
  }

  if (!requiredGender) {
    // Check keywords in categoryName first (priority), then full text — female FIRST to avoid 'men' matching inside 'women'
    const catText = (categoryOrEvent.categoryName || "").toLowerCase();
    const isCatFemale = /\b(womens?|woman|females?|girls?|ladies)('s)?\b/i.test(catText);
    const isCatMale = !isCatFemale && /(?<![a-z])(mens?|man\b|males?|boys?|gentlemen)('s)?\b/i.test(catText);
    const isCatMixed = /\b(mixed|mix)\b/i.test(catText);

    if (isCatMixed) {
      requiredGender = "MIXED";
    } else if (isCatFemale) {
      requiredGender = "FEMALE";
    } else if (isCatMale) {
      requiredGender = "MALE";
    } else {
      const isFemale = /\b(womens?|woman|females?|girls?|ladies)('s)?\b/i.test(text);
      const isMale = !isFemale && /(?<![a-z])(mens?|man\b|males?|boys?|gentlemen)('s)?\b/i.test(text);
      const isMixed = /\b(mixed|mix)\b/i.test(text);

      if (isMixed) requiredGender = "MIXED";
      else if (isFemale) requiredGender = "FEMALE";
      else if (isMale) requiredGender = "MALE";
      else if (/\b(open|general|all)\b/i.test(text)) requiredGender = "ALL";
    }
  }

  const pGender = normalizeGender(participantGender);
  let isGenderMismatch = false;
  if (requiredGender && requiredGender !== "MIXED" && requiredGender !== "ALL") {
    if (!pGender) {
      isGenderMismatch = true;
    } else if (requiredGender === "MALE" && pGender !== "MALE") {
      isGenderMismatch = true;
    } else if (requiredGender === "FEMALE" && pGender !== "FEMALE") {
      isGenderMismatch = true;
    }
  }

  let isOverAge = false;
  let isUnderAge = false;
  let isAgeUnknown = false;
  let warningMsg = "";

  const pAge = Number(participantAge) || 0;

  if (pAge > 0) {
    if (maxAge != null && pAge > maxAge) {
      isOverAge = true;
      warningMsg = `Participant age (${pAge}y) exceeds maximum limit for this category (Max: ${maxAge} yrs).`;
    } else if (minAge != null && pAge < minAge) {
      isUnderAge = true;
      warningMsg = `Participant age (${pAge}y) is below minimum age requirement (${minAge}+ yrs).`;
    } else if (minAge == null && pAge < 4 && !/\b(baby|infant|toddler)\b/i.test(text)) {
      isUnderAge = true;
      warningMsg = `Participant age (${pAge}y) is below minimum sports participation age (4+ yrs).`;
    }
  } else if (minAge != null || maxAge != null) {
    isAgeUnknown = true;
    warningMsg = `Age not set in profile. Add date of birth or age to verify eligibility for this age group (${
      minAge != null && maxAge != null ? `${minAge}–${maxAge} yrs` : minAge != null ? `${minAge}+ yrs` : `Under ${maxAge} yrs`
    }).`;
  }

  if (isGenderMismatch) {
    const requiredLabel = requiredGender === "FEMALE" ? "Female" : requiredGender === "MALE" ? "Male" : requiredGender;
    const currentLabel = pGender === "FEMALE" ? "Female" : pGender === "MALE" ? "Male" : participantGender || "unspecified";
    warningMsg = !pGender
      ? `Category requires ${requiredLabel} participant, but gender is not set in profile.`
      : `Category requires ${requiredLabel} participant, but selected profile is ${currentLabel}.`;
  }

  if (isGenderMismatch || isOverAge || isUnderAge || isAgeUnknown) {
    return {
      eligible: false,
      isGenderMismatch,
      isOverAge,
      isUnderAge,
      isAgeUnknown,
      minAge,
      maxAge,
      requiredGender,
      warningMsg,
    };
  }

  if (Array.isArray(categoryOrEvent.categories) && categoryOrEvent.categories.length > 0 && minAge == null && maxAge == null && !requiredGender) {
    const subCategories: any[] = categoryOrEvent.categories;
    const subResults = subCategories.map(sub => checkCategoryEligibility(sub, participantAge, participantGender));
    const anyEligible = subResults.some(r => r.eligible);
    if (anyEligible) {
      const matchingSub = subResults.find(r => r.eligible);
      return matchingSub || {
        eligible: true,
        isGenderMismatch: false,
        isOverAge: false,
        isUnderAge: false,
        isAgeUnknown: false,
        minAge: null,
        maxAge: null,
        requiredGender: null,
        warningMsg: "",
      };
    } else {
      const isAllGenderMismatch = subResults.every(r => r.isGenderMismatch);
      const isAllOverAge = subResults.every(r => r.isOverAge);
      const isAllUnderAge = subResults.every(r => r.isUnderAge);
      const isAllAgeUnknown = subResults.every(r => r.isAgeUnknown);
      return {
        eligible: false,
        isGenderMismatch: isAllGenderMismatch,
        isOverAge: isAllOverAge,
        isUnderAge: isAllUnderAge,
        isAgeUnknown: isAllAgeUnknown,
        minAge: subResults[0]?.minAge ?? null,
        maxAge: subResults[0]?.maxAge ?? null,
        requiredGender: subResults[0]?.requiredGender ?? null,
        warningMsg: subResults[0]?.warningMsg || "No eligible category for selected participant",
      };
    }
  }

  const eligible = !isGenderMismatch && !isOverAge && !isUnderAge && !isAgeUnknown;

  return {
    eligible,
    isGenderMismatch,
    isOverAge,
    isUnderAge,
    isAgeUnknown,
    minAge,
    maxAge,
    requiredGender,
    warningMsg,
  };
}
