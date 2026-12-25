import { describe, it, expect, vi, beforeEach } from 'vitest';
import { automationService } from './automationService';

describe('automationService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('isAvailable', () => {
    it('returns false when n8n webhook server is unreachable', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Connection refused'));
      const available = await automationService.isAvailable();
      expect(available).toBe(false);
    });

    it('returns true when n8n webhook server responds ok', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('OK', { status: 200 }));
      const available = await automationService.isAvailable();
      expect(available).toBe(true);
    });
  });

  describe('Fail-closed error propagation when automation server fails or is offline', () => {
    it('rejects triageTicket instead of inventing a low-risk/medium response when offline', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network offline'));
      await expect(
        automationService.triageTicket({
          ticketId: 101,
          title: 'Elevator power failure Block B',
          description: 'Elevator stopped between 3rd and 4th floor with passengers',
          category: 'ELEVATOR',
          location: 'Block B Lift 2',
        })
      ).rejects.toThrow('Network offline');
    });

    it('rejects screenCommercialTenantKyc instead of fabricating CLEARED when offline', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Network offline'));
      await expect(
        automationService.screenCommercialTenantKyc({
          tenantName: 'Blue Dart Retail Express',
          gstin: '29AABCS1429B1Z1',
          tradeCategory: 'LOGISTICS',
        })
      ).rejects.toThrow('Network offline');
    });

    it('rejects calculateLeaseRentEscalation on non-2xx HTTP status', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('Service Unavailable', { status: 503 }));
      await expect(
        automationService.calculateLeaseRentEscalation({
          currentMonthlyRent: 100000,
          escalationPercentage: 10,
        })
      ).rejects.toThrow('n8n returned 503');
    });

    it('rejects cateringPlatform and healthAiSymptomGuide when offline', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Connection timed out'));
      await expect(
        automationService.cateringPlatform({
          communityId: '1',
          residentId: 'RES-CATER-404',
          partySize: 50,
          cuisine: 'North Indian Buffet',
        })
      ).rejects.toThrow('Connection timed out');

      await expect(
        automationService.healthAiSymptomGuide({
          residentId: 'RES-MED-99',
          symptoms: ['Mild fever', 'Headache'],
          durationDays: 2,
        })
      ).rejects.toThrow('Connection timed out');
    });
  });
});
