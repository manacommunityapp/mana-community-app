import { safeStorage, STORAGE_KEYS, clearUserStorage } from "../../utils/storage";
import { createLogger, setCorrelationId, setTraceId } from "../../utils/logger";
import { canAccessEndpoint, getServerGrants } from "../../utils/permissionUtils";
import { requestQueue } from "../../lib/requestQueue";
import { ApiError, setLastCorrelationId, getLastCorrelationId, setLastTraceId, getLastTraceId, type ApiResponseEnvelope } from "./apiTypes";
export type { PageResponse, ApiResponseEnvelope } from "./apiTypes";
export { ApiError, isPageResponse, getLastCorrelationId, getLastTraceId } from "./apiTypes";

const BASE_URL = "/api";
const log = createLogger("ApiClient");
const PLATFORM_HEADER = "X-Platform";
const PLATFORM_VALUE = "web";
const CSRF_HEADER = "X-XSRF-TOKEN";
const CSRF_COOKIE = "XSRF-TOKEN";

function getCsrfToken(): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${CSRF_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function generateId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Generates a compliant W3C traceparent header value.
 * Format: 00-{32 hex trace-id}-{16 hex parent-id}-01
 */
export function generateW3CTrace(): { traceparent: string; traceId: string; spanId: string } {
  const hex = (bytes: number): string => {
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      const arr = new Uint8Array(bytes);
      crypto.getRandomValues(arr);
      return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let s = "";
    for (let i = 0; i < bytes * 2; i++) {
      s += Math.floor(Math.random() * 16).toString(16);
    }
    return s;
  };

  const traceId = hex(16);
  const spanId = hex(8);
  const traceparent = `00-${traceId}-${spanId}-01`;
  return { traceparent, traceId, spanId };
}

const TOKEN_KEY = STORAGE_KEYS.TOKEN;
const REFRESH_TOKEN_KEY = STORAGE_KEYS.REFRESH_TOKEN;
const USER_KEY = STORAGE_KEYS.USER;

function purgeLegacyStorageTokens(): void {
  safeStorage.removeItem(TOKEN_KEY);
  safeStorage.removeItem(REFRESH_TOKEN_KEY);
}

// Scrub any leftover browser-stored JWTs from earlier versions immediately on module load.
purgeLegacyStorageTokens();

/**
 * Web authentication uses Secure, HttpOnly cookies managed by the browser; access tokens
 * are intentionally inaccessible to JavaScript and never stored in localStorage.
 */
export function getToken(): string | null {
  purgeLegacyStorageTokens();
  return null;
}

/** @deprecated Web auth uses HttpOnly cookies; tokens are never persisted in web storage. */
export function setToken(_token: string): void {
  purgeLegacyStorageTokens();
}

/** @deprecated Web auth uses HttpOnly cookies; refresh tokens are never readable from JS. */
export function getRefreshToken(): string | null {
  purgeLegacyStorageTokens();
  return null;
}

/** @deprecated Web auth uses HttpOnly cookies; refresh tokens are never persisted in web storage. */
export function setRefreshToken(_token: string): void {
  purgeLegacyStorageTokens();
}

/** @deprecated Web auth uses HttpOnly cookies; no-op that ensures legacy token keys stay cleared. */
export function setTokens(_token: string, _refreshToken?: string | null): void {
  purgeLegacyStorageTokens();
}

/** Returns true when a user session profile hint is active on this browser. */
export function hasAuthenticatedSession(): boolean {
  return Boolean(getStoredUser()?.userId);
}

/** Builds standardized X-Platform and double-submit X-XSRF-TOKEN headers for cookie-authed fetch calls. */
export function buildCookieAuthHeaders(
  method = "GET",
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  const headers: Record<string, string> = {
    [PLATFORM_HEADER]: PLATFORM_VALUE,
    ...extraHeaders,
  };
  const upperMethod = method.toUpperCase();
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(upperMethod)) {
    const csrf = typeof document !== "undefined" ? getCsrfToken() : null;
    if (csrf && !headers[CSRF_HEADER]) {
      headers[CSRF_HEADER] = csrf;
    }
  }
  return headers;
}

