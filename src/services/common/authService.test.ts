import { describe, it, expect, vi, beforeEach } from "vitest";
import { authService } from "./authService";
import { apiClient, ApiClientError } from "./apiClient";
import { encryptPasswordPayload } from "../../utils/cryptoUtils";

vi.mock("./apiClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./apiClient")>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

vi.mock("../../utils/cryptoUtils", () => ({
  encryptPasswordPayload: vi.fn(async () => "encrypted-blob"),
}));

describe("authService - forgot password & reset password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sendPasswordResetOtp calls /auth/forgot-password with the provided email", async () => {
    const mockResponse = { success: true, message: "Verification code sent" };
    (apiClient.post as any).mockResolvedValueOnce(mockResponse);

    const result = await authService.sendPasswordResetOtp("user@example.com");

    expect(apiClient.post).toHaveBeenCalledWith("/auth/forgot-password", {
      email: "user@example.com",
    });
    expect(result).toEqual(mockResponse);
  });

  it("resetPassword calls /auth/reset-password with email, otpCode, and newPassword", async () => {
    const mockResponse = { success: true, message: "Password updated successfully" };
    (apiClient.post as any).mockResolvedValueOnce(mockResponse);

    const reqData = {
      email: "user@example.com",
      otpCode: "123456",
      newPassword: "Pass123",
    };

    const result = await authService.resetPassword(reqData);

    expect(apiClient.post).toHaveBeenCalledWith("/auth/reset-password", reqData);
    expect(result).toEqual(mockResponse);
  });

  it("changePassword calls /auth/change-password with currentPassword and newPassword", async () => {
    const mockResponse = { success: true, message: "Password updated successfully" };
    (apiClient.post as any).mockResolvedValueOnce(mockResponse);

    const reqData = {
      currentPassword: "OldPass123",
      newPassword: "NewPass456",
      confirmPassword: "NewPass456",
    };

    const result = await authService.changePassword(reqData);

    expect(apiClient.post).toHaveBeenCalledWith("/auth/change-password", {
      currentPassword: "OldPass123",
      oldPassword: "OldPass123",
      newPassword: "NewPass456",
      confirmPassword: "NewPass456",
      password: "NewPass456",
    });
    expect(result).toEqual(mockResponse);
  });

  it("login does not double-submit plaintext password when /auth/login returns an HTTP error (e.g., 429)", async () => {
    authService.clearCachedPublicKey();
    (apiClient.get as any).mockResolvedValueOnce({ publicKey: "PEM_KEY", keyId: "k1", algorithm: "RSA-OAEP" });
    (apiClient.post as any).mockRejectedValueOnce(new Error("Too many login attempts. Please try again after 60 seconds."));

    await expect(authService.login({ identifier: "user@example.com", password: "Secret123!" }))
      .rejects.toThrow("Too many login attempts");

    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/auth/login", {
      identifier: "user@example.com",
      encryptedPassword: "encrypted-blob",
    });
  });

  it("login retries with a fresh key and surfaces the retry's own error", async () => {
    authService.clearCachedPublicKey();
    (apiClient.get as any)
      .mockResolvedValueOnce({ publicKey: "OLD_KEY" })
      .mockResolvedValueOnce({ publicKey: "NEW_KEY" });
    (apiClient.post as any)
      .mockRejectedValueOnce(new ApiClientError({ status: 400, error: "DECRYPTION_FAILED", message: "stale key" }))
      .mockRejectedValueOnce(new ApiClientError({ status: 401, error: "INVALID_CREDENTIALS", message: "Invalid password" }));

    await expect(authService.login({ identifier: "user@example.com", password: "wrong" }))
      .rejects.toThrow("Invalid password");

    expect(encryptPasswordPayload).toHaveBeenLastCalledWith("wrong", "NEW_KEY");
    expect(apiClient.post).toHaveBeenCalledTimes(2);
  });

  it("login falls back to standard (unencrypted) transport when client-side encryption itself fails", async () => {
    authService.clearCachedPublicKey();
    (apiClient.get as any).mockResolvedValueOnce({ publicKey: "PEM_KEY", keyId: "k1", algorithm: "RSA-OAEP" });
    (encryptPasswordPayload as any).mockRejectedValueOnce(
      new Error("SubtleCrypto is not available in this environment (insecure context or unsupported browser).")
    );
    const mockResponse = { success: true, userId: "u1" };
    (apiClient.post as any).mockResolvedValueOnce(mockResponse);

    const result = await authService.login({ identifier: "user@example.com", password: "Secret123!" });

    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.post).toHaveBeenCalledWith("/auth/login", {
      identifier: "user@example.com",
      password: "Secret123!",
    });
    expect(result).toEqual(mockResponse);
  });
});

describe("authService - change password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the server's refusal and tries no other route", async () => {
    (apiClient.post as any).mockRejectedValueOnce(new Error("User not found"));

    await expect(authService.changePassword({ currentPassword: "old", newPassword: "new" }))
      .rejects.toThrow("User not found");
    expect(apiClient.post).toHaveBeenCalledTimes(1);
    expect(apiClient.get).not.toHaveBeenCalled();
  });
});
