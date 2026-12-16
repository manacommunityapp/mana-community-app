import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./mediaValidator", () => ({
  validateImageInBrowser: vi.fn(async () => ({ width: 400, height: 400 })),
}));

import { validateImageInBrowser } from "./mediaValidator";
import {
  MAX_MEMBER_PHOTO_SIZE_BYTES,
  extractApiErrorDetails,
  formatPhotoFileSize,
  isPhotoUrlValue,
  toPersistedPhotoUrl,
  validateFamilyMemberForm,
  validateMemberPhotoFile,
  validateStoredPhotoUrl,
} from "./familyPhotoValidation";

describe("formatPhotoFileSize", () => {
  it("formats bytes, KB, and MB cleanly", () => {
    expect(formatPhotoFileSize(512)).toBe("512 B");
    expect(formatPhotoFileSize(108664)).toBe("106.1 KB");
    expect(formatPhotoFileSize(5 * 1024 * 1024)).toBe("5.00 MB");
  });
});

describe("isPhotoUrlValue", () => {
  it("recognizes valid photo URLs and ignores emojis or blank values", () => {
    expect(isPhotoUrlValue("https://cdn.example/member.jpg")).toBe(true);
    expect(isPhotoUrlValue("/api/media/abc-123")).toBe(true);
    expect(isPhotoUrlValue("/api/files/users/1/pic.png")).toBe(true);
    expect(isPhotoUrlValue("👩")).toBe(false);
    expect(isPhotoUrlValue("")).toBe(false);
    expect(isPhotoUrlValue(undefined)).toBe(false);
  });
});

describe("toPersistedPhotoUrl", () => {
  it("shortens pre-signed S3 URLs to /api/media/<id>/download when mediaId is given or /api/files/ otherwise", () => {
    const presigned =
      "https://manacommunity.s3.eu-north-1.amazonaws.com/users/family-154/family-member-photo/original/a60118942783427bb632bf7e3afa30b6_1797354783151.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=20261215T171303Z&X-Amz-SignedHeaders=host&X-Amz-Credential=AKIA%2F20261215%2Feu-north-1%2Fs3%2Faws4_request&X-Amz-Expires=3600&X-Amz-Signature=deadbeef";
    expect(toPersistedPhotoUrl(presigned, "5ca4f19a-5a72-4508-a0c2-4310e516c813")).toBe(
      "/api/media/5ca4f19a-5a72-4508-a0c2-4310e516c813/download"
    );
    expect(toPersistedPhotoUrl(presigned)).toBe(
      "/api/files/users/family-154/family-member-photo/original/a60118942783427bb632bf7e3afa30b6_1797354783151.jpg"
    );
    expect(toPersistedPhotoUrl("/api/media/abc-123")).toBe("/api/media/abc-123");
    expect(toPersistedPhotoUrl("https://cdn.example.com/avatar.png")).toBe("https://cdn.example.com/avatar.png");
  });
});

describe("validateMemberPhotoFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects missing or empty files", async () => {
    expect(await validateMemberPhotoFile(null)).toEqual({
      valid: false,
      error: "Please select an image file to upload.",
    });

    const empty = new File([], "empty.png", { type: "image/png" });
    expect(await validateMemberPhotoFile(empty)).toEqual({
      valid: false,
      sizeBytes: 0,
      formattedSize: "0 B",
      error: "Selected file 'empty.png' is empty (0 B).",
    });
  });

  it("rejects SVGs and non-image formats", async () => {
    const svg = new File(["<svg/>"], "avatar.svg", { type: "image/svg+xml" });
    const svgRes = await validateMemberPhotoFile(svg);
    expect(svgRes.valid).toBe(false);
    if (!svgRes.valid) expect(svgRes.error).toContain("SVG");

    const pdf = new File(["%PDF"], "doc.pdf", { type: "application/pdf" });
    const pdfRes = await validateMemberPhotoFile(pdf);
    expect(pdfRes.valid).toBe(false);
    if (!pdfRes.valid) expect(pdfRes.error).toContain("Unsupported format");
  });

  it("rejects photos larger than 5 MB and reports exact uploaded size", async () => {
    const big = new File(["a"], "big.jpg", { type: "image/jpeg" });
    Object.defineProperty(big, "size", { value: MAX_MEMBER_PHOTO_SIZE_BYTES + 1024 * 100 });
    const res = await validateMemberPhotoFile(big);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.error).toContain("5.10 MB");
      expect(res.error).toContain("5 MB upload limit");
    }
  });

  it("propagates corrupted image decode failures", async () => {
    (validateImageInBrowser as any).mockRejectedValueOnce(new Error("File 'fake.jpg' is corrupted or not a valid image format."));
    const fake = new File(["not-an-image"], "fake.jpg", { type: "image/jpeg" });
    const res = await validateMemberPhotoFile(fake);
    expect(res).toEqual({
      valid: false,
      sizeBytes: fake.size,
      formattedSize: formatPhotoFileSize(fake.size),
      error: "File 'fake.jpg' is corrupted or not a valid image format.",
    });
  });

  it("accepts valid decoded raster images and returns formatted size", async () => {
    const validFile = new File(["img-bytes"], "photo.webp", { type: "image/webp" });
    const res = await validateMemberPhotoFile(validFile);
    expect(res).toEqual({
      valid: true,
      width: 400,
      height: 400,
      sizeBytes: validFile.size,
      formattedSize: formatPhotoFileSize(validFile.size),
    });
  });
});