/** Wrapper around fetch() that attaches HttpOnly credentials, X-Platform, and CSRF headers on mutations. */
export function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const existingHeaders =
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : Array.isArray(init.headers)
      ? Object.fromEntries(init.headers)
      : ((init.headers as Record<string, string> | undefined) ?? {});

  return fetch(input, {
    ...init,
    credentials: "include",
    headers: buildCookieAuthHeaders(method, existingHeaders),
  });
}

export function removeToken(): void {
  apiClient.clearCache();
  clearUserStorage();
}

export interface CommunityRoleContext {
  communityId: number;
  communityName?: string;
  roles: string[];
  flatNumbers?: string[];
  isDefault?: boolean;
}

export interface SwitchCommunityAuthResponse {
  userId: string;
  message: string;
  token: string;
  refreshToken?: string;
  fullName?: string;
  email?: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  communityId: number;
  towerId?: number;
  flatId?: number;
  tower?: string;
  block?: string;
  flatNo?: string;
  enabledModules?: string[];
}

export interface StoredUser {
  userId: string;
  name?: string;
  vendorId?: number;
  communityId?: number;
  communityName?: string;
  towerId?: number;
  flatId?: number;
  roleId?: number;
  role?: string;
  /** All assigned roles as an array (backend may return multi-role users). */
  roles?: string[];
  fullName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  flatNo?: string;
  flatNumber?: string;
  block?: string;
  tower?: string;
  status?: string;
  profilePicUrl?: string;
  profilePic?: string;
  permissions?: string[];
  enabledModules?: string[];
  menuPermissions?: import("../../types/api").MenuRolePermissionResponse[];
  occupancyStatus?: string;
  residentType?: string;
  userType?: string;
  bio?: string;
  skills?: string[];
}

export interface RequestContextIds {
  communityId: number | null;
  towerId: number | null;
  flatId: number | null;
  userId: string | null;
}

/** Returns the active tenant/unit/user IDs from the stored authenticated user. */
export function getActiveContextIds(): RequestContextIds {
  const stored = getStoredUser();
  return {
    communityId: stored?.communityId ?? null,
    towerId: stored?.towerId ?? null,
    flatId: stored?.flatId ?? null,
    userId: stored?.userId ?? null,
  };
}

/** Builds standardized tenant, unit, user, and distributed tracing headers for API requests. */
export function buildTenantAndTraceHeaders(method?: string, idempotencyKey?: string): Record<string, string> {
  const correlationId = generateId();
  const requestId = generateId();
  const { traceparent, traceId } = generateW3CTrace();
  setCorrelationId(correlationId);
  setLastTraceId(traceId);
  setTraceId(traceId);

  const headers: Record<string, string> = {
    "X-Correlation-Id": correlationId,
    "X-Correlation-ID": correlationId,
    "X-Request-Id": requestId,
    "traceparent": traceparent,
    [PLATFORM_HEADER]: PLATFORM_VALUE,
  };

  const upperMethod = (method || "GET").toUpperCase();
  if (upperMethod !== "GET" && upperMethod !== "HEAD") {
    const csrf = typeof document !== "undefined" ? getCsrfToken() : null;
    if (csrf) headers[CSRF_HEADER] = csrf;
    headers["Idempotency-Key"] = idempotencyKey ?? generateId();
  } else if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  const storedUser = getStoredUser();
  if (storedUser?.communityId != null) {
    headers["X-Community-ID"] = String(storedUser.communityId);
  }
  if (storedUser?.towerId != null) {
    headers["X-Tower-Id"] = String(storedUser.towerId);
  }
  if (storedUser?.flatId != null) {
    headers["X-Flat-Id"] = String(storedUser.flatId);
  }
  if (storedUser?.userId != null && storedUser.userId !== "") {
    headers["X-User-Id"] = String(storedUser.userId);
  }

  return headers;
}

const INTERCEPTED_FLAG = "__manaContextInterceptorInstalled";

