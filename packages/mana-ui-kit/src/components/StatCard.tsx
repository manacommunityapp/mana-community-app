import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  helper?: ReactNode;
  icon?: ReactNode;
  trend?: {
    direction: "up" | "down" | "flat";
    label: ReactNode;
  };
  className?: string;
}

const TREND_CLASSES: Record<"up" | "down" | "flat", string> = {
  up: "text-emerald-600 dark:text-emerald-400",
  down: "text-red-600 dark:text-red-400",
  flat: "text-[var(--muted-foreground)]",
};

export function StatCard({ label, value, helper, icon, trend, className }: StatCardProps) {
  return (
    <div className={cn("rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">{label}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-[var(--foreground)]">{value}</p>
        </div>
        {icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--mana-accent-soft)] text-[var(--primary)]">
            {icon}
          </div>
        ) : null}
      </div>
      {trend || helper ? (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend ? <span className={cn("font-semibold", TREND_CLASSES[trend.direction])}>{trend.label}</span> : null}
          {helper ? <span className="text-[var(--muted-foreground)]">{helper}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
