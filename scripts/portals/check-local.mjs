import assert from 'node:assert/strict';
import { getPortals } from './local.mjs';

let failures = 0;
const portBase = Number(process.env.MANA_PORT_BASE ?? 5173);
for (const [portal, , port] of getPortals(portBase)) {
  const origin = `http://127.0.0.1:${port}`;
  try {
    for (const path of ['/', '/local-check/deep-link']) {
      const response = await fetch(origin + path, { signal: AbortSignal.timeout(10_000) });
      assert.equal(response.status, 200, `${path} must serve the portal shell`);
      assert.equal(response.headers.get('x-mana-portal'), portal);
      assert.match(await response.text(), /<div\s+id=['"]root['"]\s*>\s*<\/div>/, 'Portal must contain its React mount point');
    }
    const entry = await fetch(`${origin}/src/main.tsx`, { signal: AbortSignal.timeout(20_000) });
    assert.equal(entry.status, 200, 'Vite must transform the portal entry point');
    assert.match(await entry.text(), /createRoot/);
    const session = await fetch(`${origin}/api/users/me`, {
      redirect: 'manual', signal: AbortSignal.timeout(20_000),
      headers: { Accept: 'application/json', 'X-Platform': 'WEB', 'X-Mana-Portal': portal, Origin: origin },
    });
    assert.equal(session.status, 401, 'An anonymous request through the local API proxy must receive 401');
    console.log(`PASS ${portal} shell, deep link, entry transform and anonymous API boundary`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${portal} ${origin} ${error.message}`);
  }
}
process.exitCode = failures ? 1 : 0;
