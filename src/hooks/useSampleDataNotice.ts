import { useEffect, useSyncExternalStore } from "react";

/**
 * Screens report here while what they show is built-in sample records (before the server has
 * answered, or because it did not), so people can tell them from real ones.
 */
let showing = 0;
const listeners = new Set<() => void>();

const change = (by: number) => {
  showing += by;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** True while `value` is the sample itself, or a list still holding some of its records. */
export function isSample(value: unknown, sample: unknown): boolean {
  if (Array.isArray(sample)) {
    return Array.isArray(value) && value.some((item) => sample.includes(item));
  }
  return value === sample;
}

export function useSampleDataNotice(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    change(1);
    return () => change(-1);
  }, [active]);
}

export function useShowingSampleData(): boolean {
  return useSyncExternalStore(subscribe, () => showing > 0, () => false);
}
