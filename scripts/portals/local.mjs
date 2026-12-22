import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { resolve, dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const portalRepositories = [
  ['resident', 'mana-resident-app'],
  ['community-admin', 'mana-community-admin'],
  ['vendor', 'mana-vendor-portal'],
  ['sports', 'mana-sports-portal'],
  ['healthcare', 'mana-healthcare-portal'],
  ['service-provider', 'mana-service-provider-portal'],
  ['operations', 'mana-operations-app'],
  ['super-admin', 'mana-super-admin'],
];

export function getPortals(basePort = 5173) {
  if (!Number.isInteger(basePort) || basePort < 1 || basePort + portalRepositories.length - 1 > 65535) {
    throw new Error('Portal base port must leave room for eight valid TCP ports.');
  }
  return portalRepositories.map(([portal, repo], index) => [portal, repo, basePort + index]);
}

export const portals = getPortals();

async function portAvailable(port) {
  await new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => server.close(resolvePort));
  });
}

export async function startPortals(root, backend = 'http://127.0.0.1:8082', basePort = 5173) {
  const origin = new URL(backend);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) {
    throw new Error('Backend must be an HTTP origin without credentials.');
  }
  const commands = [];
  // Resolve every dependency and port before starting any processes.
  for (const [portal, repo, port] of getPortals(basePort)) {
    const cwd = resolve(root, repo);
    const require = createRequire(join(cwd, 'package.json'));
    const cli = join(dirname(require.resolve('vite/package.json')), 'bin', 'vite.js');
    await portAvailable(port);
    commands.push({ portal, cwd, port, cli });
  }
  const children = [];
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    for (const child of children) if (child.exitCode === null) child.kill();
  };
  for (const { portal, cwd, port, cli } of commands) {
    const child = spawn(process.execPath, [cli, '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
      cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, VITE_API_BASE_URL: '/api', VITE_PROXY_TARGET: origin.origin },
    });
    children.push(child);
    child.stdout.on('data', (data) => process.stdout.write(`[${portal}] ${data}`));
    child.stderr.on('data', (data) => process.stderr.write(`[${portal}] ${data}`));
    child.once('error', (error) => { console.error(error.message); process.exitCode = 1; stop(); });
    child.once('exit', (code) => {
      if (!stopping) { console.error(`${portal} exited unexpectedly (${code}).`); process.exitCode = 1; stop(); }
    });
    console.log(`${portal} http://127.0.0.1:${port}`);
  }
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  return { stop, children };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    root: { type: 'string' }, backend: { type: 'string' }, 'port-base': { type: 'string' },
  } });
  if (!values.root) throw new Error('Pass --root with the folder containing the eight portal repositories.');
  const basePort = Number(values['port-base'] ?? process.env.MANA_PORT_BASE ?? 5173);
  await startPortals(values.root, values.backend, basePort);
}
