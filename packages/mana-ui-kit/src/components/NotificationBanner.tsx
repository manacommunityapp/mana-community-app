import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export type NotificationVariant = "info" | "success" | "warning" | "error";

const VARIANTS: Record<NotificationVariant, string> = {
  info: "border-cyan-200 bg-cyan-50 text-cyan-900 dark:border-cyan-900 dark:bg-cyan-950 dark:text-cyan-200",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200",
  error: "border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200",
};

export interface NotificationBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  title?: ReactNode;
  variant?: NotificationVariant;
  onDismiss?: () => void;
}

export function NotificationBanner({ title, variant = "info", onDismiss, children, className, ...props }: NotificationBannerProps) {
  return (
    <div
      {...props}
      role={variant === "error" ? "alert" : "status"}
      className={cn("flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm", VARIANTS[variant], className)}
    >
      <div className="min-w-0 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss notification"
          className="shrink-0 rounded px-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
          onClick={onDismiss}
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  );
}
