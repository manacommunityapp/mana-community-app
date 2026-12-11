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

import {
  apiClient,
  storeUser,
  setToken,
  getStoredUser,
  removeToken,
  installAxiosContextInterceptor,
} from './apiClient';

describe('Multi-Community Context Switching (Web apiClient)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    removeToken();
  });

  it('switches user community across Owner (A), Tenant (B), and Vendor (C) and sends updated context headers', async () => {
    setToken('jwt-community-a');
    storeUser({
      userId: '42',
      email: 'karthik@example.com',
      communityId: 101,
      towerId: 11,
      flatId: 1001,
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
            towerId: 33,
            flatId: 3003,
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

    // First call carried initial unit + community + user headers
    const firstHeaders = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    expect(firstHeaders['X-Community-ID']).toBe('101');
    expect(firstHeaders['X-Tower-Id']).toBe('11');
    expect(firstHeaders['X-Flat-Id']).toBe('1001');
    expect(firstHeaders['X-User-Id']).toBe('42');

    const switched = await apiClient.switchCommunity(303);
    expect(switched.communityId).toBe(303);
    expect(switched.towerId).toBe(33);
    expect(switched.flatId).toBe(3003);
    expect(switched.roles).toEqual(['VENDOR', 'SERVICE_PROVIDER']);

    const updatedUser = getStoredUser();
    expect(updatedUser?.communityId).toBe(303);
    expect(updatedUser?.towerId).toBe(33);
    expect(updatedUser?.flatId).toBe(3003);
    expect(updatedUser?.roles).toEqual(['VENDOR', 'SERVICE_PROVIDER']);

    // Next request uses new X-Community-ID, X-Tower-Id, X-Flat-Id, X-User-Id and relies on HttpOnly cookies (no Bearer in localStorage)
    await apiClient.get('/api/service-platform/orders');
    const thirdCallInit = fetchSpy.mock.calls[2][1] as RequestInit;
    const headers = thirdCallInit.headers as Record<string, string>;
    expect(thirdCallInit.credentials).toBe('include');
    expect(headers['X-Community-ID']).toBe('303');
    expect(headers['X-Tower-Id']).toBe('33');
    expect(headers['X-Flat-Id']).toBe('3003');
    expect(headers['X-User-Id']).toBe('42');
    expect(headers['Authorization']).toBeUndefined();
    expect(storageMap.has('mana_token')).toBe(false);
    expect(storageMap.has('mana_refresh_token')).toBe(false);
  });

  it('installAxiosContextInterceptor propagates communityId, towerId, flatId, userId, CSRF, and withCredentials on axios clients', () => {
    setToken('jwt-axios-test');
    storeUser({
      userId: '88',
      communityId: 202,
      towerId: 22,
      flatId: 2002,
    });

    let registeredFn: ((cfg: any) => any) | undefined;
    const mockAxios: any = {
      defaults: {},
      interceptors: {
        request: {
          use: (fn: (cfg: any) => any) => {
            registeredFn = fn;
          },
        },
      },
    };

    installAxiosContextInterceptor(mockAxios);
    expect(registeredFn).toBeTypeOf('function');
    expect(mockAxios.defaults.withCredentials).toBe(true);

    const enriched = registeredFn!({ method: 'POST', headers: {} });
    expect(enriched.withCredentials).toBe(true);
    expect(enriched.headers['Authorization']).toBeUndefined();
    expect(enriched.headers['X-Platform']).toBe('web');
    expect(enriched.headers['X-XSRF-TOKEN']).toBe('csrf-123');
    expect(enriched.headers['X-Community-ID']).toBe('202');
    expect(enriched.headers['X-Tower-Id']).toBe('22');
    expect(enriched.headers['X-Flat-Id']).toBe('2002');
    expect(enriched.headers['X-User-Id']).toBe('88');
    expect(enriched.headers['Idempotency-Key']).toBeTruthy();
    expect(storageMap.has('mana_token')).toBe(false);
  });
});
