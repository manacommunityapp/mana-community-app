export function validateIdentifier(value: string): true | string {
  const v = value.trim();
  if (!v) return "Email or mobile number is required";
  const isEmail = /^\S+@\S+\.\S+$/.test(v);
  const isMobile = /^\d{10}$/.test(v);
  if (!isEmail && !isMobile) {
    return "Enter a valid email address or 10-digit mobile number";
  }
  return true;
}

export function normalizeLoginIdentifier(value: string): string {
  const trimmed = value.trim();
  return /^\d{10}$/.test(trimmed) ? trimmed : trimmed.toLowerCase();
}

export function isNetworkOrServerError(err: unknown): boolean {
  if (!err) return false;
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("unable to reach") ||
    msg.includes("unable to connect") ||
    msg.includes("unreachable") ||
    msg.includes("maintenance") ||
    msg.includes("failed to fetch") ||
    msg.includes("network") ||
    msg.includes("502") ||
    msg.includes("503") ||
    msg.includes("504") ||
    msg.includes("gateway") ||
    msg.includes("nginx") ||
    msg.includes("server error") ||
    msg.includes("server is still unavailable") ||
    msg.includes("connection failed")
  );
}

export const LOGIN_WELCOME_MIN_WIDTH = 768;

export function shouldShowLoginWelcome(viewportWidth: number): boolean {
  return Number.isFinite(viewportWidth) && viewportWidth >= LOGIN_WELCOME_MIN_WIDTH;
}

type WelcomeListener = () => void;
const welcomeListeners = new Set<WelcomeListener>();

export function subscribeLoginWelcome(listener: WelcomeListener): () => void {
  welcomeListeners.add(listener);
  return () => {
    welcomeListeners.delete(listener);
  };
}

export function emitLoginWelcome(): void {
  for (const listener of welcomeListeners) {
    listener();
  }
}
