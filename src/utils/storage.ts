/**
 * Exception-safe wrapper around localStorage.
 * Prevents application crashes in browsers (like Edge, Safari, or Chrome) where
 * localStorage might be blocked or restricted due to strict privacy, tracking
 * prevention, or cookie settings.
 */

export const STORAGE_KEYS = {
  TOKEN: "mana_token",
  REFRESH_TOKEN: "mana_refresh_token",
  USER: "mana_user",
  USER_PROFILE: "mana_user_profile",
  LAST_ACTIVITY: "mana_last_activity",
  SIDEBAR_COLLAPSED: "mana_sidebar_collapsed",
  PINNED_MENUS: "mana_pinned_menus",
  MENU_WORKSPACE: "mana_menu_workspace",
  CART_ITEMS: "mana_cart_items",
  MARKETPLACE_CART: "mana_marketplace_cart",
  READ_NOTIFICATIONS: "mana_read_notification_ids",
  DISMISSED_NOTIFICATIONS: "mana_dismissed_notification_ids",
  NOTIFICATION_PREFS: "mana_notification_preferences",
  NOTIFICATIONS_MUTED: "mana_notifications_muted",
  SECURITY_SETTINGS: "mana_security_settings",
  APP_PREFERENCES: "mana_app_preferences",
  PRIVACY_FALLBACK: "mana_privacy_preferences_fallback",
  SPORTS_PASSPORT: "mana_player_sports_passport",
  LEADER_HISTORY: "mana_leader_history_log",
  EVENT_PANTRY_CUSTOM: "mana_event_pantry_custom",
  EVENT_MOCK_MODE: "events_mock_mode",
  RESPONDED_PARTNER_INVITES: "mana_responded_partner_invites",
  DISMISSED_REGISTRATIONS: "mana_dismissed_registration_ids",
  FAMILY_MEMBERS: (userId?: string) => (userId ? `mana_family_members_${userId}` : "mana_family_members"),
  DRAFT_STEP: (targetId: string | number) => `mana_draft_step_${targetId}`,
} as const;

const memoryStorage = new Map<string, string>();

function getUnderlyingStorage(): Storage | null {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {}
  return null;
}

export const safeStorage = {
  /**
   * Safely read a raw string value from localStorage. Returns null if unavailable.
   */
  getItem(key: string): string | null {
    const s = getUnderlyingStorage();
    if (s) {
      try {
        return s.getItem(key);
      } catch (e) {
        console.warn(`[Storage] Failed to read key "${key}" from localStorage:`, e);
      }
    }
    return memoryStorage.get(key) ?? null;
  },

  /**
   * Safely write a raw string value to localStorage. No-op if unavailable.
   */
  setItem(key: string, value: string): void {
    const s = getUnderlyingStorage();
    if (s) {
      try {
        s.setItem(key, value);
        return;
      } catch (e) {
        console.warn(`[Storage] Failed to write key "${key}" to localStorage:`, e);
      }
    }
    memoryStorage.set(key, value);
  },

  /**
   * Safely delete a key from localStorage. No-op if unavailable.
   */
  removeItem(key: string): void {
    const s = getUnderlyingStorage();
    if (s) {
      try {
        s.removeItem(key);
      } catch (e) {
        console.warn(`[Storage] Failed to remove key "${key}" from localStorage:`, e);
      }
    }
    memoryStorage.delete(key);
  },

  /**
   * Safely parse and retrieve a JSON object from localStorage.
   * Returns `fallback` if the key does not exist or JSON parsing fails.
   */
  getJSON<T>(key: string, fallback: T): T {
    const raw = this.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },

  /**
   * Safely serialize and store a JSON value in localStorage.
   */
  setJSON<T>(key: string, value: T): void {
    try {
      this.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`[Storage] Failed to serialize JSON for key "${key}":`, e);
    }
  }
};

/** Every application-owned localStorage key uses this prefix. */
export const APP_STORAGE_PREFIX = "mana_";

/**
 * Keys that deliberately survive logout because they describe the *device*, not
 * the person: UI layout state and device-level preferences (theme, language,
 * sound, vibration).
 *
 * Nothing user-identifying or user-generated may be added here. If a device id
 * or a "remembered username" key is introduced later, it belongs in this list —
 * everything else is wiped.
 */
export const PRESERVED_LOGOUT_KEYS: readonly string[] = [
  STORAGE_KEYS.SIDEBAR_COLLAPSED,
  STORAGE_KEYS.APP_PREFERENCES,
];

/** The signed-in user's id, or "" when nobody is. Offline data is tagged with it. */
export function currentUserId(): string {
  try {
    return String(JSON.parse(safeStorage.getItem(STORAGE_KEYS.USER) ?? "null")?.userId ?? "");
  } catch {
    return "";
  }
}

/**
 * Clears all user-scoped personal and session data upon logout.
 *
 * Previously this removed a hand-maintained list of keys plus a narrow dynamic
 * sweep, so anything added later (payment history in `mana_pay_transactions_v2`,
 * `mana_safety_*`, health records, sports caches, …) survived logout and leaked
 * to the next person on a shared clubhouse or guard tablet. It now sweeps EVERY
 * `mana_*` key and preserves only the explicit device-level allowlist above.
 */
export function clearUserStorage(): void {
  // Remove the session keys explicitly first, so a session is always terminated
  // even if enumerating localStorage below throws (privacy modes / quota errors).
  safeStorage.removeItem(STORAGE_KEYS.TOKEN);
  safeStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  safeStorage.removeItem(STORAGE_KEYS.USER);
  safeStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
  safeStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY);

  // Prefix sweep: anything the app stored is user data unless allowlisted.
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(APP_STORAGE_PREFIX)) continue;
      if (PRESERVED_LOGOUT_KEYS.includes(key)) continue;
      keysToRemove.push(key);
    }
    keysToRemove.forEach((k) => safeStorage.removeItem(k));
  } catch (e) {
    console.warn("[Storage] Error while sweeping user storage keys:", e);
  }
}
