import { Outlet, NavLink, Link, useNavigate, useLocation } from "react-router";
import {
  UserCheck,
  Trophy, CalendarDays, Menu, X, UserCircle, ShieldCheck,
  Zap, Search, LogOut, Gauge, ChevronDown, ChevronRight,
  FileText, Shield, Building2, Lock, HeartHandshake, LayoutGrid, Star, Home,
} from "lucide-react";
import { useState, useEffect, useRef, useMemo, lazy, Suspense } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  ALL_MENU_ITEMS,
  DEFAULT_PINNED_MENU_IDS,
  getAvailableWorkspaces,
  getVisibleMenuSections,
  isMenuItemVisible,
  type MenuItemDef,
  type MenuSectionDef,
  type MenuVisibilityContext,
  type MenuWorkspace,
} from "../../../../config/navigation/menuRegistry";
import { ChatProvider } from "../../../../contexts/ChatContext";
import { crashSafeQueue } from "../../../../services/sync/crashSafeQueue";
import { NotificationBell } from "./NotificationBell";
import { MobileHeaderActions } from "./MobileFloatingActions";
import { profileService } from "../../../../services/common/profileService";
import { resolveUserAvatar, resolveImageUrl } from "../../../../utils/imageUrlUtils";
import { safeStorage, STORAGE_KEYS } from "../../../../utils/storage";
import { apiClient, type CommunityRoleContext } from "../../../../services/common/apiClient";
import { toast } from "sonner";

const AllAppsModal = lazy(() =>
  import("./AllAppsModal").then((m) => ({ default: m.AllAppsModal }))
);