/** Installs the shared HttpOnly cookie, CSRF, tenant, user, and trace interceptors on Axios clients. */
export function installAxiosContextInterceptor(axiosLike: any): void {
  if (!axiosLike?.interceptors?.request?.use || axiosLike[INTERCEPTED_FLAG]) {
    return;
  }
  axiosLike[INTERCEPTED_FLAG] = true;
  if (axiosLike.defaults) {
    axiosLike.defaults.withCredentials = true;
  }
  axiosLike.interceptors.request.use((config: any) => {
    config.withCredentials = true;
    const contextHeaders = buildTenantAndTraceHeaders(config?.method);
    config.headers = config.headers || {};
    Object.entries(contextHeaders).forEach(([key, val]) => {
      if (config.headers[key] == null) {
        config.headers[key] = val;
      }
    });
    return config;
  });
  if (typeof axiosLike.interceptors?.response?.use === "function") {
    axiosLike.interceptors.response.use(
      (response: any) => response,
      async (error: any) => {
        const originalConfig = error?.config;
        const url = String(originalConfig?.url || "");
        const isAuthRoute = url.includes("/auth/");
        if (error?.response?.status === 401 && originalConfig && !originalConfig._manaRetried && !isAuthRoute) {
          originalConfig._manaRetried = true;
          const refreshed = await ensureRefreshed();
          if (refreshed && typeof axiosLike === "function") {
            return axiosLike(originalConfig);
          }
          forceLogout();
        }
        return Promise.reject(error);
      },
    );
  }
}

export function getStoredUser(): StoredUser | null {
  const raw = safeStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredUser;
  } catch {
    return null;
  }
}

export function storeUser(user: StoredUser): void {
  safeStorage.setItem(USER_KEY, JSON.stringify(user));
}

function buildHeaders(contentType = "application/json"): HeadersInit {
  return buildCookieAuthHeaders("POST", {
    "Content-Type": contentType,
  });
}

// ─── Stateless refresh-token handling ─────────────────────────────────────────
// A single shared refresh is in flight at a time, so a burst of concurrent 401s
// triggers exactly one /auth/refresh call. Subsequent callers await the same
// promise and then retry their original request using the rotated HttpOnly cookies.

let refreshPromise: Promise<boolean> | null = null;

function ensureRefreshed(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function doRefresh(): Promise<boolean> {
  try {
    let csrf = typeof document !== "undefined" ? getCsrfToken() : null;
    if (!csrf) {
      await fetch(`${BASE_URL}/auth/csrf`, {
        method: "GET",
        headers: { [PLATFORM_HEADER]: PLATFORM_VALUE },
        credentials: "include",
      }).catch(() => {});
      csrf = typeof document !== "undefined" ? getCsrfToken() : null;
    }
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      [PLATFORM_HEADER]: PLATFORM_VALUE,
    };
    if (csrf) headers[CSRF_HEADER] = csrf;
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers,
      credentials: "include",
      body: "{}",
    });
    purgeLegacyStorageTokens();
    return res.ok;
  } catch {
    return false;
  }
}

let logoutInFlight = false;

/** Clears the session and bounces to /login. Exposed so the auth layer can reuse it. */
export function forceLogout(): void {
  if (logoutInFlight) return;
  logoutInFlight = true;
  const csrfVal = getCsrfToken();
  const logoutHeaders: Record<string, string> = { [PLATFORM_HEADER]: PLATFORM_VALUE };
  if (csrfVal) logoutHeaders[CSRF_HEADER] = csrfVal;
  fetch(`${BASE_URL}/auth/logout`, {
    method: "POST",
    headers: logoutHeaders,
    credentials: "include",
  })
    .catch(() => {})
    .finally(() => {
      logoutInFlight = false;
    });
  removeToken();
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

/**
 * Strips Java package names, nested exception traces, and technical exception class prefixes
 * so that clean backend messages (e.g. "A User with that email already exists.") are presented directly to users.
 */
export function stripExceptionPrefix(msg?: string): string {
  if (!msg) return "";
  let clean = msg.trim();

  // Remove wrapping quotes if present
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
    clean = clean.slice(1, -1).trim();
  }

  // Strip nested exception wrapping prefixes
  clean = clean.replace(/^(?:(?:NestedServletException|nested exception is|Request processing failed[;:]?)\s*)+/gi, "");

  // Strip class name patterns like "com.manacommunity.api.exception.DuplicateResourceException: "
  // or "org.springframework.dao.DataIntegrityViolationException: " or "DuplicateResourceException: "
  const exceptionRegex = /(?:[a-zA-Z0-9_$]+\.)*([a-zA-Z0-9_$]+(?:Exception|Error)):\s*/g;
  clean = clean.replace(exceptionRegex, "");

  // Clean any leading colons, dashes or whitespace
  clean = clean.replace(/^[:\s-]+/, "").trim();

  return clean || msg.trim();
}

