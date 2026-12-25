import { type Screen } from "./route-manifest";

const BATCH = 12;

export interface Batch {
  title: string;
  screens: Screen[];
}

/**
 * Groups screens so that each test signs in once and then walks through several of them. Loading the
 * whole app again for every address would take hours. Areas with one or two screens share a test.
 */
export function batches(screens: Screen[]): Batch[] {
  const areas = new Map<string, Screen[]>();
  for (const screen of screens) areas.set(screen.area, [...(areas.get(screen.area) ?? []), screen]);
  const large = [...areas].filter(([, all]) => all.length > 2);
  const small = [...areas].filter(([, all]) => all.length <= 2).flatMap(([, all]) => all);

  return [...large, ["(small areas)", small] as const].flatMap(([area, all]) => {
    const parts = Math.ceil(all.length / BATCH);
    return Array.from({ length: parts }, (_, part) => ({
      title: parts > 1 ? `/${area} part ${part + 1} of ${parts}` : `/${area}`,
      screens: all.slice(part * BATCH, (part + 1) * BATCH),
    }));
  });
}

/** A walk through many screens needs longer than a single test. */
export const timeFor = (batch: Batch) => 60_000 + batch.screens.length * 15_000;
