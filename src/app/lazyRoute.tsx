import { type ComponentType, Suspense, lazy } from "react";

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-8 text-sm text-slate-500">
      Loading...
    </div>
  );
}

/**
 * Wraps a dynamically imported React component (default or named export) in
 * React.lazy + Suspense so React Router splits each route into an async chunk
 * while preserving the imported component's exact prop types.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyRoute<TMod extends { default: ComponentType<any> }>(
  loader: () => Promise<TMod>,
): TMod["default"];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyRoute<TMod extends Record<TKey, ComponentType<any>>, TKey extends keyof TMod & string>(
  loader: () => Promise<TMod>,
  exportName: TKey,
): TMod[TKey];
export function lazyRoute(
  loader: () => Promise<Record<string, unknown>>,
  exportName = "default",
) {
  const LazyComp = lazy(async () => {
    const mod = await loader();
    const resolved = (mod[exportName] ?? mod.default) as ComponentType<Record<string, unknown>> | undefined;
    if (!resolved) {
      throw new Error(`Lazy route module did not export "${exportName}"`);
    }
    return { default: resolved };
  });

  function LazyRouteComponent(props: Record<string, unknown>) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <LazyComp {...props} />
      </Suspense>
    );
  }

  return LazyRouteComponent;
}
