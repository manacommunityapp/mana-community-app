import { validateImageInBrowser } from "./mediaValidator";

export const MAX_MEMBER_PHOTO_SIZE_MB = 5;
export const MAX_MEMBER_PHOTO_SIZE_BYTES = MAX_MEMBER_PHOTO_SIZE_MB * 1024 * 1024; // 5 MB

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

export function formatPhotoFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export type MemberPhotoValidationResult =
  | { valid: true; width: number; height: number; sizeBytes: number; formattedSize: string }
  | { valid: false; error: string; sizeBytes?: number; formattedSize?: string };

export interface FamilyMemberFormValues {
  name?: string;
  relation?: string;
  dob?: string;
  gender?: string;
  phone?: string;
  email?: string;
  bloodGroup?: string;
  gotram?: string;
  notes?: string;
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
 * URL path (`/api/media/<id>/download` when a media ID is provided, or
 * `/api/files/<s3Key>`) so backend VARCHAR column limits are not exceeded and
 * saved photos do not expire after 1 hour.
 */
export function toPersistedPhotoUrl(url?: string | null, mediaId?: string | number | null): string {
  if (!url || typeof url !== "string") {
    return mediaId ? `/api/media/${String(mediaId).trim()}/download` : "";
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return mediaId ? `/api/media/${String(mediaId).trim()}/download` : "";
  }

  const normalizedMediaId = mediaId != null ? String(mediaId).trim() : "";

  if (trimmed.startsWith("s3://")) {
    if (normalizedMediaId) {
      return `/api/media/${normalizedMediaId}/download`;
    }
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
      if (normalizedMediaId) {
        return `/api/media/${normalizedMediaId}/download`;
      }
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

  const formattedSize = formatPhotoFileSize(file.size);

  if (file.size <= 0) {
    return {
      valid: false,
      sizeBytes: file.size,
      formattedSize,
      error: `Selected file '${file.name || "photo"}' is empty (0 B).`,
    };
  }

  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();

  if (mime === "image/svg+xml" || name.endsWith(".svg")) {
    return {
      valid: false,
      sizeBytes: file.size,
      formattedSize,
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
      sizeBytes: file.size,
      formattedSize,
      error: `Unsupported format for '${file.name}'. Please upload a JPG, PNG, WebP, GIF, AVIF, or BMP image.`,
    };
  }

  if (file.size > MAX_MEMBER_PHOTO_SIZE_BYTES) {
    return {
      valid: false,
      sizeBytes: file.size,
      formattedSize,
      error: `Selected image '${file.name}' is ${formattedSize}, which exceeds the ${MAX_MEMBER_PHOTO_SIZE_MB} MB upload limit. Please select an image under ${MAX_MEMBER_PHOTO_SIZE_MB} MB.`,
    };
  }

  try {
    const dims = await validateImageInBrowser(file);
    return {
      valid: true,
      width: dims.width,
      height: dims.height,
      sizeBytes: file.size,
      formattedSize,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : `File '${file.name}' is corrupted or not a readable image.`;
    return { valid: false, sizeBytes: file.size, formattedSize, error: message };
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
  } else if (trimmedName.length > 100) {
    fieldErrors.name = "Name cannot exceed 100 characters.";
  }

  const trimmedRelation = (form.relation || "").trim();
  if (!trimmedRelation) {
    fieldErrors.relation = "Please select a relationship.";
  } else if (trimmedRelation.length > 60) {
    fieldErrors.relation = "Relation cannot exceed 60 characters.";
  }

  const trimmedGender = (form.gender || "").trim();
  if (trimmedGender.length > 20) {
    fieldErrors.gender = "Gender cannot exceed 20 characters.";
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
    } else if (trimmedPhone.length > 20) {
      fieldErrors.phone = "Phone number cannot exceed 20 characters.";
    }
  }

  const trimmedEmail = (form.email || "").trim();
  if (trimmedEmail) {
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      fieldErrors.email = "Please enter a valid email address.";
    } else if (trimmedEmail.length > 100) {
      fieldErrors.email = "Email cannot exceed 100 characters.";
    }
  }

  const trimmedBloodGroup = (form.bloodGroup || "").trim();
  if (trimmedBloodGroup.length > 20) {
    fieldErrors.bloodGroup = "Blood group cannot exceed 20 characters.";
  }

  const trimmedGotram = (form.gotram || "").trim();
  if (trimmedGotram.length > 100) {
    fieldErrors.gotram = "Gotram cannot exceed 100 characters.";
  }

  const trimmedNotes = (form.notes || "").trim();
  if (trimmedNotes.length > 250) {
    fieldErrors.notes = "Notes cannot exceed 250 characters.";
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
