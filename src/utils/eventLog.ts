/**
 * Scoped logger for the events module. Diagnostics are only emitted in development so
 * production consoles stay clean; real user-facing failures should be shown via toast/banner.
 */
type LogFn = (...args: unknown[]) => void;

const isDev = typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);

function emit(level: "debug" | "info" | "warn" | "error"): LogFn {
  return (...args: unknown[]) => {
    if (!isDev) return;
    console[level]("[events]", ...args);
  };
}

export const eventLog = {
  debug: emit("debug"),
  info: emit("info"),
  warn: emit("warn"),
  error: emit("error"),
};
