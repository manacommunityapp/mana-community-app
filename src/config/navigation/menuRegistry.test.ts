import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALL_MENU_ITEMS,
  DEFAULT_PINNED_MENU_IDS,
  MENU_SECTIONS,
  getAvailableWorkspaces,
  getVisibleMenuSections,
  getVisibleSearchItems,
  isMenuItemVisible,
  type MenuVisibilityContext,
} from "./menuRegistry";
import {
  VIEW_ADMIN,
  VIEW_EVENTS,
  VIEW_FEED,
  VIEW_SPORTS_MENU,
} from "../../constants/permissions";

function makeCtx(overrides: Partial<MenuVisibilityContext> = {}): MenuVisibilityContext {
  return {
    communityId: 1,
    enabledModules: [
      "COMMUNITY_FEED",
      "VISITORS",
      "SAFETY",
      "EMERGENCY",
      "TRIPS",
      "EVENTS",
      "NOTICES",
      "FINANCE_MGMT",
      "PAYMENTS",
      "BOOKINGS",
      "HOME_SERVICES",
      "PARKING",
      "HELPDESK",
      "PERSONAL_FINANCE",
      "CPOS",
      "DISCOVER",
      "HEALTH",
      "INSURANCE",
      "SPORTS",
      "ENTERTAINMENT",
      "SOCIAL_CIRCLES",
      "MANAKIT_TOOLS",
      "POLLS",
      "MARKETPLACE",
      "COMMUNITY_OFFERS",
      "FOOD_OS",
      "ACADEMY",
      "EDUCATION",
      "GROUP_BUYING",
      "SERVICE_PLATFORM",
      "JOBS",
      "GOVERNANCE",
      "JEWELLERY",
      "COMMUNITY_MGMT",
      "VENDOR_MANAGEMENT",
      "HRM",
      "IOT_MGMT",
      "ADMIN_HUB",
    ],
    permissions: [VIEW_FEED, VIEW_SPORTS_MENU, VIEW_EVENTS],
    menuPermissions: [],
    role: "MEMBER",
    roles: ["MEMBER"],
    isAdmin: false,
    isSuperAdmin: false,
    isAnyAdmin: false,
    isVendor: false,
    ...overrides,
  };
}

function collectDeclaredRoutePaths(): string[] {
  const routingDir = path.resolve(import.meta.dirname, "../../app/routing");
  const routesFile = path.resolve(import.meta.dirname, "../../app/routes.tsx");
  const files = [
    routesFile,
    ...readdirSync(routingDir)
      .filter((name) => name.endsWith(".tsx") || name.endsWith(".ts"))
      .map((name) => path.join(routingDir, name)),
  ];

  const paths: string[] = ["/"];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const match of src.matchAll(/path:\s*"([^"]+)"/g)) {
      paths.push(match[1]);
    }
  }
  return paths;
}

