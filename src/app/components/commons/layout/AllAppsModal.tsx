import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { LayoutGrid, Search, Star, X, ChevronRight } from "lucide-react";
import {
  getAvailableWorkspaces,
  getVisibleMenuSections,
  type MenuItemDef,
  type MenuVisibilityContext,
  type MenuWorkspace,
} from "../../../../config/navigation/menuRegistry";

const WORKSPACE_LABELS: Record<MenuWorkspace, string> = {
  all: "All Apps",
  resident: "Resident",
  operations: "Ops & Admin",
  vendor: "Vendor",
};

interface AllAppsModalProps {
  open: boolean;
  onClose: () => void;
  menuCtx: MenuVisibilityContext;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  initialWorkspace?: MenuWorkspace;
}

export function AllAppsModal(props: AllAppsModalProps) {
  if (!props.open) return null;
  return <AllAppsModalContent {...props} />;
}

function AllAppsModalContent({
  onClose,
  menuCtx,
  pinnedIds,
  onTogglePin,
  initialWorkspace = "all",
}: AllAppsModalProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [workspace, setWorkspace] = useState<MenuWorkspace>(initialWorkspace);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const availableWorkspaces = useMemo(() => getAvailableWorkspaces(menuCtx), [menuCtx]);

  const sections = useMemo(
    () =>
      getVisibleMenuSections(menuCtx, {
        workspace,
        sidebarOnly: false,
        query,
      }),
    [menuCtx, workspace, query],
  );

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections],
  );

  const pinnedSet = new Set(pinnedIds);

  const handleOpenItem = (item: MenuItemDef) => {
    onClose();
    setQuery("");
    if (item.actionId === "directory") {
      window.dispatchEvent(new CustomEvent("mana:open-directory"));
      return;
    }
    navigate(item.to);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="All Apps and Services"
        className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div
          style={{ backgroundImage: "linear-gradient(90deg, #1B246E 0%, #222E87 55%, #273493 100%)" }}
          className="border-b border-slate-200 px-4 py-3.5 text-white sm:px-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/20">
                <LayoutGrid className="h-4.5 w-4.5 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="m-0 text-sm font-extrabold tracking-tight text-white sm:text-base">
                  All Community Apps &amp; Services
                </h2>
                <p className="m-0 text-[11px] text-indigo-100/80 truncate">
                  {totalCount} available destinations · Star items to pin them to your sidebar
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close app launcher"
              className="rounded-xl p-1.5 text-white/75 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Search & Workspace Filters */}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-200" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search apps, payments, health, sports, admin tools..."
                className="w-full rounded-xl border border-white/20 bg-white/10 py-2 pl-9 pr-8 text-xs font-medium text-white placeholder:text-indigo-200/75 outline-none focus:border-white/40 focus:bg-white/15"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-indigo-200 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {availableWorkspaces.length > 2 && (
              <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1 border border-white/15 overflow-x-auto hide-scrollbar">
                {availableWorkspaces.map((ws) => (
                  <button
                    key={ws}
                    type="button"
                    onClick={() => setWorkspace(ws)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                      workspace === ws
                        ? "bg-white text-indigo-950 shadow-xs"
                        : "text-indigo-100/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {WORKSPACE_LABELS[ws]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Categorized Grid */}
        <div className="flex-1 overflow-y-auto bg-slate-50/70 p-4 sm:p-5 space-y-5">
          {sections.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-2xs">
                <Search className="h-5 w-5 text-slate-400" />
              </div>
              <p className="text-xs font-bold text-slate-800">No matching apps found</p>
              <p className="mt-1 text-[11px] text-slate-500">
                Try another keyword or switch workspace view above.
              </p>
            </div>
          ) : (
            sections.map((section) => (
              <section key={section.id} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="m-0 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {section.title}
                  </h3>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {section.items.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isPinned = pinnedSet.has(item.id);
                    const canPin = item.showInSidebar !== false && item.actionId !== "directory";

                    return (
                      <div
                        key={item.id}
                        className="group relative flex items-stretch rounded-xl border border-slate-200/90 bg-white shadow-2xs transition-all hover:border-indigo-300 hover:shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenItem(item)}
                          className="flex flex-1 items-center gap-3 p-2.5 text-left min-w-0 cursor-pointer"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.bg} transition-transform group-hover:scale-105`}
                          >
                            <Icon className={`h-4.5 w-4.5 ${item.color}`} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-slate-900 group-hover:text-indigo-700">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-indigo-600 border border-indigo-200/80 leading-none">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="m-0 mt-0.5 truncate text-[10.5px] text-slate-500">
                              {item.desc}
                            </p>
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-indigo-500" />
                        </button>

                        {canPin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onTogglePin(item.id);
                            }}
                            title={isPinned ? "Unpin from sidebar" : "Pin to sidebar"}
                            aria-label={isPinned ? `Unpin ${item.label}` : `Pin ${item.label}`}
                            className={`flex items-center justify-center border-l border-slate-100 px-2.5 transition-colors cursor-pointer ${
                              isPinned
                                ? "text-amber-500 hover:bg-amber-50"
                                : "text-slate-300 hover:bg-slate-50 hover:text-amber-500"
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-amber-400" : ""}`} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
