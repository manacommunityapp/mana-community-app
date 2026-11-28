import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../apiClient';
import {
  recordDailyHelpGateEntry,
  recordDailyHelpGateExit,
  registerMultiSocietyWorker,
} from './dailyHelpService';

vi.mock('../apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('dailyHelpService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('records multi-flat gate entry/exit scans and cross-society affiliations', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      staffUuid: 'cook-42',
      affiliatedCommunities: ['Green Glen', 'Palm Meadows'],
    });
    const worker = await registerMultiSocietyWorker({
      displayName: 'Sunita Devi',
      primaryCategory: 'COOK',
      rawPhone: '9876543210',
      communityId: 101,
    });
    expect(worker.affiliatedCommunities).toContain('Palm Meadows');

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      gateState: 'IN',
      notifiedResidentsCount: 3,
      notifiedFlatIds: [1001, 1002, 1005],
    });
    const entry = await recordDailyHelpGateEntry({
      communityId: 101,
      staffUuid: 'cook-42',
      gateName: 'Main Gate',
    });
    expect(entry.notifiedResidentsCount).toBe(3);

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      gateState: 'OUT',
      reconciledSessions: [{ flatId: 1001, status: 'PRESENT', actualDwellMinutes: 75 }],
    });
    const exit = await recordDailyHelpGateExit({
      communityId: 101,
      staffUuid: 'cook-42',
      gateName: 'Main Gate',
    });
    expect(exit.reconciledSessions[0]?.status).toBe('PRESENT');
  });
});
