import assert from 'node:assert/strict';

const portals = ['resident', 'community-admin', 'vendor', 'sports', 'healthcare', 'service-provider', 'operations', 'super-admin'];
const results = await Promise.all(portals.map(async (portal, index) => {
  const origin = `http://127.0.0.1:${5173 + index}`;
  try {
    for (const path of ['/', '/local-deep-link-check']) {
      const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(15_000) });
      assert.equal(response.status, 200, `${path} must serve the application`);
      assert.match(await response.text(), /id=['"]root['"]/, `${path} must contain the React shell`);
    }
    const entry = await fetch(`${origin}/src/main.tsx`, { signal: AbortSignal.timeout(15_000) });
    assert.equal(entry.status, 200, 'Vite must transform the application entry');
    assert.match(await entry.text(), /createRoot/);
    const anonymous = await fetch(`${origin}/api/users/me`, { signal: AbortSignal.timeout(30_000) });
    assert.equal(anonymous.status, 401, 'The backend proxy must reject an anonymous session');
    return { portal, passed: true };
  } catch (error) { return { portal, passed: false, error: error.message }; }
}));
for (const result of results) console.log(`${result.passed ? 'PASS' : 'FAIL'} ${result.portal}${result.error ? `: ${result.error}` : ''}`);
console.log(`${results.filter((result) => result.passed).length}/8 local portal startup checks passed.`);
process.exitCode = results.some((result) => !result.passed) ? 1 : 0;
