import {
  VIEW_EVENTS,
  REGISTER_EVENT,
  MANAGE_EVENT_FORMS,
  VIEW_EVENT_FORMS,
  MANAGE_EVENT_DASHBOARD,
  VIEW_EVENT_DASHBOARD,
  VIEW_EVENT_ADMIN_DASHBOARD,
  VIEW_EVENT_SCHEDULE,
  VIEW_EVENT_REGISTRATION,
  VIEW_EVENT_PEOPLE,
  VIEW_EVENT_FUNDRAISING,
  VIEW_EVENT_OPERATIONS,
  VIEW_EVENT_MEDIA,
  VIEW_EVENT_GALLERY,
  VIEW_EVENT_REPORTS,
} from "../../../constants/permissions";
import type { ElementType } from "react";

export interface EventNavItem {
  to: string;
  label: string;
  icon?: ElementType;
  end?: boolean;
  /** Any one of these permissions makes the nav item visible. */
  anyPermissions: string[];
  adminOnly?: boolean;
  superAdminOnly?: boolean;
}

export interface NavPermissionContext {
  hasPermission: (permission: string) => boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

/**
 * Single source of truth for which events tabs are visible. Kept pure so it can be unit-tested
 * and so route guards stay aligned with the nav.
 */
export const EVENT_NAV_ITEMS: EventNavItem[] = [
  { to: "/events",                   label: "Dashboard",         end: true, anyPermissions: [VIEW_EVENT_DASHBOARD, VIEW_EVENTS] },
  { to: "/events/member-flow",       label: "Member Flow",       superAdminOnly: true, anyPermissions: [MANAGE_EVENT_DASHBOARD, VIEW_EVENT_ADMIN_DASHBOARD] },
  { to: "/events/schedule",          label: "Events & Schedule", anyPermissions: [VIEW_EVENT_SCHEDULE, VIEW_EVENTS] },
  { to: "/events/registration",      label: "Registration",      anyPermissions: [VIEW_EVENT_REGISTRATION, REGISTER_EVENT, VIEW_EVENTS] },
  { to: "/events/forms",             label: "Forms",             adminOnly: true, anyPermissions: [MANAGE_EVENT_FORMS, VIEW_EVENT_FORMS] },
  { to: "/events/pooja",             label: "Pooja Seva",        anyPermissions: [REGISTER_EVENT, VIEW_EVENTS] },
  { to: "/events/meals",             label: "Meal Tokens",       anyPermissions: [REGISTER_EVENT, VIEW_EVENTS] },
  { to: "/events/people",            label: "People",            anyPermissions: [VIEW_EVENT_PEOPLE, VIEW_EVENTS] },
  { to: "/events/fundraising",       label: "Fundraising",       anyPermissions: [VIEW_EVENT_FUNDRAISING, VIEW_EVENTS] },
  { to: "/events/operations",        label: "Operations",        anyPermissions: [VIEW_EVENT_OPERATIONS, VIEW_EVENTS] },
  { to: "/events/media",             label: "Media",             anyPermissions: [VIEW_EVENT_MEDIA, VIEW_EVENT_GALLERY, VIEW_EVENTS] },
  { to: "/events/reports",           label: "Reports",           anyPermissions: [VIEW_EVENT_REPORTS, VIEW_EVENT_MEDIA] },
  { to: "/events/dashboard-preview", label: "User View",         adminOnly: true, anyPermissions: [VIEW_EVENTS, REGISTER_EVENT] },
  { to: "/events/access",            label: "Access Control",    adminOnly: true, anyPermissions: [MANAGE_EVENT_DASHBOARD, VIEW_EVENT_ADMIN_DASHBOARD, VIEW_EVENT_DASHBOARD] },
];

export function isEventNavItemVisible(item: EventNavItem, ctx: NavPermissionContext): boolean {
  if (item.superAdminOnly && !ctx.isSuperAdmin) return false;
  if (item.adminOnly && !ctx.isAdmin) return false;
  return item.anyPermissions.some(permission => ctx.hasPermission(permission));
}

export function getVisibleEventNavItems(ctx: NavPermissionContext): EventNavItem[] {
  return EVENT_NAV_ITEMS.filter(item => isEventNavItemVisible(item, ctx));
}
