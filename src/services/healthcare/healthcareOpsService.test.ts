import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getMock, postMock, putMock } = vi.hoisted(() => ({ getMock: vi.fn(), postMock: vi.fn(), putMock: vi.fn() }));
vi.mock('@/services/common/apiClient', () => ({ apiClient: { get: getMock, post: postMock, put: putMock, delete: vi.fn() } }));

import { healthcareOpsService, localDate } from './healthcareOpsService';

describe('healthcareOpsService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('works out a no-show status from the review and the waiver', async () => {
    const base = { appointmentId: 1, doctorId: 2, patientUserId: 3 };
    getMock.mockResolvedValue([
      { ...base, id: 1, feeCharged: null, feeWaived: false, reviewedBy: null },
      { ...base, id: 2, feeCharged: 100, feeWaived: false, reviewedBy: 9 },
      { ...base, id: 3, feeCharged: 100, feeWaived: true, reviewedBy: 9 },
    ]);
    const rows = await healthcareOpsService.getNoShows();
    expect(rows.map(r => [r.status, r.noShowFee])).toEqual([['PENDING', 0], ['CONFIRMED_NO_SHOW', 100], ['EXCUSED', 100]]);
  });

  it('reads credentials by provider and works out their status from the expiry date', async () => {
    const base = { providerId: 7, credentialType: 'DEGREE', issuedBy: 'Council' };
    getMock.mockResolvedValue([
      { ...base, id: 1, expiryDate: localDate(-1) },
      { ...base, id: 2, expiryDate: localDate(30) },
      { ...base, id: 3, expiryDate: localDate(31) },
    ]);
    const rows = await healthcareOpsService.getCredentials(7);
    expect(getMock).toHaveBeenCalledWith('/healthcare/credentials/provider/7');
    expect(rows.map(r => r.status)).toEqual(['EXPIRED', 'EXPIRING_SOON', 'VALID']);
    expect(rows[0]).toMatchObject({ doctorId: 7, issuingBody: 'Council' });
  });

  it('sends a new credential under the names the backend requires', async () => {
    await healthcareOpsService.addCredential({ doctorId: 7, credentialType: 'DEGREE', issuingBody: 'Council', expiryDate: '2027-01-01' });
    expect(postMock).toHaveBeenCalledWith('/healthcare/credentials', {
      providerId: 7, credentialType: 'DEGREE', credentialNumber: null, issuedBy: 'Council', expiryDate: '2027-01-01',
    });
  });

  it('marks follow-ups past their due date as overdue', async () => {
    const base = { patientUserId: 3, doctorId: 2, medicationName: 'Med', completed: false };
    getMock.mockResolvedValue([
      { ...base, id: 1, followupDueDate: localDate(-1) },
      { ...base, id: 2, followupDueDate: localDate() },
    ]);
    const rows = await healthcareOpsService.getPendingFollowups(1);
    expect(rows.map(r => r.status)).toEqual(['OVERDUE', 'SCHEDULED']);
  });

  it('works out a diagnostics status from delivery and escalation', async () => {
    const base = { patientUserId: 3, partnerName: 'Lab', testCategory: 'Blood', reportDueAt: '2026-12-20T00:00:00Z' };
    getMock.mockResolvedValue([
      { ...base, id: 1 },
      { ...base, id: 2, escalated: true, breach: true },
      { ...base, id: 3, escalated: true, reportDeliveredAt: '2026-12-21T00:00:00Z' },
    ]);
    const rows = await healthcareOpsService.getDiagnosticsForPatient(3);
    expect(rows.map(r => r.status)).toEqual(['ORDERED', 'DELAYED', 'DELIVERED']);
    expect(rows[1]).toMatchObject({ testNames: 'Blood', slaBreached: true });
  });

  it('reads referral statuses and books on the chosen date', async () => {
    const base = { referringDoctorId: 1, patientUserId: 3, referredToName: 'Dr A', referredToType: 'SPECIALIST', reason: 'r' };
    getMock.mockResolvedValue(['PENDING', 'APPOINTMENT_BOOKED', 'COMPLETED', 'CANCELLED'].map((status, id) => ({ ...base, id, status })));
    const rows = await healthcareOpsService.getReferralsForPatient(3);
    expect(rows.map(r => r.status)).toEqual(['ISSUED', 'BOOKED', 'COMPLETED', 'CLOSED']);
    expect(rows[0].specialty).toBe('SPECIALIST');
    await healthcareOpsService.bookReferral(5, '2027-01-02');
    expect(putMock).toHaveBeenCalledWith('/healthcare/referrals/5/accept', { appointmentDate: '2027-01-02' });
  });
});
