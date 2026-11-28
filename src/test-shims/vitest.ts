// Shim to ensure test files importing from 'vitest' receive the worker-initialized global test runner
export const describe = (globalThis as any).describe;
export const it = (globalThis as any).it;
export const test = (globalThis as any).test;
export const expect = (globalThis as any).expect;
export const beforeEach = (globalThis as any).beforeEach;
export const afterEach = (globalThis as any).afterEach;
export const beforeAll = (globalThis as any).beforeAll;
export const afterAll = (globalThis as any).afterAll;
export const vi = (globalThis as any).vi;
export const suite = (globalThis as any).suite;
export const assert = (globalThis as any).assert;

export default {
  describe,
  it,
  test,
  expect,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
  vi,
  suite,
  assert,
};
