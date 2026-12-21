import type { MenuRolePermission, PlatformAuditLogPage, PlatformAuditLogStats, PlatformBusinessRevenueSummary, PlatformCommunitySummary, PlatformOrganizationSummary, PlatformSubscription, PlatformSubscriptionRequest, PlatformUserPage, PlatformUserSummary } from "@manacommunityapp/types";
import type { ApiClient } from "./http";

export interface PlatformAdminApi {
  /** SUPER_ADMIN-only directory. The endpoint returns no invite codes. */
  getCommunities(): Promise<PlatformCommunitySummary[]>;
  getOrganizations(): Promise<PlatformOrganizationSummary[]>;
  getUsers(page?: number, size?: number): Promise<PlatformUserPage>;
  getPermissions(): Promise<MenuRolePermission[]>;
  getSubscriptions(): Promise<PlatformSubscription[]>;
  createSubscription(request: PlatformSubscriptionRequest): Promise<PlatformSubscription>;
  updateSubscription(id: number, request: PlatformSubscriptionRequest): Promise<PlatformSubscription>;
  getBusinessRevenueSummary(from: string, to: string): Promise<PlatformBusinessRevenueSummary>;
  getAuditLogs(filters?: { page?: number; size?: number; module?: string; action?: string; userId?: number }): Promise<PlatformAuditLogPage>;
  getAuditLogStats(): Promise<PlatformAuditLogStats>;
}

export function createPlatformAdminApi(client: ApiClient): PlatformAdminApi {
  return {
    getCommunities: () => client.get<PlatformCommunitySummary[]>("/communities/platform"),
    getOrganizations: () => client.get<PlatformOrganizationSummary[]>("/v1/organizations/platform-summary"),
    getUsers: (page = 0, size = 50) => {
      const params = new URLSearchParams({ page: String(page), size: String(size) });
      return client.get<PlatformUserPage>(`/users/platform-summary?${params.toString()}`);
    },
    getPermissions: () => client.get<MenuRolePermission[]>("/menu-permissions"),
    getSubscriptions: () => client.get<PlatformSubscription[]>("/admin/business-revenue/subscriptions"),
    createSubscription: (request) => client.post<PlatformSubscription>("/admin/business-revenue/subscriptions", request),
    updateSubscription: (id, request) => client.put<PlatformSubscription>(`/admin/business-revenue/subscriptions/${id}`, request),
    getBusinessRevenueSummary: (from, to) => client.get<PlatformBusinessRevenueSummary>(`/admin/business-revenue/summary?${new URLSearchParams({ from, to }).toString()}`),
    getAuditLogs: (filters = {}) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== "") params.set(key, String(value));
      return client.get<PlatformAuditLogPage>(`/admin/audit-logs${params.size ? `?${params.toString()}` : ""}`);
    },
    getAuditLogStats: () => client.get<PlatformAuditLogStats>("/admin/audit-logs/stats"),
  };
}
