import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { Users, X, ChevronRight, Search } from "lucide-react";
import { CommunityDirectory } from "../../community/CommunityDirectory";
import { feedService, type FeedSummaryCountsResponse } from "../../../../services/community/feedService";
import { useAuth } from "../../../../contexts/AuthContext";
import {
  getVisibleSearchItems,
  type MenuItemDef,
  type MenuVisibilityContext,
} from "../../../../config/navigation/menuRegistry";

export function MenuListIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="7.2" cy="8" r="1.2" strokeWidth="1.5" />
      <circle cx="7.2" cy="12" r="1.2" strokeWidth="1.5" />
      <circle cx="7.2" cy="16" r="1.2" strokeWidth="1.5" />
      <line x1="10.8" y1="8" x2="16.8" y2="8" strokeWidth="2" />
      <line x1="10.8" y1="12" x2="16.8" y2="12" strokeWidth="2" />
      <line x1="10.8" y1="16" x2="16.8" y2="16" strokeWidth="2" />
    </svg>
  );
}

export function MobileHeaderActions({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  const navigate = useNavigate();
  const { user, isSuperAdmin, isAdmin, isAnyAdmin, isVendor } = useAuth();
  const [activeModal, setActiveModal] = useState<"directory" | "search" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [directoryCount, setDirectoryCount] = useState<number | undefined>(undefined);

  useEffect(() => {
    feedService.getSidebarSummary()
      .then((res: FeedSummaryCountsResponse) => {
        if (res && typeof res.directoryCount === "number") {
          setDirectoryCount(res.directoryCount);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleOpenSearch = () => {
      setHighlightedIndex(0);
      setActiveModal("search");
    };

    const handleOpenDirectory = () => {
      setActiveModal("directory");
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setHighlightedIndex(0);
        setActiveModal((prev) => (prev === "search" ? null : "search"));
      }
    };

    window.addEventListener("mana:open-search", handleOpenSearch);
    window.addEventListener("mana:open-directory", handleOpenDirectory);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mana:open-search", handleOpenSearch);
      window.removeEventListener("mana:open-directory", handleOpenDirectory);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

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

  const availableSearchItems = useMemo(() => getVisibleSearchItems(menuCtx), [menuCtx]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableSearchItems;
    return availableSearchItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [availableSearchItems, searchQuery]);

  const handleSelectSearchItem = (item: MenuItemDef) => {
    setActiveModal(null);
    setSearchQuery("");
    if (item.actionId === "directory") {
      setActiveModal("directory");
      return;
    }
    navigate(item.to);
  };

  const handleSearchInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredItems[highlightedIndex];
      if (target) handleSelectSearchItem(target);
    }
  };

  return (
    <>
      {/* ── Icon-Only Buttons inside Header (Visible on Mobile & Desktop) ────────── */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Button 0: Search Button (Mobile View - placed right before Menu) */}
        <button
          type="button"
          onClick={() => setActiveModal("search")}
          title="Search Community"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50 active:scale-95 cursor-pointer lg:hidden sm:h-10 sm:w-10"
        >
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
        </button>

        {/* Menu Button (Mobile View - placed beside/after Search button) */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title="Open Navigation Menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 shadow-2xs transition-all hover:border-indigo-200 hover:bg-indigo-50 active:scale-95 cursor-pointer lg:hidden sm:h-10 sm:w-10"
          >
            <MenuListIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700" />
          </button>
        )}

        {/* Button 1: Community Directory (Icon with Count Badge) */}
        <button
          type="button"
          onClick={() => setActiveModal("directory")}
          title="Community Directory"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 shadow-2xs transition-all hover:bg-indigo-100 active:scale-95 cursor-pointer sm:h-10 sm:w-10"
        >
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-700" />
          {directoryCount !== undefined && directoryCount > 0 && (
            <span className="absolute -top-1 -right-1 px-1.5 min-w-4 h-4 bg-indigo-600 text-white text-[9px] font-bold rounded-full hidden sm:flex items-center justify-center shadow-xs">
              {directoryCount > 99 ? "99+" : directoryCount}
            </span>
          )}
        </button>
      </div>

      {/* ── Modal Backdrop ──────────────────────────────────────────────────── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setActiveModal(null)}
        />
      )}

      {/* ── Modal 0: Search Modal (Mobile & Desktop) ─────────────────────────── */}
      {activeModal === "search" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global command search"
          className="fixed inset-x-2.5 top-6 bottom-3 sm:inset-x-3 sm:top-10 sm:bottom-6 z-50 flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 lg:inset-auto lg:top-14 lg:left-1/2 lg:-translate-x-1/2 lg:w-[560px] lg:max-h-[80vh]"
        >
          {/* Search Header */}
          <div className="p-3 bg-white border-b border-slate-200 flex items-center gap-2.5">
            <div className="flex-1 flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
              <Search className="w-4 h-4 text-indigo-600 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                onKeyDown={handleSearchInputKeyDown}
                placeholder="Search features, modules, pages..."
                className="w-full bg-transparent border-none outline-none text-xs font-medium text-slate-800 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setHighlightedIndex(0);
                  }}
                  className="p-0.5 rounded-full hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Categories / Search Results */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-1 bg-slate-50">
            {filteredItems.length === 0 ? (
              <div className="text-center py-10 px-4">
                <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <Search className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-bold text-slate-700">No results found</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Try searching for health, events, sports, marketplace, notices, or bookings.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-1.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <span>{searchQuery.trim() ? "Search Results" : "Quick Access & Features"}</span>
                  <span className="text-[9px] font-medium lowercase bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                    {filteredItems.length} destinations
                  </span>
                </div>
                <div className="space-y-1">
                  {filteredItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isHighlighted = idx === highlightedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelectSearchItem(item)}
                        className={`w-full p-2 rounded-xl border transition-all flex items-center gap-2.5 text-left group shadow-xs cursor-pointer active:scale-[0.99] ${
                          isHighlighted
                            ? "border-indigo-500 bg-indigo-50"
                            : "border-slate-200 bg-white hover:bg-slate-50 hover:border-indigo-200"
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-xl ${item.bg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                          <Icon className={`w-4 h-4 ${item.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-700 transition-colors truncate leading-tight">
                              {item.label}
                            </p>
                            <span className="text-[9px] font-semibold px-1.5 py-0.2 bg-slate-100 text-slate-500 rounded-full leading-none shrink-0">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5 leading-tight">
                            {item.desc}
                          </p>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Modal 2: Community Directory Modal ────────────────────────────── */}
      {activeModal === "directory" && (
        <div className="fixed inset-x-2.5 top-6 bottom-3 sm:inset-x-4 sm:top-10 sm:bottom-3 z-50 flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 lg:inset-auto lg:top-16 lg:right-12 lg:w-[680px] lg:max-h-[85vh]">
          <div
            style={{ backgroundImage: "linear-gradient(90deg, #1B246E 0%, #222E87 55%, #273493 100%)" }}
            className="px-3.5 py-2.5 text-white flex items-center justify-between shrink-0 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-white/20 border border-white/25 flex items-center justify-center shadow-2xs shrink-0">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xs text-white leading-tight">Community Directory</h3>
                <p className="text-[9.5px] text-white/90 leading-snug">Management committee, leaders & emergency contacts</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              className="w-5.5 h-5.5 rounded-lg hover:bg-white/20 text-white/80 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 sm:p-2.5 bg-slate-50/60">
            <CommunityDirectory isModal={true} badgeCount={directoryCount} />
          </div>
        </div>
      )}
    </>
  );
}

export function MobileFloatingActions() {
  return <MobileHeaderActions />;
}
