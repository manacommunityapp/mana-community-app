import apiClient from '../apiClient';
import type {
  AppLifecycleState,
  ChannelMatrixProbeResult,
  FamilyResolutionRaceResult,
  OemVendor,
  OemWakeupEvaluationResult,
} from '../../types/intercomMatrix';

export async function evaluateOemWakeup(payload: {
  oemVendor: OemVendor;
  appState: AppLifecycleState;
  fcmHighPriority: boolean;
  fcmTtlSeconds: number;
  apnsVoipPushType: boolean;
  oemAutostartWhitelisted: boolean;
  dozeExempted: boolean;
}): Promise<OemWakeupEvaluationResult> {
  return apiClient.post<OemWakeupEvaluationResult>('/notifications/matrix/oem-wakeup', payload);
}

export async function executeCascadeProbe(payload: {
  communityId: number;
  flatNumber: string;
  visitorName: string;
  residentPhone: string;
  iceConnected: boolean;
  iceConnectionDurationMs: number;
  packetLossPct: number;
  jitterMs: number;
  pstnDtmf?: string;
}): Promise<ChannelMatrixProbeResult> {
  return apiClient.post<ChannelMatrixProbeResult>('/notifications/matrix/cascade-probe', payload);
}

export async function executeFamilyRace(payload: {
  communityId: number;
  flatNumber: string;
  visitorName: string;
  firstDeviceId: string;
  firstDecision: 'APPROVE' | 'DENY';
  secondDeviceId: string;
  secondDecision: 'APPROVE' | 'DENY';
}): Promise<FamilyResolutionRaceResult> {
  return apiClient.post<FamilyResolutionRaceResult>('/notifications/matrix/family-race', payload);
}
