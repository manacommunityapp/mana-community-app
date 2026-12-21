/**
 * Role constants and helpers mirrored from the shared backend
 * (PermissionConstants.java) and the existing frontend constants.
 */

// System and community roles
export const ROLE_SUPER_ADMIN = "SUPER_ADMIN";
export const ROLE_ADMIN = "ADMIN";
export const ROLE_COMMUNITY_ADMIN = "COMMUNITY_ADMIN";
export const ROLE_SOCIETY_ADMIN = "SOCIETY_ADMIN";
export const ROLE_ESTATE_MANAGER = "ESTATE_MANAGER";
export const ROLE_FACILITY_MANAGER = "FACILITY_MANAGER";
export const ROLE_FACILITY_ADMIN = "FACILITY_ADMIN";
export const ROLE_MANAGER = "MANAGER";
export const ROLE_SPORTS_ADMIN = "SPORTS_ADMIN";
export const ROLE_EVENT_ADMIN = "EVENT_ADMIN";
export const ROLE_MEMBER = "MEMBER";
export const ROLE_USER = "USER";
export const ROLE_VENDOR = "VENDOR";
export const ROLE_VENDOR_ADMIN = "VENDOR_ADMIN";
export const ROLE_SPORTS_VENDOR = "SPORTS_VENDOR";
export const ROLE_CASHIER = "CASHIER";
export const ROLE_STAFF = "STAFF";

// Security / operations roles (accepted by the operations screens)
export const ROLE_GUARD = "GUARD";
export const ROLE_SECURITY = "SECURITY";
export const ROLE_SECURITY_GUARD = "SECURITY_GUARD";
export const ROLE_SECURITY_STAFF = "SECURITY_STAFF";

// Healthcare roles (reserved for the healthcare portal).
export const ROLE_DOCTOR = "DOCTOR";
export const ROLE_HOSPITAL_ADMIN = "HOSPITAL_ADMIN";
export const ROLE_HEALTHCARE_ADMIN = "HEALTHCARE_ADMIN";

// Local service provider roles (reserved for the service provider portal).
export const ROLE_SERVICE_PROVIDER = "SERVICE_PROVIDER";
export const ROLE_WORKER = "WORKER";
export const ROLE_TECHNICIAN = "TECHNICIAN";

// Event-specific custom roles
export const ROLE_EVENT_COORDINATOR = "EVENT_COORDINATOR";
export const ROLE_EVENT_VOLUNTEER = "EVENT_VOLUNTEER";
export const ROLE_PRIEST = "PRIEST";
export const ROLE_TICKET_CHECKER = "TICKET_CHECKER";
export const ROLE_FUNDRAISING_MANAGER = "FUNDRAISING_MANAGER";
export const ROLE_MEDIA_TEAM = "MEDIA_TEAM";

/** Role names are normalised to upper case without a `ROLE_` prefix. */
export type RoleName = string;

export const ADMIN_ROLES: readonly RoleName[] = [
  ROLE_ADMIN,
  ROLE_COMMUNITY_ADMIN,
  ROLE_SUPER_ADMIN,
];

export const STAFF_ADMIN_ROLES: readonly RoleName[] = [
  ROLE_ADMIN,
  ROLE_SUPER_ADMIN,
  ROLE_COMMUNITY_ADMIN,
  ROLE_SOCIETY_ADMIN,
  ROLE_ESTATE_MANAGER,
  ROLE_FACILITY_MANAGER,
  ROLE_FACILITY_ADMIN,
  ROLE_MANAGER,
  ROLE_STAFF,
];

export const SECURITY_DESK_ROLES: readonly RoleName[] = [
  ...STAFF_ADMIN_ROLES,
  ROLE_GUARD,
  ROLE_SECURITY,
  ROLE_SECURITY_GUARD,
  ROLE_SECURITY_STAFF,
];

export const VENDOR_ROLES: readonly RoleName[] = [
  ROLE_VENDOR,
  ROLE_VENDOR_ADMIN,
  ROLE_SPORTS_VENDOR,
];

export function normalizeRole(role: string): RoleName {
  return role.trim().toUpperCase().replace(/^ROLE_/, "");
}

/**
 * Accepts either shape the backend returns: a comma-separated `role` string
 * and/or a `roles` array. Returns de-duplicated, normalised role names.
 */
export function parseRoles(role?: string | null, roles?: readonly string[] | null): RoleName[] {
  const raw: string[] = [];
  if (Array.isArray(roles)) raw.push(...roles);
  if (typeof role === "string" && role.trim()) raw.push(...role.split(","));
  const seen = new Set<RoleName>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const normalized = normalizeRole(item);
    if (normalized) seen.add(normalized);
  }
  return [...seen];
}

export function hasRole(role: string | null | undefined, roles: readonly string[] | null | undefined, expected: string): boolean {
  return parseRoles(role, roles).includes(normalizeRole(expected));
}

export function hasAnyRole(role: string | null | undefined, roles: readonly string[] | null | undefined, expected: readonly string[]): boolean {
  const held = parseRoles(role, roles);
  return expected.some((candidate) => held.includes(normalizeRole(candidate)));
}
