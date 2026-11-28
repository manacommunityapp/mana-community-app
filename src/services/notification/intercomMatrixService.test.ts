import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../apiClient';
import {
  evaluateOemWakeup,
  executeCascadeProbe,
  executeFamilyRace,
} from './intercomMatrixService';

vi.mock('../apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('intercomMatrixService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls OEM wakeup, channel cascade probe, and concurrent Approve/Deny race APIs', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      reliablePushWakeup: false,
      recommendedFallbackChannel: 'PSTN_IVR_FAST_TRACK',
    });
    const oem = await evaluateOemWakeup({
      oemVendor: 'XIAOMI_MIUI',
      appState: 'KILLED_APP',
      fcmHighPriority: true,
      fcmTtlSeconds: 15,
      apnsVoipPushType: false,
      oemAutostartWhitelisted: false,
      dozeExempted: false,
    });
    expect(oem.recommendedFallbackChannel).toBe('PSTN_IVR_FAST_TRACK');

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      resolvedChannel: 'GSM_PSTN_IVR',
      resolvedOutcome: 'APPROVED',
    });
    const cascade = await executeCascadeProbe({
      communityId: 1,
      flatNumber: 'A-402',
      visitorName: 'Swiggy',
      residentPhone: '9876543210',
      iceConnected: false,
      iceConnectionDurationMs: 1800,
      packetLossPct: 20,
      jitterMs: 90,
      pstnDtmf: '1',
    });
    expect(cascade.resolvedChannel).toBe('GSM_PSTN_IVR');

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      secondAttemptRejected: true,
      stillRingingDeviceCount: 0,
      missedCallBadgesCreated: 0,
    });
    const race = await executeFamilyRace({
      communityId: 1,
      flatNumber: 'B-902',
      visitorName: 'Plumber',
      firstDeviceId: 'DEV-1',
      firstDecision: 'APPROVE',
      secondDeviceId: 'DEV-2',
      secondDecision: 'DENY',
    });
    expect(race.secondAttemptRejected).toBe(true);
    expect(race.stillRingingDeviceCount).toBe(0);
  });
});
