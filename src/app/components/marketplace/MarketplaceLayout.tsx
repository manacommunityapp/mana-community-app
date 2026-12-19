import { Outlet, useNavigate, useLocation } from "react-router";
import { useEffect, useState } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  LayoutDashboard, ShoppingBag, Store, Wrench, Home, Utensils, Zap,
  ShoppingCart, Package, Gift, Search as SearchIcon, Heart, User,
  Sun, Moon, ShieldAlert, Users, Sparkles, HelpCircle, Scale, BarChart3, ChevronDown, PlusCircle
} from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { CREATE_LISTING, VIEW_ADMIN } from "../../../constants/permissions";
import { CartProvider, useCart } from "../../../contexts/CartContext";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

export function MarketplaceLayout() {
  return (
    <CartProvider>
      <MarketplaceLayoutContent />
    </CartProvider>
  );
}

function MarketplaceLayoutContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasPermission, isAnyAdmin } = useAuth();
  const { totalItems } = useCart();
  const [isDark, setIsDark] = useState(false);
  const [globalSearch, setGlobalSearch] = useState(() => new URLSearchParams(location.search).get("q") ?? "");
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const toggleTheme = () => {
    setIsDark(!isDark);
    if (!isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  };

  const currentTabParam = new URLSearchParams(location.search).get("tab") || "dashboard";

  type Tab = { id: string; label: string; path: string; icon: typeof Store; badge?: number | string; exact?: boolean; more?: boolean };

  // A short bar for what shoppers use every day; everything else lives under "More".
  const allTabs: Tab[] = [
    { id: "dashboard", label: "Discover", path: "/marketplace", icon: LayoutDashboard, exact: true },
    { id: "vendors", label: "Stores", path: "/marketplace?tab=vendors", icon: ShoppingBag },
    { id: "deals", label: "Deals", path: "/marketplace?tab=deals", icon: Zap },
    { id: "wishlist", label: "Wishlist", path: "/marketplace/wishlist", icon: Heart },
    { id: "cart", label: "Cart", path: "/marketplace?tab=cart", icon: ShoppingCart, badge: totalItems > 0 ? totalItems : undefined },
    { id: "orders", label: "Orders", path: "/marketplace/orders", icon: Package },
  ];
  if (hasPermission(CREATE_LISTING)) {
    allTabs.push({ id: "sell", label: "Sell", path: "/marketplace/sell", icon: PlusCircle });
  }
  allTabs.push(
    { id: "food", label: "Homemade Food", path: "/marketplace?tab=food", icon: Utensils, more: true },
    { id: "requests", label: "Buyer Requests", path: "/marketplace?tab=requests", icon: HelpCircle, more: true },
    { id: "group-buying", label: "Group Buying", path: "/marketplace?tab=group-buying", icon: Users, more: true },
    { id: "festivals", label: "Festival Specials", path: "/marketplace?tab=festivals", icon: Sparkles, more: true },
    { id: "services", label: "Services", path: "/marketplace?tab=services", icon: Wrench, more: true },
    { id: "rentals", label: "Rentals", path: "/marketplace?tab=rentals", icon: Home, more: true },
    { id: "donate", label: "Donations & Sharing", path: "/marketplace/donations", icon: Gift, more: true },
    { id: "lostfound", label: "Lost & Found", path: "/marketplace/lost-found", icon: SearchIcon, more: true },
    { id: "disputes", label: "Disputes & Support", path: "/marketplace?tab=disputes", icon: Scale, more: true },
  );
  if (hasPermission(CREATE_LISTING)) {
    allTabs.push({ id: "my-listings", label: "My Listings", path: "/marketplace/my-listings", icon: User, more: true });
  }
  if (isAnyAdmin || hasPermission(VIEW_ADMIN)) {
    allTabs.push({ id: "admin-hub", label: "Admin Hub", path: "/marketplace?tab=admin-hub", icon: BarChart3, more: true });
    allTabs.push({ id: "moderation", label: "Moderation Queue", path: "/marketplace?tab=moderation", icon: ShieldAlert, more: true });
  }

  const isTabActive = (tab: Tab) => {
    if (tab.path.includes("?tab=")) {
      return location.pathname === "/marketplace" && currentTabParam === tab.id;
    }
    if (tab.exact) {
      // The product grid is the "dashboard" tab (and the legacy "products" one), with or without a search.
      return location.pathname === "/marketplace" && (currentTabParam === "dashboard" || currentTabParam === "products");
    }
    return location.pathname.startsWith(tab.path);
  };

  const primaryTabs = allTabs.filter((t) => !t.more);
  const moreTabs = allTabs.filter((t) => t.more);
  const moreActive = moreTabs.some(isTabActive) || location.pathname.startsWith("/marketplace/store");

  const submitSearch = () => {
    const q = globalSearch.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : "/marketplace");
  };

  return (
    <div className={cn("min-h-screen font-sans bg-[#F8F7FC] text-[#1A1A2E] transition-colors duration-200", isDark && "dark bg-[#16162A] text-[#F0EFF5]")}>
      
      {/* ── Marketplace Topbar ── */}
      <div className="sticky top-0 z-40 bg-white/90 dark:bg-[#1E1E36]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 shadow-sm">
        {/* Brand Logo */}
        <div className="flex items-center gap-2 cursor-pointer flex-shrink-0" onClick={() => navigate("/marketplace")}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-700 flex items-center justify-center text-white font-black text-lg shadow-md shadow-indigo-500/20">
            M
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="text-base font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              Mana<span className="text-indigo-600 dark:text-indigo-400">Market</span>
            </span>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Community Hub</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-md relative">
          <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search products and stores…"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); }}
            className="w-full pl-10 pr-4 py-2 text-xs font-medium bg-slate-100/80 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-full focus:outline-none focus:border-indigo-600 dark:focus:border-indigo-400 transition-all text-slate-900 dark:text-white placeholder-slate-400"
          />
        </div>

        {/* Quick Cart / Topbar Action */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/marketplace?tab=cart")}
            className="relative p-2.5 rounded-xl bg-slate-100/80 dark:bg-[#262644] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            title="Shopping Cart"
          >
            <ShoppingCart className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-md animate-pulse">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Single Main Navigation Menu Bar (HTML Mockup) ── */}
      <div className="bg-white dark:bg-[#1E1E36] border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 shadow-xs">
        <div className="flex items-center gap-1 -mb-px">
          {/* The tabs scroll sideways on a narrow screen; the More menu sits outside so it is not clipped. */}
          <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
          {primaryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isTabActive(tab);
            return (
              <button
                key={tab.id}
                onClick={() => { setMoreOpen(false); navigate(tab.path); }}
                className={cn(
                  "flex items-center gap-2 px-4 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition-all cursor-pointer relative",
                  active
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700"
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {typeof tab.badge === "number" && tab.badge > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
          </div>

          <div className="relative">
            <button
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={cn(
                "flex items-center gap-1.5 px-4 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition-all cursor-pointer",
                moreActive
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              More <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", moreOpen && "rotate-180")} />
            </button>
            {moreOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                <div role="menu" className="absolute right-0 top-full mt-1 z-50 w-56 bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-1.5">
                  {moreTabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        role="menuitem"
                        onClick={() => { setMoreOpen(false); navigate(tab.path); }}
                        className={cn(
                          "w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold rounded-xl text-left cursor-pointer",
                          isTabActive(tab)
                            ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400"
                            : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#262644]"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Page Content Outlet ── */}
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <Outlet />
      </div>
    </div>
  );
}
