import { apiClient } from "./apiClient";
import type { UserResponse, RolePermissionsMap, RoleResponse } from "../../types/api";

/** Payload for the admin create-user page (POST /api/users). */
export interface AdminCreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth?: string;     // yyyy-MM-dd (optional)
  gender?: string;          // Male / Female / Other / Prefer not to say (optional)
  govtIdType?: string;      // Aadhaar Card, PAN Card, Passport, etc.
  govtIdNumber?: string;    // ID document number
  profilePic?: string;      // URL or base64 data-URI
  employeeId?: string;
  isActive?: boolean;
  communityId?: number;
  inviteCode?: string;
  block?: string;
  tower?: string;
  flatNo?: string;
  residentType?: string;
  occupancyStatus?: string;
  password?: string;
  role?: string;            // admin/committee/resident/security/vendor/staff
  prefEmail?: boolean;
  prefSms?: boolean;
  prefWhatsapp?: boolean;
  prefPush?: boolean;
}

export interface UserStatsResponse {
  totalUsers: number;
  activeUsers: number;
  pendingKyc: number;
  approvedKyc: number;
  rejectedKyc: number;
  roleBreakdown: Record<string, number>;
}

export interface UserSummaryResponse {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  profilePicUrl?: string;
  avatarUrl?: string;
  gender?: string;
  dateOfBirth?: string;
  flatNo?: string;
  block?: string;
  communityId?: number;
}

export interface PagedUserSummaryResponse {
  content: UserSummaryResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}


