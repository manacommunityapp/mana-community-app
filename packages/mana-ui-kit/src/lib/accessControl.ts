export type AccessAction = "VIEW" | "CREATE" | "EDIT" | "DELETE" | "APPROVE";

export interface AccessPermission {
  key: string;
  subject: string;
  action: AccessAction;
}

export interface AccessModule {
  key: string;
  label: string;
  /** False when the society has the module switched off, so its permissions do nothing for now. */
  enabled: boolean;
  permissions: AccessPermission[];
}

export interface AccessRole {
  name: string;
  permissions: string[];
  userCount: number;
  /** SOCIETY: set for this society. SHARED: the platform's template. BUILT_IN: the app's defaults. */
  source: "SOCIETY" | "SHARED" | "BUILT_IN";
  /** Whether clearing the permissions set here leaves shared or built-in ones to go back to. */
  resettable: boolean;
  /** Comes with the app or from the shared templates. Only other roles can be deleted. */
  standard: boolean;
}

export interface AccessPerson {
  id: number;
  name: string;
  detail: string;
  roles: string[];
}

/** One change to a role, or to what a person holds. */
export interface AccessChange {
  id: number;
  kind: "ROLE_CREATED" | "ROLE_DELETED" | "PERMISSIONS_CHANGED" | "PERMISSIONS_RESET" | "PERSON_ROLES_CHANGED" | "PERSON_PERMISSIONS_CHANGED"
    | "TEMPORARY_ROLE_GIVEN" | "TEMPORARY_ROLE_CHANGED" | "TEMPORARY_ROLE_ENDED" | "TEMPORARY_ROLE_EXPIRED";
  role: string | null;
  personId: number | null;
  personName: string | null;
  added: string[];
  removed: string[];
  /** The last day of a temporary role. */
  until?: string | null;
  /** Null when nobody was signed in, or the account is gone. */
  changedBy: string | null;
  changedAt: string;
}

export interface AccessChangePage {
  content: AccessChange[];
  page: number;
  totalElements: number;
  totalPages: number;
}

/** A role someone holds until a date, on top of their own. */
export interface TemporaryRole {
  id: number;
  personId: number;
  /** Null in a person's own list, and when the account is gone. */
  personName: string | null;
  role: string;
  /** The first and the last day it applies, such as 2027-01-31. */
  from: string;
  until: string;
  /** False while the first day is still to come. */
  started: boolean;
  /** Making it permanent clears the permissions given to this person individually. */
  replacesOwnPermissions: boolean;
  givenBy: string | null;
}

/** Someone asking for a role in their society. */
export interface AccessRequest {
  id: number;
  role: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "DECLINED" | "WITHDRAWN";
  /** The last day it is wanted, or was given, for. Null means without an end date. */
  until?: string | null;
  askedAt: string;
  personId: number;
  /** Null in a person's own list, and when the account is gone. */
  personName: string | null;
  currentRoles: string[];
  /** Approving without an end date clears the permissions given to this person individually. */
  replacesOwnPermissions: boolean;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
}

export interface AccessRequestPage {
  content: AccessRequest[];
  page: number;
  totalElements: number;
  totalPages: number;
}

/** One round of deciding who keeps which role. */
export interface AccessReview {
  id: number;
  startedAt: string;
  /** Null when it started by itself, or the account is gone. */
  startedBy: string | null;
  /** The last day to decide. Nothing is taken away when it passes. */
  dueOn: string;
  finishedAt: string | null;
  finishedBy: string | null;
  kept: number;
  removed: number;
  /** Still to decide; in a finished review, those that nobody decided. */
  open: number;
}

export interface AccessReviewOverview {
  current: AccessReview | null;
  /** The last finished ones, newest first. */
  past: AccessReview[];
  /** How often one starts by itself; null when it does not. */
  everyMonths: number | null;
  nextOn: string | null;
}

export interface AccessReviewItem {
  id: number;
  personId: number;
  /** Null when the account is gone. */
  personName: string | null;
  home: string | null;
  /** Null for the permissions given to the person individually. */
  role: string | null;
  permissions: string[];
  otherRoles: string[];
  /** The account is switched off. */
  accountOff: boolean;
  /** False when it was lost in another way since the review started. */
  held: boolean;
  /** About the person looking, so another administrator decides it. */
  mine: boolean;
  /** Removing the role also removes the permissions given to this person individually. */
  replacesOwnPermissions: boolean;
  decision: "KEEP" | "REMOVE" | "GONE" | null;
  decidedBy: string | null;
  decidedAt: string | null;
}

export const ACCESS_ACTIONS: readonly { action: AccessAction; label: string }[] = [
  { action: "VIEW", label: "View" },
  { action: "CREATE", label: "Create" },
  { action: "EDIT", label: "Edit & manage" },
  { action: "DELETE", label: "Delete" },
  { action: "APPROVE", label: "Approve" },
];

