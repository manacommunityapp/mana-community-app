/**
 * Core permission keys shared across portals.
 *
 * Mirrors the existing frontend `src/constants/permissions.ts` and Java
 * `PermissionConstants.java`. The full catalogue stays in each portal until
 * it is moved to the shared types package; these keys are the ones used for
 * cross-portal workspace access decisions and shared contracts.
 */
export type Permission = string;

// Community / resident
export const VIEW_FEED = "View Feed";
export const VIEW_MARKETPLACE = "View Marketplace";
export const CREATE_LISTING = "Create Listing";
export const VIEW_EVENTS = "View Events";
export const VIEW_RESOURCE_BOOKING = "View Resource Booking";
export const REGISTER_EVENT = "Register Event";
export const VIEW_NOTICES = "View Notices";
export const VIEW_TICKETS = "View Tickets";
export const MANAGE_TICKETS = "Manage Tickets";
export const VIEW_FINANCE = "View Finance";
export const VIEW_POLLS = "View Polls";
export const VIEW_JOBS = "View Jobs";
export const VIEW_EMERGENCY = "View Emergency";
export const VIEW_HOME_SERVICE = "View Home Service";
export const VIEW_MAINTENANCE_DUES = "View Maintenance Dues";
export const PAY_MAINTENANCE_DUES = "Pay Maintenance Dues";

// Sports
export const VIEW_SPORTS_MAIN = "View Sports Main";
export const VIEW_SPORTS_MENU = "View Sports Menu";
export const CREATE_EDIT_SPORTS_MAIN = "Create/Edit Sports Main";
export const VIEW_EVENT_REGISTRATIONS = "View Event Registrations";
export const VIEW_LIVE_AUCTION = "View Live Auction";
export const VIEW_TEAMS_DASHBOARD = "View Teams Dashboard";

// Administration
export const VIEW_ADMIN = "View Admin";
export const VIEW_ADMIN_DASHBOARD = "View Admin Dashboard";
export const MANAGE_COMMUNITIES = "Manage Communities";
export const MANAGE_ROLES = "Manage Roles";
export const VERIFY_KYC = "Verify KYC";
export const BULK_UPLOAD = "Bulk Upload";

// Vendors / commerce
export const VIEW_VENDOR_MANAGEMENT = "View Vendor Management";
export const MANAGE_VENDORS = "Manage Vendors";
export const VIEW_COMMERCE_VENDORS = "View Commerce Vendors";
export const VIEW_COMMERCE_PRODUCTS = "View Commerce Products";
export const VIEW_COMMERCE_ORDERS = "View Commerce Orders";
export const VIEW_COMMERCE_INVENTORY = "View Commerce Inventory";
export const MANAGE_COMMERCE_INVENTORY = "Manage Commerce Inventory";
export const VIEW_COMMERCE_SETTLEMENTS = "View Commerce Settlements";
export const VIEW_COMMERCE_ANALYTICS = "View Commerce Analytics";

// Service platform
export const VIEW_SERVICE_CATALOG = "View Service Catalog";
export const VIEW_SERVICE_PROVIDERS = "View Service Providers";
export const VIEW_SERVICE_REQUESTS = "View Service Requests";
export const VIEW_WORK_ORDERS = "View Work Orders";
export const MANAGE_WORKER = "Manage Worker";

// Healthcare (reserved for the healthcare portal)
export const VIEW_HEALTHCARE_ADMIN = "View Healthcare Admin";
export const MANAGE_HEALTHCARE = "Manage Healthcare";

// Operations / security
export const VIEW_VISITORS = "View Visitors";
export const MANAGE_GATE = "Manage Gate";
export const VIEW_SAFETY = "View Safety";
export const VIEW_PARKING = "View Parking";
export const MANAGE_PARKING = "Manage Parking";
export const VIEW_GUARDS = "View Guards";
export const MANAGE_GUARDS = "Manage Guards";
