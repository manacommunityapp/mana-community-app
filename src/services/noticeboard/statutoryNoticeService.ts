import { apiClient } from '../common/apiClient';

const API_BASE = '/statutory-notices';

export interface StatutoryNotice {
  id: number;
  communityId: string;
  title: string;
  body: string;
  bodyHtml?: string;
  category: string;
  priority: string;
  status: string;
  statutory: boolean;
  readReceiptRequired: boolean;
  publishedBy: string;
  publishedByRole: string;
  publishedAt: string;
  effectiveDate: string;
  expiryDate?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  audienceGroupId: number;
  totalRecipients: number;
  deliveredCount: number;
  openedCount: number;
  pinned: boolean;
  displayOrder: number;
}

export interface DeliveryChannelData {
  id: number;
  noticeId: number;
  channelType: string;
  channelStatus: string;
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalFailed: number;
  totalBounced: number;
  dispatchStartedAt: string;
  dispatchCompletedAt: string;
  deliveryRatePercent: number;
  openRatePercent: number;
}

export interface ReadReceipt {
  id: number;
  noticeId: number;
  flatNumber: string;
  towerName: string;
  recipientName: string;
  recipientEmail: string;
  beaconStatus: string;
  sentAt: string;
  deliveredAt?: string;
  openedAt?: string;
  acknowledgedAt?: string;
  deliveredVia: string;
  legallyValid: boolean;
  signatureHash?: string;
}

export interface AudienceGroup {
  id: number;
  communityId: string;
  name: string;
  description: string;
  dynamic: boolean;
  systemDefined: boolean;
  ruleExpression?: string;
  cachedMemberCount: number;
  lastEvaluatedAt?: string;
  groupStatus: string;
}

export interface AudienceRule {
  id: number;
  audienceGroupId: number;
  field: string;
  operator: string;
  value: string;
  conjunction?: string;
  ruleOrder: number;
}

export interface AudienceMember {
  id: number;
  audienceGroupId: number;
  flatNumber: string;
  towerName: string;
  residentName: string;
  email: string;
  phone: string;
  ownershipType: string;
  matchedByRule: boolean;
}

export interface NoticeDeliveryDashboard {
  notice: StatutoryNotice;
  channels: DeliveryChannelData[];
  totalRecipients: number;
  statusBreakdown: Record<string, number>;
  towerWiseDelivery: Record<string, Record<string, number>>;
  pendingCount: number;
  openRatePercent: number;
  receipts: ReadReceipt[];
}

export interface AudienceGroupDashboard {
  totalGroups: number;
  dynamicGroups: number;
  staticGroups: number;
  totalMembers: number;
  membersByGroup: Record<string, number>;
  groups: AudienceGroup[];
  rules: AudienceRule[];
}

export const statutoryNoticeService = {
  getAllNotices: () => apiClient.get<StatutoryNotice[]>(`${API_BASE}/notices`),
  getNotice: (id: number) => apiClient.get<StatutoryNotice>(`${API_BASE}/notices/${id}`),
  getDeliveryDashboard: (noticeId: number) => apiClient.get<NoticeDeliveryDashboard>(`${API_BASE}/delivery/${noticeId}`),
  getReceipts: (noticeId: number) => apiClient.get<ReadReceipt[]>(`${API_BASE}/receipts/${noticeId}`),
  getAudienceDashboard: () => apiClient.get<AudienceGroupDashboard>(`${API_BASE}/audience/dashboard`),
  getAudienceGroups: () => apiClient.get<AudienceGroup[]>(`${API_BASE}/audience/groups`),
  getGroupMembers: (groupId: number) => apiClient.get<AudienceMember[]>(`${API_BASE}/audience/${groupId}/members`),
  getGroupRules: (groupId: number) => apiClient.get<AudienceRule[]>(`${API_BASE}/audience/${groupId}/rules`),
  seedDemo: () => apiClient.post(`${API_BASE}/seed-demo`),
};