export interface PermissionRow {
  subject: string;
  cells: Record<AccessAction, AccessPermission[]>;
}

/** "Bookings" and "Booking" are one row, so its view, create and delete permissions sit side by side. */
function subjectId(subject: string): string {
  return subject.toLowerCase().replace(/ies$/, "y").replace(/s$/, "");
}

export function permissionRows(permissions: readonly AccessPermission[]): PermissionRow[] {
  const rows = new Map<string, PermissionRow>();
  for (const permission of permissions) {
    const id = subjectId(permission.subject);
    let row = rows.get(id);
    if (!row) {
      row = { subject: permission.subject, cells: { VIEW: [], CREATE: [], EDIT: [], DELETE: [], APPROVE: [] } };
      rows.set(id, row);
    }
    row.cells[permission.action].push(permission);
  }
  return [...rows.values()];
}

/** Permissions a role holds that the server's list does not know. They must survive a save unless removed by hand. */
export function unlistedPermissions(held: Iterable<string>, modules: readonly AccessModule[]): string[] {
  const known = new Set(modules.flatMap((module) => module.permissions.map((permission) => permission.key)));
  return [...held].filter((key) => !known.has(key)).sort();
}

export function permissionChanges(before: readonly string[], after: ReadonlySet<string>) {
  const held = new Set(before);
  return {
    added: [...after].filter((key) => !held.has(key)).sort(),
    removed: [...held].filter((key) => !after.has(key)).sort(),
  };
}

/** Keeps the modules and permissions that match the search by name or action. A module's own name brings all of it. */
export function searchModules(modules: readonly AccessModule[], query: string): AccessModule[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [...modules];
  return modules.flatMap((module) => {
    if (module.label.toLowerCase().includes(wanted)) return [module];
    const permissions = module.permissions.filter((permission) =>
      permission.key.toLowerCase().includes(wanted) || permission.action.toLowerCase() === wanted);
    return permissions.length ? [{ ...module, permissions }] : [];
  });
}

/** SPORTS_ADMIN reads as "Sports admin". */
export function roleLabel(name: string): string {
  const words = name.replace(/[_\s]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The role that is given to whoever is to run a society. */
export const ADMINISTRATOR_ROLE = "COMMUNITY_ADMIN";
const RUNS_THE_SOCIETY: ReadonlySet<string> = new Set(["ADMIN", "SOCIETY_ADMIN", ADMINISTRATOR_ROLE, "SUPER_ADMIN"]);

/** Whether the role opens everything in the society. */
export function runsTheSociety(role: string | null): boolean {
  return role !== null && RUNS_THE_SOCIETY.has(role);
}

export function messageOf(cause: unknown): string {
  return cause instanceof Error && cause.message ? cause.message : "Something went wrong. Please try again.";
}

/** Today where the reader is, such as 2027-01-31. */
export function today(daysLater = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + daysLater);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** A day, or the day of a moment, as the reader writes it. */
export function dayLabel(value: string): string {
  // A bare day would be read as midnight in London, which is the day before in some places.
  const when = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(when.getTime()) ? value : when.toLocaleDateString(undefined, { dateStyle: "medium" });
}

/** What happened, as a heading: "Gardener: permissions changed". */
export function changeTitle(change: AccessChange): string {
  const role = change.role ? roleLabel(change.role) : "Role";
  const person = change.personName ?? "Someone who has left";
  switch (change.kind) {
    case "ROLE_CREATED": return `${role}: created`;
    case "ROLE_DELETED": return `${role}: deleted`;
    case "PERMISSIONS_CHANGED": return `${role}: permissions changed`;
    case "PERMISSIONS_RESET": return `${role}: went back to the standard settings`;
    case "PERSON_ROLES_CHANGED": return `${person}: roles changed`;
    case "PERSON_PERMISSIONS_CHANGED": return `${person}: own permissions changed`;
    case "TEMPORARY_ROLE_GIVEN": return `${person}: ${role} until ${dayLabel(change.until ?? "")}`;
    case "TEMPORARY_ROLE_CHANGED": return `${person}: ${role} now until ${dayLabel(change.until ?? "")}`;
    case "TEMPORARY_ROLE_ENDED": return `${person}: ${role} ended early`;
    case "TEMPORARY_ROLE_EXPIRED": return `${person}: ${role} ended after its last day`;
  }
}

/** Role names are stored in capitals with underscores. Null when the name cannot be used. */
export function roleNameFrom(input: string): string | null {
  const name = input.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return /^[A-Z][A-Z0-9_]{1,48}$/.test(name) && !name.startsWith("ROLE_") ? name : null;
}
