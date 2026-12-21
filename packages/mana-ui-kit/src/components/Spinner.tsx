import { cn } from "../lib/cn";

export interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-8 w-8 border-[3px]",
} as const;

export function Spinner({ size = "md", label = "Loading", className }: SpinnerProps) {
  return (
    <div role="status" className={cn("inline-flex items-center gap-2 text-[var(--muted-foreground)]", className)}>
      <span
        aria-hidden="true"
        className={cn("animate-spin rounded-full border-current border-t-transparent text-[var(--primary)]", SIZE_CLASSES[size])}
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  );
}
