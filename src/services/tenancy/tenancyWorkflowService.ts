import { apiClient } from '../common/apiClient';

const API_BASE = '/tenancy';

// === Tenant Record Types ===
export type TenantStatus = 'KYC_PENDING' | 'KYC_IN_REVIEW' | 'ACTIVE' | 'MOVE_OUT_INITIATED' | 'MOVE_OUT_IN_PROGRESS' | 'MOVED_OUT' | 'REJECTED';
export type KycStatus = 'NOT_STARTED' | 'DOCUMENTS_UPLOADED' | 'OCR_PROCESSING' | 'VERIFICATION_PENDING' | 'MC_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED';

export interface TenantRecord {
  id: number;
  communityId: number;
  flatNumber: string;
  towerName: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;
  ownerId: number;
  status: TenantStatus;
  moveInDate: string;
  moveOutDate: string;
  leaseStartDate: string;
  leaseEndDate: string;
  appAccessActive: boolean;
  activeRfidTags: number;
  linkedDailyHelps: number;
  pendingDues: number;
  kycStatus: KycStatus;
}

// === Move-Out Saga Types ===
export type SagaStatus = 'INITIATED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'COMPENSATING' | 'COMPENSATED';
export type StepStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'COMPENSATED' | 'SKIPPED';

export interface MoveOutSaga {
  id: number;
  tenantRecordId: number;
  flatNumber: string;
  towerName: string;
  overallStatus: SagaStatus;
  duesVerification: StepStatus;
  pendingAmount: number;
  duesCheckedAt: string;
  appAccessRevocation: StepStatus;
  accessRevokedAt: string;
  rfidDeactivation: StepStatus;
  tagsDeactivated: number;
  totalTags: number;
  rfidDeactivatedAt: string;
  dailyHelpUnlinking: StepStatus;
  helpsUnlinked: number;
  helpsUnlinkedAt: string;
  gatePassIssuance: StepStatus;
  gatePassNumber: string;
  gatePassIssuedAt: string;
  auditPreservation: StepStatus;
  auditRecordsArchived: number;
  auditPreservedAt: string;
  failedStep: string;
  failureReason: string;
  compensationLog: string;
  completedAt: string;
}

export interface SagaSummary {
  completed: number;
  inProgress: number;
  failed: number;
  avgCompletionMinutes: number;
  sagas: MoveOutSaga[];
}

// === Document Types ===
export type DocumentType = 'AADHAAR' | 'RENTAL_AGREEMENT' | 'POLICE_VERIFICATION' | 'PAN_CARD' | 'PASSPORT' | 'OWNER_NOC' | 'UTILITY_BILL';
export type VerificationStatus = 'UPLOADED' | 'OCR_QUEUED' | 'OCR_COMPLETE' | 'PII_ENCRYPTED' | 'WATERMARK_GENERATED' | 'MC_REVIEW_PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';

export interface TenantDocument {
  id: number;
  tenantRecordId: number;
  documentType: DocumentType;
  originalFileName: string;
  /** The uploaded file in the media library; reviewers open it with GET /media/{id}/download. */
  mediaId?: string | null;
  /** Not used: documents are reviewed by the committee, nothing is read or encrypted automatically. */
  encryptedStoragePath?: string | null;
  watermarkedPreviewPath?: string | null;
  encryptionKeyRef?: string | null;
  verificationStatus: VerificationStatus;
  ocrExtractedData?: string | null;
  ocrConfidenceScore?: number;
  ocrProcessedAt?: string | null;
  verifierRemarks: string;
  verifiedBy: string;
  verifiedAt: string;
  documentExpiryDate: string;
  expiryReminderSent: boolean;
  expiryReminderDate: string;
}

export interface ExpiryAlert {
  documentId: number;
  tenantRecordId: number;
  documentType: string;
  expiryDate: string;
  daysRemaining: number;
  severity: string;
}

export interface DocumentPipelineSummary {
  byStatus: Record<string, number>;
  byType: Record<string, number>;
  avgOcrConfidence: number;
  pendingMcReview: number;
  expiryAlerts: ExpiryAlert[];
  documents: TenantDocument[];
}

// === Slot Types ===
export type SlotType = 'MOVE_IN' | 'MOVE_OUT';
export type SlotStatus = 'REQUESTED' | 'APPROVED' | 'GATE_PASS_ISSUED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';