const SERVER_ERROR_MESSAGE = "A server error occurred. Please try again in a few moments.";

/** Database, class-name and stack-trace text describes the server, not what the user can do. */
const INTERNAL_DETAIL = /SQL|JDBC|Hibernate|could not execute|constraint \[|violates [\w -]*constraint|\b(?:org|java|javax|jakarta|com)\.[a-z]+\.[\w.$]+|\binsert into\b|\bdelete from\b|\bupdate \S+ set\b|\.java:\d+/i;

function sanitizeErrorMessage(status: number, rawText?: string): string {
  const message = readableErrorMessage(status, rawText);
  return INTERNAL_DETAIL.test(message) ? fallbackErrorMessage(status) : message;
}

function fallbackErrorMessage(status: number): string {
  if (status >= 500) return SERVER_ERROR_MESSAGE;
  if (status === 409) return "A resource with these details already exists.";
  return `Request failed (${status}). Please try again later.`;
}

function readableErrorMessage(status: number, rawText?: string): string {
  const text = (rawText || "").trim();
  const lower = text.toLowerCase();

  // 429 Too Many Requests — parse retryAfter from response body or header
  if (status === 429) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.message) return stripExceptionPrefix(parsed.message);
      const retry = parsed?.retryAfter;
      if (retry) return `Too many attempts. Please try again after ${retry} seconds.`;
    } catch { /* fall through */ }
    return "Too many attempts. Please slow down and try again shortly.";
  }

  // 413 Request Entity Too Large / Payload Too Large — must run before the
  // generic nginx/HTML error check because reverse proxies (nginx) serve HTML on 413.
  if (
    status === 413 ||
    lower.includes("413 request entity too large") ||
    lower.includes("payload too large")
  ) {
    if (text.startsWith("{")) {
      try {
        const parsed = JSON.parse(text);
        const serverMsg =
          (typeof parsed?.message === "string" && stripExceptionPrefix(parsed.message)) ||
          (typeof parsed?.detail === "string" && stripExceptionPrefix(parsed.detail));
        if (serverMsg && !serverMsg.toLowerCase().includes("<html")) {
          return serverMsg;
        }
      } catch { /* fall through */ }
    }
    return "Request Entity Too Large (413): the uploaded file exceeds the server's upload limit. Please upload a smaller file.";
  }

  // Check for HTML or nginx error pages
  if (
    lower.includes("<html") ||
    lower.includes("<!doctype") ||
    lower.includes("502 bad gateway") ||
    lower.includes("503 service") ||
    lower.includes("504 gateway") ||
    lower.includes("nginx") ||
    lower.includes("cloudflare") ||
    lower.includes("bad gateway") ||
    lower.includes("gateway time-out")
  ) {
    if (status === 502 || status === 503 || status === 504 || status === 520 || status === 521 || status === 522 || status === 524) {
      return "Our servers are temporarily unreachable or undergoing maintenance. Please try again in a few moments.";
    }
    return "Unable to connect to the server right now. Please check your network or try again shortly.";
  }

  // An unexpected server fault: whatever it says was written for developers.
  if (status >= 500) return SERVER_ERROR_MESSAGE;

  // Try parsing JSON error response
  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") {
        // 1. Check if backend returned fieldErrors array
        if (Array.isArray(parsed.fieldErrors) && parsed.fieldErrors.length > 0) {
          const fieldMsgs = parsed.fieldErrors
            .map((fe: any) => stripExceptionPrefix(fe?.message || fe?.error || String(fe)))
            .filter(Boolean);
          if (fieldMsgs.length > 0) {
            return fieldMsgs.join(". ");
          }
        }

        // 2. Check message field
        if (typeof parsed.message === "string" && parsed.message.trim()) {
          const m = stripExceptionPrefix(parsed.message);
          if (m && !m.toLowerCase().includes("<html") && !m.toLowerCase().includes("502 bad")) {
            return m;
          }
        }

        // 3. Check detail or details field
        if (typeof parsed.detail === "string" && parsed.detail.trim()) {
          const d = stripExceptionPrefix(parsed.detail);
          if (d && !d.toLowerCase().includes("<html")) {
            return d;
          }
        }

        // 4. Check error description / error message
        if (typeof parsed.error_description === "string" && parsed.error_description.trim()) {
          const ed = stripExceptionPrefix(parsed.error_description);
          if (ed && !ed.toLowerCase().includes("<html")) {
            return ed;
          }
        }

        if (typeof parsed.error === "string" && parsed.error.trim()) {
          const e = stripExceptionPrefix(parsed.error);
          if (e && !e.toLowerCase().includes("<html") && e !== "INTERNAL_SERVER_ERROR") {
            return e;
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // Fallback for 502 / 503 / 504 / 520 / 521 / 522 / 524 when response had no structured JSON error message
  if (status === 502 || status === 503 || status === 504 || status === 520 || status === 521 || status === 522 || status === 524) {
    return "Our servers are temporarily unreachable or undergoing maintenance. Please try again in a few moments.";
  }

  // If text is a raw string from backend (e.g. "com.manacommunity...DuplicateResourceException: A User with that email already exists.")
  if (text && !text.includes("<") && !text.includes(">")) {
    const clean = stripExceptionPrefix(text);
    if (clean && clean.length < 500) {
      return clean;
    }
  }

  if (status === 401) {
    return "Invalid email/mobile or password. Please verify your credentials and try again.";
  }

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return "The requested service or resource was not found.";
  }

  if (status === 409) {
    return "A resource with these details already exists.";
  }

  return `Request failed (${status}). Please try again later.`;
}

