import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export interface ProfileSummaryProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  secondary?: ReactNode;
  avatarUrl?: string | null;
  status?: ReactNode;
}

function initialsOf(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => Array.from(word)[0]?.toUpperCase()).join("") || "?";
}

/** Compact identity summary for a portal workspace or account card. */
export function ProfileSummary({ name, secondary, avatarUrl, status, className, ...props }: ProfileSummaryProps) {
  return (
    <div {...props} className={cn("flex min-w-0 items-center gap-3", className)}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--mana-accent-soft)] text-sm font-semibold text-[var(--primary)]">
          {initialsOf(name)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[var(--foreground)]">{name}</p>
        {secondary && <div className="truncate text-xs text-[var(--muted-foreground)]">{secondary}</div>}
      </div>
      {status && <div className="shrink-0">{status}</div>}
    </div>
  );
}
