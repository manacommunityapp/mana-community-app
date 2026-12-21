import type { ApiClient } from './http';
import type { HealthcareAppointmentNoShow, HealthcareDiagnosticsSla, HealthcareDiagnosticsStatus, HealthcareDoctorUtilization, HealthcareProviderCredential, HealthcareReferral, HealthcareUtilizationSummary } from '@manacommunityapp/types';

export interface HealthcareApi {
  listDiagnostics(): Promise<HealthcareDiagnosticsSla[]>;
  listDiagnosticBreaches(): Promise<HealthcareDiagnosticsSla[]>;
  updateDiagnosticStatus(id: number, status: HealthcareDiagnosticsStatus, notesOrResultsUrl?: string): Promise<HealthcareDiagnosticsSla>;
  markDiagnosticDelivered(id: number): Promise<HealthcareDiagnosticsSla>;
  escalateDiagnostic(id: number, notes?: string): Promise<HealthcareDiagnosticsSla>;
  getUtilizationForDate(date: string): Promise<HealthcareDoctorUtilization[]>;
  getUtilizationSummary(from?: string, to?: string): Promise<HealthcareUtilizationSummary>;
  listReferrals(pendingOnly?: boolean): Promise<HealthcareReferral[]>;
  markReferralAppointmentBooked(id: number, appointmentDate: string): Promise<HealthcareReferral>;
  completeReferral(id: number): Promise<HealthcareReferral>;
  listNoShows(): Promise<HealthcareAppointmentNoShow[]>;
  waiveNoShowFee(id: number, reason: string): Promise<HealthcareAppointmentNoShow>;
  confirmNoShow(id: number, fee?: number): Promise<HealthcareAppointmentNoShow>;
  listProviderCredentials(expiringWithinDays?: number): Promise<HealthcareProviderCredential[]>;
  verifyProviderCredential(id: number): Promise<HealthcareProviderCredential>;
}

export function createHealthcareApi(client: ApiClient): HealthcareApi {
  return {
    listDiagnostics: () => client.get('/healthcare/diagnostics-sla'),
    listDiagnosticBreaches: () => client.get('/healthcare/diagnostics-sla/breaches'),
    updateDiagnosticStatus: (id, status, notesOrResultsUrl) => client.put(`/healthcare/diagnostics-sla/${id}/status`, { status, ...(notesOrResultsUrl ? { notes: notesOrResultsUrl } : {}) }),
    markDiagnosticDelivered: (id) => client.put(`/healthcare/diagnostics-sla/${id}/delivered`),
    escalateDiagnostic: (id, notes) => client.put(`/healthcare/diagnostics-sla/${id}/escalate`, { notes }),
    getUtilizationForDate: (date) => client.get('/healthcare/utilization/date', { params: { date } }),
    getUtilizationSummary: (from, to) => client.get('/healthcare/utilization/summary', { params: { from, to } }),
    listReferrals: (pendingOnly = false) => client.get(pendingOnly ? '/healthcare/referrals/pending' : '/healthcare/referrals'),
    markReferralAppointmentBooked: (id, appointmentDate) => client.put(`/healthcare/referrals/${id}/appointment-booked`, { appointmentDate }),
    completeReferral: (id) => client.put(`/healthcare/referrals/${id}/outcome`, { status: 'COMPLETED' }),
    listNoShows: () => client.get('/healthcare/no-shows'),
    waiveNoShowFee: (id, reason) => client.put(`/healthcare/no-shows/${id}/waive`, { reason }),
    confirmNoShow: (id, fee) => client.put(`/healthcare/no-shows/${id}/confirm`, fee === undefined ? {} : { fee }),
    listProviderCredentials: (expiringWithinDays) => expiringWithinDays === undefined
      ? client.get('/healthcare/credentials')
      : client.get('/healthcare/credentials/expiring', { params: { days: expiringWithinDays } }),
    verifyProviderCredential: (id) => client.put(`/healthcare/credentials/${id}/verify`),
  };
}
