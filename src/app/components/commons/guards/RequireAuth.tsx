import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "../../../../contexts/AuthContext";

/** Signed-in users only. What they may then see is still decided by PermissionGuard. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  if (user) return <>{children}</>;
  // Sign-in brings them back, so a scanned asset link still works.
  const from = `${pathname}${search}`;
  return <Navigate to={from === "/" ? "/login" : `/login?redirect=${encodeURIComponent(from)}`} replace />;
}
