import { describe, it, expect, vi, beforeEach } from "vitest";

if (typeof globalThis.window === "undefined") {
  globalThis.window = {
    dispatchEvent: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as any;
}

if (typeof globalThis.CustomEvent === "undefined") {
  globalThis.CustomEvent = class CustomEvent {
    type: string;
    detail: any;
    constructor(type: string, params?: { detail?: any }) {
      this.type = type;
      this.detail = params?.detail;
    }
  } as any;
}

vi.mock("./apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
  getStoredUser: vi.fn(() => ({ userId: "test-user-1", email: "test@example.com" })),
  storeUser: vi.fn(),
}));

import { formatToDateString } from "../../app/components/ui/date-picker";
import { familyService } from "./familyService";
import { apiClient } from "./apiClient";

describe("formatToDateString - Date Picker normalization", () => {
  it("normalizes ISO YYYY-MM-DD correctly", () => {
    expect(formatToDateString("2015-08-25")).toBe("2015-08-25");
  });

  it("normalizes slash format YYYY/MM/DD correctly", () => {
    expect(formatToDateString("2015/08/25")).toBe("2015-08-25");
  });

  it("normalizes Indian/UK format DD/MM/YYYY correctly", () => {
    expect(formatToDateString("25/08/2015")).toBe("2015-08-25");
  });

  it("normalizes dash format DD-MM-YYYY correctly", () => {
    expect(formatToDateString("25-08-2015")).toBe("2015-08-25");
  });

  it("normalizes Date objects correctly", () => {
    const d = new Date(2015, 7, 25); // Aug 25, 2015
    expect(formatToDateString(d)).toBe("2015-08-25");
  });

  it("returns empty string for null, undefined, or empty values", () => {
    expect(formatToDateString("")).toBe("");
    expect(formatToDateString(undefined as any)).toBe("");
    expect(formatToDateString(null as any)).toBe("");
  });
});

describe("familyService - database-only fetch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns mapped members from API response", async () => {
    (apiClient.get as any).mockResolvedValueOnce([
      { id: 101, name: "Kid 1", relationship: "Son", gender: "Male", dob: "2015-08-25" },
    ]);

    const members = await familyService.getFamilyMembers(true);
    const kid = members.find(m => m.name === "Kid 1");
    expect(kid).toBeDefined();
    expect(kid?.dob).toBe("2015-08-25");
  });

  it("includes DOB returned from API", async () => {
    (apiClient.get as any).mockResolvedValueOnce([
      { id: 102, name: "Child", relation: "Daughter", gender: "Female", dob: "2018-03-15" },
    ]);

    const members = await familyService.getFamilyMembers(true);
    const child = members.find(m => m.name === "Child");
    expect(child?.dob).toBe("2018-03-15");
  });

  it("reads family members from a wrapped API list response", async () => {
    (apiClient.get as any).mockResolvedValueOnce({
      data: {
        content: [{ id: 202, name: "Server Member", relation: "Daughter", gender: "Female" }],
      },
    });

    const members = await familyService.getFamilyMembers(true);
    expect(members.find((member) => member.id === 202)?.name).toBe("Server Member");
  });
});

describe("familyService - server mutation failures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when the server rejects an add", async () => {
    (apiClient.post as any).mockRejectedValueOnce(new Error("Server rejected add"));

    await expect(familyService.addFamilyMember({
      name: "New Member",
      relation: "Daughter",
    })).rejects.toThrow("Server rejected add");
  });

  it("throws when the server rejects an update", async () => {
    (apiClient.put as any).mockRejectedValueOnce(new Error("Server rejected update"));

    await expect(familyService.updateFamilyMember(101, {
      name: "Updated Member",
      relation: "Son",
    })).rejects.toThrow("Server rejected update");
  });
});

describe("familyService - admin management for other users", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("posts to /users/:userId/family-members when adding for another user", async () => {
    (apiClient.post as any).mockResolvedValueOnce({
      id: 501,
      userId: 42,
      name: "Priya Sharma",
      relation: "Spouse",
      gender: "Female",
    });

    const created = await familyService.addFamilyMemberForUser(42, {
      name: "Priya Sharma",
      relation: "Spouse",
      gender: "Female",
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/users/42/family-members",
      expect.objectContaining({ userId: 42, name: "Priya Sharma" }),
    );
    expect(created.id).toBe(501);
    expect(created.userId).toBe(42);
  });

  it("falls back to /users/family-members with userId payload on 404/405", async () => {
    (apiClient.post as any)
      .mockRejectedValueOnce(Object.assign(new Error("Not Found"), { status: 404 }))
      .mockResolvedValueOnce({ id: 502, userId: 42, name: "Fallback Kid", relation: "Son" });

    const created = await familyService.addFamilyMemberForUser(42, {
      name: "Fallback Kid",
      relation: "Son",
    });

    expect(apiClient.post).toHaveBeenNthCalledWith(
      2,
      "/users/family-members",
      expect.objectContaining({ userId: 42, name: "Fallback Kid" }),
    );
    expect(created.id).toBe(502);
  });

  it("throws when server fails or returns no id instead of faking a local record", async () => {
    (apiClient.post as any).mockResolvedValueOnce({ name: "No Id" });

    await expect(
      familyService.addFamilyMemberForUser(42, { name: "No Id", relation: "Other" }),
    ).rejects.toThrow("Server did not return a saved family member ID");
  });
});

