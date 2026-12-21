/**
 * Shared API contracts consumed by @manacommunityapp/api-sdk and portal apps.
 * These mirror the existing frontend types for the authentication surface.
 */

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}

/** Envelope used by some backend endpoints. */
export interface ApiResponseEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  errorCode?: string;
  timestamp?: string;
  correlationId?: string;
}

export interface MenuRolePermission {
  id: number;
  roleId: number;
  roleName: string;
  menuId: number;
  menuKey: string;
  menuLabel: string;
  canView: boolean;
  canAdd: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

/**
 * Signed-in user snapshot shared by all portals. A single identity may hold
 * multiple roles and belong to several communities/organisations.
 */
export interface StoredUser {
  userId: string;
  name?: string;
  vendorId?: number;
  communityId?: number;
  communityName?: string;
  towerId?: number;
  flatId?: number;
  roleId?: number;
  /** Comma-separated legacy shape. Prefer `roles`. */
  role?: string;
  roles?: string[];
  fullName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  flatNo?: string;
  flatNumber?: string;
  block?: string;
  tower?: string;
  status?: string;
  profilePicUrl?: string;
  profilePic?: string;
  permissions?: string[];
  enabledModules?: string[];
  menuPermissions?: MenuRolePermission[];
  occupancyStatus?: string;
  residentType?: string;
  userType?: string;
  bio?: string;
  skills?: string[];
}

export interface LoginRequest {
  /** Email address or 10-digit mobile number. */
  identifier: string;
  password?: string;
  encryptedPassword?: string;
}

export interface AuthResponse {
  userId: string;
  message: string;
  fullName?: string;
  email?: string;
  gender?: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  communityId?: number;
  towerId?: number;
  flatId?: number;
  tower?: string;
  block?: string;
  flatNo?: string;
  dateOfBirth?: string;
  enabledModules?: string[];
  occupancyStatus?: string;
  userType?: string;
  residentType?: string;
}

export interface CommunityRoleContext {
  communityId: number;
  communityName?: string;
  roles: string[];
  flatNumbers?: string[];
  isDefault?: boolean;
}

export interface MyCommunitiesResponse {
  userId: number;
  activeCommunityId: number;
  communities: CommunityRoleContext[];
}

export interface SwitchCommunityResponse extends AuthResponse {
  refreshToken?: string;
}
