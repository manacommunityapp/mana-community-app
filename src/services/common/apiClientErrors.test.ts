import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";

const answer = (status: number, body: unknown) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

const messageFor = async (status: number, body: unknown) => {
  answer(status, body);
  return apiClient.post("/public/x", {}).then(() => "", (e: Error) => e.message);
};

describe("server error text shown to users", () => {
  afterEach(() => vi.unstubAllGlobals());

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
});