describe("validateStoredPhotoUrl & validateFamilyMemberForm", () => {
  it("rejects inline data/blob/javascript URLs", () => {
    expect(validateStoredPhotoUrl("data:image/png;base64,AAA")).toContain("Inline or temporary");
    expect(validateStoredPhotoUrl("blob:http://localhost/123")).toContain("Inline or temporary");
    expect(validateStoredPhotoUrl("javascript:alert(1)")).toContain("Inline or temporary");
    expect(validateStoredPhotoUrl("/api/media/123")).toBeNull();
  });

  it("validates required name, DOB, phone, email, and in-progress upload", () => {
    const uploading = validateFamilyMemberForm(
      { name: "Aarav", relation: "Son", dob: "2016-01-10" },
      { isEditing: false, isUploadingPhoto: true }
    );
    expect(uploading.valid).toBe(false);
    expect(uploading.fieldErrors.photoUrl).toContain("wait for the photo upload");

    const invalid = validateFamilyMemberForm(
      {
        name: " ",
        relation: "",
        dob: "2099-01-01",
        phone: "123",
        email: "not-an-email",
      },
      { isEditing: false }
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.fieldErrors.name).toBeDefined();
    expect(invalid.fieldErrors.relation).toBeDefined();
    expect(invalid.fieldErrors.dob).toBe("Date of birth cannot be in the future.");
    expect(invalid.fieldErrors.phone).toContain("7 to 15 digits");
    expect(invalid.fieldErrors.email).toContain("valid email");
  });

  it("accepts a valid family member form with uploaded photo URL", () => {
    const result = validateFamilyMemberForm(
      {
        name: "Ananya Sharma",
        relation: "Daughter",
        dob: "2018-05-12",
        phone: "+91 98765 43210",
        email: "ananya@example.com",
        photoUrl: "/api/media/uuid-1",
      },
      { isEditing: false }
    );
    expect(result.valid).toBe(true);
    expect(result.fieldErrors).toEqual({});

    const tooLong = validateFamilyMemberForm(
      {
        name: "A".repeat(101),
        relation: "R".repeat(61),
        gender: "G".repeat(21),
        bloodGroup: "B".repeat(21),
        email: `${"e".repeat(95)}@test.com`,
        dob: "2018-05-12",
        gotram: "G".repeat(101),
        notes: "N".repeat(251),
      },
      { isEditing: true }
    );
    expect(tooLong.valid).toBe(false);
    expect(tooLong.fieldErrors.name).toContain("100 characters");
    expect(tooLong.fieldErrors.relation).toContain("60 characters");
    expect(tooLong.fieldErrors.gender).toContain("20 characters");
    expect(tooLong.fieldErrors.bloodGroup).toContain("20 characters");
    expect(tooLong.fieldErrors.email).toContain("100 characters");
    expect(tooLong.fieldErrors.gotram).toContain("100 characters");
    expect(tooLong.fieldErrors.notes).toContain("250 characters");
  });
});

describe("extractApiErrorDetails", () => {
  it("extracts field errors, 413 payload errors, and network errors cleanly", () => {
    expect(
      extractApiErrorDetails(
        {
          status: 400,
          message: "Validation failed",
          fieldErrors: [{ field: "phone", message: "Invalid phone number" }],
        },
        "Fallback"
      )
    ).toEqual({
      message: "Validation failed",
      fieldErrors: { phone: "Invalid phone number" },
    });

    expect(extractApiErrorDetails({ status: 413, message: "Payload Too Large" }, "Fallback").message).toContain(
      "too large"
    );

    expect(extractApiErrorDetails(new Error("Failed to fetch"), "Fallback").message).toContain("Network error");
  });
});