export interface ApiErrorPayload {
  status: number;
  error: string;
  message: string;
  path?: string;
  correlationId?: string;
  fieldErrors?: Array<{ field: string; message: string }>;
}

export class ApiClientError extends ApiError implements ApiErrorPayload {
  status: number;
  error: string;
  path?: string;
  fieldErrors?: Array<{ field: string; message: string }>;

  constructor(apiError: ApiErrorPayload & { traceId?: string }) {
    super(apiError.message, apiError.correlationId, apiError.status, apiError.traceId);
    this.name = "ApiClientError";
    this.status = apiError.status;
    this.error = apiError.error;
    this.path = apiError.path;
    this.fieldErrors = apiError.fieldErrors;
  }
}

async function handleResponse<T>(res: Response, correlationId?: string, requestPath?: string): Promise<T> {
  // Sync correlation and trace IDs from response headers if returned by server
  const headerCid = res.headers.get("X-Correlation-Id") ?? res.headers.get("x-correlation-id");
  if (headerCid) setLastCorrelationId(headerCid);
  const headerTraceparent = res.headers.get("traceparent");
  if (headerTraceparent?.startsWith("00-")) {
    const parts = headerTraceparent.split("-");
    if (parts[1]) setLastTraceId(parts[1]);
  }

  if (!res.ok) {
    let rawText = "";
    try {
      rawText = await res.text();
    } catch {
      // ignore
    }
    // Try to extract correlationId from error envelope
    let resolvedCid: string | undefined = correlationId ?? headerCid ?? getLastCorrelationId();
    let parsedError: any = {};
    if (rawText && (rawText.startsWith("{") || rawText.startsWith("["))) {
      try {
        parsedError = JSON.parse(rawText);
        if (parsedError?.correlationId) {
          resolvedCid = parsedError.correlationId;
          setLastCorrelationId(resolvedCid);
        }
      } catch {
        // ignore
      }
    }
    const message = sanitizeErrorMessage(res.status, rawText);

    throw new ApiClientError({
      status: res.status,
      error: parsedError?.error || `HTTP_${res.status}`,
      message,
      path: requestPath || parsedError?.path,
      correlationId: resolvedCid,
      traceId: getLastTraceId(),
      fieldErrors: parsedError?.fieldErrors,
    });
  }
  // 204 No Content
  if (res.status === 204) return undefined as T;

  const text = await res.text();
  if (!text) return undefined as T;

  try {
    const parsed = JSON.parse(text);
    // Unwrap ApiResponse<T> envelope if present
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'success' in parsed &&
      typeof parsed.success === 'boolean'
    ) {
      const envelope = parsed as ApiResponseEnvelope<T>;
      if (envelope.correlationId) setLastCorrelationId(envelope.correlationId);
      if (!envelope.success) {
        throw new ApiError(
          envelope.message ?? 'Request failed',
          envelope.correlationId ?? undefined,
          res.status,
          getLastTraceId(),
        );
      }
      // Return .data if present, else the full envelope (backward compat for callers expecting raw body)
      return (envelope.data !== undefined ? envelope.data : parsed) as T;
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    // If it's not valid JSON (e.g., a plain string message), return the raw text
    return text as unknown as T;
  }
}

