import { type Page } from "@playwright/test";
import { CANONICAL_MODULES } from "../../../src/constants/modules";
import * as permissions from "../../../src/constants/permissions";

export const ALL_MODULES = CANONICAL_MODULES.map((module) => module.key);
export const ALL_PERMISSIONS = Object.values(permissions).filter((value): value is string => typeof value === "string");

export interface Person {
  roles: string[];
  permissions: string[];
  enabledModules: string[];
}

export const PEOPLE = {
  /** Sees everything, in a community that has every module switched on. */
  superAdmin: { roles: ["SUPER_ADMIN"], permissions: ALL_PERMISSIONS, enabledModules: ALL_MODULES },
  /** A resident nobody has given any permission to, in a community with every module. */
  residentWithoutPermissions: { roles: ["RESIDENT"], permissions: [], enabledModules: ALL_MODULES },
  /** Holds every permission and non-super-admin role, but the community has no modules. */
  residentWithoutModules: { roles: ["RESIDENT", "VENDOR", "SPORTS_ADMIN"], permissions: ALL_PERMISSIONS, enabledModules: [] },
} satisfies Record<string, Person>;

function profileOf(person: Person) {
  return {
    id: 1,
    userId: "1",
    name: "Asha Rao",
    fullName: "Asha Rao",
    email: "asha@manacommunity.test",
    phone: "9999999999",
    communityId: 1,
    communityName: "Test Community",
    gender: "FEMALE",
    dateOfBirth: "1990-04-15",
    block: "A",
    flatNo: "101",
    role: person.roles.join(","),
    ...person,
    menuPermissions: [],
  };
}

/** What the fake server says when nobody has told it anything more specific. */
export type Mood =
  /** Lists are empty and single records do not exist, as in a community that has just been created. */
  | "empty"
  /** Everything except signing in answers 503. */
  | "down";

/** Requests to our own API, not the app's source files (the dev server has `/src/.../api/...`). */
export const isApi = (url: URL) => /^\/api(\/|$)/.test(url.pathname);

export async function signIn(page: Page, person: Person, mood: Mood = "empty"): Promise<void> {
  const profile = profileOf(person);
  await page.addInitScript((user) => {
    localStorage.setItem("mana_user", JSON.stringify(user));
    localStorage.setItem(
      "mana_consent_banner_v1",
      JSON.stringify({ analytics: false, marketing: false, version: "2026-10-27-v1", timestamp: new Date().toISOString() }),
    );
  }, profile);
  await answerApi(page, mood);
  await page.route((url) => isApi(url) && /\/users\/(me|profile)$/.test(url.pathname), (route) => route.fulfill({ json: profile }));
  await page.route((url) => isApi(url) && url.pathname.startsWith("/api/auth/"), (route) => route.fulfill({ json: { user: profile } }));
}

/** Answers for someone who is not signed in. */
export async function signedOut(page: Page): Promise<void> {
  await answerApi(page, "empty");
  await page.route((url) => isApi(url) && /\/(users\/me|auth\/refresh.*)$/.test(url.pathname), (route) =>
    route.fulfill({ status: 401, json: { message: "Not signed in" } }),
  );
}

const EMPTY_PAGE = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: 20,
  last: true,
  first: true,
  empty: true,
};

/**
 * Endpoints whose real backend contract is a singleton JSON object (dashboard, summary, wallet,
 * profile, KYC, test suite snapshot, etc.) rather than a top-level array. In a brand-new community
 * with no record yet, returning 404 (not `[]`) matches real REST behavior without feeding an array
 * into object-expecting screens.
 */
const SINGLETON_OBJECT_PATH =
  /(?:^|\/)(?:dashboard|dashboard-stats|summary|fitness-summary|earnings|earnings-summary|stats|analytics|revenue|business-revenue|wallet|balance|kyc|reputation|profile|my-profile|commerce-profile|integrations|inbound-config|billing|payroll|audit|handover|profiling|finops|localization|manifest|bundles|overview|metrics|status|health|logs|ops|basket|daily-basket|wellness-basket|commute|responder|ambulance|trust-safety|safety|fm|guard-ops|mobile-engineering|erp-audit|asset-audit|test-automation|platform-ops|live|score|scores|scoreboard|state|detail|details)(?:\/|$)|\/(?:me|my)$|-test\/|\/test\//i;

const SUB_RESOURCE_OF_ID = /\/\d+\//;

const PAGINATED_COLLECTION_PATH =
  /\/(?:audit-logs|forum|marketplace\/donations|lost-found|disputes)(?:\/|$)/i;

async function answerApi(page: Page, mood: Mood): Promise<void> {
  // Nothing a test does may leave this computer: other sites, live connections and the real API.
  await page.route((url) => url.hostname !== "localhost", (route) => route.abort());
  await page.routeWebSocket(/.*/, () => {});
  await page.route(isApi, (route) => {
    if (mood === "down") return route.fulfill({ status: 503, json: { message: "Service unavailable" } });
    if (route.request().method() !== "GET") return route.fulfill({ json: {} });
    const parsed = new URL(route.request().url());
    const { pathname, searchParams } = parsed;
    if (/\/\d+$/.test(pathname) || SUB_RESOURCE_OF_ID.test(pathname)) {
      return route.fulfill({ status: 404, json: { message: "Not found" } });
    }
    if (searchParams.has("page") || searchParams.has("size")) {
      return route.fulfill({ json: EMPTY_PAGE });
    }
    if (SINGLETON_OBJECT_PATH.test(pathname) && !/fitness-summary\/week$/i.test(pathname)) {
      return route.fulfill({ status: 404, json: { message: "Not found" } });
    }
    if (PAGINATED_COLLECTION_PATH.test(pathname)) {
      return route.fulfill({ json: EMPTY_PAGE });
    }
    return route.fulfill({ json: [] });
  });
}
