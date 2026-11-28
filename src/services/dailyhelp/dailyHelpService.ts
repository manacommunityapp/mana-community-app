import apiClient from '../apiClient';
import type {
  CrossSocietyStaffProfile,
  FlatAttendanceReconciliation,
  StaffGateScanResult,
} from '../../types/dailyHelp';

export async function registerMultiSocietyWorker(payload: {
  staffUuid?: string;
  displayName: string;
  primaryCategory: string;
  rawPhone: string;
  communityId: number;
  localBadgeId?: string;
}): Promise<CrossSocietyStaffProfile> {
  return apiClient.post<CrossSocietyStaffProfile>('/daily-help/workers/affiliate', payload);
}

export async function getCrossSocietyProfile(staffUuid: string): Promise<CrossSocietyStaffProfile> {
  return apiClient.get<CrossSocietyStaffProfile>(`/daily-help/workers/${staffUuid}/profile`);
}

export async function recordDailyHelpGateEntry(payload: {
  communityId: number;
  staffUuid: string;
  gateName: string;
}): Promise<StaffGateScanResult> {
  return apiClient.post<StaffGateScanResult>('/daily-help/gate/entry', payload);
}

export async function recordDailyHelpGateExit(payload: {
  communityId: number;
  staffUuid: string;
  gateName: string;
}): Promise<StaffGateScanResult> {
  return apiClient.post<StaffGateScanResult>('/daily-help/gate/exit', payload);
}

export async function getFlatDailyHelpHistory(
  communityId: number,
  flatId: number,
  startDate: string,
  endDate: string,
): Promise<FlatAttendanceReconciliation[]> {
  return apiClient.get<FlatAttendanceReconciliation[]>('/daily-help/attendance/history', {
    params: { communityId, flatId, startDate, endDate },
  });
}
