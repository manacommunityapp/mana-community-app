import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border)] bg-[var(--card)] px-6 py-12 text-center", className)}>
      {icon ? <div className="text-[var(--muted-foreground)]">{icon}</div> : null}
      <div className="space-y-1">
        <h3 className="font-heading text-base font-semibold text-[var(--foreground)]">{title}</h3>
        {description ? <p className="max-w-md text-sm text-[var(--muted-foreground)]">{description}</p> : null}
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
