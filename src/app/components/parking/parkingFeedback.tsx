import type { ReactNode } from "react";
import { ApiError } from "../../../services/common/apiClient";

/** The server's reason; it answers 501 for the features it cannot store yet. */
export const messageOf = (error: unknown, fallback: string) => {
  if (error instanceof ApiError && error.statusCode === 501) return "This feature is not available yet.";
  return error instanceof Error && error.message ? error.message : fallback;
};

/** Why a list could not be shown, or that it is empty. Shows nothing while there are records. */
export function ListNote({ problem, empty, children }: { problem?: string; empty: boolean; children: ReactNode }) {
  if (problem) {
    return (
      <div role="alert" className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
        {problem}
      </div>
    );
  }
  return empty ? <p className="p-4 text-sm text-slate-500">{children}</p> : null;
}

/** A refusal shown inside the open dialog, where the page behind it cannot be seen. */
export function DialogError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs sm:text-sm">{message}</p>
  );
}
