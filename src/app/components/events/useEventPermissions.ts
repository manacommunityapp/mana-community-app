import { useAuth } from "../../../contexts/AuthContext";
import {
  CREATE_EVENT,
  CREATE_EDIT_EVENT_SCHEDULE,
  DELETE_EVENT_FORMS,
  DELETE_EVENT_SCHEDULE,
  EXPORT_EVENT_REGISTRATION,
  MANAGE_EVENT_DASHBOARD,
  MANAGE_EVENT_FORMS,
  MANAGE_EVENT_FUNDRAISING,
  MANAGE_EVENT_MEDIA,
  MANAGE_EVENT_NOTIFICATIONS,
  MANAGE_EVENT_OPERATIONS,
  MANAGE_EVENT_PEOPLE,
  MANAGE_EVENT_REGISTRATION,
  SEND_EVENT_NOTIFICATIONS,
} from "../../../constants/permissions";

/**
 * Maps the granular event permissions from constants/permissions.ts to readable action flags.
 * Super admins implicitly have every permission; other roles must be granted the permission
 * string returned by /users/me. Admin roles are not blanket-allowed here so view-only users
 * with an admin-sounding role stay read-only unless explicitly granted manage permissions.
 */
export function useEventPermissions() {
  const { hasPermission, isSuperAdmin } = useAuth();

  const can = (permission: string) => isSuperAdmin || hasPermission(permission);

  return {
    canCreateEvent: can(CREATE_EVENT),
    canManageDashboard: can(MANAGE_EVENT_DASHBOARD),
    canManageSchedule: can(CREATE_EDIT_EVENT_SCHEDULE),
    canDeleteSchedule: can(DELETE_EVENT_SCHEDULE),
    canManageRegistrations: can(MANAGE_EVENT_REGISTRATION),
    canExportRegistrations: can(EXPORT_EVENT_REGISTRATION),
    canManagePeople: can(MANAGE_EVENT_PEOPLE),
    canManageFundraising: can(MANAGE_EVENT_FUNDRAISING),
    canManageOperations: can(MANAGE_EVENT_OPERATIONS),
    canManageMedia: can(MANAGE_EVENT_MEDIA),
    canSendNotifications: can(SEND_EVENT_NOTIFICATIONS),
    canManageNotifications: can(MANAGE_EVENT_NOTIFICATIONS),
    canManageForms: can(MANAGE_EVENT_FORMS),
    canDeleteForms: can(DELETE_EVENT_FORMS),
  };
}
