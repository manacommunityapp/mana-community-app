import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "../../app/components/ui/button";

export const fieldClass =
  "w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const loadRef = useRef(load);
  const alive = useRef(true);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      const next = await loadRef.current();
      if (alive.current) setData(next);
    } catch {
      if (alive.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void reload();
    return () => { alive.current = false; };
  }, [reload]);

  return { data, failed, reload };
}

interface LoadedListProps<T> {
  state: { data: T[] | null; failed: boolean; reload: () => void };
  /** Used in "Could not load ..." */
  what: string;
  empty: string;
  children: (items: T[]) => ReactNode;
}

/** Keeps "could not load" and "there are none" apart, so a failure never reads as an empty list. */
export function LoadedList<T>({ state, what, empty, children }: LoadedListProps<T>) {
  if (state.failed) {
    const notice = (
      <div role="alert" className="rounded-lg border border-border p-4 text-sm flex items-center justify-between gap-3">
        <span>Could not load {what}. Please try again.</span>
        <Button size="sm" variant="outline" onClick={state.reload}>Try again</Button>
      </div>
    );
    return state.data?.length ? <div className="space-y-3">{notice}{children(state.data)}</div> : notice;
  }
  if (!state.data) {
    return (
      <div className="py-6 flex justify-center" role="status" aria-label={`Loading ${what}`}>
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (state.data.length === 0) return <p className="py-4 text-sm text-muted-foreground">{empty}</p>;
  return <>{children(state.data)}</>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-3" aria-label={title}>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Runs one request at a time and keeps its error or success message. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = async (work: () => Promise<string>, fallback: string) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      setDone(await work());
      return true;
    } catch (e) {
      setError(errorText(e, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, error, done, run };
}

export function Outcome({ error, done }: { error: string | null; done: string | null }) {
  if (error) return <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>;
  if (done) return <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{done}</p>;
  return null;
}
