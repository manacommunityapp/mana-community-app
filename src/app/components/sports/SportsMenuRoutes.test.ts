import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('the sports menu', () => {
  it('only links to addresses that have a screen', () => {
    const links = [...read('./SportsLayout.tsx').matchAll(/to: "\/sports\/([a-z-]+)"/g)].map((m) => m[1]);
    const routes = new Set([...read('../../routing/sportsRoutes.tsx').matchAll(/path: "([a-z-]+)"/g)].map((m) => m[1]));

    expect(links.length).toBeGreaterThan(5);
    expect(links.filter((link) => !routes.has(link))).toEqual([]);
  });
});
