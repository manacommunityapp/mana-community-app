import { safeStorage, STORAGE_KEYS } from "./storage";

// Plain const object instead of an enum so the file is type-erasable
// (tsconfig `erasableSyntaxOnly`); numeric values preserve level ordering.
const LogLevel = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
} as const;
type LogLevel = (typeof LogLevel)[keyof typeof LogLevel];

const LEVEL_LABELS: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: "DEBUG",
  [LogLevel.INFO]: "INFO",
  [LogLevel.WARN]: "WARN",
  [LogLevel.ERROR]: "ERROR",
};

const IS_PROD = import.meta.env.PROD;
const MIN_LEVEL: LogLevel = IS_PROD ? LogLevel.WARN : LogLevel.DEBUG;

let sessionCorrelationId: string | null = null;
let sessionTraceId: string | null = null;

export function setCorrelationId(id: string | null) {
  sessionCorrelationId = id;
}

export function getCorrelationId(): string | null {
  return sessionCorrelationId;
}

export function setTraceId(id: string | null) {
  sessionTraceId = id;
}

export function getTraceId(): string | null {
  return sessionTraceId;
}

interface LogEntry {
  level: string;
  ts: string;
  tag: string;
  message: string;
  correlationId?: string;
  traceId?: string;
  error?: string;
  stack?: string;
  data?: unknown;
}

function buildEntry(
  level: LogLevel,
  tag: string,
  message: string,
  error?: unknown,
  data?: unknown,
): LogEntry {
  const entry: LogEntry = {
    level: LEVEL_LABELS[level],
    ts: new Date().toISOString(),
    tag,
    message,
  };
  if (sessionCorrelationId) entry.correlationId = sessionCorrelationId;
  if (sessionTraceId) entry.traceId = sessionTraceId;
  if (error instanceof Error) {
    entry.error = error.message;
    if (error.stack) entry.stack = error.stack;
  } else if (error !== undefined) {
    entry.error = String(error);
  }
  if (data !== undefined) entry.data = data;
  return entry;
}

const BUFFER: LogEntry[] = [];
const BUFFER_MAX = 50;
const DEDUP_WINDOW_MS = 30_000;
const RECENT_ERROR_KEYS = new Map<string, number>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function bufferEntry(entry: LogEntry) {
  const dedupKey = `${entry.level}:${entry.tag}:${entry.message}`;
  const now = Date.now();
  const lastSeen = RECENT_ERROR_KEYS.get(dedupKey);
  if (lastSeen !== undefined && now - lastSeen < DEDUP_WINDOW_MS) {
    return;
  }
  RECENT_ERROR_KEYS.set(dedupKey, now);
  if (RECENT_ERROR_KEYS.size > 100) {
    for (const [k, ts] of RECENT_ERROR_KEYS) {
      if (now - ts >= DEDUP_WINDOW_MS) RECENT_ERROR_KEYS.delete(k);
    }
  }

  BUFFER.push(entry);
  if (BUFFER.length >= BUFFER_MAX) {
    flush();
  } else if (!flushTimer) {
    flushTimer = setTimeout(flush, 30_000);
  }
}

function flush() {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (BUFFER.length === 0) return;

  const batch = BUFFER.splice(0);
  const hasSession =
    Boolean(safeStorage.getItem(STORAGE_KEYS.USER)) ||
    Boolean(safeStorage.getItem(STORAGE_KEYS.LAST_ACTIVITY));
  if (!hasSession) return;

  const body = JSON.stringify(batch);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Platform": "web",
  };

  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: "application/json" });
    navigator.sendBeacon("/api/frontend-logs", blob);
  } else {
    fetch("/api/frontend-logs", {
      method: "POST",
      headers,
      body,
      credentials: "include",
      keepalive: true,
    }).catch(() => {});
  }
}

function emit(
  level: LogLevel,
  tag: string,
  message: string,
  error?: unknown,
  data?: unknown,
) {
  if (level < MIN_LEVEL) return;

  const entry = buildEntry(level, tag, message, error, data);

  if (!IS_PROD) {
    const prefix = `[${entry.level}] [${tag}]`;
    const args: unknown[] = [prefix, message];
    if (error) args.push(error);
    if (data !== undefined) args.push(data);

    if (level >= LogLevel.ERROR) console.error(...args);
    else if (level >= LogLevel.WARN) console.warn(...args);
    else console.log(...args);
  }

  if (level >= LogLevel.ERROR) {
    bufferEntry(entry);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", flush);
}

export function createLogger(tag: string) {
  return {
    debug: (msg: string, data?: unknown) => emit(LogLevel.DEBUG, tag, msg, undefined, data),
    info: (msg: string, data?: unknown) => emit(LogLevel.INFO, tag, msg, undefined, data),
    warn: (msg: string, error?: unknown) => emit(LogLevel.WARN, tag, msg, error),
    error: (msg: string, error?: unknown, data?: unknown) =>
      emit(LogLevel.ERROR, tag, msg, error, data),
  };
}

export const logger = createLogger("App");
