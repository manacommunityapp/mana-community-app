import { apiClient } from '../common/apiClient';
import type {
  HealthProfileDto,
  EmergencyContactDto,
  EmergencyIncidentDto,
  TriggerSosRequest,
  HealthProviderStatusDto,
  HealthDataConsentDto,
  HealthObservationDto,
  ProviderConnectUrlResponse,
  ProviderSyncResponse,
} from '../../types/healthguard';

const BASE = '/api/healthguard';

export const healthGuardService = {
  getProfile: () => apiClient.get<HealthProfileDto>(`${BASE}/profile`),
  saveProfile: (dto: HealthProfileDto) => apiClient.put<HealthProfileDto>(`${BASE}/profile`, dto),

  getContacts: () => apiClient.get<EmergencyContactDto[]>(`${BASE}/contacts`),
  addContact: (dto: EmergencyContactDto) => apiClient.post<EmergencyContactDto>(`${BASE}/contacts`, dto),
  updateContact: (id: number, dto: EmergencyContactDto) => apiClient.put<EmergencyContactDto>(`${BASE}/contacts/${id}`, dto),
  deleteContact: (id: number) => apiClient.delete<void>(`${BASE}/contacts/${id}`),

  triggerSos: (req: TriggerSosRequest) => apiClient.post<EmergencyIncidentDto>(`${BASE}/sos`, req),
  getActiveIncident: () => apiClient.get<EmergencyIncidentDto | null>(`${BASE}/incidents/active`),
  getIncidentHistory: () => apiClient.get<EmergencyIncidentDto[]>(`${BASE}/incidents`),
  resolveIncident: (id: number, notes?: string) => apiClient.put<EmergencyIncidentDto>(`${BASE}/incidents/${id}/resolve`, { notes }),
  cancelIncident: (id: number) => apiClient.put<EmergencyIncidentDto>(`${BASE}/incidents/${id}/cancel`, {}),
  escalateIncident: (id: number) => apiClient.put<EmergencyIncidentDto>(`${BASE}/incidents/${id}/escalate`, {}),
  acknowledgeIncident: (id: number) => apiClient.put<EmergencyIncidentDto>(`${BASE}/incidents/${id}/acknowledge`, {}),

  // Phase 2 — Community Responders
  getMyResponderProfile: () => apiClient.get(`${BASE}/responder/me`),
  registerAsResponder: (dto: { skills: string; certifications: string; phoneNumber: string }) =>
    apiClient.post(`${BASE}/responder/register`, dto),
  updateResponderStatus: (status: string) => apiClient.put(`${BASE}/responder/status`, { status }),
  getAvailableRespondersCount: () => apiClient.get<{ count: number }>(`${BASE}/responders/count`),

  // Phase 2 — Ambulance Booking
  bookAmbulance: (req: {
    pickupAddress: string; destinationAddress: string;
    patientName: string; patientPhone: string; emergencyDescription: string; incidentId?: number;
  }) => apiClient.post(`${BASE}/ambulance`, req),
  getActiveAmbulanceBooking: () => apiClient.get(`${BASE}/ambulance/active`),
  getAmbulanceHistory: () => apiClient.get(`${BASE}/ambulance`),
  cancelAmbulanceBooking: (id: number) => apiClient.put(`${BASE}/ambulance/${id}/cancel`, {}),

  // Connected Health & Wearable Provider Adapters
  getWearableProviders: () =>
    apiClient.get<HealthProviderStatusDto[]>(`${BASE}/wearables/providers`),
  createProviderConnectUrl: (provider: string, redirectUri: string) =>
    apiClient.post<ProviderConnectUrlResponse>(`${BASE}/wearables/providers/${provider}/connect-url`, { redirectUri }),
  completeProviderOAuth: (provider: string, code: string, state: string, redirectUri: string) =>
    apiClient.post<HealthProviderStatusDto>(`${BASE}/wearables/providers/${provider}/oauth-callback`, {
      code,
      state,
      redirectUri,
    }),
  syncWearableProvider: (provider: string) =>
    apiClient.post<ProviderSyncResponse>(`${BASE}/wearables/providers/${provider}/sync`, {}),
  disconnectWearableProvider: (provider: string) =>
    apiClient.delete<void>(`${BASE}/wearables/providers/${provider}`),

  // Health Data Consents & Observations
  getHealthConsents: () =>
    apiClient.get<HealthDataConsentDto[]>(`${BASE}/health-data/consents`),
  saveHealthConsents: (provider: string, consentVersion: string, grantedScopes: string[]) =>
    apiClient.put<HealthDataConsentDto[]>(`${BASE}/health-data/consents`, {
      provider,
      consentVersion,
      grantedScopes,
    }),
  revokeHealthConsent: (provider: string, scope: string) =>
    apiClient.delete<void>(`${BASE}/health-data/consents/${provider}/${scope}`),
  getHealthObservations: (from: string, to: string, provider?: string) => {
    const params = new URLSearchParams({ from, to });
    if (provider) params.set('provider', provider);
    return apiClient.get<HealthObservationDto[]>(`${BASE}/health-data/observations?${params.toString()}`);
  },
  deleteHealthObservations: (scope: string) =>
    apiClient.delete<{ deleted: number }>(`${BASE}/health-data/observations?scope=${encodeURIComponent(scope)}`),
};
