/**
 * TenantContext — JWT-authoritative community context.
 *
 * communityId is sourced exclusively from the authenticated user object,
 * which is populated from the JWT claims on login. It is never read from
 * arbitrary localStorage keys.
 *
 * Security invariant: community selection is a user convenience, not a
 * permission grant. The JWT (validated server-side) is the authority.
 */
import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';

export interface TenantContextValue {
  /** JWT-derived community ID. Null until authentication resolves. */
  communityId: number | null;
  /** Display name for the active community. */
  communityName: string | null;
  /** Server-resolved canonical tower ID for the active unit (nullable for non-resident roles). */
  towerId: number | null;
  /** Display name/block of the active tower. */
  towerName: string | null;
  /** Server-resolved flat ID for the active unit (nullable for non-resident roles). */
  flatId: number | null;
  /** Display flat number for the active unit. */
  flatNumber: string | null;
  /** Authenticated user ID. */
  userId: string | null;
  /** True once authentication has resolved and communityId is known. */
  isResolved: boolean;
}

const TenantContext = createContext<TenantContextValue | undefined>(undefined);

export function TenantProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();

  const value = useMemo<TenantContextValue>(() => ({
    communityId: user?.communityId ?? null,
    communityName: user?.communityName ?? null,
    towerId: user?.towerId ?? null,
    towerName: user?.tower ?? user?.block ?? null,
    flatId: user?.flatId ?? null,
    flatNumber: user?.flatNumber ?? user?.flatNo ?? null,
    userId: user?.userId ?? null,
    isResolved: isAuthenticated,
  }), [
    user?.communityId,
    user?.communityName,
    user?.towerId,
    user?.tower,
    user?.block,
    user?.flatId,
    user?.flatNumber,
    user?.flatNo,
    user?.userId,
    isAuthenticated,
  ]);

  return (
    <TenantContext.Provider value={value}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenantContext(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenantContext must be used within TenantProvider');
  return ctx;
}
