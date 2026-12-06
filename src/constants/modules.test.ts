import { describe, expect, it } from "vitest";
import {
  CANONICAL_MODULES,
  DEFAULT_MODULE_ALIASES,
  getModuleDisplayLabel,
  isModuleEnabledForUser,
  resolveCanonicalModuleKey,
  syncModuleCatalog,
} from "./modules";

describe("Canonical v2 Module Catalog (Web)", () => {
  it("resolves all Web routes.tsx module keys to registered canonical modules", () => {
    const webRouteKeys = [
      "ACADEMY", "ADMIN", "ADMIN_HUB", "AMENITY_MGMT", "BOOKINGS", "COMMERCE",
      "COMMUNITY_FEED", "COMMUNITY_GRAPH", "COMMUNITY_MGMT", "COMMUNITY_OFFERS",
      "COMMUNITY_PINS", "CPOS", "EMERGENCY", "ENTERTAINMENT", "EVENTS", "FINANCE_MGMT",
      "FOOD_OS", "GOVERNANCE", "GROUP_BUYING", "GUARDS", "HEALTH", "HELPDESK",
      "HELPDESK_MGMT", "HOME_SERVICES", "HRM", "IOT_MGMT", "JEWELLERY", "JOBS",
      "MANA_PAY", "MANAKIT_TOOLS", "MARKETPLACE", "MOVIES", "NOTICES", "PARKING",
      "PARKING_MGMT", "PAYMENTS", "POLLS", "SAFETY", "SERVICE_PLATFORM", "SPORTS",
      "TRIPS", "VENDOR_MANAGEMENT", "VISITORS",
    ];
    const canonicalSet = new Set(CANONICAL_MODULES.map((m) => m.key));

    for (const key of webRouteKeys) {
      expect(canonicalSet.has(resolveCanonicalModuleKey(key))).toBe(true);
    }
    expect(Object.keys(DEFAULT_MODULE_ALIASES).length).toBeGreaterThan(20);
  });

  it("matches canonical and alias keys bidirectionally without parent leakage", () => {
    expect(isModuleEnabledForUser(["ENTERTAINMENT"], "MOVIES")).toBe(true);
    expect(isModuleEnabledForUser(["MOVIES"], "ENTERTAINMENT")).toBe(true);
    expect(isModuleEnabledForUser(["PARKING"], "PARKING_MGMT")).toBe(true);
    expect(isModuleEnabledForUser(["VISITORS"], "PARKING")).toBe(false);
    expect(isModuleEnabledForUser(["VISITORS"], "GUARDS")).toBe(false);
    expect(isModuleEnabledForUser(["COMMUNITY_MGMT"], "GOVERNANCE")).toBe(false);
    expect(isModuleEnabledForUser(["FINANCE_MGMT"], "PERSONAL_FINANCE")).toBe(false);
  });

  it("returns friendly labels and supports runtime catalog sync", () => {
    expect(getModuleDisplayLabel("GOVERNANCE")).toBe("Governance & AGM");
    expect(getModuleDisplayLabel("PARKING_MGMT")).toBe("Parking, ANPR & EV");

    syncModuleCatalog({
      version: "v2",
      modules: [
        ...CANONICAL_MODULES,
        { key: "CUSTOM_PILOT", label: "Custom Pilot Module", category: "PILOT", sortOrder: 99 },
      ],
      aliases: { PILOT_ALIAS: "CUSTOM_PILOT" },
    });

    expect(resolveCanonicalModuleKey("PILOT_ALIAS")).toBe("CUSTOM_PILOT");
    expect(isModuleEnabledForUser(["CUSTOM_PILOT"], "PILOT_ALIAS")).toBe(true);
    expect(getModuleDisplayLabel("PILOT_ALIAS")).toBe("Custom Pilot Module");
  });
});