describe("familyService - photo URL persistence and clearing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends photoUrl and avatar when adding a family member with a photo", async () => {
    (apiClient.post as any).mockResolvedValueOnce({
      id: 701,
      name: "Meera Rao",
      relation: "Daughter",
      avatar: "/api/media/meera-photo",
      photoUrl: "/api/media/meera-photo",
    });

    const created = await familyService.addFamilyMember({
      name: "Meera Rao",
      relation: "Daughter",
      dob: "2017-04-10",
      photoUrl: "/api/media/meera-photo",
      avatar: "👧",
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      "/users/family-members",
      expect.objectContaining({
        avatar: "/api/media/meera-photo",
        photoUrl: "/api/media/meera-photo",
      })
    );
    expect(created.photoUrl).toBe("/api/media/meera-photo");
    expect(created.avatar).toBe("/api/media/meera-photo");
  });

  it("clears photoUrl back to emoji when photoUrl is empty string on update", async () => {
    (apiClient.put as any).mockResolvedValueOnce({
      id: 701,
      name: "Meera Rao",
      relation: "Daughter",
      avatar: "👧",
      photoUrl: null,
    });

    const updated = await familyService.updateFamilyMember(701, {
      name: "Meera Rao",
      relation: "Daughter",
      photoUrl: "",
      avatar: "👧",
    });

    expect(apiClient.put).toHaveBeenCalledWith(
      "/users/family-members/701",
      expect.objectContaining({
        avatar: "👧",
        photoUrl: "",
      })
    );
    expect(updated.photoUrl).toBeUndefined();
    expect(updated.avatar).toBe("👧");
  });

  it("syncs Self photo updates through /profile", async () => {
    (apiClient.put as any).mockResolvedValueOnce({
      userId: 1,
      fullName: "Primary User",
      profilePicUrl: "/api/media/self-pic",
    });

    const updated = await familyService.updateFamilyMember("fam-self", {
      name: "Primary User",
      relation: "Self (Head)",
      photoUrl: "/api/media/self-pic",
    });

    expect(apiClient.put).toHaveBeenCalledWith(
      "/profile",
      expect.objectContaining({
        profilePicUrl: "/api/media/self-pic",
      })
    );
    expect(updated.photoUrl).toBe("/api/media/self-pic");
  });

  it("shortens pre-signed S3 photo URLs to /api/files/... before saving", async () => {
    const presigned =
      "https://manacommunity.s3.eu-north-1.amazonaws.com/users/family-154/family-member-photo/original/abc.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Signature=deadbeef";
    const expectedShort = "/api/files/users/family-154/family-member-photo/original/abc.jpg";
    (apiClient.put as any).mockResolvedValueOnce({
      id: 154,
      name: "Meera Rao",
      relation: "Daughter",
      avatar: expectedShort,
      photoUrl: expectedShort,
    });

    const updated = await familyService.updateFamilyMember(154, {
      name: "Meera Rao",
      relation: "Daughter",
      photoUrl: presigned,
    });

    expect(apiClient.put).toHaveBeenCalledWith(
      "/users/family-members/154",
      expect.objectContaining({
        avatar: expectedShort,
        photoUrl: expectedShort,
      })
    );
    expect(updated.photoUrl).toBe(expectedShort);
  });

  it("falls back to emoji avatar while keeping photoUrl if backend returns VALUE_TOO_LONG", async () => {
    const shortUrl = "/api/files/users/family-154/family-member-photo/original/abc.jpg";
    (apiClient.put as any)
      .mockRejectedValueOnce(
        Object.assign(new Error("One of the provided values is too long. Please shorten it and try again."), {
          status: 400,
          error: "VALUE_TOO_LONG",
        })
      )
      .mockResolvedValueOnce({
        id: 154,
        name: "Meera Rao",
        relation: "Daughter",
        avatar: "👩",
        photoUrl: shortUrl,
      });

    const updated = await familyService.updateFamilyMember(154, {
      name: "Meera Rao",
      relation: "Daughter",
      gender: "Female",
      dob: "2017-04-10",
      photoUrl: shortUrl,
    });

    expect(apiClient.put).toHaveBeenNthCalledWith(
      2,
      "/users/family-members/154",
      expect.objectContaining({
        avatar: "👧",
        photoUrl: shortUrl,
      })
    );
    expect(updated.photoUrl).toBe(shortUrl);
  });
});
