import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AccessControlView } from "./index";
import { permissionChanges, permissionRows, roleLabel, roleNameFrom, searchModules, unlistedPermissions, type AccessModule } from "./lib/accessControl";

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

  it("starts by loading", () => {
    const client = { getCatalogue: async () => modules, getRoles: async () => [], createRole: async () => {}, saveRole: async () => {}, deleteRole: async () => {} };
    expect(renderToStaticMarkup(<AccessControlView client={client} scope="platform" />)).toContain("Loading roles");
  });
});
