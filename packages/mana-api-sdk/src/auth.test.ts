import { describe, expect, it, vi } from "vitest";
import { createAuthApi } from "./auth";
import type { ApiClient } from "./http";

function toPem(bytes: ArrayBuffer): string {
  const data = new Uint8Array(bytes);
  let binary = "";
  for (const byte of data) binary += String.fromCharCode(byte);
  const base64 = btoa(binary).match(/.{1,64}/g)?.join("\n") ?? "";
  return `-----BEGIN PUBLIC KEY-----\n${base64}\n-----END PUBLIC KEY-----`;
}

describe("@manacommunityapp/api-sdk authentication", () => {
  it("encrypts a password and never sends it as plaintext", async () => {
    const keyPair = await crypto.subtle.generateKey(
      { name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["encrypt", "decrypt"],
    );
    const client = {
      get: vi.fn().mockResolvedValue({ publicKey: toPem(await crypto.subtle.exportKey("spki", keyPair.publicKey)) }),
      post: vi.fn().mockResolvedValue({ userId: "resident-1", message: "Signed in" }),
    } as unknown as ApiClient;

    await createAuthApi(client).login({ identifier: "resident@example.com", password: "correct horse battery staple" });

    expect(client.get).toHaveBeenCalledWith("/auth/public-key");
    const [, body] = (client.post as ReturnType<typeof vi.fn>).mock.calls[0] as [string, Record<string, string>];
    expect(body.identifier).toBe("resident@example.com");
    expect(body).not.toHaveProperty("password");
    expect(body.encryptedPassword).toBeTruthy();

    const encrypted = Uint8Array.from(atob(body.encryptedPassword), (character) => character.charCodeAt(0));
    const decrypted = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, keyPair.privateKey, encrypted);
    const payload = JSON.parse(new TextDecoder().decode(decrypted)) as { p: string; t: number };
    expect(payload.p).toBe("correct horse battery staple");
    expect(payload.t).toBeGreaterThan(0);
  });
});
