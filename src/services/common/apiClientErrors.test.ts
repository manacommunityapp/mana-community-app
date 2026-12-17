import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { fileUploadService } from "../files/fileUploadService";

const store = new Map<string, string>();

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

const answerText = (status: number, body: string, contentType = "text/html") =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status, headers: { "Content-Type": contentType } }))
  );

const messageFor = async (status: number, body: unknown) => {
  answer(status, body);
  return apiClient.post("/public/x", {}).then(() => "", (e: Error) => e.message);
};

describe("server error text shown to users", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    });
  });

  afterEach(() => {
    store.clear();
    vi.unstubAllGlobals();
  });

  it("keeps a business message", async () => {
    expect(await messageFor(409, { message: "DuplicateResourceException: A user with that email already exists." }))
      .toBe("A user with that email already exists.");
    expect(await messageFor(400, { message: "Please select a team from the list" }))
      .toBe("Please select a team from the list");
  });

  it("hides what a server fault says", async () => {
    expect(await messageFor(500, { message: "NullPointerException: user was null in BillingService" }))
      .toBe("A server error occurred. Please try again in a few moments.");
  });

  it("hides database and class details on any status", async () => {
    for (const message of [
      "could not execute statement; SQL [insert into app_user ...]",
      "duplicate key value violates unique constraint \"uk_email\"",
      "Failed to convert to com.manacommunity.api.user.model.AppUser",
    ]) {
      expect(await messageFor(400, { message })).toBe("Request failed (400). Please try again later.");
    }
  });

  it("surfaces nginx HTML 413 Request Entity Too Large cleanly instead of masking as network error", async () => {
    store.set("mana_user", JSON.stringify({ userId: "1", communityId: 1, role: "MEMBER", permissions: [] }));
    answerText(
      413,
      "<html><head><title>413 Request Entity Too Large</title></head><body><center><h1>413 Request Entity Too Large</h1></center><hr><center>nginx/1.24.0</center></body></html>"
    );
    let err: { status?: number; message?: string } = {};
    try {
      await apiClient.postForm("/media/upload", new FormData());
    } catch (e) {
      err = (e ?? {}) as { status?: number; message?: string };
    }
    expect(err.status).toBe(413);
    expect(err.message).toContain("Request Entity Too Large");
    expect(err.message).not.toContain("Unable to connect");
  });

  it("preserves status 413 and size message when fileUploadService.upload fails with 413", async () => {
    store.set("mana_user", JSON.stringify({ userId: "1", communityId: 1, role: "MEMBER", permissions: [] }));
    answerText(
      413,
      "<html><head><title>413 Request Entity Too Large</title></head><body><center><h1>413 Request Entity Too Large</h1></center><hr><center>nginx/1.24.0</center></body></html>"
    );
    const file = new File(["dummy"], "large-photo.jpg", { type: "image/jpeg" });
    let err: { status?: number; message?: string } = {};
    try {
      await fileUploadService.upload(file, "USER", "1", 1, "family-member-avatar");
    } catch (e) {
      err = (e ?? {}) as { status?: number; message?: string };
    }
    expect(err.status).toBe(413);
    expect(err.message).toContain("Request Entity Too Large");
    expect(err.message).not.toContain("Unable to connect");
  });
});
