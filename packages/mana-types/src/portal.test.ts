import { describe, expect, it } from "vitest";
import {
  PORTALS,
  PORTAL_IDS,
  PORTAL_LIST,
  getPortal,
  hasAnyRole,
  hasRole,
  isPortalId,
  normalizeRole,
  parseRoles,
} from "./index";

describe("@manacommunityapp/types portal metadata", () => {
  it("defines all eight Mana portals with unique repos and host keys", () => {
    expect(PORTAL_IDS).toHaveLength(8);
    expect(PORTAL_LIST).toHaveLength(8);
    expect(new Set(PORTAL_LIST.map((p) => p.repository)).size).toBe(8);
    expect(new Set(PORTAL_LIST.map((p) => p.hostKey)).size).toBe(8);
    for (const portal of PORTAL_LIST) {
      expect(portal.repository.startsWith("mana-")).toBe(true);
      expect(portal.mainModules.length).toBeGreaterThan(0);
    }
  });

  it("looks up portals and validates ids", () => {
    expect(getPortal("vendor").hostKey).toBe("vendor");
    expect(PORTALS["super-admin"].hostKey).toBe("platform");
    expect(isPortalId("operations")).toBe(true);
    expect(isPortalId("unknown")).toBe(false);
  });
});

describe("@manacommunityapp/types role helpers", () => {
  it("normalises role names and parses comma-separated + array shapes", () => {
    expect(normalizeRole(" role_admin ")).toBe("ADMIN");
    expect(parseRoles("ROLE_ADMIN, member", ["ADMIN", "VENDOR"])).toEqual(["ADMIN", "VENDOR", "MEMBER"]);
  });

  it("checks single and multiple roles", () => {
    expect(hasRole("ROLE_VENDOR", [], "VENDOR")).toBe(true);
    expect(hasAnyRole(null, ["GUARD", "STAFF"], ["STAFF", "SECURITY"])).toBe(true);
    expect(hasAnyRole("USER", [], ["STAFF", "GUARD"])).toBe(false);
  });
});
