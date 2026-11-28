export interface StaffGateScanResult {
  staffUuid: string;
  displayName: string;
  primaryCategory: string;
  localBadgeId: string;
  gateState: 'IN' | 'OUT';
  eventTimestamp: string;
  notifiedResidentsCount: number;
  notifiedFlatIds: number[];
  reconciledSessions: FlatAttendanceReconciliation[];
  message: string;
}

export interface FlatAttendanceReconciliation {
  contractId: number;
  flatId: number;
  staffName: string;
  serviceType: string;
  workDate: string;
  status: string;
  scheduledMinutes: number;
  actualDwellMinutes: number;
  proRataMultiplier: number;
  noticeMessage: string;
}

export interface CrossSocietyStaffProfile {
  staffUuid: string;
  displayName: string;
  primaryCategory: string;
  maskedPhone: string;
  aggregateRating: number;
  totalReviews: number;
  affiliatedCommunities: string[];
}
