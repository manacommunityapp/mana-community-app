import { createContext, useContext, useState, useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  removeToken,
  getStoredUser,
  storeUser,
  apiClient,
  type StoredUser,
} from "../services/common/apiClient";
import { authService } from "../services/common/authService";
import { userService } from "../services/common/userService";
import { communityService } from "../services/community/communityService";
import { syncModuleCatalog } from "../constants/modules";
import { safeStorage } from "../utils/storage";
import type { LoginRequest, RegisterRequest } from "../types/api";
import { clearAllDrafts } from "../hooks/useDraftAutosave";
import { setServerGrants } from "../utils/permissionUtils";
import { flushRequestQueue } from "../lib/requestQueue";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuthUser extends StoredUser {
  userId: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isSportsAdmin: boolean;
  isEventsAdmin: boolean;
  isAuctionAdmin: boolean;
  isAnyAdmin: boolean;
  isVendor: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  /** Re-fetch latest user profile, community IDs and permissions from /users/me */
  refreshUser: () => Promise<void>;
  /** Call this to hydrate communityId / role after receiving extra user info */
  updateUser: (patch: Partial<StoredUser>) => void;
  /** Switch the active community scope via POST /api/auth/switch-community */
  switchCommunity: (communityId: number) => Promise<void>;
  /** Check if user has a specific permission. SUPER_ADMIN bypasses. */
  hasPermission: (permission: string) => boolean;
  /** Check if user has ANY of the specified permissions. SUPER_ADMIN bypasses. */
  hasAnyPermission: (...permissions: string[]) => boolean;
  /** Check if the user's role can perform an action on a specific menu item. SUPER_ADMIN bypasses. */
  hasMenuPermission: (menuKey: string, action: "view" | "add" | "update" | "delete") => boolean;
  /**
   * Whether the authoritative permission/module set has been loaded from the
   * server (`/users/me`) yet. Authorization gates must wait for "ready" instead
   * of treating a missing value as "allowed".
   *  - "loading": a session exists but /users/me has not resolved yet.
   *  - "ready":   /users/me resolved; `permissions` / `enabledModules` are authoritative.
   *  - "error":   /users/me failed; nothing may be inferred, so gates must deny.
   */
  authSyncStatus: AuthSyncStatus;
}