describe("menuRegistry", () => {
  it("has unique menu item IDs and valid default pinned IDs", () => {
    const ids = ALL_MENU_ITEMS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    const idSet = new Set(ids);
    for (const pinId of DEFAULT_PINNED_MENU_IDS) {
      expect(idSet.has(pinId)).toBe(true);
    }
  });

  it("maps every non-action menu item to a declared route in routes.tsx or routing/*", () => {
    const declaredPaths = collectDeclaredRoutePaths();
    const declaredSet = new Set(declaredPaths);

    const missing: string[] = [];
    for (const item of ALL_MENU_ITEMS) {
      if (item.actionId) continue;
      if (item.to === "/") continue;

      const pathname = item.to.split("?")[0];
      const trimmed = pathname.replace(/^\//, "");
      const [topSegment] = trimmed.split("/");
      const hasExactOrTopMatch =
        declaredSet.has(trimmed) ||
        declaredSet.has(topSegment) ||
        declaredPaths.some((p) => p.endsWith(trimmed));

      if (!hasExactOrTopMatch) {
        missing.push(`${item.id} -> ${item.to}`);
      }
    }

    expect(missing).toEqual([]);
  });

  it("fails closed for module-gated items before enabledModules loads", () => {
    const ctx = makeCtx({ enabledModules: undefined, isSuperAdmin: false });
    const feed = ALL_MENU_ITEMS.find((i) => i.id === "core.feed")!;
    const profile = ALL_MENU_ITEMS.find((i) => i.id === "personal.profile")!;

    expect(isMenuItemVisible(feed, ctx)).toBe(false);
    // Personal utility without a module requirement stays available
    expect(isMenuItemVisible(profile, ctx)).toBe(true);
  });

  it("allows unscoped SuperAdmin bypass even when enabledModules is undefined", () => {
    const ctx = makeCtx({
      communityId: null,
      enabledModules: undefined,
      isSuperAdmin: true,
      isAdmin: true,
      isAnyAdmin: true,
    });
    const feed = ALL_MENU_ITEMS.find((i) => i.id === "core.feed")!;
    const arch = ALL_MENU_ITEMS.find((i) => i.id === "admin.architecture")!;

    expect(isMenuItemVisible(feed, ctx)).toBe(true);
    expect(isMenuItemVisible(arch, ctx)).toBe(true);
  });

  it("enforces Tier-1 menuPermissions and social-hub aliases when populated", () => {
    const ctx = makeCtx({
      menuPermissions: [
        {
          id: 1,
          roleId: 2,
          roleName: "MEMBER",
          menuId: 10,
          menuKey: "kitty-party",
          menuLabel: "Social Circles",
          canView: true,
          canAdd: false,
          canUpdate: false,
          canDelete: false,
        },
        {
          id: 2,
          roleId: 2,
          roleName: "MEMBER",
          menuId: 11,
          menuKey: "sports",
          menuLabel: "Sports",
          canView: false,
          canAdd: false,
          canUpdate: false,
          canDelete: false,
        },
      ],
    });

    const socialHub = ALL_MENU_ITEMS.find((i) => i.id === "social.social-hub")!;
    const sports = ALL_MENU_ITEMS.find((i) => i.id === "social.sports")!;

    expect(isMenuItemVisible(socialHub, ctx)).toBe(true);
    expect(isMenuItemVisible(sports, ctx)).toBe(false);
  });

  it("restricts Supplier Quotations to VENDOR role and Admin Hub to admins", () => {
    const memberCtx = makeCtx();
    const vendorCtx = makeCtx({ role: "VENDOR", roles: ["VENDOR"], isVendor: true });
    const adminCtx = makeCtx({
      role: "ADMIN",
      roles: ["ADMIN"],
      isAdmin: true,
      isAnyAdmin: true,
      permissions: [VIEW_FEED, VIEW_ADMIN],
    });

    const rfq = ALL_MENU_ITEMS.find((i) => i.id === "living.supplier-quotations")!;
    const adminHub = ALL_MENU_ITEMS.find((i) => i.id === "admin.hub")!;
    const arch = ALL_MENU_ITEMS.find((i) => i.id === "admin.architecture")!;

    expect(isMenuItemVisible(rfq, memberCtx)).toBe(false);
    expect(isMenuItemVisible(rfq, vendorCtx)).toBe(true);

    expect(isMenuItemVisible(adminHub, memberCtx)).toBe(false);
    expect(isMenuItemVisible(adminHub, adminCtx)).toBe(true);
    expect(isMenuItemVisible(arch, adminCtx)).toBe(false);
  });

  it("filters workspaces and search queries accurately", () => {
    const memberCtx = makeCtx();
    expect(getAvailableWorkspaces(memberCtx)).toEqual(["all", "resident"]);

    const adminCtx = makeCtx({
      role: "ADMIN",
      roles: ["ADMIN"],
      isAdmin: true,
      isAnyAdmin: true,
      permissions: [VIEW_FEED, VIEW_ADMIN],
    });
    expect(getAvailableWorkspaces(adminCtx)).toEqual(["all", "resident", "operations"]);

    const opsSections = getVisibleMenuSections(adminCtx, {
      workspace: "operations",
      sidebarOnly: true,
    });
    const opsIds = opsSections.flatMap((s) => s.items.map((i) => i.id));
    expect(opsIds).toContain("admin.hub");
    expect(opsIds).not.toContain("wealth.fd");

    const goldSearch = getVisibleMenuSections(memberCtx, { query: "24k" })
      .flatMap((s) => s.items.map((i) => i.id));
    expect(goldSearch).toContain("wealth.gold");

    const searchItems = getVisibleSearchItems(memberCtx);
    expect(searchItems.some((i) => i.id === "social.directory")).toBe(true);
    expect(searchItems.some((i) => i.id === "wealth.fd")).toBe(true);
    expect(searchItems.some((i) => i.id === "personal.family")).toBe(true);
    expect(searchItems.some((i) => i.id === "personal.security")).toBe(true);
    expect(searchItems.some((i) => i.id === "personal.notifications")).toBe(true);
    expect(searchItems.some((i) => i.id === "personal.privacy")).toBe(true);
  });

  it("folds Jewellery under Commerce & Network and keeps deep account links off the primary sidebar", () => {
    expect(MENU_SECTIONS.some((s) => s.id === "jewellery")).toBe(false);
    const commerce = MENU_SECTIONS.find((s) => s.id === "commerce")!;
    expect(commerce.items.some((i) => i.id === "jewellery.studio")).toBe(true);
    expect(commerce.items.some((i) => i.id === "commerce.marketplace-orders")).toBe(true);
    expect(commerce.items.some((i) => i.id === "commerce.marketplace-sell")).toBe(true);

    const ctx = makeCtx();
    const sidebarIds = getVisibleMenuSections(ctx, { sidebarOnly: true })
      .flatMap((s) => s.items.map((i) => i.id));
    expect(sidebarIds).toContain("jewellery.studio");
    expect(sidebarIds).not.toContain("personal.family");
    expect(sidebarIds).not.toContain("personal.security");
    expect(sidebarIds).not.toContain("commerce.marketplace-orders");
  });
});
