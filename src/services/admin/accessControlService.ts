import type { AccessChangePage, AccessControlClient, AccessModule, AccessPerson, AccessRequest, AccessRequestPage, AccessReviewItem, AccessReviewOverview, AccessRole, MyAccessClient, TemporaryRole } from "@manacommunityapp/ui-kit";
import type { UserResponse } from "../../types/api";
import { apiClient } from "../common/apiClient";
import { userService } from "../common/userService";

type PersonFields = Pick<UserResponse, "id"> & Partial<Pick<UserResponse, "fullName" | "email" | "phone" | "block" | "flatNo" | "role" | "roles" | "permanentRoles">>;

function toPerson(user: PersonFields): AccessPerson {
  const home = [user.block, user.flatNo].filter(Boolean).join("-");
  const held = user.permanentRoles?.length ? user.permanentRoles : user.roles;
  return {
    id: user.id,
    name: user.fullName || user.email || user.phone || `User ${user.id}`,
    detail: [home, user.email || user.phone].filter(Boolean).join(" · "),
    roles: held?.length ? held : (user.role ?? "").split(",").map((role) => role.trim()).filter(Boolean),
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
  approveRequest: (id: number, note: string, until: string | null) =>
    apiClient.post<AccessRequest>(`/access-requests/${id}/approve`, { note, until, permanent: until === null }),
  declineRequest: (id: number, note: string) => apiClient.post<AccessRequest>(`/access-requests/${id}/decline`, { note }),
  getTemporaryRoles: () => apiClient.get<TemporaryRole[]>("/temporary-roles"),
  giveTemporaryRole: (personId: number, role: string, from: string | null, until: string) =>
    apiClient.post<TemporaryRole>("/temporary-roles", { personId, role, from, until }),
  changeTemporaryRole: (id: number, until: string) => apiClient.put<TemporaryRole>(`/temporary-roles/${id}`, { until }),
  endTemporaryRole: (id: number) => apiClient.post<void>(`/temporary-roles/${id}/end`, {}),
  keepTemporaryRole: (id: number) => apiClient.post<void>(`/temporary-roles/${id}/permanent`, {}),
  getReviews: () => apiClient.get<AccessReviewOverview>("/access-reviews"),
  startReview: (dueOn: string | null) => apiClient.post<AccessReviewOverview>("/access-reviews", { dueOn }),
  scheduleReviews: (everyMonths: number | null) => apiClient.put<AccessReviewOverview>("/access-reviews/schedule", { everyMonths }),
  getReviewItems: (reviewId: number) => apiClient.get<AccessReviewItem[]>(`/access-reviews/${reviewId}/items`),
  decideReview: (reviewId: number, items: number[], keep: boolean) =>
    apiClient.post<AccessReviewOverview>(`/access-reviews/${reviewId}/decisions`, { items, keep }),
  finishReview: (reviewId: number) => apiClient.post<AccessReviewOverview>(`/access-reviews/${reviewId}/finish`, {}),
} satisfies AccessControlClient;

/** What anyone signed in may do: ask for a role in their own society, and follow the request. */
export const myAccessService = {
  getRequestableRoles: () => apiClient.get<string[]>("/access-requests/roles"),
  getMyRequests: () => apiClient.get<AccessRequest[]>("/access-requests/mine"),
  getMyTemporaryRoles: () => apiClient.get<TemporaryRole[]>("/temporary-roles/mine"),
  askForRole: (role: string, reason: string, until: string | null) =>
    apiClient.post<AccessRequest>("/access-requests", { role, reason, until }),
  withdrawRequest: (id: number) => apiClient.post<AccessRequest>(`/access-requests/${id}/withdraw`, {}),
} satisfies MyAccessClient;
