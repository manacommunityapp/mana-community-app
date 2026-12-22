import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { root: { type: 'string' }, mutate: { type: 'boolean', default: false } } });
if (!values.root || !process.env.MANA_LOCAL_FIXTURE_PASSWORD) throw new Error('Pass --root with the frontend workspace and set MANA_LOCAL_FIXTURE_PASSWORD.');
const sdk = resolve(values.root, 'mana-api-sdk/src');
const { createApiClient } = await import(pathToFileURL(join(sdk, 'http.ts')).href);
const { encryptPasswordPayload } = await import(pathToFileURL(resolve(values.root, 'mana-auth-sdk/src/crypto.ts')).href);
const baseUrl = 'http://127.0.0.1:8092/api';
const results = [];
async function check(name, action) {
  try { await action(); results.push({ name, passed: true }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, passed: false }); console.error(`FAIL ${name}: ${error.message}`); }
}
async function signIn(portal, identifier) {
  const cookies = new Map();
  const client = createApiClient({ baseUrl, portal, timeoutMs: 30_000,
    getCsrfToken: () => cookies.has('XSRF-TOKEN') ? decodeURIComponent(cookies.get('XSRF-TOKEN')) : null,
    fetchImpl: async (input, options = {}) => {
      const headers = new Headers(options.headers);
      if (cookies.size) headers.set('Cookie', [...cookies].map(([key, value]) => `${key}=${value}`).join('; '));
      const response = await fetch(input, { ...options, headers });
      for (const cookie of response.headers.getSetCookie()) {
        const first = cookie.split(';', 1)[0]; const separator = first.indexOf('=');
        if (separator > 0) cookies.set(first.slice(0, separator), first.slice(separator + 1));
      }
      return response;
    },
  });
  const { publicKey } = await client.get('/auth/public-key');
  await client.post('/auth/login', { identifier, encryptedPassword: await encryptPasswordPayload(process.env.MANA_LOCAL_FIXTURE_PASSWORD, publicKey) });
  const profile = await client.get('/users/me');
  assert.match(profile.fullName, /^Portal Test /, 'Refuse to test against non-synthetic identities');
  return client;
}

// This fixture marker is required before any mutation. A real database cannot pass it accidentally.
const admin = await signIn('super-admin', 'admin@manacommunity.com');
const communities = await admin.get('/communities/platform');
assert(communities.some((community) => community.id === 1 && community.name === 'Portal Test Community A'));
assert(communities.some((community) => community.id === 2 && community.name === 'Portal Test Community B'));
await check('platform directory summary endpoints', async () => {
  const users = await admin.get('/users/platform-summary', { params: { page: 0, size: 5 } });
  assert.equal(users.content.length, 5); assert(users.totalElements >= 9);
  assert.equal((await admin.get('/v1/organizations/platform-summary')).length, 1);
});
const resident = await signIn('resident', 'resident@portal.test');
await check('resident event and marketplace reads', async () => { await resident.get('/events'); await resident.get('/marketplace/listings'); });
await check('resident denied platform user directory', async () => { await assert.rejects(resident.get('/users/platform-summary'), (error) => error.status === 403); });
await check('resident denied staff handovers', async () => { await assert.rejects(resident.get('/guard/handovers/today'), (error) => error.status === 403); });
await check('resident denied healthcare office credentials', async () => { await assert.rejects(resident.get('/healthcare/credentials'), (error) => error.status === 403); });
const communityAdmin = await signIn('community-admin', 'community-admin@portal.test');
await check('community admin member directory and finance', async () => { await communityAdmin.get('/users/community/1/summary'); await communityAdmin.get('/cfbos/dashboard/summary'); });
const vendor = await signIn('vendor', 'vendor@portal.test');
await check('vendor store, customer and settlement endpoints', async () => {
  assert.equal((await vendor.get('/marketplace/sellers/me')).businessName, 'Portal Test Store');
  await vendor.get('/vendor/commerce/customers'); await vendor.get('/marketplace/settlements/mine');
});
const sports = await signIn('sports', 'sports@portal.test');
await check('sports tournaments and community trainers', async () => { await sports.get('/tournaments/community'); await sports.get('/sports/trainers'); });
const healthcare = await signIn('healthcare', 'healthcare@portal.test');
await check('healthcare office diagnostics and credential reads', async () => { await healthcare.get('/healthcare/diagnostics-sla'); await healthcare.get('/healthcare/credentials'); });
const provider = await signIn('service-provider', 'provider@portal.test');
await check('provider request pagination includes second page', async () => {
  const first = await provider.get('/service-platform/providers/me/requests', { params: { page: 0, size: 50, communityId: 1 } });
  const second = await provider.get('/service-platform/providers/me/requests', { params: { page: 1, size: 50, communityId: 1 } });
  assert.equal(first.content.length, 50); assert(second.content.length >= 4); assert.equal(first.totalPages, 2);
});
await check('provider work-order pagination includes second page', async () => {
  const second = await provider.get('/service-platform/providers/me/work-orders', { params: { page: 1, size: 50, communityId: 1 } });
  assert.equal(second.content.length, 5); assert.equal(second.totalPages, 2);
});
const guard = await signIn('operations', 'guard@portal.test');
await check('operations tower arrivals and migrated parcel reads', async () => {
  await guard.get('/visitors/awaiting-tower');
  const parcels = await guard.get('/parcels/pending');
  assert(parcels.every((parcel) => parcel.communityId === 1));
  assert(parcels.every((parcel) => !('pickupOtp' in parcel) && !('collectionOtp' in parcel)));
});
const otherResident = await signIn('resident', 'other-resident@portal.test');
await check('second community resident sees only their parcel', async () => {
  const parcels = await otherResident.get('/parcels/my'); assert.equal(parcels.length, 1); assert.equal(parcels[0].id, 2); assert(parcels.every((parcel) => parcel.communityId === 2));
});
if (values.mutate) {
  await check('cross-community parcel pickup is denied', async () => { await assert.rejects(otherResident.post('/parcels/1/acknowledge', { otp: '654321' }), (error) => error.status === 403); });
  await check('provider accepts an assigned synthetic request', async () => {
    const result = await provider.patch('/service-platform/providers/me/requests/10001/accept'); assert.equal(result.status, 'IN_PROGRESS');
  });
  await check('guard handover requires every unresolved item', async () => {
    const created = await guard.post('/guard/handovers', { shiftType: 'NIGHT', notes: 'Portal isolated workflow check', items: [
      { category: 'OPEN_VISITOR', description: 'Synthetic visitor', priority: 'MEDIUM', resolvedBefore: false },
      { category: 'UNCOLLECTED_PARCEL', description: 'Synthetic parcel', priority: 'HIGH', resolvedBefore: false },
    ] });
    await assert.rejects(guard.post(`/guard/handovers/${created.id}/acknowledge`, { acknowledgedOpenItemIds: [] }), (error) => error.status === 400);
    const complete = await guard.post(`/guard/handovers/${created.id}/acknowledge`, { acknowledgedOpenItemIds: created.items.map((item) => item.id) });
    assert.equal(complete.status, 'ACKNOWLEDGED');
    for (const path of ['/guard/handovers/today', '/guard/handovers/history']) {
      const records = await guard.get(path);
      const saved = records.find((record) => record.id === created.id);
      assert(saved, `Created handover missing from ${path}`);
      assert.equal(saved.items.length, 2);
      assert.equal(saved.status, 'ACKNOWLEDGED');
    }
  });
}
console.log(`${results.filter((result) => result.passed).length}/${results.length} isolated workflow checks passed.`);
process.exitCode = results.some((result) => !result.passed) ? 1 : 0;
