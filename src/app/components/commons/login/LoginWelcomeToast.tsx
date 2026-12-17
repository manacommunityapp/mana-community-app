import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { shouldShowLoginWelcome, subscribeLoginWelcome } from "./loginHelpers";

interface LoginWelcomeToastProps {
  initialVisible?: boolean;
  durationMs?: number;
}

export function LoginWelcomeToast({
  initialVisible = false,
  durationMs = 2800,
}: LoginWelcomeToastProps) {
  const [visible, setVisible] = useState(initialVisible);

  useEffect(() => {
    return subscribeLoginWelcome(() => {
      if (typeof window !== "undefined" && !shouldShowLoginWelcome(window.innerWidth)) {
        return;
      }
      setVisible(true);
    });
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), durationMs);
    return () => window.clearTimeout(timer);
  }, [visible, durationMs]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[120] hidden md:flex items-center justify-center pointer-events-none px-4"
    >
      <div className="pointer-events-auto flex items-center gap-3.5 rounded-2xl border border-emerald-200/90 dark:border-emerald-800/60 bg-white/95 dark:bg-card/95 px-5 py-4 shadow-[0_20px_40px_-8px_rgba(15,23,42,0.18)] backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/50">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="text-left pr-2">
          <p className="text-sm font-extrabold text-slate-900 dark:text-foreground leading-tight">
            Welcome back!
          </p>
          <p className="text-xs font-medium text-slate-500 dark:text-muted-foreground mt-0.5">
            Signed in to Mana Community Hub
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss welcome message"
          className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-muted transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
