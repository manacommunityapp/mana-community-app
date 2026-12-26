import { EVENT_PERMISSION_MATRIX } from "../../../constants/permissions";

const EVENT_PERMISSIONS: ReadonlySet<string> = new Set(
  EVENT_PERMISSION_MATRIX.filter((row) => !row.isGroupHeader)
    .flatMap((row) => [row.view, row.createEdit, row.delete])
    .filter((key): key is string => Boolean(key)),
);

interface RolePermissions {
  name: string;
  permissions: Iterable<string>;
}

export function eventPermissionsOf(permissions: Iterable<string>): string[] {
  return [...permissions].filter((key) => EVENT_PERMISSIONS.has(key));
}

/**
 * What to send for each role whose event permissions were changed. The server replaces a role's whole list, so
 * everything the role holds outside events goes back with it. Roles left alone are not sent.
 */
export function eventRoleSaves(edited: readonly RolePermissions[], stored: readonly RolePermissions[]) {
  return edited.flatMap(({ name, permissions }) => {
    const role = stored.find((entry) => entry.name.toUpperCase() === name.toUpperCase());
    if (!role) return [];
    const held = [...role.permissions];
    const before = new Set(eventPermissionsOf(held));
    const after = new Set(eventPermissionsOf(permissions));
    if (before.size === after.size && [...after].every((key) => before.has(key))) return [];
    return [{ name: role.name, permissions: [...held.filter((key) => !EVENT_PERMISSIONS.has(key)), ...after] }];
  });
}
