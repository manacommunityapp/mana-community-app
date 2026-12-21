/**
 * Single source of truth for the Mana portal ecosystem.
 *
 * Each portal has its own UI repository, deployment pipeline and host, but
 * shares the same identity service, backend APIs and design system. Keeping
 * the metadata here lets the auth SDK, API SDK, docs and deployment tooling
 * agree on portal identifiers and host keys.
 */
export const PORTAL_IDS = [
  "resident",
  "community-admin",
  "super-admin",
  "vendor",
  "sports",
  "healthcare",
  "service-provider",
  "operations",
] as const;

export type PortalId = (typeof PORTAL_IDS)[number];

/** Workspace names currently used by the existing app's navigation registry. */
export type LegacyMenuWorkspace = "resident" | "operations" | "vendor";

export interface PortalDefinition {
  id: PortalId;
  /** Human readable portal name. */
  name: string;
  description: string;
  /** Target GitHub repository name. */
  repository: string;
  /** Target npm package name for the portal app. */
  packageName: string;
  /** First DNS label / subdomain selected for the portal (domain suffix TBD). */
  hostKey: string;
  /** Main UI modules this portal owns. */
  mainModules: readonly string[];
  /** Existing route groups/pages in mana-community-app that seed this portal. */
  seededFrom: readonly string[];
}

export const PORTALS: Record<PortalId, PortalDefinition> = {
  resident: {
    id: "resident",
    name: "Mana Resident",
    description: "Resident web/mobile experience for community life.",
    repository: "mana-resident-app",
    packageName: "@manacommunityapp/resident-app",
    hostKey: "app",
    mainModules: ["Dashboard", "Community", "Activities", "Marketplace", "Jewellery", "Bookings", "My Mana"],
    seededFrom: ["core resident routes in routes.tsx", "communityRoutes", "financeRoutes (resident views)", "sportsRoutes (resident views)", "marketplace", "jewellery", "foodRoutes", "servicesRoutes", "cpnRoutes"],
  },
  "community-admin": {
    id: "community-admin",
    name: "Mana Community Admin",
    description: "Community administration workspace.",
    repository: "mana-community-admin",
    packageName: "@manacommunityapp/community-admin",
    hostKey: "community-admin",
    mainModules: ["Members", "Finance", "Events", "Facilities", "Complaints", "Reports"],
    seededFrom: ["adminRoutes", "communityRoutes", "financeRoutes (admin views)", "hrmRoutes", "events routes in routes.tsx", "vendorAdminRoutes"],
  },
  "super-admin": {
    id: "super-admin",
    name: "Mana Platform Admin",
    description: "Platform administration across communities and organisations.",
    repository: "mana-super-admin",
    packageName: "@manacommunityapp/super-admin",
    hostKey: "platform",
    mainModules: ["Communities", "Organisations", "Users", "Permissions", "Subscriptions", "Platform Settings"],
    seededFrom: ["superAdminOnly routes in adminRoutes", "platform components", "PlatformOpsDashboard", "ArchitectureDocs", "adtech admin routes"],
  },
  vendor: {
    id: "vendor",
    name: "Mana Vendor Portal",
    description: "Seller, merchant and service business workspace.",
    repository: "mana-vendor-portal",
    packageName: "@manacommunityapp/vendor-portal",
    hostKey: "vendor",
    mainModules: ["Store", "Products", "Inventory", "Orders", "Customers", "Settlements"],
    seededFrom: ["vendorPortalRoutes", "vendorMarketplaceRoutes", "vendorAdminRoutes", "commerce vendor components", "fresh vendor components"],
  },
  sports: {
    id: "sports",
    name: "Mana Sports Portal",
    description: "Sports trainers, academies, tournaments and live scoring.",
    repository: "mana-sports-portal",
    packageName: "@manacommunityapp/sports-portal",
    hostKey: "sports",
    mainModules: ["Academy", "Coaches", "Players", "Sessions", "Attendance", "Tournaments"],
    seededFrom: ["sportsRoutes", "sportsVendor routes in vendorPortalRoutes", "sports-ops components"],
  },
  healthcare: {
    id: "healthcare",
    name: "Mana Healthcare Portal",
    description: "Hospitals, clinics, doctors and diagnostics.",
    repository: "mana-healthcare-portal",
    packageName: "@manacommunityapp/healthcare-portal",
    hostKey: "health",
    mainModules: ["Hospital", "Doctors", "Departments", "Appointments", "Diagnostics"],
    seededFrom: ["healthcare components", "healthcare-ops components", "health pages", "wellness provider views", "health/healthguard routes in routes.tsx"],
  },
  "service-provider": {
    id: "service-provider",
    name: "Mana Service Provider Portal",
    description: "Local service businesses, technicians and work orders.",
    repository: "mana-service-provider-portal",
    packageName: "@manacommunityapp/service-provider-portal",
    hostKey: "partners",
    mainModules: ["Services", "Requests", "Technicians", "Work Orders", "Invoices"],
    seededFrom: ["home-services worker/admin views", "servicesRoutes provider views", "vehicle-care vendor portal"],
  },
  operations: {
    id: "operations",
    name: "Mana Operations",
    description: "Security, reception and field staff workspace.",
    repository: "mana-operations-app",
    packageName: "@manacommunityapp/operations-app",
    hostKey: "ops",
    mainModules: ["Visitor Entry", "Gate Management", "Deliveries", "Staff Tasks"],
    seededFrom: ["visitors/gate/parcels/access routes in routes.tsx", "community-ops components", "guard and guardops components", "parking management"],
  },
};

export const PORTAL_LIST: readonly PortalDefinition[] = PORTAL_IDS.map((id) => PORTALS[id]);

export function getPortal(id: PortalId): PortalDefinition {
  return PORTALS[id];
}

export function isPortalId(value: string): value is PortalId {
  return (PORTAL_IDS as readonly string[]).includes(value);
}
