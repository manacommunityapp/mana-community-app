import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { problemMessage } from "./maintenanceFigures";

interface LoadProblemProps {
  error: unknown;
  onRetry: () => void;
  /** True while earlier figures are still on screen, so people know those may be out of date. */
  showingOlder?: boolean;
}

/** Says that records did not load, so a failure is never mistaken for an empty list. */
export function LoadProblem({ error, onRetry, showingOlder = false }: LoadProblemProps) {
  return (
    <div role="alert" className="p-4 rounded-xl border bg-rose-50 border-rose-200 text-rose-900 flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
        <div>
          <p className="font-bold text-sm">
            {showingOlder ? "The latest records could not be loaded" : "These records could not be loaded"}
          </p>
          <p className="text-xs opacity-90 mt-0.5">
            {problemMessage(error)}
            {showingOlder && " What you see below may be out of date."}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shrink-0 transition shadow-sm"
      >
        <RefreshCw className="w-3.5 h-3.5" /> Try again
      </button>
    </div>
  );
}

/** Shown when the server answered and there is nothing recorded yet. */
export function NothingRecorded({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="p-6 text-center bg-slate-50 border border-slate-200 rounded-xl">
      <p className="font-semibold text-sm text-slate-700">{title}</p>
      {children && <p className="text-xs text-slate-500 mt-1">{children}</p>}
    </div>
  );
}