export interface MoveSlot {
  id: number;
  communityId: number;
  towerName: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  slotType: SlotType;
  flatNumber: string;
  tenantRecordId: number;
  serviceElevatorId: string;
  gatePassIssued: boolean;
  gatePassNumber: string;
  status: SlotStatus;
  vehicleNumber: string;
  vehicleType: string;
  driverName: string;
  driverPhone: string;
}

export interface TimeWindow { start: string; end: string; }

export interface SlotAvailability {
  tower: string;
  date: string;
  type: SlotType;
  slotsUsed: number;
  maxSlots: number;
  available: boolean;
  availableWindows: TimeWindow[];
  availableElevators: string[];
}

export interface TowerCapacity {
  tower: string;
  moveIns: number;
  moveOuts: number;
  maxPerDay: number;
  slots: MoveSlot[];
}

export interface ElevatorUtilization { elevatorId: string; bookings: number; hoursBooked: number; }

export interface SlotScheduleSummary {
  date: string;
  totalSlots: number;
  towerCapacities: Record<string, TowerCapacity>;
  elevatorUtilization: ElevatorUtilization[];
  allSlots: MoveSlot[];
}

// === API Calls ===

export const seedDemoData = () => apiClient.post<string>(`${API_BASE}/seed`);
export const getAllTenants = () => apiClient.get<TenantRecord[]>(`${API_BASE}/tenants`);
export const getTenant = (id: number) => apiClient.get<TenantRecord>(`${API_BASE}/tenants/${id}`);

// Move-Out Saga
export const initiateMoveOut = (tenantId: number) => apiClient.post<MoveOutSaga>(`${API_BASE}/move-out/initiate/${tenantId}`);
export const executeMoveOut = (sagaId: number) => apiClient.post<MoveOutSaga>(`${API_BASE}/move-out/execute/${sagaId}`);
export const compensateMoveOut = (sagaId: number) => apiClient.post<MoveOutSaga>(`${API_BASE}/move-out/compensate/${sagaId}`);
export const getSagaSummary = (communityId?: number) => {
  const qs = communityId !== undefined ? `?communityId=${encodeURIComponent(String(communityId))}` : '';
  return apiClient.get<SagaSummary>(`${API_BASE}/move-out/summary${qs}`);
};

// Documents
/** validUntil: the expiry printed on the document (YYYY-MM-DD), if any. */
export const uploadDocument = (tenantRecordId: number, documentType: DocumentType, fileName: string, mediaId: string, validUntil?: string) =>
  apiClient.post<TenantDocument>(`${API_BASE}/documents/upload`, { tenantRecordId, documentType, fileName, mediaId, validUntil });
/** The server records the signed-in reviewer; validUntil is the date printed on the document, if any. */
export const reviewDocument = (documentId: number, approved: boolean, remarks: string, validUntil?: string) =>
  apiClient.post<TenantDocument>(`${API_BASE}/documents/review/${documentId}`, { approved, remarks, validUntil });
export const getDocumentPipeline = () => apiClient.get<DocumentPipelineSummary>(`${API_BASE}/documents/pipeline`);
export const getExpiryAlerts = () => apiClient.get<ExpiryAlert[]>(`${API_BASE}/documents/expiry-alerts`);

// Slots
export const checkSlotAvailability = (tower: string, date: string, type: SlotType) => {
  const q = new URLSearchParams({ tower, date, type }).toString();
  return apiClient.get<SlotAvailability>(`${API_BASE}/slots/availability?${q}`);
};
export const bookSlot = (req: { communityId: number; tower: string; flatNumber: string; tenantRecordId: number;
  date: string; startTime: string; type: SlotType; vehicleNumber: string; vehicleType: string; driverName: string; driverPhone: string }) =>
  apiClient.post<MoveSlot>(`${API_BASE}/slots/book`, req);
export const issueGatePass = (slotId: number) => apiClient.post<MoveSlot>(`${API_BASE}/slots/gate-pass/${slotId}`);
export const validateGatePass = (gatePass: string) =>
  apiClient.post<MoveSlot>(`${API_BASE}/slots/validate-pass?gatePass=${encodeURIComponent(gatePass)}`);
export const getDaySchedule = (communityId?: number, date?: string) => {
  const q = new URLSearchParams();
  if (communityId !== undefined) q.set('communityId', String(communityId));
  if (date !== undefined) q.set('date', date);
  const qs = q.toString() ? `?${q.toString()}` : '';
  return apiClient.get<SlotScheduleSummary>(`${API_BASE}/slots/schedule${qs}`);
};
