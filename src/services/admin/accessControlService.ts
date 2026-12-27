import type { AccessChangePage, AccessControlClient, AccessModule, AccessPerson, AccessRequest, AccessRequestPage, AccessRole, MyAccessClient } from "@manacommunityapp/ui-kit";
import type { UserResponse } from "../../types/api";
import { apiClient } from "../common/apiClient";
import { userService } from "../common/userService";

type PersonFields = Pick<UserResponse, "id"> & Partial<Pick<UserResponse, "fullName" | "email" | "phone" | "block" | "flatNo" | "role" | "roles">>;

function toPerson(user: PersonFields): AccessPerson {
  const home = [user.block, user.flatNo].filter(Boolean).join("-");
  return {
    id: user.id,
    name: user.fullName || user.email || user.phone || `User ${user.id}`,
    detail: [home, user.email || user.phone].filter(Boolean).join(" · "),
    roles: user.roles?.length ? user.roles : (user.role ?? "").split(",").map((role) => role.trim()).filter(Boolean),
  };
}

const rolePath = (name: string) => `/roles/${encodeURIComponent(name)}`;

/** Calls behind the shared role management page. The server decides whose roles the caller may manage. */
export const accessControlService = {
  getCatalogue: () => apiClient.get<AccessModule[]>("/roles/catalogue"),
  getRoles: () => apiClient.get<AccessRole[]>("/roles/details"),
  createRole: async (name: string) => { await userService.createRole(name); },
  saveRole: (name: string, permissions: string[]) => apiClient.put<void>(`${rolePath(name)}/permissions`, permissions),
  deleteRole: (name: string) => apiClient.delete<void>(rolePath(name)),
  getRoleHolders: async (name: string) => (await apiClient.get<PersonFields[]>(`${rolePath(name)}/users`)).map(toPerson),
  searchPeople: async (search: string) => (await userService.getUsersPaged({ page: 0, size: 25, search })).content.map(toPerson),
  setPersonRoles: async (id: number, roles: string[]) => { await userService.updateUserRole(id, roles); },
  getHistory: (role: string | null, page: number) =>
    apiClient.get<AccessChangePage>(`/roles/history?page=${page}&size=25${role ? `&role=${encodeURIComponent(role)}` : ""}`),
  getRequests: (openOnly: boolean, page: number) =>
    apiClient.get<AccessRequestPage>(`/access-requests?open=${openOnly}&page=${page}&size=25`),
  approveRequest: (id: number, note: string) => apiClient.post<AccessRequest>(`/access-requests/${id}/approve`, { note }),
  declineRequest: (id: number, note: string) => apiClient.post<AccessRequest>(`/access-requests/${id}/decline`, { note }),
} satisfies AccessControlClient;

/** What anyone signed in may do: ask for a role in their own society, and follow the request. */
export const myAccessService = {
  getRequestableRoles: () => apiClient.get<string[]>("/access-requests/roles"),
  getMyRequests: () => apiClient.get<AccessRequest[]>("/access-requests/mine"),
  askForRole: (role: string, reason: string) => apiClient.post<AccessRequest>("/access-requests", { role, reason }),
  withdrawRequest: (id: number) => apiClient.post<AccessRequest>(`/access-requests/${id}/withdraw`, {}),
} satisfies MyAccessClient;