interface RequestInitLike {
  method: string;
  body?: BodyInit;
  /** When true, skip the JSON Content-Type header (used for FormData uploads). */
  form?: boolean;
  headers?: Record<string, string>;
  /** Caller-supplied idempotency key; generated automatically for mutations when absent. */
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  retries?: number;
  /** When set to "blob" or "blobWithHeaders", the raw binary response is returned instead of JSON. */
  responseType?: "blob" | "blobWithHeaders";
}

/**
 * Core request runner with transparent access-token refresh, request cancellation,
 * per-request IDs, and configurable timeouts.
 */
async function request<T>(path: string, init: RequestInitLike, isRetry = false): Promise<T> {
  const baseHeaders = buildTenantAndTraceHeaders(init.method, init.idempotencyKey);
  const correlationId = baseHeaders["X-Correlation-Id"];
  const traceId = getLastTraceId() || "";

  // Pre-flight permission and module access check before sending the request
  // Permissions are judged on what the server reported, never on the stored blob. Until that
  // has arrived the request is sent and the server decides.
  const signedIn = Boolean(getStoredUser());
  const grants = signedIn ? getServerGrants() : null;
  const access = signedIn && !grants
    ? { allowed: true as const }
    : canAccessEndpoint(path, init.method, grants);
  if (!access.allowed) {
    log.warn(`Pre-flight Access Check blocked ${init.method} ${path}: ${access.reason} - ${access.message}`, { correlationId, traceId });
    throw new ApiClientError({
      status: 403,
      error: "ACCESS_DENIED",
      message: access.message || "You do not have permission to perform this action.",
      correlationId,
      traceId,
      path,
    });
  }

  const headers: Record<string, string> = {
    ...baseHeaders,
    ...(init.headers || {}),
  };
  if (!init.form && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  // Normalize path to prevent double /api prefix if path begins with /api
  const normalizedPath = path.startsWith('/api/')
    ? path.substring(4)
    : path === '/api'
    ? ''
    : path.startsWith('api/')
    ? '/' + path.substring(4)
    : path.startsWith('/')
    ? path
    : '/' + path;

  // Setup abort controller for timeout & external cancellation
  const timeoutMs = init.timeoutMs ?? (init.form ? 60000 : 15000);
  const timeoutController = new AbortController();
  const timeoutTimer = setTimeout(() => {
    timeoutController.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  let activeSignal = timeoutController.signal;
  if (init.signal) {
    if (typeof AbortSignal !== "undefined" && "any" in AbortSignal) {
      activeSignal = (AbortSignal as any).any([init.signal, timeoutController.signal]);
    } else {
      init.signal.addEventListener("abort", () => timeoutController.abort(init.signal?.reason));
    }
  }

  const start = performance.now();
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${normalizedPath}`, {
      method: init.method,
      headers,
      body: init.body,
      credentials: "include",
      signal: activeSignal,
    });
  } catch (err: any) {
    clearTimeout(timeoutTimer);
    if (err?.name === "AbortError" && init.signal?.aborted) {
      log.debug(`Request aborted by caller: ${init.method} ${path}`);
      throw err;
    }

    // Auto-retry transient GET failures
    const retriesLeft = init.retries ?? (init.method === "GET" ? 1 : 0);
    if (retriesLeft > 0 && init.method === "GET") {
      log.warn(`Retrying network error for ${init.method} ${path} (${retriesLeft} left)...`);
      await new Promise((resolve) => setTimeout(resolve, 500));
      return request<T>(path, { ...init, retries: retriesLeft - 1 }, isRetry);
    }

    log.error(`Network error: ${init.method} ${path}`, err, { correlationId });
    throw new ApiClientError({
      status: 0,
      error: "NETWORK_ERROR",
      message: "Unable to connect to the server. Please check your internet connection or try again shortly.",
      correlationId,
      path,
    });
  } finally {
    clearTimeout(timeoutTimer);
  }

  const duration = Math.round(performance.now() - start);
  if (res.ok) {
    log.debug(`${init.method} ${path} ${res.status} (${duration}ms)`);
  } else {
    log.warn(`${init.method} ${path} ${res.status} (${duration}ms)`, undefined);
  }

  const isAuthEndpoint =
    path === "/auth/login" ||
    path === "/auth/register" ||
    path === "/auth/refresh" ||
    path.startsWith("/auth/") ||
    path.startsWith("/api/auth/");

  if (res.status === 401 && !isRetry && !isAuthEndpoint) {
    const refreshed = await ensureRefreshed();
    if (refreshed) {
      return request<T>(path, init, true);
    }
    forceLogout();
    throw new ApiClientError({
      status: 401,
      error: "SESSION_EXPIRED",
      message: "Session expired — please log in again.",
      correlationId,
      path,
    });
  }

  if (res.status === 401 && !isAuthEndpoint) {
    forceLogout();
    throw new ApiClientError({
      status: 401,
      error: "UNAUTHORIZED",
      message: "Unauthorized — please log in again.",
      correlationId,
      path,
    });
  }

  if (init.responseType === "blob" || init.responseType === "blobWithHeaders") {
    if (!res.ok) {
      return handleResponse<never>(res, correlationId, path);
    }
    const blob = await res.blob();
    if (init.responseType === "blobWithHeaders") {
      return { blob, headers: Object.fromEntries(res.headers.entries()) } as unknown as T;
    }
    return blob as unknown as T;
  }

  return handleResponse<T>(res, correlationId, path);
}

// Cached & In-flight GET requests, keyed by path. Coalesces concurrent and rapid repeated
// requests for the same resource into a single network call.
interface GetCacheEntry {
  promise: Promise<unknown>;
  expiresAt: number;
}

const getCache = new Map<string, GetCacheEntry>();
const DEDUPE_TTL_MS = 1000; // 1 second coalescing window for identical GET requests

export interface RequestOptions {
  bypassCache?: boolean;
  headers?: Record<string, string>;
  params?: Record<string, any>;
  responseType?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  idempotencyKey?: string;
  retries?: number;
}

function appendQueryParams(path: string, params?: Record<string, any>): string {
  if (!params) return path;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) sp.append(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${path}${path.includes("?") ? "&" : "?"}${qs}` : path;
}

export const apiClient = {
  /**
   * Fetch a GET resource with automatic 1-second deduplication and concurrent call coalescing.
   * If `options.bypassCache` is true, forces a fresh network call.
   */
  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    const finalPath = appendQueryParams(path, options?.params);
    const now = Date.now();
    const viewer = getStoredUser();
    const key = `${viewer?.userId ?? ""}:${viewer?.communityId ?? ""}|${finalPath}`;
    const existing = getCache.get(key);

    // A request with an abort signal belongs to its caller: sharing it would let one component's
    // cancel reject everyone else's.
    if (!options?.signal && !options?.bypassCache && existing && existing.expiresAt > now) {
      return existing.promise as Promise<T>;
    }

    const promise = request<T>(finalPath, {
      method: "GET",
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      retries: options?.retries,
    }).catch((err) => {
      // Remove immediately on error so failed requests aren't cached or blocking retries
      getCache.delete(key);
      throw err;
    });

    if (!options?.signal) {
      getCache.forEach((entry, cached) => {
        if (entry.expiresAt <= now) getCache.delete(cached);
      });
      getCache.set(key, {
        promise,
        expiresAt: now + DEDUPE_TTL_MS,
      });
    }

    return promise;
  },

  /** Clear all cached GET promises immediately. */
  clearCache(): void {
    getCache.clear();
  },

  async post<T>(
    path: string,
    body?: unknown,
    optionsOrHeaders?: RequestOptions | Record<string, string>
  ): Promise<T> {
    getCache.clear();
    const isOptions =
      optionsOrHeaders &&
      ("headers" in optionsOrHeaders ||
        "params" in optionsOrHeaders ||
        "signal" in optionsOrHeaders ||
        "idempotencyKey" in optionsOrHeaders ||
        "timeoutMs" in optionsOrHeaders);

    const options: RequestOptions = isOptions
      ? (optionsOrHeaders as RequestOptions)
      : { headers: optionsOrHeaders as Record<string, string> };

    return request<T>(appendQueryParams(path, options.params), {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      headers: options.headers,
      signal: options.signal,
      timeoutMs: options.timeoutMs,
      idempotencyKey: options.idempotencyKey,
    });
  },

  async put<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    getCache.clear();
    return request<T>(appendQueryParams(path, options?.params), {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      idempotencyKey: options?.idempotencyKey,
    });
  },

  async patch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> {
    getCache.clear();
    return request<T>(appendQueryParams(path, options?.params), {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      idempotencyKey: options?.idempotencyKey,
    });
  },

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    getCache.clear();
    return request<T>(appendQueryParams(path, options?.params), {
      method: "DELETE",
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      idempotencyKey: options?.idempotencyKey,
    });
  },

  async postForm<T>(
    path: string,
    formData: FormData,
    options?: RequestOptions
  ): Promise<T> {
    getCache.clear();
    return request<T>(path, {
      method: "POST",
      body: formData,
      form: true,
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
      idempotencyKey: options?.idempotencyKey,
    });
  },

  /** Download a binary/CSV response through the shared API client (auth, refresh, errors). */
  async getBlob(path: string, options?: RequestOptions): Promise<Blob> {
    return request<Blob>(appendQueryParams(path, options?.params), {
      method: "GET",
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs ?? 60000,
      responseType: "blob",
    });
  },

  /** POST a binary/CSV response through the shared API client, returning headers for metadata. */
  async postBlobWithHeaders(
    path: string,
    formData: FormData,
    options?: RequestOptions
  ): Promise<{ blob: Blob; headers: Record<string, string> }> {
    getCache.clear();
    return request<{ blob: Blob; headers: Record<string, string> }>(path, {
      method: "POST",
      body: formData,
      form: true,
      headers: options?.headers,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs ?? 60000,
      idempotencyKey: options?.idempotencyKey,
      responseType: "blobWithHeaders",
    });
  },

  /**
   * POST that enqueues the request on a network error so it retries on reconnect.
   * Use for critical mutations (payments, bookings) that must not be silently lost.
   */
  async queuedPost<T>(path: string, body?: unknown, tags?: string[]): Promise<T> {
    getCache.clear();
    try {
      return await request<T>(path, {
        method: "POST",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      const isNetworkError =
        err instanceof Error &&
        err.message.toLowerCase().includes("unable to connect");
      if (isNetworkError) {
        await requestQueue.enqueue({
          url: path,
          method: "POST",
          body,
          headers: {},
          maxRetries: 3,
          tags,
        });
        throw new Error("You're offline. This request has been saved and will be sent when you reconnect.");
      }
      throw err;
    }
  },

  /**
   * PUT that enqueues on network error.
   */
  async queuedPut<T>(path: string, body?: unknown, tags?: string[]): Promise<T> {
    getCache.clear();
    try {
      return await request<T>(path, {
        method: "PUT",
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      const isNetworkError =
        err instanceof Error &&
        err.message.toLowerCase().includes("unable to connect");
      if (isNetworkError) {
        await requestQueue.enqueue({
          url: path,
          method: "PUT",
          body,
          headers: {},
          maxRetries: 3,
          tags,
        });
        throw new Error("You're offline. This request has been saved and will be sent when you reconnect.");
      }
      throw err;
    }
  },

  async getMyCommunities(): Promise<{ userId: number; activeCommunityId: number; communities: CommunityRoleContext[] }> {
    return request<{ userId: number; activeCommunityId: number; communities: CommunityRoleContext[] }>("/api/auth/communities", {
      method: "GET",
    });
  },

  async switchCommunity(communityId: number): Promise<SwitchCommunityAuthResponse> {
    getCache.clear();
    const res = await request<SwitchCommunityAuthResponse>("/api/auth/switch-community", {
      method: "POST",
      body: JSON.stringify({ communityId }),
    });
    purgeLegacyStorageTokens();
    const existingUser = getStoredUser();
    if (existingUser) {
      storeUser({
        ...existingUser,
        communityId: res.communityId ?? communityId,
        towerId: res.towerId,
        flatId: res.flatId,
        tower: res.tower ?? existingUser.tower,
        block: res.block ?? existingUser.block,
        flatNo: res.flatNo ?? existingUser.flatNo,
        role: res.role ?? existingUser.role,
        roles: res.roles ?? existingUser.roles,
        permissions: res.permissions ?? existingUser.permissions,
        enabledModules: res.enabledModules ?? existingUser.enabledModules,
      });
    }
    return res;
  },
};

export { BASE_URL };

