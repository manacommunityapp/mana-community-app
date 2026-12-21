import type {
  AuthResponse,
  LoginRequest,
  MyCommunitiesResponse,
  StoredUser,
  SwitchCommunityResponse,
} from "@manacommunityapp/types";
import { ManaApiError, type ApiClient } from "./http";
import { encryptPasswordPayload } from "@manacommunityapp/auth-sdk";

export const AUTH_ENDPOINTS = {
  login: "/auth/login",
  logout: "/auth/logout",
  refresh: "/auth/refresh",
  publicKey: "/auth/public-key",
  communities: "/auth/communities",
  switchCommunity: "/auth/switch-community",
  me: "/users/me",
} as const;

export interface PublicKeyResponse {
  publicKey: string;
  keyId?: string;
  algorithm?: string;
}

export interface AuthApi {
  login(payload: LoginRequest): Promise<AuthResponse>;
  logout(): Promise<void>;
  refresh(refreshToken?: string): Promise<AuthResponse>;
  getPublicKey(): Promise<PublicKeyResponse>;
  getMe(): Promise<StoredUser>;
  myCommunities(): Promise<MyCommunitiesResponse>;
  switchCommunity(communityId: number): Promise<SwitchCommunityResponse>;
}

/**
 * Authentication endpoints backed by the shared Mana identity/backend service.
 * Sessions use HttpOnly cookies; tokens are never stored by the client.
 */
export function createAuthApi(client: ApiClient): AuthApi {
  return {
    login: async (payload) => {
      if (!payload.password || payload.encryptedPassword) {
        return client.post<AuthResponse>(AUTH_ENDPOINTS.login, payload);
      }
      const submitEncrypted = async () => {
        const { publicKey } = await client.get<PublicKeyResponse>(AUTH_ENDPOINTS.publicKey);
        const encryptedPassword = await encryptPasswordPayload(payload.password!, publicKey);
        return client.post<AuthResponse>(AUTH_ENDPOINTS.login, {
          identifier: payload.identifier,
          encryptedPassword,
        });
      };
      try {
        return await submitEncrypted();
      } catch (error) {
        if (error instanceof ManaApiError && error.code === "DECRYPTION_FAILED") {
          return submitEncrypted();
        }
        throw error;
      }
    },
    logout: () => client.post<void>(AUTH_ENDPOINTS.logout, {}),
    refresh: (refreshToken) =>
      client.post<AuthResponse>(AUTH_ENDPOINTS.refresh, refreshToken ? { refreshToken } : {}),
    getPublicKey: () => client.get<PublicKeyResponse>(AUTH_ENDPOINTS.publicKey),
    getMe: () => client.get<StoredUser>(AUTH_ENDPOINTS.me),
    myCommunities: () => client.get<MyCommunitiesResponse>(AUTH_ENDPOINTS.communities),
    switchCommunity: (communityId) =>
      client.post<SwitchCommunityResponse>(AUTH_ENDPOINTS.switchCommunity, { communityId }),
  };
}
