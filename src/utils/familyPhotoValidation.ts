import { validateImageInBrowser } from "./mediaValidator";

export const MAX_MEMBER_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_MEMBER_PHOTO_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/bmp",
];

const ALLOWED_MEMBER_PHOTO_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|bmp)$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type MemberPhotoValidationResult =
  | { valid: true; width: number; height: number }
  | { valid: false; error: string };

export interface FamilyMemberFormValues {
  name?: string;
  relation?: string;
  dob?: string;
  gender?: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  avatar?: string;
}

export interface FamilyFormValidationResult {
  valid: boolean;
  fieldErrors: Record<string, string>;
  summary?: string;
}

export function isPhotoUrlValue(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("/api/files/") ||
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("/") ||
    trimmed.includes("amazonaws.com")
  );
}

/**
 * Converts long/expiring AWS S3 pre-signed upload URLs into a short, durable
 * `/api/files/<s3Key>` path so backend VARCHAR column limits (e.g. 255 chars)
 * are not exceeded and saved photos do not expire after 1 hour.
 */
export function toPersistedPhotoUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("s3://")) {
    const withoutPrefix = trimmed.slice(5);
    const firstSlash = withoutPrefix.indexOf("/");
    if (firstSlash !== -1) {
      const key = withoutPrefix.slice(firstSlash + 1).replace(/^\/+/, "");
      if (key) return `/api/files/${key}`;
    }
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (trimmed.includes("localhost:") && trimmed.includes("/api/")) {
      return trimmed.slice(trimmed.indexOf("/api/"));
    }

    const isS3Url =
      trimmed.includes(".s3.") ||
      trimmed.includes(".s3-") ||
      trimmed.includes(".s3.amazonaws.com") ||
      trimmed.includes("s3.amazonaws.com/");
    if (isS3Url) {
      try {
        const parsed = new URL(trimmed);
        let s3Key = parsed.pathname.replace(/^\/+/, "");
        if (s3Key.startsWith("manacommunityhub/")) {
          s3Key = s3Key.substring("manacommunityhub/".length);
        } else if (s3Key.startsWith("manacommunity/")) {
          s3Key = s3Key.substring("manacommunity/".length);
        }
        if (s3Key) {
          return `/api/files/${s3Key}`;
        }
      } catch {
        // Keep original URL if parsing fails
      }
    }
  }

  return trimmed;
}

/**
 * Validates a profile/family member photo before uploading to S3/Media Service.
 * Performs empty-file, MIME/extension, 5 MB limit, and browser image-decode checks.
 */
