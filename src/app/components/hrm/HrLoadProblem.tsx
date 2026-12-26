import { AlertCircle, Lock } from "lucide-react";
import { Button } from "../ui/button";

interface Props {
  error: unknown;
  /** Who can open this, for the message shown when the server refuses. */
  allowed?: string;
  onRetry?: () => void;
}

export function isRefused(error: unknown): boolean {
  return (error as { status?: number } | null)?.status === 403;
}

/** Shown in place of HR records that did not load, so a refusal or a failure is not mistaken for an empty list. */
export function HrLoadProblem({ error, allowed = "managers and HR", onRetry }: Props) {
  const refused = isRefused(error);
  const Icon = refused ? Lock : AlertCircle;
  return (
    <div role="alert" className="flex flex-col items-center py-12 text-center">
      <Icon className="mb-3 h-10 w-10 text-muted-foreground" />
      <p className="font-medium text-foreground">{refused ? "You don't have access to this" : "This could not be loaded"}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {refused
          ? `Only ${allowed} of this organisation can see it. If you need it, ask your HR admin.`
          : (error as Error)?.message || "Check your connection and try again."}
      </p>
      {!refused && onRetry && <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
