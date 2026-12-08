import { describe, it, expect, vi, beforeEach } from 'vitest';
import { healthGuardService } from './healthGuardService';
import { apiClient } from '../common/apiClient';

vi.mock('../common/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('healthGuardService wearable & health-data endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls provider list, OAuth connect-url, callback, sync, and disconnect endpoints', async () => {
    await healthGuardService.getWearableProviders();
    expect(apiClient.get).toHaveBeenCalledWith('/api/healthguard/wearables/providers');

    await healthGuardService.createProviderConnectUrl('FITBIT', 'https://app.manacommunity.com/cb');
    expect(apiClient.post).toHaveBeenCalledWith('/api/healthguard/wearables/providers/FITBIT/connect-url', {
      redirectUri: 'https://app.manacommunity.com/cb',
    });

    await healthGuardService.completeProviderOAuth('FITBIT', 'code1', 'state1', 'https://app.manacommunity.com/cb');
    expect(apiClient.post).toHaveBeenCalledWith('/api/healthguard/wearables/providers/FITBIT/oauth-callback', {
      code: 'code1',
      state: 'state1',
      redirectUri: 'https://app.manacommunity.com/cb',
    });

    await healthGuardService.syncWearableProvider('FITBIT');
    expect(apiClient.post).toHaveBeenCalledWith('/api/healthguard/wearables/providers/FITBIT/sync', {});

    await healthGuardService.disconnectWearableProvider('FITBIT');
    expect(apiClient.delete).toHaveBeenCalledWith('/api/healthguard/wearables/providers/FITBIT');
  });

  it('calls consent save/revoke and observation query/delete endpoints with provider filter', async () => {
    await healthGuardService.saveHealthConsents('APPLE_HEALTH', 'v2', ['STEPS', 'HEART_RATE']);
    expect(apiClient.put).toHaveBeenCalledWith('/api/healthguard/health-data/consents', {
      provider: 'APPLE_HEALTH',
      consentVersion: 'v2',
      grantedScopes: ['STEPS', 'HEART_RATE'],
    });

    await healthGuardService.revokeHealthConsent('APPLE_HEALTH', 'HEART_RATE');
    expect(apiClient.delete).toHaveBeenCalledWith('/api/healthguard/health-data/consents/APPLE_HEALTH/HEART_RATE');

    await healthGuardService.getHealthObservations('2026-12-01T00:00:00Z', '2026-12-08T00:00:00Z', 'FITBIT');
    expect(apiClient.get).toHaveBeenCalledWith(
      '/api/healthguard/health-data/observations?from=2026-12-01T00%3A00%3A00Z&to=2026-12-08T00%3A00%3A00Z&provider=FITBIT',
    );

    await healthGuardService.deleteHealthObservations('STEPS');
    expect(apiClient.delete).toHaveBeenCalledWith('/api/healthguard/health-data/observations?scope=STEPS');
  });
});