export async function validateMemberPhotoFile(
  file: File | null | undefined
): Promise<MemberPhotoValidationResult> {
  if (!file) {
    return { valid: false, error: "Please select an image file to upload." };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `Selected file '${file.name || "photo"}' is empty (0 bytes).`,
    };
  }

  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();

  if (mime === "image/svg+xml" || name.endsWith(".svg")) {
    return {
      valid: false,
      error: "SVG files are not supported for member photos. Please choose a JPG, PNG, WebP, GIF, AVIF, or BMP image.",
    };
  }

  const hasValidMime = ALLOWED_MEMBER_PHOTO_TYPES.includes(mime);
  const hasValidExt = ALLOWED_MEMBER_PHOTO_EXT_REGEX.test(name);
  // If browser provides a MIME type, require it to be an allowed image type;
  // only fall back to extension when file.type is empty.
  if (mime ? !hasValidMime : !hasValidExt) {
    return {
      valid: false,
      error: `Unsupported format for '${file.name}'. Please upload a JPG, PNG, WebP, GIF, AVIF, or BMP image.`,
    };
  }

  if (file.size > MAX_MEMBER_PHOTO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Photo '${file.name}' (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 5 MB size limit.`,
    };
  }

  try {
    const dims = await validateImageInBrowser(file);
    return { valid: true, width: dims.width, height: dims.height };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : `File '${file.name}' is corrupted or not a readable image.`;
    return { valid: false, error: message };
  }
}

export function validateStoredPhotoUrl(photoUrl?: string | null): string | null {
  if (!photoUrl) return null;
  const trimmed = photoUrl.trim();
  if (!trimmed) return null;

  if (trimmed.length > 2048) {
    return "Photo URL cannot exceed 2048 characters.";
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("data:") ||
    lower.startsWith("blob:") ||
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:")
  ) {
    return "Inline or temporary photo links cannot be saved. Please re-upload the image file.";
  }

  const validPrefix =
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    trimmed.startsWith("/api/files/") ||
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/media/") ||
    trimmed.startsWith("/files/");

  if (!validPrefix) {
    return "Photo URL must be an uploaded image link.";
  }

  return null;
}

export function validateFamilyMemberForm(
  form: FamilyMemberFormValues,
  options: { isEditing: boolean; isUploadingPhoto?: boolean }
): FamilyFormValidationResult {
  const fieldErrors: Record<string, string> = {};

  if (options.isUploadingPhoto) {
    fieldErrors.photoUrl = "Please wait for the photo upload to finish before saving.";
  }

  const trimmedName = (form.name || "").trim();
  if (!trimmedName) {
    fieldErrors.name = "Please enter the family member's full name.";
  } else if (trimmedName.length < 2) {
    fieldErrors.name = "Name must be at least 2 characters.";
  } else if (trimmedName.length > 150) {
    fieldErrors.name = "Name cannot exceed 150 characters.";
  }

  if (!form.relation || !form.relation.trim()) {
    fieldErrors.relation = "Please select a relationship.";
  }

  const trimmedDob = (form.dob || "").trim();
  if (!options.isEditing && !trimmedDob) {
    fieldErrors.dob = "Please select a date of birth for the family member.";
  } else if (trimmedDob) {
    const cleanDob = trimmedDob.length >= 10 ? trimmedDob.slice(0, 10) : trimmedDob;
    const match = cleanDob.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      fieldErrors.dob = "Please enter a valid date of birth (YYYY-MM-DD).";
    } else {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const parsed = new Date(Date.UTC(year, month - 1, day));
      const isCalendarValid =
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day;
      if (!isCalendarValid) {
        fieldErrors.dob = "Please enter a valid calendar date for date of birth.";
      } else {
        const now = new Date();
        const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
        if (parsed.getTime() > todayUtc) {
          fieldErrors.dob = "Date of birth cannot be in the future.";
        } else {
          const ageYears = Math.floor((todayUtc - parsed.getTime()) / (365.25 * 24 * 3600 * 1000));
          if (ageYears > 120) {
            fieldErrors.dob = "Please enter a valid date of birth.";
          }
        }
      }
    }
  }

  const trimmedPhone = (form.phone || "").trim();
  if (trimmedPhone) {
    const digits = trimmedPhone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      fieldErrors.phone = "Please enter a valid phone number (7 to 15 digits).";
    }
  }

  const trimmedEmail = (form.email || "").trim();
  if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  const photoErr = validateStoredPhotoUrl(form.photoUrl);
  if (photoErr) {
    fieldErrors.photoUrl = photoErr;
  }

  const keys = Object.keys(fieldErrors);
  if (keys.length === 0) {
    return { valid: true, fieldErrors: {} };
  }

  return {
    valid: false,
    fieldErrors,
    summary: fieldErrors[keys[0]],
  };
}

export function extractApiErrorDetails(
  err: unknown,
  fallback: string
): { message: string; fieldErrors?: Record<string, string> } {
  if (!err) return { message: fallback };

  const anyErr = err as {
    status?: number;
    message?: string;
    fieldErrors?: Array<{ field?: string; message?: string; error?: string }>;
  };

  const fieldErrorsMap: Record<string, string> = {};
  if (Array.isArray(anyErr.fieldErrors)) {
    for (const fe of anyErr.fieldErrors) {
      if (fe?.field && (fe.message || fe.error)) {
        fieldErrorsMap[fe.field] = fe.message || fe.error || "";
      }
    }
  }

  let message = typeof anyErr.message === "string" ? anyErr.message.trim() : "";
  if (anyErr.status === 413) {
    message = "The selected photo is too large for the server. Please upload an image under 5 MB.";
  } else if (message.toLowerCase().includes("failed to fetch") || message.toLowerCase().includes("networkerror")) {
    message = "Network error while contacting the server. Please check your connection and try again.";
  }

  if (!message) {
    const mappedValues = Object.values(fieldErrorsMap).filter(Boolean);
    message = mappedValues.length > 0 ? mappedValues.join(". ") : fallback;
  }

  return {
    message,
    fieldErrors: Object.keys(fieldErrorsMap).length > 0 ? fieldErrorsMap : undefined,
  };
}
