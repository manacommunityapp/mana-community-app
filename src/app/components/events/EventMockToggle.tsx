import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { safeStorage, STORAGE_KEYS } from "../../../utils/storage";

interface MockToggleCtx {
  useMock: boolean;
  toggle: () => void;
  /** True only in development builds, where the mock-data toggle is exposed. */
  isMockAvailable: boolean;
}

const IS_DEV = Boolean(import.meta.env?.DEV);
const STORAGE_KEY = STORAGE_KEYS.EVENT_MOCK_MODE;

function readInitialMockFlag(): boolean {
  if (!IS_DEV) return false;
  try {
    return safeStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

const Ctx = createContext<MockToggleCtx>({ useMock: false, toggle: () => {}, isMockAvailable: false });

export function EventMockProvider({ children }: { children: ReactNode }) {
  const [useMock, setUseMock] = useState(readInitialMockFlag);

  const toggle = useCallback(() => {
    if (!IS_DEV) return;
    setUseMock(prev => {
      const next = !prev;
      try {
        safeStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Storage unavailable (private mode); keep in-memory toggle only.
      }
      return next;
    });
  }, []);

  return (
    <Ctx.Provider value={{ useMock: IS_DEV ? useMock : false, toggle, isMockAvailable: IS_DEV }}>
      {children}
    </Ctx.Provider>
  );
}

export function useEventMock() {
  return useContext(Ctx);
}

/**
 * Banner shown in development when sample data mode is active, so fake records are never
 * mistaken for live backend data.
 */
export function NoBackendBanner({ feature }: { feature: string }) {
  const { isSuperAdmin } = useAuth();
  const { useMock } = useEventMock();
  if (!useMock || !isSuperAdmin) return null;
  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800 mb-4">
      <AlertCircle className="w-4 h-4 flex-shrink-0" />
      <span><strong>{feature}</strong> is showing development sample data — not live backend records.</span>
    </div>
  );
}
