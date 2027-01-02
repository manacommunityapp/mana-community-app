import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AccessControlView, MyAccessView } from "./index";
import { reviewedLabel, reviewResult } from "./components/AccessReviews";
import { periodLabel } from "./components/TemporaryRoles";
import { changeTitle, dayLabel, today, permissionChanges, permissionRows, roleLabel, roleNameFrom, runsTheSociety, searchModules, unlistedPermissions, type AccessChange, type AccessModule } from "./lib/accessControl";

const modules: AccessModule[] = [
  { key: "BOOKINGS", label: "Bookings", enabled: true, permissions: [
    { key: "View Amenities", subject: "Amenities", action: "VIEW" },
    { key: "Book Amenity", subject: "Amenity", action: "CREATE" },
    { key: "Approve Bookings", subject: "Bookings", action: "APPROVE" },
    { key: "Moderate Bookings", subject: "Bookings", action: "APPROVE" },
  ] },
  { key: "NOTICES", label: "Notices", enabled: false, permissions: [{ key: "Delete Notice", subject: "Notice", action: "DELETE" }] },
];

describe("access control", () => {
  it("puts singular and plural names of one thing in one row", () => {
    const rows = permissionRows(modules[0].permissions);
    expect(rows.map((row) => row.subject)).toEqual(["Amenities", "Bookings"]);
    expect(rows[0].cells.VIEW[0].key).toBe("View Amenities");
    expect(rows[0].cells.CREATE[0].key).toBe("Book Amenity");
  });

  it("keeps permissions the list does not know", () => {
    expect(unlistedPermissions(["View Amenities", "Old Right"], modules)).toEqual(["Old Right"]);
  });

  it("reports what a save would add and remove", () => {
    expect(permissionChanges(["A", "B"], new Set(["B", "C"]))).toEqual({ added: ["C"], removed: ["A"] });
  });

  it("searches module names and permissions", () => {
    expect(searchModules(modules, "notices")).toEqual([modules[1]]);
    expect(searchModules(modules, "approve").map((m) => m.permissions.length)).toEqual([2]);
    expect(searchModules(modules, "zzz")).toEqual([]);
  });

  it("reads and writes role names", () => {
    expect(roleLabel("SPORTS_ADMIN")).toBe("Sports admin");
    expect(roleNameFrom(" Pool attendant ")).toBe("POOL_ATTENDANT");
    expect(roleNameFrom("ROLE_ADMIN")).toBeNull();
    expect(roleNameFrom("x")).toBeNull();
  });

  it("says what a change was about", () => {
    const change: AccessChange = { id: 1, kind: "PERMISSIONS_CHANGED", role: "POOL_ATTENDANT", personId: null, personName: null, added: ["View Feed"], removed: [], changedBy: "Asha Rao", changedAt: "2026-12-27T10:00:00" };
    expect(changeTitle(change)).toBe("Pool attendant: permissions changed");
    expect(changeTitle({ ...change, kind: "PERSON_ROLES_CHANGED", role: null, personId: 4, personName: "Ravi Kumar" })).toBe("Ravi Kumar: roles changed");
    expect(changeTitle({ ...change, kind: "PERSON_ROLES_CHANGED", role: null, personId: 4 })).toBe("Someone who has left: roles changed");
  });

  it("names temporary roles with their days", () => {
    const change: AccessChange = { id: 1, kind: "TEMPORARY_ROLE_GIVEN", role: "TREASURER", personId: 4, personName: "Ravi Kumar", added: [], removed: [], until: "2027-01-31", changedBy: null, changedAt: "2026-12-27T10:00:00" };
    expect(changeTitle(change)).toBe(`Ravi Kumar: Treasurer until ${dayLabel("2027-01-31")}`);
    expect(dayLabel("2027-01-31")).toContain("31");
    expect(changeTitle({ ...change, kind: "TEMPORARY_ROLE_ENDED", until: null })).toBe("Ravi Kumar: Treasurer ended early");
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(periodLabel({ from: "2027-01-05", until: "2027-01-31", started: false })).toBe(`from ${dayLabel("2027-01-05")} until ${dayLabel("2027-01-31")}`);
  });

  it("names what a review decided", () => {
    expect(reviewedLabel({ role: "SPORTS_ADMIN" })).toBe("Sports admin");
    expect(reviewedLabel({ role: null })).toBe("Individual permissions");
    expect(reviewResult({ kept: 3, removed: 1, open: 0 })).toBe("3 kept, 1 removed");
    expect(reviewResult({ kept: 3, removed: 1, open: 2 })).toBe("3 kept, 1 removed, 2 not decided and left as they were");
  });

  it("knows who runs the society", () => {
    expect(["COMMUNITY_ADMIN", "ADMIN", "SPORTS_ADMIN", "USER", null].map(runsTheSociety)).toEqual([true, true, false, false, false]);
  });

  it("starts by loading", () => {
    const client = { getCatalogue: async () => modules, getRoles: async () => [], createRole: async () => {}, saveRole: async () => {}, deleteRole: async () => {} };
    expect(renderToStaticMarkup(<AccessControlView client={client} scope="platform" />)).toContain("Loading roles");
    const mine = { getRequestableRoles: async () => [], getMyRequests: async () => [], getMyTemporaryRoles: async () => [], askForRole: async () => {}, withdrawRequest: async () => {} };
    expect(renderToStaticMarkup(<MyAccessView client={mine} />)).toContain("Loading access requests");
  });
});