const FloatingChatBot = lazy(() =>
  import("../../chat/FloatingChatBot").then((m) => ({ default: m.FloatingChatBot }))
);
const FloatingChat = lazy(() =>
  import("../../chat/FloatingChat").then((m) => ({ default: m.FloatingChat }))
);
const PrivacyPolicyModal = lazy(() =>
  import("../privacy/PrivacyPolicyModal").then((m) => ({ default: m.PrivacyPolicyModal }))
);

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ── Merged User Profile & Account Dropdown Menu ── */
function UserProfileMenu({
  user,
  isAdmin,
  isSuperAdmin,
  canAccessEvents,
  canAccessSports,
  canAccessAdminHub,
  onLogout,
}: {
  user: any;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  canAccessEvents: boolean;
  canAccessSports: boolean;
  canAccessAdminHub: boolean;
  onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.profilePicUrl, user?.profilePic]);

  const userAvatar = !imgError ? resolveUserAvatar(user) : undefined;

  const initials = user?.fullName
    ? user.fullName
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "ME";

  const firstName = user?.fullName?.split(" ")[0] ?? "Member";
  const roleLabel =
    user?.role === "SUPER_ADMIN"
      ? "Super Admin"
      : user?.role === "COMMUNITY_ADMIN"
      ? "Community Admin"
      : isAdmin
      ? "Admin"
      : user?.role === "VENDOR"
      ? "Vendor"
      : "Verified Member";

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button: Merged Profile & Account Toggle */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white p-1 shadow-xs transition-all hover:border-indigo-200 hover:bg-indigo-50/70 active:scale-95 cursor-pointer group select-none sm:h-auto sm:w-auto sm:justify-start sm:gap-2 sm:py-1 sm:pl-1 sm:pr-2.5"
        title="Profile & Account Menu"
        aria-expanded={open}
      >
        {userAvatar ? (
          <img
            src={userAvatar}
            alt={user?.fullName ?? "Profile"}
            className="h-6.5 w-6.5 rounded-lg object-cover ring-1 ring-[#EBEFF2] transition-all shrink-0 group-hover:ring-2 group-hover:ring-indigo-600/30"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="h-6.5 w-6.5 rounded-lg flex items-center justify-center text-white text-[10px] font-black bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-xs group-hover:ring-2 group-hover:ring-indigo-600/30 transition-all shrink-0">
            {initials}
          </div>
        )}
        <span className="hidden sm:block text-xs font-semibold text-indigo-950 max-w-[85px] truncate">
          {firstName}
        </span>
        <ChevronDown
          className={cn(
            "hidden h-3 w-3 shrink-0 text-slate-400 transition-transform duration-200 sm:block",
            open && "rotate-180 text-indigo-600"
          )}
        />
      </button>

      {/* Merged Dropdown Menu */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white border border-[#EBEFF2] rounded-2xl shadow-xl shadow-slate-900/10 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150 flex flex-col">
          {/* User Info Header with Groww Emerald Badge */}
          <div className="p-3 bg-gradient-to-b from-[#F9FAFC] to-white border-b border-[#EBEFF2] flex items-center gap-3">
            {userAvatar ? (
              <img
                src={userAvatar}
                alt={user?.fullName ?? "Profile"}
                className="h-9 w-9 rounded-xl object-cover ring-1 ring-[#EBEFF2] shadow-2xs shrink-0"
                onError={(e) => {
                  const currentSrc = e.currentTarget.src;
                  if (currentSrc && !currentSrc.includes("/api/files/")) {
                    const s3Match = currentSrc.match(/users\/\d+\/gallery\/.+/);
                    if (s3Match) {
                      e.currentTarget.src = `/api/files/${s3Match[0].split("?")[0]}`;
                      return;
                    }
                  }
                  setImgError(true);
                }}
              />
            ) : (
              <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-2xs shrink-0">
                {initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-indigo-950 truncate leading-tight">{user?.fullName ?? "Community Member"}</p>
              <p className="text-[10px] text-slate-500 truncate leading-tight font-mono mt-0.5">{user?.email || "user@community.org"}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase bg-indigo-50 text-indigo-600 border border-indigo-200 leading-none">
                  {roleLabel}
                </span>
                {(user?.flatNo || user?.block) && (
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-[#F1F4F7] text-[#7C7E8C] border border-[#EBEFF2] leading-none truncate">
                    Flat {user?.block ? `${user.block}-` : ""}{user?.flatNo}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions Links */}
          <div className="p-1.5 space-y-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/my-dashboard");
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-6.5 w-6.5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Gauge className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">My Dashboard</span>
              </div>
              <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/profile");
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-6.5 w-6.5 rounded-lg bg-indigo-50 text-[#5367FF] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <UserCircle className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">My Profile &amp; Settings</span>
              </div>
              <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>

            {canAccessEvents && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/events");
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-6.5 w-6.5 rounded-lg bg-[#FFFBEB] text-[#FFB800] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <CalendarDays className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate">Events &amp; Passes</span>
                </div>
                <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            )}

            {canAccessSports && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/sports");
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-6.5 w-6.5 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Trophy className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate">Sports &amp; Tournaments</span>
                </div>
                <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            )}

            {canAccessAdminHub && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate("/admin");
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-6.5 w-6.5 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate">Admin Hub</span>
                </div>
                <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setShowPrivacyModal(true);
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium text-indigo-950 hover:text-indigo-600 hover:bg-indigo-50/70 transition-all cursor-pointer group text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-6.5 w-6.5 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Lock className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">Privacy &amp; Data Policy</span>
              </div>
              <ChevronRight className="h-3 w-3 text-[#DFE4E8] group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>

          {/* Logout Action Footer */}
          <div className="p-1.5 border-t border-[#EBEFF2] bg-[#F9FAFC]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-[#FEEFEF] transition-all cursor-pointer text-left group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-6.5 w-6.5 rounded-lg bg-[#FEEFEF] text-[#DC2626] flex items-center justify-center shrink-0">
                  <LogOut className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">Sign Out</span>
              </div>
              <ChevronRight className="h-3 w-3 text-[#DC2626]/40 group-hover:text-[#DC2626] group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>
        </div>
      )}

      {showPrivacyModal && (
        <Suspense fallback={null}>
          <PrivacyPolicyModal
            isOpen={showPrivacyModal}
            onClose={() => setShowPrivacyModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

const WORKSPACE_SHORT_LABELS: Record<MenuWorkspace, string> = {
  all: "All",
  resident: "Resident",
  operations: "Ops",
  vendor: "Vendor",
};

export function Layout() {
  const location = useLocation();
  const isChatRoute =
    location.pathname.startsWith("/chat") ||
    location.pathname.startsWith("/admin/communication");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return safeStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === "true";
  });
  const [isChatRailExpanded, setIsChatRailExpanded] = useState(false);
  const effectiveCollapsed = isChatRoute ? !isChatRailExpanded : isSidebarCollapsed;
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAllAppsOpen, setIsAllAppsOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState("");
  const [workspace, setWorkspace] = useState<MenuWorkspace>(() => {
    const saved = safeStorage.getItem(STORAGE_KEYS.MENU_WORKSPACE);
    if (saved === "resident" || saved === "operations" || saved === "vendor") return saved;
    return "all";
  });
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    const saved = safeStorage.getJSON<string[] | null>(STORAGE_KEYS.PINNED_MENUS, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_PINNED_MENU_IDS;
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => ({
    "community-mgmt": location.pathname.startsWith("/community"),
    "finance-mgmt": location.pathname.startsWith("/finance"),
  }));
  const { user, isAdmin, isSuperAdmin, isAnyAdmin, isVendor, logout, updateUser, switchCommunity } = useAuth();
  const [communities, setCommunities] = useState<CommunityRoleContext[]>([]);
  const [switchingCommunity, setSwitchingCommunity] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.userId) {
      setCommunities([]);
      return;
    }
    apiClient.getMyCommunities()
      .then((res) => setCommunities(Array.isArray(res?.communities) ? res.communities : []))
      .catch(() => {});
  }, [user?.userId, user?.communityId]);

  const handleSwitchCommunity = async (nextCommunityId: number) => {
    if (!nextCommunityId || nextCommunityId === user?.communityId || switchingCommunity) return;
    setSwitchingCommunity(true);
    try {
      await switchCommunity(nextCommunityId);
      const target = communities.find((c) => c.communityId === nextCommunityId);
      toast.success(`Switched to ${target?.communityName || `Community #${nextCommunityId}`}`);
      navigate(0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to switch community");
    } finally {
      setSwitchingCommunity(false);
    }
  };

  // Fetch full profile if profilePicUrl isn't yet in cache
  useEffect(() => {
    if (user && !user.profilePicUrl && !user.profilePic) {
      profileService.getProfile()
        .then((p) => {
          const rawPic = p?.profilePicUrl || (p as any)?.profilePic;
          const resolvedPic = resolveImageUrl(rawPic);
          if (resolvedPic) {
            updateUser({ profilePicUrl: resolvedPic });
          }
        })
        .catch(() => {});
    }
  }, [user?.userId, user?.profilePicUrl, user?.profilePic, updateUser]);

  // Auto expand parent collapsible sub-menus when user is on a child route
  useEffect(() => {
    if (location.pathname.startsWith("/community")) {
      setOpenGroups((prev) => ({ ...prev, "community-mgmt": true }));
    }
    if (location.pathname.startsWith("/finance")) {
      setOpenGroups((prev) => ({ ...prev, "finance-mgmt": true }));
    }
  }, [location.pathname]);

  // Listen for global app-launcher event
  useEffect(() => {
    const onOpenApps = () => setIsAllAppsOpen(true);
    window.addEventListener("mana:open-apps", onOpenApps);
    return () => window.removeEventListener("mana:open-apps", onOpenApps);
  }, []);

  // ── Global Escape Key handler to close any active modal or mobile sidebar across the app ──
  useEffect(() => {
    const handleGlobalEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isMobileSidebarOpen) {
          setIsMobileSidebarOpen(false);
        }
        // Find topmost open modal overlay close button and trigger click if present
        const modalCloseButtons = Array.from(
          document.querySelectorAll<HTMLElement>(
            "div.fixed.inset-0 button[aria-label='Close'], div.fixed.inset-0 button:has(svg.lucide-x), div.fixed.inset-0 button.close-btn"
          )
        );
        if (modalCloseButtons.length > 0) {
          const topBtn = modalCloseButtons[modalCloseButtons.length - 1];
          topBtn.click();
        }
      }
    };

    window.addEventListener("keydown", handleGlobalEscape);
    return () => window.removeEventListener("keydown", handleGlobalEscape);
  }, [isMobileSidebarOpen]);

  const menuCtx: MenuVisibilityContext = useMemo(
    () => ({
      communityId: user?.communityId,
      enabledModules: user?.enabledModules,
      permissions: user?.permissions || [],
      menuPermissions: user?.menuPermissions,
      role: user?.role,
      roles: user?.roles,
      isAdmin,
      isSuperAdmin,
      isAnyAdmin,
      isVendor,
    }),
    [
      user?.communityId,
      user?.enabledModules,
      user?.permissions,
      user?.menuPermissions,
      user?.role,
      user?.roles,
      isAdmin,
      isSuperAdmin,
      isAnyAdmin,
      isVendor,
    ],
  );

  const availableWorkspaces = useMemo(() => getAvailableWorkspaces(menuCtx), [menuCtx]);

  // Reset workspace to "all" if the user no longer has access to the persisted workspace
  const activeWorkspace: MenuWorkspace = availableWorkspaces.includes(workspace) ? workspace : "all";

  const handleWorkspaceChange = (next: MenuWorkspace) => {
    setWorkspace(next);
    safeStorage.setItem(STORAGE_KEYS.MENU_WORKSPACE, next);
  };

  const handleTogglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      safeStorage.setJSON(STORAGE_KEYS.PINNED_MENUS, next);
      return next;
    });
  };

  const toggleSidebar = () => {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      if (isChatRoute) {
        setIsChatRailExpanded((prev) => !prev);
      } else {
        setIsSidebarCollapsed((prev) => {
          const next = !prev;
          safeStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next));
          return next;
        });
      }
    } else {
      setIsMobileSidebarOpen((prev) => !prev);
    }
  };

  const handleNavClick = () => {
    setIsMobileSidebarOpen(false);
  };

  const visibleSections: MenuSectionDef[] = useMemo(
    () =>
      getVisibleMenuSections(menuCtx, {
        workspace: activeWorkspace,
        sidebarOnly: true,
        query: sidebarFilter,
      }),
    [menuCtx, activeWorkspace, sidebarFilter],
  );

  const pinnedItems: MenuItemDef[] = useMemo(() => {
    if (sidebarFilter.trim()) return [];
    const byId = new Map(ALL_MENU_ITEMS.map((item) => [item.id, item]));
    return pinnedIds
      .map((id) => byId.get(id))
      .filter((item): item is MenuItemDef =>
        Boolean(item && item.showInSidebar !== false && isMenuItemVisible(item, menuCtx)),
      );
  }, [pinnedIds, menuCtx, sidebarFilter]);

  const eventsMenuItem = ALL_MENU_ITEMS.find((i) => i.id === "social.events");
  const sportsMenuItem = ALL_MENU_ITEMS.find((i) => i.id === "social.sports");
  const adminHubMenuItem = ALL_MENU_ITEMS.find((i) => i.id === "admin.hub");

  const canAccessEventsMenu = Boolean(eventsMenuItem && isMenuItemVisible(eventsMenuItem, menuCtx));
  const canAccessSportsMenu = Boolean(sportsMenuItem && isMenuItemVisible(sportsMenuItem, menuCtx));
  const canAccessAdminHubMenu = Boolean(adminHubMenuItem && isMenuItemVisible(adminHubMenuItem, menuCtx));

  const handleLogout = async () => {
    // Gate records stay on the device until sent; say so before someone else takes it over.
    const unsent = await crashSafeQueue.getAll().then((entries) => entries.length).catch(() => 0);
    if (unsent > 0 && !window.confirm(
      `${unsent} gate record${unsent === 1 ? " has" : "s have"} not reached the server yet. ` +
      "They stay on this device and are sent once it is back online. Sign out anyway?")) return;
    // logout() leaves for /login itself, once the server has ended the session.
    logout();
  };

  const displayName = user?.fullName ?? "Community Member";
  const userAvatar = resolveUserAvatar(user);
  const roleLabel = user?.role === "SUPER_ADMIN" ? "Super Admin" 
                 : user?.role === "COMMUNITY_ADMIN" ? "Community Admin"
                 : isAdmin ? "Admin" 
                 : user?.role === "VENDOR" ? "Vendor" 
                 : "Verified Member";

  return (
    <ChatProvider key={user?.userId ?? ""}>
      <div className="relative h-[100dvh] min-h-0 bg-background flex font-sans text-foreground overflow-hidden">
        {/* Mobile Backdrop */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* ─── Collapsible Sidebar (Hidden on Mobile by default; Collapsible to Icons on Desktop) ─── */}
        <aside
          data-sidebar="content"
          data-collapsible={effectiveCollapsed ? "icon" : "offcanvas"}
          style={{ backgroundImage: "linear-gradient(180deg, #1B246E 0%, #222E87 55%, #273493 100%)" }}
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar border-r border-white/10 shadow-xl transition-[width,transform] duration-300 ease-in-out select-none",
            // Mobile: slide-in drawer
            isMobileSidebarOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full lg:translate-x-0",
            // Desktop: relative in-flow width
            "lg:relative lg:z-30 lg:shadow-none",
            effectiveCollapsed ? "lg:w-[68px]" : "lg:w-64"
          )}
        >
          <div className="flex flex-col h-full overflow-hidden w-full">
            {/* Header: App Logo & Collapse Action */}
            <div
              className={cn(
                "h-14 flex items-center border-b border-white/10 shrink-0 transition-all",
                effectiveCollapsed ? "justify-between px-3 lg:justify-center lg:px-2" : "justify-between px-3.5"
              )}
            >
              <Link
                to="/"
                onClick={handleNavClick}
                className="flex items-center gap-2.5 hover:opacity-95 transition-opacity min-w-0 group"
                title="Mana Community"
              >
                <div className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-indigo-500 to-indigo-700 ring-1 ring-white/25 shadow-md shadow-indigo-950/40 group-hover:scale-105 transition-transform">
                  <Zap className="h-4.5 w-4.5 text-white" />
                </div>
                <div className={cn("min-w-0 flex flex-col text-left", effectiveCollapsed && "lg:hidden")}>
                  <span className="font-extrabold text-white tracking-tight text-sm truncate leading-tight">
                    Mana Community
                  </span>
                  <span className="text-[10px] text-indigo-200/75 font-medium tracking-wide">
                    Community Hub
                  </span>
                </div>
              </Link>

              {/* Mobile Close X button */}
              <button
                type="button"
                className="lg:hidden text-white/50 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                onClick={() => setIsMobileSidebarOpen(false)}
                title="Close Navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* User Profile Info Card inside Sidebar */}
            <div
              className={cn(
                "my-2 shrink-0 transition-all",
                effectiveCollapsed
                  ? "mx-2 rounded-xl p-1 lg:mx-0 lg:px-2 lg:border-0 lg:bg-transparent lg:flex lg:justify-center"
                  : "mx-3 rounded-2xl p-2.5 border border-white/15 bg-white/10 backdrop-blur-xs"
              )}
            >
              {/* On Desktop Collapsed: Avatar only */}
              <div
                title={`${displayName} • ${roleLabel}`}
                className={cn(
                  "cursor-pointer group items-center justify-center",
                  effectiveCollapsed ? "hidden lg:flex" : "hidden"
                )}
                onClick={() => setIsSidebarCollapsed(false)}
              >
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={displayName}
                    className="h-8.5 w-8.5 rounded-xl object-cover ring-1 ring-white/20 shadow-2xs group-hover:scale-105 transition-transform"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="h-8.5 w-8.5 rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-indigo-500 to-indigo-600 ring-1 ring-white/25 shadow-2xs group-hover:scale-105 transition-transform">
                    {user?.fullName ? user.fullName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() : "ME"}
                  </div>
                )}
              </div>

              {/* On Desktop Expanded & Mobile Drawer: Full user info card */}
              <div className={cn("flex items-center gap-2.5", effectiveCollapsed && "lg:hidden")}>
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={displayName}
                    className="h-9 w-9 rounded-xl object-cover flex-shrink-0 ring-1 ring-white/20 shadow-2xs"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0 bg-gradient-to-br from-indigo-500 to-indigo-600 ring-1 ring-white/25 shadow-2xs">
                    {user?.fullName ? user.fullName.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() : "ME"}
                  </div>
                )}
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-xs font-bold text-white truncate leading-tight">{displayName}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-white/15 text-indigo-100 border border-white/20 uppercase tracking-wide leading-none">
                      {roleLabel}
                    </span>
                    {(user?.flatNo || user?.block) && (
                      <span className="text-[9px] text-indigo-200/75 font-medium truncate leading-none">
                        Flat {user?.block ? `${user.block}-` : ""}{user?.flatNo}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Workspace Switcher & Sidebar Quick Filter */}
            <div className={cn("px-3 pb-2 space-y-2 shrink-0", effectiveCollapsed && "lg:hidden")}>
              {availableWorkspaces.length > 2 && (
                <div
                  role="tablist"
                  aria-label="Workspace filter"
                  className="grid grid-cols-4 gap-0.5 rounded-xl bg-white/10 p-0.5 border border-white/10"
                >
                  {availableWorkspaces.map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      role="tab"
                      aria-selected={activeWorkspace === ws}
                      onClick={() => handleWorkspaceChange(ws)}
                      className={cn(
                        "rounded-lg py-1 text-[10px] font-bold transition-all cursor-pointer truncate px-1",
                        activeWorkspace === ws
                          ? "bg-white text-indigo-950 shadow-xs"
                          : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                      )}
                    >
                      {WORKSPACE_SHORT_LABELS[ws]}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-indigo-200/70" />
                  <input
                    type="text"
                    aria-label="Filter menu"
                    value={sidebarFilter}
                    onChange={(e) => setSidebarFilter(e.target.value)}
                    placeholder="Filter menu..."
                    className="w-full rounded-xl border border-white/15 bg-white/10 py-1.5 pl-8 pr-6 text-[11px] font-medium text-white placeholder:text-indigo-200/65 outline-none focus:border-white/35 focus:bg-white/15"
                  />
                  {sidebarFilter && (
                    <button
                      type="button"
                      onClick={() => setSidebarFilter("")}
                      aria-label="Clear menu filter"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-indigo-200/80 hover:text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsAllAppsOpen(true)}
                  title="Explore All Apps & Services"
                  aria-label="Open All Apps Launcher"
                  className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-indigo-100 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {effectiveCollapsed && (
              <div className="hidden lg:flex justify-center pb-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAllAppsOpen(true)}
                  title="All Apps & Services"
                  aria-label="Open All Apps Launcher"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-indigo-100 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Navigation Links */}
            <nav
              aria-label="Main navigation"
              className={cn(
                "flex-1 space-y-0.5 overflow-y-auto hide-scrollbar transition-all pb-3",
                effectiveCollapsed ? "px-3 lg:px-2" : "px-3"
              )}
            >
              {/* Pinned Quick Access */}
              {pinnedItems.length > 0 && !effectiveCollapsed && (
                <div className="space-y-0.5 pb-2 mb-1 border-b border-white/10">
                  <div className="flex items-center justify-between px-2.5 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200/85 flex items-center gap-1">
                      <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                      Pinned
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAllAppsOpen(true)}
                      className="text-[10px] font-semibold text-indigo-200/80 hover:text-white cursor-pointer"
                    >
                      All Apps →
                    </button>
                  </div>
                  {pinnedItems.map((link) => (
                    <div key={`pin-${link.id}`} className="group/item relative flex items-center">
                      <NavLink
                        to={link.to}
                        end={link.end}
                        onClick={handleNavClick}
                        className={({ isActive }) =>
                          cn(
                            "flex-1 flex items-center rounded-xl text-xs font-semibold transition-all duration-150 border border-transparent px-2.5 py-1.5 min-w-0",
                            isActive
                              ? "text-white bg-indigo-600/90 border-white/15 shadow-sm"
                              : "text-indigo-100/85 hover:text-white hover:bg-white/10"
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <link.icon
                              className={cn(
                                "h-4 w-4 mr-2.5 flex-shrink-0",
                                isActive ? "text-white" : "text-indigo-200/80 group-hover/item:text-white"
                              )}
                            />
                            <span className="truncate flex-1 text-left">{link.label}</span>
                            {link.badge && (
                              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase leading-none bg-indigo-400/20 text-indigo-100 border border-indigo-300/30">
                                {link.badge}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </div>
                  ))}
                </div>
              )}

              {visibleSections.length === 0 && !effectiveCollapsed && (
                <div className="px-3 py-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-indigo-100/80 m-0">No menu items match "{sidebarFilter}"</p>
                  <button
                    type="button"
                    onClick={() => setSidebarFilter("")}
                    className="text-[11px] font-bold text-amber-200 hover:underline cursor-pointer"
                  >
                    Clear filter
                  </button>
                </div>
              )}

              {visibleSections.map((section, sIdx) => {
                if (section.collapsible) {
                  const GroupIcon = section.groupIcon ?? Menu;
                  const isOpen = Boolean(sidebarFilter.trim()) || Boolean(openGroups[section.id]);
                  const isGroupActive = Boolean(section.activePrefix && location.pathname.startsWith(section.activePrefix));

                  return (
                    <div key={section.id} className="space-y-1 pt-1">
                      {effectiveCollapsed && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsSidebarCollapsed(false);
                            setOpenGroups((prev) => ({ ...prev, [section.id]: true }));
                          }}
                          title={section.title}
                          className={cn(
                            "hidden lg:flex h-9 w-9 items-center justify-center mx-auto rounded-lg transition-all text-white/55 hover:text-white hover:bg-white/10 cursor-pointer",
                            isGroupActive && "text-white bg-indigo-600 border border-white/20"
                          )}
                        >
                          <GroupIcon className="h-4.5 w-4.5" />
                        </button>
                      )}

                      <div className={cn(effectiveCollapsed && "lg:hidden")}>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGroups((prev) => ({ ...prev, [section.id]: !isOpen }))
                          }
                          className="w-full flex items-center px-2.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 text-white/60 hover:text-white/90 hover:bg-white/5 cursor-pointer text-left focus:outline-none"
                        >
                          <GroupIcon className="h-4 w-4 mr-2.5 flex-shrink-0 text-white/50" />
                          <span className="flex-1 truncate">{section.title}</span>
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-white/85" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-white/45" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="pl-5 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                            {section.items.map((link) => (
                              <NavLink
                                key={link.id}
                                to={link.to}
                                end={link.end}
                                onClick={handleNavClick}
                                className={({ isActive }) =>
                                  cn(
                                    "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                    isActive
                                      ? "text-white bg-indigo-600/90 border-white/15 shadow-sm font-semibold"
                                      : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                                  )
                                }
                              >
                                {({ isActive }) => (
                                  <>
                                    <link.icon className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                    <span className="truncate">{link.label}</span>
                                  </>
                                )}
                              </NavLink>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={section.id} className="space-y-0.5">
                    {section.isAdminSection && (
                      <>
                        <div className={cn("my-2 h-px bg-white/10 mx-1", effectiveCollapsed ? "hidden lg:block" : "hidden")} />
                        <div className={cn("py-2 px-3", effectiveCollapsed && "lg:hidden")}>
                          <div className="h-px bg-white/10" />
                        </div>
                      </>
                    )}
                    <div className={cn(sIdx > 0 && !section.isAdminSection && "pt-3 pb-1", section.isAdminSection && "mb-1.5", effectiveCollapsed && "lg:hidden")}>
                      <div className="flex items-center justify-between px-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/65">
                          {section.title}
                        </span>
                      </div>
                    </div>
                    {sIdx > 0 && !section.isAdminSection && effectiveCollapsed && (
                      <div className="hidden lg:block my-2 h-px bg-white/10 mx-1" />
                    )}

                    {section.items.map((link) => {
                      const isPinned = pinnedIds.includes(link.id);
                      const isAdminEnd = link.to === "/admin" && location.pathname.startsWith("/admin/communication");
                      return (
                        <div key={link.id} className="group/row relative flex items-center">
                          <NavLink
                            to={link.to}
                            end={link.end || isAdminEnd}
                            title={effectiveCollapsed ? link.label : undefined}
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex-1 flex items-center rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent min-w-0",
                                effectiveCollapsed
                                  ? "px-2.5 py-2 lg:justify-center lg:h-9 lg:w-9 lg:mx-auto lg:px-0"
                                  : "px-2.5 py-1.5",
                                isActive
                                  ? "text-white bg-indigo-600/90 border-white/15 shadow-sm font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <link.icon
                                  className={cn(
                                    "h-4 w-4 flex-shrink-0 transition-transform group-hover:scale-105",
                                    effectiveCollapsed ? "mr-2.5 lg:m-0" : "mr-2.5",
                                    isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white"
                                  )}
                                />
                                <span className={cn("truncate flex-1 text-left", effectiveCollapsed && "lg:hidden")}>
                                  {link.label}
                                </span>
                                {link.badge && (
                                  <span
                                    className={cn(
                                      "ml-1.5 px-1.5 py-0.2 rounded-full text-[9px] font-bold tracking-tight uppercase leading-none",
                                      effectiveCollapsed && "lg:hidden",
                                      isActive
                                        ? "bg-white/25 text-white"
                                        : link.badge === "24/7"
                                        ? "bg-rose-500/20 text-rose-200 border border-rose-400/30"
                                        : "bg-indigo-400/20 text-indigo-100 border border-indigo-300/30"
                                    )}
                                  >
                                    {link.badge}
                                  </span>
                                )}
                                {isActive && !link.badge && (
                                  <div className={cn("ml-auto h-1.5 w-1.5 rounded-full bg-white/85", effectiveCollapsed && "lg:hidden")} />
                                )}
                              </>
                            )}
                          </NavLink>
                          {!effectiveCollapsed && (
                            <button
                              type="button"
                              onClick={() => handleTogglePin(link.id)}
                              title={isPinned ? "Unpin from Pinned" : "Pin to top"}
                              aria-label={isPinned ? `Unpin ${link.label}` : `Pin ${link.label}`}
                              className={cn(
                                "ml-0.5 rounded-lg p-1 transition-opacity cursor-pointer",
                                isPinned
                                  ? "text-amber-300 opacity-75 hover:opacity-100"
                                  : "text-indigo-200/50 opacity-0 group-hover/row:opacity-100 hover:text-amber-300"
                              )}
                            >
                              <Star className={cn("h-3 w-3", isPinned && "fill-amber-300")} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </nav>

            {/* Sidebar Footer — Grievance & Legal Links (DPDP Act 2023 s.13) */}
            <div className={cn("mt-auto px-3 py-3 border-t border-white/10 shrink-0", effectiveCollapsed && "lg:hidden")}>
              <div className="flex flex-col gap-1">
                <Link
                  to="/my-access"
                  onClick={handleNavClick}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] text-indigo-200/70 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  <UserCheck className="w-3 h-3 shrink-0" />
                  <span className="truncate">Ask for access</span>
                </Link>
                <Link
                  to="/privacy-settings"
                  onClick={handleNavClick}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] text-indigo-200/70 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  <Shield className="w-3 h-3 shrink-0" />
                  <span className="truncate">Privacy Centre</span>
                </Link>
                <Link
                  to="/terms"
                  onClick={handleNavClick}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] text-indigo-200/70 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span className="truncate">Terms of Use</span>
                </Link>
                <a
                  href="mailto:dpo@manacommunity.app"
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[10px] text-indigo-200/70 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                >
                  <HeartHandshake className="w-3 h-3 shrink-0" />
                  <span className="truncate">Grievance Officer</span>
                </a>
              </div>
              <p className="text-[9px] text-indigo-300/50 mt-1.5 px-2">DPDP Act 2023 Compliant</p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
          <header style={{ paddingTop: "env(safe-area-inset-top, 0px)" }} className="sticky top-0 z-30 flex min-h-[58px] items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur-xl sm:min-h-16 sm:px-6 lg:px-8">
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
              {/* Desktop Menu Toggle Button */}
              <button
                type="button"
                onClick={toggleSidebar}
                title={effectiveCollapsed ? "Expand Sidebar Menu" : "Collapse to Icons"}
                className="hidden lg:flex p-2 text-slate-500 hover:text-indigo-950 hover:bg-indigo-50/70 rounded-xl transition-all border border-slate-200/80 hover:border-indigo-200 shrink-0 cursor-pointer shadow-2xs items-center justify-center active:scale-95"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <Link
                to="/"
                aria-label="Mana Community home"
                className="group flex items-center gap-2 lg:hidden"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-black text-white shadow-sm transition-transform group-hover:scale-105">M</span>
                <span className="text-[15px] font-extrabold tracking-tight text-indigo-950 sm:text-base">Mana</span>
              </Link>
            </div>

            {/* Desktop Header Search Bar + All Apps Trigger */}
            <div className="flex-1 max-w-lg mx-3 sm:mx-6 hidden lg:flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("mana:open-search"))}
                className="flex-1 flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 hover:border-indigo-300 text-xs text-slate-500 hover:text-indigo-950 transition-all cursor-pointer shadow-2xs group"
                title="Search features, modules, pages (Ctrl+K / ⌘K)"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0" />
                <span className="flex-1 text-left truncate font-medium">Search features, events, bookings, directory...</span>
                <kbd className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md shadow-2xs">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => setIsAllAppsOpen(true)}
                title="All Apps & Services"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-indigo-950 hover:border-indigo-300 hover:bg-indigo-50/70 transition-all cursor-pointer shadow-2xs shrink-0"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
                <span>All Apps</span>
              </button>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2.5 lg:gap-3">
            {communities.length > 1 ? (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-indigo-950">
                <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <select
                  aria-label="Switch active community"
                  value={user?.communityId ?? communities[0]?.communityId ?? ""}
                  disabled={switchingCommunity}
                  onChange={(e) => void handleSwitchCommunity(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold text-indigo-950 outline-none cursor-pointer pr-1 max-w-[160px] truncate"
                >
                  {communities.map((c) => (
                    <option key={c.communityId} value={c.communityId}>
                      {c.communityName || `Community #${c.communityId}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : communities.length === 1 ? (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-indigo-950 max-w-[160px]">
                <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">{communities[0]?.communityName || user?.communityName || `Community #${communities[0]?.communityId}`}</span>
              </div>
            ) : null}
            <MobileHeaderActions onToggleSidebar={toggleSidebar} />
            <NotificationBell />

            {/* Merged Profile & Logout Menu */}
            <UserProfileMenu
              user={user}
              isAdmin={isAdmin}
              isSuperAdmin={isSuperAdmin}
              canAccessEvents={canAccessEventsMenu}
              canAccessSports={canAccessSportsMenu}
              canAccessAdminHub={canAccessAdminHubMenu}
              onLogout={handleLogout}
            />
          </div>
        </header>

        <main className={cn("flex-1 min-h-0", isChatRoute ? "overflow-hidden p-0" : "overflow-y-auto p-1.5 sm:p-2 lg:p-2.5")}>
          <div className="w-full h-full">
            <Outlet />
          </div>
        </main>

        {/* Compact Mobile Quick Bottom Bar */}
        <nav
          aria-label="Mobile quick navigation"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
          className="lg:hidden shrink-0 border-t border-slate-200 bg-white/95 backdrop-blur-md px-2 py-1 grid grid-cols-5 gap-1 z-20"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition-colors",
                isActive ? "text-indigo-600 bg-indigo-50/70" : "text-slate-500 hover:text-indigo-600"
              )
            }
          >
            <Home className="h-4 w-4" />
            <span>Feed</span>
          </NavLink>
          <NavLink
            to="/my-dashboard"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition-colors",
                isActive ? "text-indigo-600 bg-indigo-50/70" : "text-slate-500 hover:text-indigo-600"
              )
            }
          >
            <Gauge className="h-4 w-4" />
            <span>My Hub</span>
          </NavLink>
          <button
            type="button"
            onClick={() => setIsAllAppsOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-600 hover:text-indigo-600 cursor-pointer"
          >
            <LayoutGrid className="h-4 w-4 text-indigo-600" />
            <span>Apps</span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("mana:open-search"))}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </nav>

        {isAllAppsOpen && (
          <Suspense fallback={null}>
            <AllAppsModal
              open={isAllAppsOpen}
              onClose={() => setIsAllAppsOpen(false)}
              menuCtx={menuCtx}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              initialWorkspace={activeWorkspace}
            />
          </Suspense>
        )}

        <Suspense fallback={null}>
          {!location.pathname.startsWith("/chat") && <FloatingChat />}
          <FloatingChatBot />
        </Suspense>
      </div>
    </div>
    </ChatProvider>
  );
}
