import { apiClient, ApiClientError } from "./apiClient";
import { encryptPasswordPayload } from "../../utils/cryptoUtils";
import { createLogger } from "../../utils/logger";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  KycRequest,
  ResetPasswordRequest,
  ResetPasswordResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from "../../types/api";

interface PublicKeyResponse {
  publicKey: string;
  keyId: string;
  algorithm: string;
}

const log = createLogger("Auth");

let cachedPublicKey: string | null = null;
let keyFetchPromise: Promise<string> | null = null;

export const authService = {
  /** Fetches and caches active RSA public key for client-side password encryption */
  async getPublicKey(): Promise<string> {
    if (cachedPublicKey) return cachedPublicKey;
    try {
      const stored = sessionStorage.getItem("mana_auth_pubkey");
      if (stored) {
        cachedPublicKey = stored;
        return stored;
      }
    } catch {}

    if (!keyFetchPromise) {
      keyFetchPromise = apiClient
        .get<PublicKeyResponse>("/auth/public-key")
        .then((res) => {
          if (res && res.publicKey) {
            cachedPublicKey = res.publicKey;
            try {
              sessionStorage.setItem("mana_auth_pubkey", res.publicKey);
            } catch {}
            return res.publicKey;
          }
          throw new Error("Invalid public key response from server");
        })
        .finally(() => {
          keyFetchPromise = null;
        });
    }
    return keyFetchPromise;
  },

  /** Clears cached public key to allow key rotation recovery */
  clearCachedPublicKey(): void {
    cachedPublicKey = null;
    try {
      sessionStorage.removeItem("mana_auth_pubkey");
    } catch {}
  },

  /** POST /api/auth/login with client-side RSA-OAEP encryption to protect against cleartext payloads in DevTools / HAR / proxies */
  async login(data: LoginRequest): Promise<AuthResponse> {
    // If encryptedPassword is provided already, pass directly
    if (data.encryptedPassword) {
      return apiClient.post<AuthResponse>("/auth/login", data);
    }

    if (data.password) {
      let encrypted: string | null = null;
      try {
        const pubKey = await this.getPublicKey();
        encrypted = await encryptPasswordPayload(data.password, pubKey);
      } catch (err: any) {
        this.clearCachedPublicKey();
        // This password will now be submitted in cleartext (over HTTPS) instead of
        // RSA-encrypted — log it at ERROR level so it reaches /api/frontend-logs
        // instead of only a console warning no one is watching.
        log.error("Client-side password encryption failed — falling back to standard transport", err);
      }

      if (encrypted) {
        // Dispatch with encryptedPassword ONLY; never catch HTTP errors from /auth/login
        // here or a failed/rate-limited login will double-submit plaintext credentials.
        try {
          return await apiClient.post<AuthResponse>("/auth/login", {
            identifier: data.identifier,
            encryptedPassword: encrypted,
          });
        } catch (err: unknown) {
          // Backend restarted → new RSA key pair; clear cache and auto-retry once with fresh key
          if (err instanceof ApiClientError && err.error === "DECRYPTION_FAILED") {
            this.clearCachedPublicKey();
            try {
              const freshKey = await this.getPublicKey();
              const freshEncrypted = await encryptPasswordPayload(data.password, freshKey);
              return await apiClient.post<AuthResponse>("/auth/login", {
                identifier: data.identifier,
                encryptedPassword: freshEncrypted,
              });
            } catch (retryErr: unknown) {
              // Wrong password, rate limit etc. must reach the user as they are.
              if (retryErr instanceof ApiClientError && retryErr.error === "DECRYPTION_FAILED") {
                throw new Error("Encryption key expired. Please try logging in again.");
              }
              throw retryErr;
            }
          }
          throw err;
        }
      }
      return apiClient.post<AuthResponse>("/auth/login", data);
    }

    return apiClient.post<AuthResponse>("/auth/login", data);
  },

  /** POST /api/auth/register */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/register", data);
  },

  /** POST /api/auth/send-signup-otp — verify email + phone are not already registered, then send OTP */
  async sendSignupOtp(email: string, phone: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post<{ success: boolean; message: string }>("/auth/send-signup-otp", { email, phone });
  },

  /** POST /api/auth/verify-signup-otp — verify email + phone are not registered and OTP code is valid */
  async verifySignupOtp(email: string, phone: string, code: string): Promise<{ success: boolean; verified: boolean; message: string }> {
    return apiClient.post<{ success: boolean; verified: boolean; message: string }>("/auth/verify-signup-otp", { email, phone, code });
  },

  /** POST /api/auth/forgot-password — send 6-digit OTP to user's registered email */
  async sendPasswordResetOtp(email: string): Promise<ResetPasswordResponse> {
    return apiClient.post<ResetPasswordResponse>("/auth/forgot-password", { email });
  },

  /** POST /api/auth/reset-password — verify OTP and update user password */
  async resetPassword(data: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    return apiClient.post<ResetPasswordResponse>("/auth/reset-password", data);
  },

  /**
   * POST /api/auth/change-password — update user password for authenticated session.
   * Gracefully tries primary and fallback routes (POST/PUT /auth/change-password, /users/change-password, /users/{id}).
   */
  async changePassword(data: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    const payload = {
      currentPassword: data.currentPassword,
      oldPassword: data.currentPassword,
      newPassword: data.newPassword,
      confirmPassword: data.confirmPassword || data.newPassword,
      password: data.newPassword,
    };

    const isEndpointMissing = (err: unknown) => {
      const msg = ((err instanceof Error ? err.message : "") || "").toLowerCase();
      return msg.includes("404") || msg.includes("not found") || msg.includes("405") || msg.includes("method not allowed");
    };

    const unwrapResponse = (res: any): ChangePasswordResponse => {
      if (typeof res === "string") return { success: true, message: res };
      if (res && res.message) return { success: res.success ?? true, message: res.message };
      return { success: true, message: "Password changed successfully" };
    };

    // 1. Try POST /auth/change-password
    try {
      return unwrapResponse(await apiClient.post<any>("/auth/change-password", payload));
    } catch (err: unknown) {
      if (!isEndpointMissing(err)) throw err;
    }

    // 2. Try PUT /auth/change-password
    try {
      return unwrapResponse(await apiClient.put<any>("/auth/change-password", payload));
    } catch (err: unknown) {
      if (!isEndpointMissing(err)) throw err;
    }

    // 3. Try POST /users/change-password
    try {
      return unwrapResponse(await apiClient.post<any>("/users/change-password", payload));
    } catch (err: unknown) {
      if (!isEndpointMissing(err)) throw err;
    }

    // 4. Try PUT /users/{me.id} fallback
    try {
      const me = await apiClient.get<any>("/users/me");
      if (me && me.id) {
        const res = await apiClient.put<any>(`/users/${me.id}`, {
          password: data.newPassword,
          currentPassword: data.currentPassword,
        });
        if (res) return { success: true, message: "Password changed successfully" };
      }
    } catch (err: unknown) {
      if (!isEndpointMissing(err)) throw err;
    }

    throw new Error("Password change is not available. Please contact your administrator.");
  },

  /**
   * POST /api/users/me/kyc
   * Requires a valid authenticated session; hashes govtIdNumber client-side so raw ID numbers
   * never leave the device.
   */
  async verifyKyc(data: KycRequest): Promise<string> {
    const cleanNumber = (data.govtIdNumber || "").replace(/[\s-]+/g, "").toUpperCase();
    const encoded = new TextEncoder().encode(cleanNumber);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    const govtIdNumberHash = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const govtIdLast4 = cleanNumber.slice(-4);
    const normalizedType =
      data.govtIdType === "DRIVING_LICENCE" ? "DRIVING_LICENSE" : data.govtIdType;

    await apiClient.post("/users/me/kyc", {
      govtIdType: normalizedType,
      govtIdNumberHash,
      govtIdLast4,
      documentFrontUrl: data.s3Key,
      documentBackUrl: data.s3KeyBack,
      consentGiven: data.consentGiven,
    });
    return "KYC submitted for verification";
  },

  /** POST /api/auth/refresh — exchange HttpOnly refresh cookie (or optional explicit token) for a fresh token pair. */
  async refresh(refreshToken?: string): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/refresh", refreshToken ? { refreshToken } : {});
  },

  /**
   * POST /api/auth/logout — blacklists server tokens, clears HttpOnly auth cookies,
   * and clears local user state.
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post<string>("/auth/logout");
    } catch {
      // Ignore — logout must always succeed locally even if the call fails.
    }
  },
};

