import type { ComponentType } from "react";
import { useNavigate } from "react-router";
import { ChevronDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu";

export interface ModuleSubNavItem {
  id: string;
  label: string;
  to: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string | number;
  group?: string;
}

interface ModuleSubNavProps {
  items: ModuleSubNavItem[];
  isActive: (item: ModuleSubNavItem) => boolean;
  /** Maximum number of tabs kept inline before overflowing into the grouped More dropdown. */
  maxInline?: number;
  /** Aria label for the nav landmark. */
  ariaLabel?: string;
}

export function ModuleSubNav({
  items,
  isActive,
  maxInline = 7,
  ariaLabel = "Module sections",
}: ModuleSubNavProps) {
  const navigate = useNavigate();

  const primaryItems = items.slice(0, maxInline);
  const overflowItems = items.slice(maxInline);

  // If the active item is inside overflow, promote it next to the More button or display its name on the More trigger
  const activeOverflowItem = overflowItems.find((item) => isActive(item));

  // Group overflow items preserving insertion order
  const overflowGroups: Array<{ group: string; items: ModuleSubNavItem[] }> = [];
  const groupMap = new Map<string, ModuleSubNavItem[]>();
  for (const item of overflowItems) {
    const groupName = item.group || "More";
    let list = groupMap.get(groupName);
    if (!list) {
      list = [];
      groupMap.set(groupName, list);
      overflowGroups.push({ group: groupName, items: list });
    }
    list.push(item);
  }

  return (
    <nav aria-label={ariaLabel} className="flex items-center gap-1 overflow-x-auto hide-scrollbar -mb-px">
      {primaryItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => navigate(item.to)}
            className={`flex items-center gap-2 px-3.5 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition-all cursor-pointer shrink-0 ${
              active
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== "" && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-bold leading-none">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}

      {overflowItems.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`flex items-center gap-1.5 px-3.5 py-3.5 text-xs font-bold whitespace-nowrap border-b-2 transition-all cursor-pointer shrink-0 ${
                activeOverflowItem
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              {activeOverflowItem ? (
                <>
                  <activeOverflowItem.icon className="w-4 h-4 shrink-0" />
                  <span>{activeOverflowItem.label}</span>
                </>
              ) : (
                <span>More ({overflowItems.length})</span>
              )}
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64 max-h-[70vh] overflow-y-auto rounded-xl p-1.5 shadow-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
            {overflowGroups.map((grp, gIdx) => (
              <DropdownMenuGroup key={grp.group}>
                {gIdx > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {grp.group}
                </DropdownMenuLabel>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item);
                  return (
                    <DropdownMenuItem
                      key={item.id}
                      onSelect={() => navigate(item.to)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        active
                          ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                          : "text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0">
                        {item.badge !== undefined && item.badge !== "" && (
                          <span className="px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-bold leading-none">
                            {item.badge}
                          </span>
                        )}
                        {active && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuGroup>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </nav>
  );
}
