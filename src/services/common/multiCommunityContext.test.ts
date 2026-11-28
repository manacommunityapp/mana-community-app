import { describe, it, expect, vi, beforeEach } from 'vitest';

const storageMap = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => storageMap.get(k) ?? null,
  setItem: (k: string, v: string) => storageMap.set(k, String(v)),
  removeItem: (k: string) => storageMap.delete(k),
  clear: () => storageMap.clear(),
  key: (i: number) => Array.from(storageMap.keys())[i] ?? null,
  get length() {
    return storageMap.size;
  },
});
vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=csrf-123' });

import { apiClient, storeUser, setToken, getStoredUser, removeToken } from './apiClient';

describe('Multi-Community Context Switching (Web apiClient)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    removeToken();
  });

  it('switches user community across Owner (A), Tenant (B), and Vendor (C) and sends updated X-Community-ID', async () => {
    setToken('jwt-community-a');
    storeUser({
      userId: '42',
      email: 'karthik@example.com',
      communityId: 101,
      role: 'OWNER',
      roles: ['OWNER', 'RESIDENT'],
    });

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            userId: 42,
            activeCommunityId: 101,
            communities: [
              { communityId: 101, communityName: 'Palm Meadows (A)', roles: ['OWNER', 'RESIDENT'], isDefault: true },
              { communityId: 202, communityName: 'Cyber Heights (B)', roles: ['TENANT', 'RESIDENT'], isDefault: false },
              { communityId: 303, communityName: 'Lakeview (C)', roles: ['VENDOR', 'SERVICE_PROVIDER'], isDefault: false },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            userId: '42',
            message: 'Switched active community context',
            token: 'jwt-community-c-vendor',
            refreshToken: 'refresh-c',
            communityId: 303,
            role: 'VENDOR,SERVICE_PROVIDER',
            roles: ['VENDOR', 'SERVICE_PROVIDER'],
            enabledModules: ['SERVICE_PLATFORM'],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ orders: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    const list = await apiClient.getMyCommunities();
    expect(list.communities).toHaveLength(3);

    const switched = await apiClient.switchCommunity(303);
    expect(switched.communityId).toBe(303);
    expect(switched.roles).toEqual(['VENDOR', 'SERVICE_PROVIDER']);

    const updatedUser = getStoredUser();
    expect(updatedUser?.communityId).toBe(303);
    expect(updatedUser?.roles).toEqual(['VENDOR', 'SERVICE_PROVIDER']);

    // Next request uses new X-Community-ID: 303 and switched Bearer token
    await apiClient.get('/api/service-platform/orders');
    const thirdCallInit = fetchSpy.mock.calls[2][1] as RequestInit;
    const headers = thirdCallInit.headers as Record<string, string>;
    expect(headers['X-Community-ID']).toBe('303');
    expect(headers['Authorization']).toBe('Bearer jwt-community-c-vendor');
  });
});
