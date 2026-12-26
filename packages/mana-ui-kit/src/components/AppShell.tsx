import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";

export interface AppShellNavItem {
  id: string;
  label: ReactNode;
  href?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

export interface AppShellNavGroup {
  id: string;
  title?: ReactNode;
  items: readonly AppShellNavItem[];
}

export interface AppShellProps {
  brand: ReactNode;
  portalName?: ReactNode;
  navGroups: readonly AppShellNavGroup[];
  activeItemId?: string;
  onNavigate?: (item: AppShellNavItem) => void;
  headerActions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Responsive portal shell: sidebar navigation + top bar + content area.
 * Router-agnostic: provides real anchors by default; pass `onNavigate` to
 * integrate with react-router (call `navigate(item.href)` and preventDefault).
 */
export function AppShell({
  brand,
  portalName,
  navGroups,
  activeItemId,
  onNavigate,
  headerActions,
  footer,
  children,
  className,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNav = () => (
    <nav aria-label={typeof portalName === "string" ? `${portalName} navigation` : "Portal navigation"} className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {navGroups.map((group) => (
        <div key={group.id} className="space-y-1">
          {group.title ? (
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              {group.title}
            </div>
          ) : null}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = item.id === activeItemId;
              const classes = cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-[var(--mana-accent-soft)] text-[var(--primary)]"
                  : "text-[var(--foreground)] hover:bg-[var(--muted)]",
                item.disabled && "pointer-events-none text-[var(--muted-foreground)]",
              );
              return (
                <li key={item.id}>
                  {item.href ? (
                    <a
                      href={item.href}
                      aria-disabled={item.disabled ? "true" : undefined}
                      aria-current={active ? "page" : undefined}
                      className={classes}
                      onClick={(event) => {
                        if (onNavigate) {
                          event.preventDefault();
                          onNavigate(item);
                          setMobileOpen(false);
                        }
                      }}
                    >
                      {item.icon ? <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">{item.icon}</span> : null}
                      <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                      {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                    </a>
                  ) : (
                    <button type="button" disabled={item.disabled} className={classes} onClick={() => onNavigate?.(item)}>
                      {item.icon ? <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">{item.icon}</span> : null}
                      <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                      {item.badge ? <span className="shrink-0">{item.badge}</span> : null}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className={cn("flex min-h-screen bg-[var(--background)] text-[var(--foreground)]", className)}>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--card)] lg:flex">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="font-heading text-base font-bold leading-tight">{brand}</div>
            {portalName ? <div className="text-xs text-[var(--muted-foreground)]">{portalName}</div> : null}
          </div>
        </div>
        {renderNav()}
        {footer ? <div className="border-t border-[var(--border)] px-4 py-3 text-sm">{footer}</div> : null}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-[var(--card)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="font-heading text-base font-bold">{brand}</div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)]"
              >
                ✕
              </button>
            </div>
            {renderNav()}
            {footer ? <div className="border-t border-[var(--border)] px-4 py-3 text-sm">{footer}</div> : null}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--card)] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-[var(--foreground)] hover:bg-[var(--muted)] lg:hidden"
            >
              ☰
            </button>
            <span className="font-heading text-sm font-semibold text-[var(--muted-foreground)] lg:hidden">{portalName}</span>
          </div>
          <div className="flex items-center gap-2">{headerActions}</div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
