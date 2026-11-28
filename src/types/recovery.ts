export type BackfillJobStatus = 'DRY_RUN' | 'RUNNING' | 'PAUSED_REPLICA_LAG' | 'COMPLETED';

export type BackfillSettlementMode = 'ROLL_TO_NEXT_CYCLE' | 'IMMEDIATE_DEBIT_NOTE';

export type GateAccessDecision =
  | 'ALLOW_ACTIVE'
  | 'PROVISIONAL_EMERGENCY_PASS'
  | 'DENY_INACTIVE'
  | 'DENY_BLACKLISTED';

export type GuardrailDecision =
  | 'BLOCKED_ROW_CAP'
  | 'BLOCKED_MISSING_CHECKER'
  | 'CANARY_ABORTED'
  | 'APPROVED'
  | 'RESTORED_FROM_PITR';

export interface GstBackfillJob {
  jobId: string;
  incidentRef: string;
  status: BackfillJobStatus;
  settlementMode: BackfillSettlementMode;
  affectedSocieties: number;
  affectedFlats: number;
  processedItems: number;
  totalDeltaPaise: number;
  currentBatchSize: number;
  lastReplicaLagMs: number;
  sleepIntervalMs: number;
  treasurerNotifiedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GstBackfillItem {
  itemId: string;
  jobId: string;
  societyId: number;
  flatId: number;
  unitCode: string;
  originalVoucherId: string;
  billedGstPaise: number;
  expectedGstPaise: number;
  deltaPaise: number;
  debitNoteNumber: string;
  idempotencyKey: string;
  status: string;
}

export interface AdaptiveChunkResult {
  job: GstBackfillJob;
  itemsProcessedInChunk: number;
  aimdAction: string;
}

export interface RfidTagSnapshot {
  tagId: string;
  societyId: number;
  vehicleNumber: string;
  flatUnitCode: string;
  tagStatus: string;
  preIncidentStatus: string;
  blacklisted: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface EmergencyOverride {
  overrideId: string;
  societyId: number;
  featureKey: string;
  enabled: boolean;
  deactivatedSince: string;
  maxRowsGuardrail: number;
  canaryAbortThresholdPct: number;
  activatedBy: string;
  activatedAt: string;
}

export interface GateEvaluation {
  tagId: string;
  societyId: number;
  decision: GateAccessDecision;
  emergencyOverrideApplied: boolean;
  message: string;
}

export interface SurgicalPitrRestoreResult {
  societyId: number;
  restoredCount: number;
  skippedBlacklistedOrUntouched: number;
  overrideAutoCleared: boolean;
  auditDecision: string;
}

export interface BulkMutationGuardrail {
  guardId: string;
  societyId: number;
  operationName: string;
  requestedRows: number;
  canaryRows: number;
  gateDropPct: number;
  makerId: number;
  checkerId?: number | null;
  decision: GuardrailDecision;
  reason: string;
  createdAt: string;
}
