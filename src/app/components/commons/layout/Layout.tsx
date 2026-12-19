import { Outlet, NavLink, Link, useNavigate, useLocation } from "react-router";
import {
  Users, Package, Store, Briefcase, Trophy, CalendarDays, Menu, X, UserCircle, ShieldCheck,
  Zap, Search, LogOut, MessageCircle, Layers, Gauge, ChevronDown, ChevronRight, ChevronLeft,
  Truck, Landmark, FileText, BarChart3, Receipt, ClipboardList, BookOpen, Shield, Megaphone,
  Building2, Headphones, Vote, Server, Sparkles, Home, Lock, HeartHandshake, ShieldAlert,
  ShoppingBag, Compass, CreditCard, GraduationCap, Tag, Heart, Stethoscope, Wallet, Car,
  PieChart, CalendarClock, HeartPulse, FolderKanban, Brain, Bot, Calendar, ShoppingCart,
  Smartphone, Film, Gem, Calculator
} from "lucide-react";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useAuth } from "../../../../contexts/AuthContext";
import { isModuleEnabledForUser } from "../../../../constants/modules";
import {
  VIEW_FEED, VIEW_SPORTS_MENU, VIEW_MARKETPLACE,
  VIEW_JOBS, VIEW_EVENTS, VIEW_ADMIN, VIEW_VISITORS, VIEW_SAFETY, VIEW_NOTICES, VIEW_AMENITIES,
  VIEW_TICKETS, VIEW_POLLS, REGISTER_EVENT, VIEW_EVENT_GALLERY, VIEW_HOME_SERVICE,
  VIEW_EMERGENCY, VIEW_GROUP_BUYING, VIEW_TRIPS, VIEW_DISCOVER, VIEW_MAINTENANCE_DUES,
  PAY_MAINTENANCE_DUES, VIEW_PARKING,
} from "../../../../constants/permissions";
import { ChatProvider } from "../../../../contexts/ChatContext";
import { crashSafeQueue } from "../../../../services/sync/crashSafeQueue";
import { NotificationBell } from "./NotificationBell";
import { MobileHeaderActions } from "./MobileFloatingActions";
import { profileService } from "../../../../services/common/profileService";
import { resolveUserAvatar, resolveImageUrl } from "../../../../utils/imageUrlUtils";
import { safeStorage, STORAGE_KEYS } from "../../../../utils/storage";
import { apiClient, type CommunityRoleContext } from "../../../../services/common/apiClient";
import { CommModerationIcon } from "../../comm/CommModerationIcon";
import { toast } from "sonner";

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
          <div className="h-6.5 w-6.5 rounded-lg flex items-center justify-center text-white text-[10px] font-black bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-xs group-hover:ring-2 group-hover:ring-indigo-600/30 transition-all shrink-0">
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
              <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-2xs shrink-0">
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
  const [isCommunityOpen, setIsCommunityOpen] = useState(() => location.pathname.startsWith("/community"));
  const [isFinanceOpen, setIsFinanceOpen] = useState(() => location.pathname.startsWith("/finance"));
  const { user, isAdmin, isSuperAdmin, isAnyAdmin, logout, hasMenuPermission, updateUser, switchCommunity } = useAuth();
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
      setIsCommunityOpen(true);
    }
    if (location.pathname.startsWith("/finance")) {
      setIsFinanceOpen(true);
    }
  }, [location.pathname]);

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

  // AuthContext fetches /users/me on boot and populates user.permissions
  const permissions = user?.permissions || [];
  const enabledModules = user?.enabledModules;

  const labelToModule: Record<string, string | string[]> = {
    "Community Feed": "COMMUNITY_FEED",
    "Community Chat": "COMMUNITY_FEED",
    "ManaKit": "MANAKIT_TOOLS",
    "Safety & Security": ["VISITORS", "SAFETY"],
    "Child Exit Approvals": ["EMERGENCY", "VISITORS", "SAFETY"],
    "Mana Pay": ["FINANCE_MGMT", "PAYMENTS", "MANA_PAY"],
    "Mana Deals": "COMMUNITY_OFFERS",
    "Mana Academy": "ACADEMY",
    "Mana Education": "EDUCATION",
    "Mana Health": "HEALTH",
    "Health Buddy": "HEALTH",
    "Mana HealthGuard": "HEALTH",
    "Mana Insurance": "INSURANCE",
    "Emergency SOS": "EMERGENCY",
    "Home Services": "HOME_SERVICES",
    "Group Buying": "GROUP_BUYING",
    "Community Trips": "TRIPS",
    "Community Discover": "DISCOVER",
    "Governance & Decisions": "GOVERNANCE",
    "Pet Registry": "HOME_SERVICES",
    "Sports": "SPORTS",
    "Marketplace": "MARKETPLACE",
    "Homes for Rent & Sale": ["CPOS", "MARKETPLACE"],
    "Visitors": "VISITORS",
    "Notices": "NOTICES",
    "Bookings": "BOOKINGS",
    "Helpdesk": "HELPDESK",
    "Smart Helpdesk": "HELPDESK",
    "Maintenance Dues": "FINANCE_MGMT",
    "Supplier Quotations": ["VENDOR_MANAGEMENT", "COMMUNITY_MGMT"],
    "Bills & Autopay": "FINANCE_MGMT",
    "My Money": ["PERSONAL_FINANCE", "FINANCE_MGMT"],
    "Parking & Vehicles": ["PARKING", "VISITORS"],
    "Mana Split": ["FINANCE_MGMT", "PERSONAL_FINANCE"],
    "Polls": "POLLS",
    "Surveys": "POLLS",
    "Jobs & Referrals": "JOBS",
    "Events": "EVENTS",
    "Professional Network": "JOBS",
    "Personal Finance": "PERSONAL_FINANCE",
    "Health Hub": "HEALTH",
    "Community Rides": "TRIPS",
    "Projects": "PROJECTS",
    "Automation": "AUTOMATION",
    "Intelligence": "INTELLIGENCE",
    "AI Chat": "AI_CHAT",
    "Calendar": "EVENTS",
    "Commerce": "COMMERCE",
    "Mobile Recharge": ["PAYMENTS", "MANA_PAY", "FINANCE_MGMT"],
    "Smart Gates": ["VISITORS", "SAFETY"],
    "Community Calendar": "EVENTS",
    "Vehicle Care": "HOME_SERVICES",
    "Property OS (CPOS)": "CPOS",
    "Food & Dining": "FOOD_OS",
    "Mana Fresh": "FOOD_OS",
    "Fresh Kitchen": "FOOD_OS",
    "Daily Basket": "FOOD_OS",
    "Wellness Nutrition": ["FOOD_OS", "HEALTH"],
    "Kitty & Social Circles": "SOCIAL_CIRCLES",
    "Social Circles": "SOCIAL_CIRCLES",
    "Social Hub": "SOCIAL_CIRCLES",
    "Mana Social Hub": "SOCIAL_CIRCLES",
    "Movie Night": ["ENTERTAINMENT", "MOVIES"],
    "Fixed Deposits": ["FINANCE_MGMT", "PERSONAL_FINANCE"],
    "Digital Gold": ["FINANCE_MGMT", "PERSONAL_FINANCE"],
    "Jewellery & Try-On": "JEWELLERY",
    "Mutual Funds": ["FINANCE_MGMT", "PERSONAL_FINANCE"],
    "Loans & EMI": ["FINANCE_MGMT", "PERSONAL_FINANCE"],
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
  interface NavItem {
    to: string;
    icon: any;
    label: string;
    badge?: string;
    /** Optional: matches menuPermissions[].menuKey from backend. Enables dynamic per-role visibility. */
    menuKey?: string;
  }

  interface NavSection {
    id: string;
    title: string;
    items: NavItem[];
  }

  const navSections: NavSection[] = [
    {
      id: "core",
      title: "Core & Safety",
      items: [
        { to: "/", icon: Users, label: "Community Feed", menuKey: "community-feed" },
        { to: "/chat", icon: MessageCircle, label: "Community Chat", badge: "Live", menuKey: "community-feed" },
        { to: "/safety", icon: ShieldCheck, label: "Safety & Security", menuKey: "safety" },
        { to: "/access/turnstiles", icon: ShieldCheck, label: "Smart Gates", badge: "Live", menuKey: "smart-gates" },
        { to: "/emergency", icon: ShieldAlert, label: "Emergency SOS", badge: "24/7", menuKey: "emergency" },
        { to: "/child/approvals", icon: ShieldCheck, label: "Child Exit Approvals", menuKey: "emergency" },
        { to: "/commute", icon: Car, label: "Community Rides", menuKey: "commute" },
      ],
    },
    {
      id: "living",
      title: "Living & Facilities",
      items: [
        { to: "/calendar", icon: Calendar, label: "Community Calendar", badge: "NEW", menuKey: "calendar" },
        { to: "/notices", icon: Megaphone, label: "Notices", menuKey: "notices" },
        { to: "/pay", icon: CreditCard, label: "Mana Pay", badge: "UPI", menuKey: "mana-pay" },
        { to: "/recharge", icon: Smartphone, label: "Mobile Recharge", badge: "NEW", menuKey: "recharge" },
        { to: "/bookings", icon: Building2, label: "Bookings", menuKey: "amenity-booking" },
        { to: "/vehicle-care", icon: Car, label: "Vehicle Care", badge: "Wash", menuKey: "vehicle-care" },
        { to: "/parking", icon: Car, label: "Parking & Vehicles", menuKey: "parking" },
        { to: "/helpdesk-smart", icon: Headphones, label: "Smart Helpdesk", menuKey: "helpdesk" },
        { to: "/finance/maintenance", icon: CreditCard, label: "Maintenance Dues", menuKey: "maintenance-dues" },
        { to: "/vendor/procurement/quotations", icon: Truck, label: "Supplier Quotations", menuKey: "supplier-quotations" },
        { to: "/finance/bills", icon: CalendarClock, label: "Bills & Autopay", badge: "CRED", menuKey: "bills-autopay" },
        { to: "/my-money", icon: Wallet, label: "My Money", menuKey: "my-money" },
        { to: "/cpos", icon: Home, label: "Property OS (CPOS)", badge: "CPOS", menuKey: "cpos" },
        { to: "/visitors", icon: Shield, label: "Visitors", menuKey: "visitors" },
      ],
    },
    {
      id: "social",
      title: "Community & Lifestyle",
      items: [
        { to: "/discover", icon: Sparkles, label: "Community Discover", menuKey: "discover" },
        { to: "/health", icon: Stethoscope, label: "Mana Health", badge: "New", menuKey: "health" },
        { to: "/wellness", icon: HeartPulse, label: "Health Buddy", badge: "New", menuKey: "health-buddy" },
        { to: "/healthguard", icon: ShieldAlert, label: "Mana HealthGuard", badge: "SOS", menuKey: "healthguard" },
        { to: "/insurance", icon: ShieldCheck, label: "Mana Insurance", badge: "New", menuKey: "insurance" },
        { to: "/sports", icon: Trophy, label: "Sports", menuKey: "sports" },
        { to: "/events", icon: CalendarDays, label: "Events", menuKey: "events" },
        { to: "/movies", icon: Film, label: "Movie Night", badge: "Cinema", menuKey: "movies" },
        { to: "/trips", icon: Compass, label: "Community Trips", menuKey: "trips" },
        { to: "/social-hub", icon: Users, label: "Social Hub", badge: "New", menuKey: "social-hub" },
        { to: "/manakit", icon: Calculator, label: "ManaKit", badge: "Hot", menuKey: "manakit-tools" },
        { to: "/split", icon: PieChart, label: "Mana Split", badge: "New", menuKey: "split-bill" },
        { to: "/pets", icon: Heart, label: "Pet Registry", menuKey: "pets" },
        { to: "/polls", icon: Vote, label: "Polls", menuKey: "polls" },
        { to: "/surveys", icon: Vote, label: "Surveys", menuKey: "polls" },
        { to: "/property-listings", icon: Home, label: "Homes for Rent & Sale", menuKey: "marketplace" },
      ],
    },
    {
      id: "commerce",
      title: "Commerce & Network",
      items: [
        { to: "/marketplace", icon: Store, label: "Marketplace", menuKey: "marketplace" },
        { to: "/deals", icon: Tag, label: "Mana Deals", menuKey: "deals" },
        { to: "/food", icon: ShoppingCart, label: "Food & Dining", menuKey: "food" },
        { to: "/fresh", icon: ShoppingBag, label: "Mana Fresh", badge: "Fresh", menuKey: "mana-fresh" },
        { to: "/fresh-kitchen", icon: Sparkles, label: "Fresh Kitchen", badge: "2-4°C", menuKey: "fresh-kitchen" },
        { to: "/daily-basket", icon: ShoppingBag, label: "Daily Basket", badge: "Daily", menuKey: "daily-basket" },
        { to: "/wellness-basket", icon: HeartPulse, label: "Wellness Nutrition", badge: "Sub", menuKey: "wellness-basket" },
        { to: "/academy", icon: GraduationCap, label: "Mana Academy", menuKey: "academy" },
        { to: "/education", icon: GraduationCap, label: "Mana Education", menuKey: "education" },
        { to: "/group-buying", icon: ShoppingBag, label: "Group Buying", menuKey: "group-buying" },
        { to: "/home-services", icon: HeartHandshake, label: "Home Services", menuKey: "home-services" },
        { to: "/jobs", icon: Briefcase, label: "Jobs & Referrals", menuKey: "jobs" },
        { to: "/cpn", icon: Sparkles, label: "Professional Network", menuKey: "professional-network" },
        { to: "/governance", icon: Landmark, label: "Governance & Decisions", menuKey: "governance" },
      ],
    },
    {
      id: "wealth",
      title: "Wealth & Investments",
      items: [
        { to: "/fd", icon: Landmark, label: "Fixed Deposits", badge: "8.5%", menuKey: "fixed-deposits" },
        { to: "/gold", icon: Sparkles, label: "Digital Gold", badge: "24K", menuKey: "digital-gold" },
        { to: "/mutual-funds", icon: BarChart3, label: "Mutual Funds", badge: "SIP", menuKey: "mutual-funds" },
        { to: "/loans", icon: Receipt, label: "Loans & EMI", badge: "Pre-Appr", menuKey: "loans" },
      ],
    },
    {
      id: "jewellery",
      title: "Jewellery Studio",
      items: [
        { to: "/jewellery", icon: Gem, label: "Jewellery & Try-On", badge: "Studio", menuKey: "jewellery" },
      ],
    },
  ];

  const adminLinks = [
    ...(isAnyAdmin ? [
      { to: "/admin", icon: ShieldCheck, label: "Admin Hub" },
      { to: "/admin/communication", icon: CommModerationIcon, label: "Comm Moderation" },
    ] : []),
    ...(isSuperAdmin ? [{ to: "/architecture", icon: Layers, label: "Architecture Docs" }] : []),
  ];

  const bypassCommunityModuleGate = isSuperAdmin && !user?.communityId;

  const isModuleEnabled = (moduleKeyOrKeys: string | string[]): boolean => {
    if (bypassCommunityModuleGate) return true;
    return isModuleEnabledForUser(enabledModules, moduleKeyOrKeys);
  };

  /**
   * Hybrid visibility check:
   * 1. SuperAdmin without an active community sees everything
   * 2. Fail closed until enabledModules arrives from /users/me
   * 3. Community module gate: If the module is disabled for this community, hide the link regardless of role
   * 4. SuperAdmin sees all enabled modules without per-permission filtering
   * 5. Dynamic menuPermissions from backend (populated after /users/me)
   * 6. Legacy hardcoded permission check (fallback)
   */
  const isLinkVisible = (label: string, menuKey?: string) => {
    if (bypassCommunityModuleGate) return true;

    // Wait for /users/me enabledModules instead of flashing disabled links during boot
    if (!Array.isArray(enabledModules)) return false;

    // Community module gate: If the community has this module disabled, nobody (including SuperAdmin in community scope) should see it
    const moduleConfig = labelToModule[label];
    if (!moduleConfig || !isModuleEnabled(moduleConfig)) {
      return false;
    }

    if (isSuperAdmin) return true;

    if (label === "Supplier Quotations") {
      return user?.role === "VENDOR" || user?.roles?.includes("VENDOR") === true;
    }

    // Tier 1: dynamic menuPermissions from backend (populated after /users/me)
    if (menuKey && user?.menuPermissions && user.menuPermissions.length > 0) {
      if (menuKey === "social-hub") {
        return (
          hasMenuPermission("social-hub", "view") ||
          hasMenuPermission("social-circles", "view") ||
          hasMenuPermission("kitty-party", "view")
        );
      }
      return hasMenuPermission(menuKey, "view");
    }

    // Tier 2: legacy hardcoded permission check (fallback)
    if (label === "Community Feed") return permissions.includes(VIEW_FEED);
    if (label === "Community Chat") return true;
    if (label === "Safety & Security") return permissions.includes(VIEW_SAFETY) || permissions.includes(VIEW_VISITORS) || isAnyAdmin;
    if (label === "Child Exit Approvals") return permissions.includes(VIEW_EMERGENCY) || permissions.includes(VIEW_SAFETY) || permissions.includes(VIEW_VISITORS) || isAnyAdmin;
    if (label === "Mana Pay") return permissions.includes(VIEW_MAINTENANCE_DUES) || permissions.includes(PAY_MAINTENANCE_DUES) || permissions.includes(VIEW_ADMIN) || isAnyAdmin;
    if (label === "Maintenance Dues") return permissions.includes(VIEW_MAINTENANCE_DUES) || isAnyAdmin;
    if (label === "Bills & Autopay") return permissions.includes(VIEW_MAINTENANCE_DUES) || permissions.includes(PAY_MAINTENANCE_DUES) || isAnyAdmin;
    if (label === "Emergency SOS") return permissions.includes(VIEW_EMERGENCY);
    if (label === "Home Services") return permissions.includes(VIEW_HOME_SERVICE);
    if (label === "Group Buying") return permissions.includes(VIEW_GROUP_BUYING);
    if (label === "Community Trips") return permissions.includes(VIEW_TRIPS);
    if (label === "Community Discover") return permissions.includes(VIEW_DISCOVER);
    if (label === "Sports") return permissions.includes(VIEW_SPORTS_MENU);
    if (label === "Marketplace") return permissions.includes(VIEW_MARKETPLACE);
    if (label === "Visitors") return permissions.includes(VIEW_VISITORS);
    if (label === "Notices") return permissions.includes(VIEW_NOTICES);
    if (label === "Bookings") return permissions.includes(VIEW_AMENITIES);
    if (label === "Helpdesk" || label === "Smart Helpdesk") return permissions.includes(VIEW_TICKETS);
    if (label === "Polls" || label === "Surveys") return permissions.includes(VIEW_POLLS);
    if (label === "Jobs & Referrals") return permissions.includes(VIEW_JOBS);
    if (label === "Professional Network") return permissions.includes(VIEW_JOBS);
    if (label === "Events") return isAdmin || permissions.includes(VIEW_EVENTS) || permissions.includes(REGISTER_EVENT) || permissions.includes(VIEW_EVENT_GALLERY);
    if (label === "Parking & Vehicles") return permissions.includes(VIEW_PARKING) || permissions.includes(VIEW_VISITORS) || isAnyAdmin;
    if (label === "Mana Deals") return true;
    if (label === "Mana Academy") return true;
    if (label === "Mana Education") return true;
    if (label === "Mana Health" || label === "Health Hub") return true;
    if (label === "Health Buddy") return true;
    if (label === "Mana HealthGuard") return true;
    if (label === "Mana Insurance") return true;
    if (label === "Governance & Decisions") return true;
    if (label === "Pet Registry") return true;
    if (label === "Homes for Rent & Sale") return true;
    if (label === "Community Rides") return true;
    if (label === "My Money") return true;
    if (label === "Mana Split") return true;
    if (label === "Mobile Recharge") return true;
    if (label === "Smart Gates") return permissions.includes(VIEW_SAFETY) || permissions.includes(VIEW_VISITORS) || isAnyAdmin;
    if (label === "Community Calendar" || label === "Calendar") return true;
    if (label === "Vehicle Care") return true;
    if (label === "Property OS (CPOS)") return true;
    if (label === "Movie Night") return isModuleEnabled(["ENTERTAINMENT", "MOVIES"]);
    if (label === "Food & Dining") return isModuleEnabled("FOOD_OS");
    if (label === "Fresh Kitchen") return isModuleEnabled("FOOD_OS");
    if (label === "Fresh" || label === "Mana Fresh") return isModuleEnabled("FOOD_OS");
    if (label === "Daily Basket") return isModuleEnabled("FOOD_OS");
    if (label === "Wellness Nutrition") return isModuleEnabled(["FOOD_OS", "HEALTH"]);
    if (label === "Kitty & Social Circles" || label === "Social Circles" || label === "Social Hub" || label === "Mana Social Hub") return isModuleEnabled("SOCIAL_CIRCLES");
    if (label === "Fixed Deposits") return true;
    if (label === "Digital Gold") return true;
    if (label === "Jewellery & Try-On") return true;
    if (label === "Mutual Funds") return true;
    if (label === "Loans & EMI") return true;
    return false;
  };

  const filteredSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => isLinkVisible(item.label, item.menuKey)),
    }))
    .filter((section) => section.items.length > 0);

  const filteredAdminLinks = adminLinks.filter((link) => {
    if (isSuperAdmin) return true;
    if (!Array.isArray(enabledModules)) return false;
    return permissions.includes(VIEW_ADMIN);
  });

  const canAccessEventsMenu =
    (bypassCommunityModuleGate ||
      (Array.isArray(enabledModules) && isModuleEnabled("EVENTS"))) &&
    (isSuperAdmin ||
      (user?.menuPermissions && user.menuPermissions.length > 0
        ? hasMenuPermission("events", "view")
        : isAdmin || permissions.includes(VIEW_EVENTS) || permissions.includes(REGISTER_EVENT) || permissions.includes(VIEW_EVENT_GALLERY)));

  const canAccessSportsMenu =
    (bypassCommunityModuleGate ||
      (Array.isArray(enabledModules) && isModuleEnabled("SPORTS"))) &&
    (isSuperAdmin ||
      (user?.menuPermissions && user.menuPermissions.length > 0
        ? hasMenuPermission("sports", "view")
        : permissions.includes(VIEW_SPORTS_MENU)));

  const canAccessAdminHubMenu =
    isSuperAdmin ||
    (isAnyAdmin && permissions.includes(VIEW_ADMIN));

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
                <div className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-[#6366F1] to-[#4338CA] ring-1 ring-white/25 shadow-md shadow-indigo-950/40 group-hover:scale-105 transition-transform">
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
                  <div className="h-8.5 w-8.5 rounded-xl flex items-center justify-center text-white text-xs font-black bg-gradient-to-br from-[#6366F1] to-[#4F46E5] ring-1 ring-white/25 shadow-2xs group-hover:scale-105 transition-transform">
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
                  <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0 bg-gradient-to-br from-[#6366F1] to-[#4F46E5] ring-1 ring-white/25 shadow-2xs">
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

            {/* Navigation Links */}
            <nav
              className={cn(
                "flex-1 space-y-0.5 overflow-y-auto hide-scrollbar transition-all pb-3",
                effectiveCollapsed ? "px-3 lg:px-2" : "px-3"
              )}
            >
              {filteredSections.map((section, sIdx) => (
                <div key={section.id} className="space-y-0.5">
                  {/* Category Section Header / Divider */}
                  <div className={cn(sIdx > 0 && "pt-3 pb-1", effectiveCollapsed && "lg:hidden")}>
                    <div className="flex items-center justify-between px-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/65">
                        {section.title}
                      </span>
                    </div>
                  </div>
                  {sIdx > 0 && effectiveCollapsed && (
                    <div className="hidden lg:block my-2 h-px bg-white/10 mx-1" />
                  )}

                  {section.items.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.to === "/"}
                      title={effectiveCollapsed ? link.label : undefined}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                          effectiveCollapsed
                            ? "px-2.5 py-2 lg:justify-center lg:h-9 lg:w-9 lg:mx-auto lg:px-0"
                            : "px-2.5 py-1.5",
                          isActive
                            ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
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
                  ))}
                </div>
              ))}

              {/* Community Management Collapsible Group */}
              {isModuleEnabled("COMMUNITY_MGMT") && (
                <div className="space-y-1">
                  {effectiveCollapsed && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSidebarCollapsed(false);
                        setIsCommunityOpen(true);
                      }}
                      title="Community Management"
                      className={cn(
                        "hidden lg:flex h-9 w-9 items-center justify-center mx-auto rounded-lg transition-all text-white/50 hover:text-white hover:bg-white/10 cursor-pointer",
                        location.pathname.startsWith("/community") && "text-white bg-[#3949AB] border border-white/20"
                      )}
                    >
                      <Package className="h-4.5 w-4.5" />
                    </button>
                  )}

                  <div className={cn(effectiveCollapsed && "lg:hidden")}>
                    <button
                      type="button"
                      onClick={() => setIsCommunityOpen(!isCommunityOpen)}
                      className="w-full flex items-center px-2.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 text-white/50 hover:text-white/85 hover:bg-white/5 cursor-pointer text-left focus:outline-none"
                    >
                      <Package className="h-4 w-4 mr-2.5 flex-shrink-0 text-white/40" />
                      <span className="flex-1">Community Mgmt</span>
                      {isCommunityOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-white/85" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-white/40" />
                      )}
                    </button>

                    {isCommunityOpen && (
                      <div className="pl-5 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                        {(isSuperAdmin || hasMenuPermission("inventory", "view")) && (
                          <NavLink
                            to="/community/inventory"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Package className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Inventory
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("inventory-management", "view")) && (
                          <NavLink
                            to="/community/inventory-management"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Store className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Inventory Management
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("procurement", "view")) && (
                          <NavLink
                            to="/community/procurement"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Truck className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Procurement
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || (isModuleEnabled(["MAINTENANCE", "COMMUNITY_MGMT"]) && hasMenuPermission("maintenance", "view"))) && (
                          <NavLink
                            to="/community/maintenance"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <CalendarDays className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Maintenance
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("audit", "view")) && (
                          <NavLink
                            to="/community/audit"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <ClipboardList className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Asset Audit
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || (isModuleEnabled("BOOKINGS") && hasMenuPermission("resource-booking", "view"))) && (
                          <NavLink
                            to="/community/resource-booking"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Server className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Resource Booking
                              </>
                            )}
                          </NavLink>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Finance Management Collapsible Group */}
              {isModuleEnabled("FINANCE_MGMT") && (
                <div className="space-y-1">
                  {effectiveCollapsed && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsSidebarCollapsed(false);
                        setIsFinanceOpen(true);
                      }}
                      title="Finance Management"
                      className={cn(
                        "hidden lg:flex h-9 w-9 items-center justify-center mx-auto rounded-lg transition-all text-white/50 hover:text-white hover:bg-white/10 cursor-pointer",
                        location.pathname.startsWith("/finance") && "text-white bg-[#3949AB] border border-white/20"
                      )}
                    >
                      <Landmark className="h-4.5 w-4.5" />
                    </button>
                  )}

                  <div className={cn(effectiveCollapsed && "lg:hidden")}>
                    <button
                      type="button"
                      onClick={() => setIsFinanceOpen(!isFinanceOpen)}
                      className="w-full flex items-center px-2.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 text-white/50 hover:text-white/85 hover:bg-white/5 cursor-pointer text-left focus:outline-none"
                    >
                      <Landmark className="h-4 w-4 mr-2.5 flex-shrink-0 text-white/40" />
                      <span className="flex-1">Finance Mgmt</span>
                      {isFinanceOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-white/85" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-white/40" />
                      )}
                    </button>

                    {isFinanceOpen && (
                      <div className="pl-5 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                        {(isSuperAdmin || hasMenuPermission("expenses", "view")) && (
                          <NavLink
                            to="/finance/expenses"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Receipt className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Expenses
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("invoices", "view")) && (
                          <NavLink
                            to="/finance/invoices"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <FileText className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Invoices & Payments
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("budget", "view")) && (
                          <NavLink
                            to="/finance/budget"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <Landmark className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Budget Allocation
                              </>
                            )}
                          </NavLink>
                        )}

                        {(isSuperAdmin || hasMenuPermission("reports", "view")) && (
                          <NavLink
                            to="/finance/reports"
                            onClick={handleNavClick}
                            className={({ isActive }) =>
                              cn(
                                "flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                                isActive
                                  ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
                                  : "text-indigo-100/80 hover:text-white hover:bg-white/10"
                              )
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <BarChart3 className={cn("h-4 w-4 mr-2.5 flex-shrink-0", isActive ? "text-white" : "text-indigo-200/75 group-hover:text-white")} />
                                Financial Reports
                              </>
                            )}
                          </NavLink>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Admin Links */}
              {filteredAdminLinks.length > 0 && (
                <>
                  <div className={cn("my-2 h-px bg-white/10 mx-1", effectiveCollapsed ? "hidden lg:block" : "hidden")} />
                  <div className={cn("py-2 px-3", effectiveCollapsed && "lg:hidden")}>
                    <div className="h-px bg-white/10" />
                  </div>
                  <div className={cn("px-2.5 mb-1.5", effectiveCollapsed && "lg:hidden")}>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200/65">
                      Admin Settings
                    </span>
                  </div>
                  {filteredAdminLinks.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.to === "/admin" && location.pathname.startsWith("/admin/communication")}
                      title={effectiveCollapsed ? link.label : undefined}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center rounded-xl text-xs font-semibold transition-all duration-150 group border border-transparent",
                          effectiveCollapsed ? "px-2.5 py-2 lg:justify-center lg:h-9 lg:w-9 lg:mx-auto lg:px-0" : "px-2.5 py-1.5",
                          isActive
                            ? "text-white bg-[#3949AB]/90 border-white/15 shadow-[0_2px_10px_rgba(15,23,42,0.2)] font-semibold"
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
                          <span className={cn("truncate flex-1 text-left", effectiveCollapsed && "lg:hidden")}>{link.label}</span>
                          {isActive && (
                            <div className={cn("ml-auto h-1.5 w-1.5 rounded-full bg-white/85", effectiveCollapsed && "lg:hidden")} />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </>
              )}
            </nav>

            {/* Sidebar Footer — Grievance & Legal Links (DPDP Act 2023 s.13) */}
            <div className={cn("mt-auto px-3 py-3 border-t border-white/10 shrink-0", effectiveCollapsed && "lg:hidden")}>
              <div className="flex flex-col gap-1">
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
          <header style={{ paddingTop: "env(safe-area-inset-top, 0px)" }} className="sticky top-0 z-30 flex min-h-[58px] items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 shadow-[0_4px_18px_rgba(15,23,42,0.04)] backdrop-blur-xl sm:min-h-16 sm:px-6 lg:px-8">
            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
              {/* Desktop Menu Toggle Button */}
              <button
                type="button"
                onClick={toggleSidebar}
                title={effectiveCollapsed ? "Expand Sidebar Menu" : "Collapse to Icons"}
                className="hidden lg:flex p-2 text-slate-500 hover:text-[#1E2772] hover:bg-indigo-50/70 rounded-xl transition-all border border-slate-200/80 hover:border-indigo-200 shrink-0 cursor-pointer shadow-2xs items-center justify-center active:scale-95"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <Link
                to="/"
                aria-label="Mana Community home"
                className="group flex items-center gap-2 lg:hidden"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366F1] to-[#4338CA] text-xs font-black text-white shadow-[0_4px_10px_rgba(79,70,229,0.28)] transition-transform group-hover:scale-[1.03]">M</span>
                <span className="text-[15px] font-extrabold tracking-tight text-indigo-950 sm:text-base">Mana</span>
              </Link>
            </div>

            {/* Desktop Header Search Bar */}
            <div className="flex-1 max-w-md mx-3 sm:mx-6 hidden lg:block">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("mana:open-search"))}
                className="w-full flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 hover:border-indigo-300 text-xs text-slate-500 hover:text-indigo-950 transition-all cursor-pointer shadow-2xs group"
                title="Search features, modules, pages (Ctrl+K / ⌘K)"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0" />
                <span className="flex-1 text-left truncate font-medium">Search features, events, bookings, directory...</span>
                <kbd className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md shadow-2xs">
                  ⌘K
                </kbd>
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
        <Suspense fallback={null}>
          {!location.pathname.startsWith("/chat") && <FloatingChat />}
          <FloatingChatBot />
        </Suspense>
      </div>
    </div>
    </ChatProvider>
  );
}