export interface PagedUserResponse {
  content: UserResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface RoleDetailsItem {
  id: number;
  name: string;
  communityId?: number | null;
  permissions: string[];
  userCount: number;
}

/**
 * A single candidate returned by GET /api/sports/partner-search.
 * Covers both AppUser (type="USER") and FamilyMember (type="FAMILY_MEMBER") records.
 */
export interface PartnerCandidateResponse {
  type: "USER" | "FAMILY_MEMBER";
  id: number;
  primaryUserId?: number | null;
  name: string;
  relation?: string | null;
  occupancyLabel?: string | null;
  flatNo?: string | null;
  block?: string | null;
  gender?: string | null;
  age?: number | null;
  eligible: boolean;
  ineligibilityReason?: string | null;
}

export const userService = {
  /** GET /api/users — returns full paginated response from DB with search, communityId, status, and kyc filters */
  async getUsersPaged(params: {
    page?: number;
    size?: number;
    communityId?: number;
    search?: string;
    status?: string;
    kycStatus?: string;
  }): Promise<PagedUserResponse> {
    const queryParams = new URLSearchParams();
    if (params.page !== undefined) queryParams.set("page", String(params.page));
    if (params.size !== undefined) queryParams.set("size", String(params.size));
    if (params.communityId) queryParams.set("communityId", String(params.communityId));
    if (params.search && params.search.trim()) queryParams.set("search", params.search.trim());
    if (params.status && params.status !== "all") queryParams.set("status", params.status);
    if (params.kycStatus && params.kycStatus !== "all") queryParams.set("kycStatus", params.kycStatus);

    const queryStr = queryParams.toString() ? `?${queryParams.toString()}` : "";
    const res = await apiClient.get<PagedUserResponse | UserResponse[]>(`/users${queryStr}`);
    if (Array.isArray(res)) {
      return {
        content: res,
        page: 0,
        size: res.length,
        totalElements: res.length,
        totalPages: 1,
      };
    }
    return {
      content: res?.content ?? [],
      page: res?.page ?? 0,
      size: res?.size ?? (params.size || 25),
      totalElements: res?.totalElements ?? (res?.content?.length || 0),
      totalPages: res?.totalPages ?? 1,
    };
  },

  /** GET /api/users/stats — fast indexed aggregation of user counts, active counts, kyc status, and roles */
  async getUserStats(communityId?: number): Promise<UserStatsResponse> {
    const query = communityId ? `?communityId=${communityId}` : "";
    return apiClient.get<UserStatsResponse>(`/users/stats${query}`);
  },

  /** GET /api/users/search?communityId={id}&query={q} */
  async searchUsers(communityId: number, query: string): Promise<UserResponse[]> {
    return apiClient.get<UserResponse[]>(`/users/search?communityId=${communityId}&query=${encodeURIComponent(query)}`);
  },

  /** Global / community-aware user search */
  async searchUsersGlobal(query: string, communityId?: number): Promise<UserResponse[]> {
    const q = query.trim();
    if (!q) {
      return [];
    }
    try {
      if (communityId) {
        return await this.searchUsers(communityId, q);
      }
      const res = await apiClient.get<UserResponse[] | { content?: UserResponse[] }>(
        `/users/search?query=${encodeURIComponent(q)}`
      );
      if (Array.isArray(res)) return res;
      return res?.content ?? [];
    } catch (err) {
      console.warn("Failed to search users:", err);
      return [];
    }
  },

  /** GET /api/users/community/{id} */
  async getCommunityUsers(communityId: number): Promise<UserResponse[]> {
    return apiClient.get<UserResponse[]>(`/users/community/${communityId}`);
  },

  /** GET /api/users/community/{id}/summary — paginated lightweight summary for player selection / mentions */
  async getCommunityUsersSummary(
    communityId: number,
    params?: { search?: string; page?: number; size?: number }
  ): Promise<PagedUserSummaryResponse> {
    const searchParam = params?.search ? `&search=${encodeURIComponent(params.search)}` : "";
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;
    return apiClient.get<PagedUserSummaryResponse>(
      `/users/community/${communityId}/summary?page=${page}&size=${size}${searchParam}`
    );
  },


  /** GET /api/users — unwraps the paginated response into a list.
   *  The backend returns a PagedResponse ({ content, totalElements, ... });
   *  loads with default size 50. */
  async getAllUsers(kycStatus?: string, page: number = 0, size: number = 50): Promise<UserResponse[]> {
    const query = kycStatus ? `&kycStatus=${kycStatus}` : "";
    const res = await apiClient.get<UserResponse[] | { content?: UserResponse[] }>(
      `/users?page=${page}&size=${size}${query}`
    );
    if (Array.isArray(res)) return res;
    return res?.content ?? [];
  },

  /** PUT /api/users/{id}/status */
  async toggleUserStatus(userId: number): Promise<void> {
    return apiClient.put<void>(`/users/${userId}/status`, {});
  },

  /** PUT /api/users/{id}/role
   *  Backend reads `roles` array first, falls back to splitting `role` string.
   *  Stores comma-joined in user.role, creates combined permissions, returns 200 UserResponse. */
  async updateUserRole(userId: number, role: string | string[]): Promise<UserResponse> {
    const roleValue = Array.isArray(role) ? role.join(", ") : role;
    const rolesArray = Array.isArray(role)
      ? role
      : role.split(",").map((s) => s.trim()).filter(Boolean);
    return apiClient.put<UserResponse>(`/users/${userId}/role`, { role: roleValue, roles: rolesArray });
  },

  /** POST /api/users — admin create-user; maps the create-user form fields. */
  async createUser(payload: AdminCreateUserPayload): Promise<UserResponse> {
    return apiClient.post<UserResponse>("/users", payload);
  },

  /** GET /api/roles/permissions */
  async getRolePermissions(): Promise<RolePermissionsMap> {
    return apiClient.get<RolePermissionsMap>("/roles/permissions");
  },

  /** GET /api/roles/permissions/template — fetch global parent template permissions */
  async getTemplateRolePermissions(): Promise<RolePermissionsMap> {
    return apiClient.get<RolePermissionsMap>("/roles/permissions/template");
  },

  /** PUT /api/roles/{role}/permissions */
  async updateRolePermissions(role: string, permissions: string[], userId?: number): Promise<void> {
    const url = userId ? `/roles/${role}/permissions?userId=${userId}` : `/roles/${role}/permissions`;
    return apiClient.put<void>(url, permissions);
  },

  /** GET /api/roles */
  async getRoles(): Promise<RoleResponse[]> {
    return apiClient.get<RoleResponse[]>("/roles");
  },

  /** GET /api/roles/details — fetch roles with permissions and accurate community user counts */
  async getRoleDetails(): Promise<RoleDetailsItem[]> {
    return apiClient.get<RoleDetailsItem[]>("/roles/details");
  },

  /** POST /api/roles */
  async createRole(name: string): Promise<RoleResponse> {
    return apiClient.post<RoleResponse>("/roles", { name });
  },

  /** GET /api/users/{id} — fetch a single user's full profile including permissions */
  async getUserById(userId: number): Promise<UserResponse> {
    return apiClient.get<UserResponse>(`/users/${userId}`);
  },

  /** GET /api/roles/{role}/permissions — fetch permission list for a specific role */
  async getRolePermissionsByRole(role: string): Promise<string[]> {
    return apiClient.get<string[]>(`/roles/${role}/permissions`);
  },

  /** GET /api/users/me */
  async getMe(): Promise<UserResponse> {
    return apiClient.get<UserResponse>("/users/me");
  },

  /** PUT /api/users/{id} — update user profile fields */
  async updateUser(userId: number, payload: Partial<UserResponse>): Promise<UserResponse> {
    return apiClient.put<UserResponse>(`/users/${userId}`, payload);
  },

  /** PUT /api/users/{id}/kyc */
  async updateUserKycStatus(userId: number, status: "PENDING" | "VERIFIED" | "REJECTED"): Promise<void> {
    return apiClient.put<void>(`/users/${userId}/kyc`, { status });
  },

  /** GET /api/users/kyc/stats */
  async getKycStats(): Promise<{ total: number; pending: number; approved: number; rejected: number }> {
    return apiClient.get<{ total: number; pending: number; approved: number; rejected: number }>("/users/kyc/stats");
  },

  /**
   * GET /api/sports/partner-search — unified partner candidate search.
   * Returns both AppUser and FamilyMember records from the community,
   * with pre-computed age/gender eligibility flags from the target event.
   */
  async searchPartners(params: {
    communityId?: number | null;
    query: string;
    eventId?: number | string | null;
    matchType?: string;
    callerGender?: string | null;
  }): Promise<PartnerCandidateResponse[]> {
    const p = new URLSearchParams();
    if (params.communityId != null) p.set("communityId", String(params.communityId));
    p.set("query", params.query.trim());
    if (params.eventId != null) p.set("eventId", String(params.eventId));
    if (params.matchType) p.set("matchType", params.matchType);
    if (params.callerGender) p.set("callerGender", params.callerGender);
    try {
      return await apiClient.get<PartnerCandidateResponse[]>(`/sports/partner-search?${p.toString()}`);
    } catch (err) {
      console.warn("Failed to search partners:", err);
      return [];
    }
  },
};