export type AuthSyncStatus = "loading" | "ready" | "error";

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(restoreSession);
  const [authSyncStatus, setAuthSyncStatus] = useState<AuthSyncStatus>("loading");
  const lastMeFetchAtRef = useRef<number>(0);
  const inFlightMeRef = useRef<Promise<void> | null>(null);
  const ME_REFRESH_COOLDOWN_MS = 60_000;

  const updateUser = useCallback((patch: Partial<StoredUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      // Filter out undefined keys so we don't accidentally overwrite existing valid values (e.g. profilePicUrl)
      const cleanPatch: Partial<StoredUser> = {};
      (Object.keys(patch) as (keyof StoredUser)[]).forEach((key) => {
        if (patch[key] !== undefined) {
          (cleanPatch as any)[key] = patch[key];
        }
      });
      const updated = { ...prev, ...cleanPatch };
      storeUser(updated);
      return updated;
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setAuthSyncStatus("ready");
      return;
    }
    userService.getMe()
      .then((me) => {
        const resolvedPic = me.profilePicUrl || (me as any).profilePic;
        updateUser({
          role: me.role,
          roles: me.roles,
          fullName: me.fullName,
          email: me.email,
          phone: me.phone,
          communityId: me.communityId,
          towerId: me.towerId,
          flatId: me.flatId,
          roleId: me.roleId,
          gender: me.gender,
          dateOfBirth: me.dateOfBirth || (me as any).dob,
          flatNo: me.flatNo,
          block: me.block,
          tower: me.tower,
          // Always coerce to arrays: `undefined` is reserved to mean
          // "not loaded yet" for the authorization gates.
          permissions: me.permissions ?? [],
          enabledModules: me.enabledModules ?? [],
          menuPermissions: me.menuPermissions ?? [],
          ...(resolvedPic ? { profilePicUrl: resolvedPic } : {}),
          occupancyStatus: me.occupancyStatus,
          residentType: me.residentType,
          userType: me.userType || me.occupancyStatus,
        });
        lastMeFetchAtRef.current = Date.now();
        setAuthSyncStatus("ready");
        communityService.getModuleCatalog()
          .then((catalog) => syncModuleCatalog(catalog))
          .catch(() => {});
      })
      .catch((err) => {
        console.error("Failed to synchronize user permissions on boot:", err);
        setAuthSyncStatus("error");
      });
  }, [updateUser]);

  const login = useCallback(async (data: LoginRequest) => {
    const response = await authService.login(data);
    if (!response || !response.userId) {
      throw new Error("Invalid response from authentication server. Please verify backend service connection.");
    }
    safeStorage.setItem("mana_last_activity", String(Date.now()));

    const responseRoles = parseRoleList((response as any).roles ?? response.role);
    const roles = responseRoles;
    const newUser: AuthUser = {
      userId: response.userId,
      role: roles.join(",") || "MEMBER",
      roles,
      communityId: response.communityId,
      towerId: response.towerId,
      flatId: response.flatId,
      tower: response.tower,
      block: response.block,
      flatNo: response.flatNo,
      fullName: response.fullName,
      email: response.email,
      gender: response.gender,
      dateOfBirth: response.dateOfBirth,
      // `undefined` means "not loaded yet" — module gates wait instead of opening.
      enabledModules: Array.isArray(response.enabledModules) ? response.enabledModules : undefined,
      occupancyStatus: response.occupancyStatus,
      userType: response.userType || response.occupancyStatus,
      residentType: response.residentType,
      profilePicUrl: (response as any).profilePicUrl || (response as any).profilePic,
      permissions: [], // guard nav from flash before /users/me resolves
    };
    storeUser(newUser);
    setUser(newUser);
    setAuthSyncStatus("loading");

    try {
      const me = await userService.getMe();
      const updated = {
        ...newUser,
        role: me.role,
        roles: me.roles,
        fullName: me.fullName,
        email: me.email,
        phone: me.phone,
        communityId: me.communityId,
        towerId: me.towerId ?? newUser.towerId,
        flatId: me.flatId ?? newUser.flatId,
        roleId: me.roleId,
        gender: me.gender || newUser.gender,
        dateOfBirth: me.dateOfBirth || (me as any).dob || newUser.dateOfBirth,
        flatNo: me.flatNo,
        block: me.block,
        tower: me.tower,
        permissions: me.permissions ?? [],
        enabledModules: me.enabledModules ?? [],
        menuPermissions: me.menuPermissions ?? [],
        profilePicUrl: me.profilePicUrl || (me as any).profilePic || newUser.profilePicUrl,
        occupancyStatus: me.occupancyStatus,
        residentType: me.residentType,
        userType: me.userType || me.occupancyStatus,
      };
      storeUser(updated);
      setUser(updated);
      setAuthSyncStatus("ready");
      communityService.getModuleCatalog()
        .then((catalog) => syncModuleCatalog(catalog))
        .catch(() => {});
    } catch (err) {
      console.error("Failed to sync permissions on login:", err);
      setAuthSyncStatus("error");
    }
  }, []);

  const register = useCallback(async (data: RegisterRequest) => {
    const response = await authService.register(data);
    if (!response || !response.userId) {
      throw new Error("Invalid response from registration server. Please verify backend service connection.");
    }
    safeStorage.setItem("mana_last_activity", String(Date.now()));

    const responseRoles = parseRoleList((response as any).roles ?? response.role);
    const roles = responseRoles;
    const newUser: AuthUser = {
      userId: response.userId,
      role: roles.join(",") || "MEMBER",
      roles,
      communityId: response.communityId,
      towerId: response.towerId,
      flatId: response.flatId,
      tower: response.tower,
      block: response.block,
      flatNo: response.flatNo,
      fullName: response.fullName,
      email: response.email ?? data.email,
      gender: response.gender,
      dateOfBirth: response.dateOfBirth,
      enabledModules: Array.isArray(response.enabledModules) ? response.enabledModules : undefined,
      occupancyStatus: response.occupancyStatus || data.occupancyStatus || data.userType,
      userType: response.userType || data.userType || data.occupancyStatus,
      residentType: response.residentType || data.residentType,
      profilePicUrl: (response as any).profilePicUrl || (response as any).profilePic,
      permissions: [], // guard nav from flash before /users/me resolves
    };
    storeUser(newUser);
    setUser(newUser);
    setAuthSyncStatus("loading");

    try {
      const me = await userService.getMe();
      const updated = {
        ...newUser,
        role: me.role,
        roles: me.roles,
        fullName: me.fullName,
        email: me.email,
        communityId: me.communityId,
        towerId: me.towerId ?? newUser.towerId,
        flatId: me.flatId ?? newUser.flatId,
        roleId: me.roleId,
        permissions: me.permissions ?? [],
        enabledModules: me.enabledModules ?? [],
        menuPermissions: me.menuPermissions ?? [],
        profilePicUrl: me.profilePicUrl || (me as any).profilePic || newUser.profilePicUrl,
        occupancyStatus: me.occupancyStatus,
        residentType: me.residentType,
        userType: me.userType || me.occupancyStatus,
      };
      storeUser(updated);
      setUser(updated);
      setAuthSyncStatus("ready");
      communityService.getModuleCatalog()
        .then((catalog) => syncModuleCatalog(catalog))
        .catch(() => {});
    } catch (err) {
      console.error("Failed to sync permissions on registration:", err);
      setAuthSyncStatus("error");
    }
  }, []);

  const logout = useCallback(() => {
    void (async () => {
      // Leaving the page aborts a request in flight, and the server session would stay valid.
      // Wait for it, but never keep the user signed in here because the server is slow.
      await Promise.race([
        authService.logout(),
        new Promise((resolve) => setTimeout(resolve, LOGOUT_TIMEOUT_MS)),
      ]);
      await clearAllDrafts().catch(() => {});
      removeToken();
      setUser(null);
      window.location.href = "/login";
    })();
  }, []);

  const syncMe = useCallback((force = false): Promise<void> => {
    if (inFlightMeRef.current) return inFlightMeRef.current;
    if (!force && Date.now() - lastMeFetchAtRef.current < ME_REFRESH_COOLDOWN_MS) {
      return Promise.resolve();
    }
    const req = (async () => {
      try {
        const me = await userService.getMe();
        lastMeFetchAtRef.current = Date.now();
        const resolvedPic = me.profilePicUrl || (me as any).profilePic;
        updateUser({
          role: me.role,
          roles: me.roles,
          fullName: me.fullName,
          email: me.email,
          phone: me.phone,
          communityId: me.communityId,
          towerId: me.towerId,
          flatId: me.flatId,
          roleId: me.roleId,
          gender: me.gender,
          dateOfBirth: me.dateOfBirth || (me as any).dob,
          flatNo: me.flatNo,
          block: me.block,
          tower: me.tower,
          permissions: me.permissions ?? [],
          enabledModules: me.enabledModules ?? [],
          menuPermissions: me.menuPermissions ?? [],
          ...(resolvedPic ? { profilePicUrl: resolvedPic } : {}),
          occupancyStatus: me.occupancyStatus,
          residentType: me.residentType,
          userType: me.userType || me.occupancyStatus,
        });
        setAuthSyncStatus("ready");
      } catch (err) {
        console.warn("Failed to refresh user profile:", err);
        setAuthSyncStatus("error");
      } finally {
        inFlightMeRef.current = null;
      }
    })();
    inFlightMeRef.current = req;
    return req;
  }, [updateUser]);

  const refreshUser = useCallback((): Promise<void> => syncMe(true), [syncMe]);

  // Layout effects run before any child's data fetch, so requests see the current grants.
  useLayoutEffect(() => {
    setServerGrants(authSyncStatus === "ready" ? user : null);
  }, [user, authSyncStatus]);

  useEffect(() => {
    if (user?.userId) flushRequestQueue();
  }, [user?.userId]);

  // A failed sync would otherwise last until the window is focused again.
  useEffect(() => {
    if (authSyncStatus !== "error") return;
    const retry = setTimeout(() => void refreshUser(), SYNC_RETRY_MS);
    const onOnline = () => void refreshUser();
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(retry);
      window.removeEventListener("online", onOnline);
    };
  }, [authSyncStatus, refreshUser]);

  // Re-check community module entitlements whenever a signed-in user returns to
  // the app (throttled with a 60s cooldown + in-flight deduplication).
  const isSignedIn = Boolean(user);
  useEffect(() => {
    if (!isSignedIn) return;
    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") void syncMe(false);
    };
    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => {
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, [syncMe, isSignedIn]);

  const switchCommunity = useCallback(async (communityId: number) => {
    const res = await apiClient.switchCommunity(communityId);
    updateUser({
      communityId: res.communityId ?? communityId,
      towerId: res.towerId,
      flatId: res.flatId,
      tower: res.tower,
      block: res.block,
      flatNo: res.flatNo,
      role: res.role,
      roles: res.roles,
      permissions: res.permissions,
      enabledModules: res.enabledModules,
    });
    await refreshUser();
  }, [updateUser, refreshUser]);

  // Parse all assigned roles from roles array or comma-separated role string.
  // Must be above hasPermission/hasAnyPermission so they can reference it.
  const userRoleSet = new Set<string>(
    user
      ? (user.roles && user.roles.length > 0
          ? user.roles
          : (user.role ?? "").split(",")
        ).map((r) => r.trim().toUpperCase()).filter(Boolean)
      : []
  );

  const isSuperAdmin = userRoleSet.has("SUPER_ADMIN") || userRoleSet.has("SUPERADMIN") || userRoleSet.has("SUPER_ADMINISTRATOR");

  const hasPermission = useCallback((permission: string): boolean => {
    if (!user) return false;
    if (isSuperAdmin) return true;
    return user.permissions?.includes(permission) ?? false;
  }, [user, isSuperAdmin]);

  const hasAnyPermission = useCallback((...permissions: string[]): boolean => {
    if (!user) return false;
    if (isSuperAdmin) return true;
    return permissions.some(p => user.permissions?.includes(p) ?? false);
  }, [user, isSuperAdmin]);

  const hasMenuPermission = useCallback((menuKey: string, action: "view" | "add" | "update" | "delete"): boolean => {
    if (!user) return false;
    if (isSuperAdmin) return true;
    const perm = user.menuPermissions?.find(p => p.menuKey === menuKey);
    if (!perm) return false;
    if (action === "view") return perm.canView;
    if (action === "add") return perm.canAdd;
    if (action === "update") return perm.canUpdate;
    if (action === "delete") return perm.canDelete;
    return false;
  }, [user, isSuperAdmin]);

  const isAnyAdmin = isSuperAdmin || Array.from(userRoleSet).some(r => r.includes("ADMIN"));

  const value: AuthContextValue = {
    user,
    isAuthenticated: !!user,
    isAdmin: userRoleSet.has("ADMIN") || isSuperAdmin || userRoleSet.has("COMMUNITY_ADMIN") || userRoleSet.has("COMMUNITYADMIN") || userRoleSet.has("COMMUNITY_ADMINISTRATOR"),
    isSuperAdmin,
    isSportsAdmin: userRoleSet.has("SPORTS_ADMIN") || isSuperAdmin || userRoleSet.has("COMMUNITY_ADMIN") || userRoleSet.has("COMMUNITYADMIN") || userRoleSet.has("COMMUNITY_ADMINISTRATOR"),
    isEventsAdmin: userRoleSet.has("EVENTS_ADMIN") || userRoleSet.has("EVENT_ADMIN") || isSuperAdmin || userRoleSet.has("COMMUNITY_ADMIN") || userRoleSet.has("COMMUNITYADMIN") || userRoleSet.has("COMMUNITY_ADMINISTRATOR"),
    isAuctionAdmin: isSuperAdmin || userRoleSet.has("COMMUNITY_ADMIN") || userRoleSet.has("SPORTS_ADMIN") || userRoleSet.has("ADMIN"),
    isAnyAdmin,
    isVendor: isSuperAdmin || userRoleSet.has("ADMIN") || userRoleSet.has("COMMUNITY_ADMIN") || userRoleSet.has("VENDOR") || userRoleSet.has("SPORTS_VENDOR") || userRoleSet.has("VENDOR_ADMIN"),
    login,
    register,
    logout,
    refreshUser,
    updateUser,
    switchCommunity,
    hasPermission,
    hasAnyPermission,
    hasMenuPermission,
    authSyncStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Restores a display-only session shell on boot when `mana_user` is present.
 *
 * SECURITY: Authentication credentials live strictly in HttpOnly cookies managed
 * by the browser, never in localStorage. The `mana_user` blob is used ONLY as a
 * boot hint for display fields; authorization fields (`permissions`,
 * `enabledModules`, `menuPermissions`) are kept empty/undefined until the
 * mounted `useEffect` verifies the HttpOnly cookie session via `/users/me`.
 */
const LOGOUT_TIMEOUT_MS = 3000;
const SYNC_RETRY_MS = 5000;

function restoreSession(): AuthUser | null {
  const stored = getStoredUser();
  const userId = String(stored?.userId ?? "").trim();
  if (!userId) return null;

  return {
    // Display-only fields may come from the blob; authoritative grants are fetched via /users/me.
    ...stored,
    userId,
    communityId: stored?.communityId,
    // ── Authorization fields: held closed until /users/me resolves ──────────
    role: "",
    roles: [],
    permissions: [],
    enabledModules: undefined, // "not loaded yet" — gates wait, they do not open
    menuPermissions: undefined,
  } as AuthUser;
}

/** Split a comma-separated role string into normalized role names. */
function parseRoleList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((r) => normalizeRole(String(r)))
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/[,\s]+/)
      .map((r) => normalizeRole(r))
      .filter(Boolean);
  }
  return [];
}

/** Strip Spring Security's `ROLE_` prefix and upper-case the role name. */
function normalizeRole(role: string): string {
  const trimmed = role.trim().toUpperCase();
  return trimmed.startsWith("ROLE_") ? trimmed.slice(5) : trimmed;
}

/**
 * Reads role names out of the access token's claims, covering the shapes a
 * Spring Boot JWT commonly uses: `roles`, `role`, `authorities`, `scope`/`scp`.
 */
export function extractRolesFromClaims(
  claims: Record<string, unknown> | null | undefined
): string[] {
  if (!claims) return [];
  const collected = new Set<string>();
  for (const key of ["roles", "role", "authorities", "scope", "scp"]) {
    for (const role of parseRoleList(claims[key])) {
      collected.add(role);
    }
  }
  return Array.from(collected);
}
