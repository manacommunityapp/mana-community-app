import apiClient from '../apiClient';
import type {
  AdaptiveChunkResult,
  BulkMutationGuardrail,
  EmergencyOverride,
  GateEvaluation,
  GstBackfillItem,
  GstBackfillJob,
  RfidTagSnapshot,
  SurgicalPitrRestoreResult,
} from '../../types/recovery';

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}

export function computeNextAimdBatch(
  currentBatchSize: number,
  replicaLagMs: number,
  lockWaitCount = 0,
): { nextBatchSize: number; action: string } {
  if (replicaLagMs >= 500 || lockWaitCount > 0) {
    return {
      nextBatchSize: Math.max(20, Math.floor(currentBatchSize / 2)),
      action: 'CIRCUIT_PAUSE_MULTIPLICATIVE_DECREASE',
    };
  }
  if (replicaLagMs >= 200) {
    return {
      nextBatchSize: Math.max(20, Math.floor(currentBatchSize / 2)),
      action: 'THROTTLE_HALVE_BATCH',
    };
  }
  if (replicaLagMs >= 50) {
    return { nextBatchSize: currentBatchSize, action: 'HOLD_STEADY' };
  }
  return {
    nextBatchSize: Math.min(500, currentBatchSize + 25),
    action: 'ADDITIVE_INCREASE',
  };
}

export async function seedGstBackfillDemo(incidentRef = 'INC-GST-UNDERBILL-3D'): Promise<GstBackfillJob> {
  return apiClient.post<GstBackfillJob>('/recovery/backfill/seed-demo', undefined, {
    params: { incidentRef },
  });
}

export async function executeAdaptiveChunk(payload: {
  jobId: string;
  replicaLagMs: number;
  primaryCpuPct: number;
  lockWaitCount: number;
}): Promise<AdaptiveChunkResult> {
  return apiClient.post<AdaptiveChunkResult>('/recovery/backfill/chunk', payload);
}

export async function listBackfillJobs(): Promise<GstBackfillJob[]> {
  return apiClient.get<GstBackfillJob[]>('/recovery/backfill/jobs');
}

export async function listBackfillItems(jobId: string): Promise<GstBackfillItem[]> {
  return apiClient.get<GstBackfillItem[]>(`/recovery/backfill/jobs/${jobId}/items`);
}

export async function simulate815AmCorruption(societyId: number): Promise<RfidTagSnapshot[]> {
  return apiClient.post<RfidTagSnapshot[]>('/recovery/rfid/simulate-corruption', undefined, {
    params: { societyId },
  });
}

export async function toggleEmergencyOverride(payload: {
  societyId: number;
  enabled: boolean;
  deactivatedSince?: string;
  activatedBy: string;
}): Promise<EmergencyOverride> {
  return apiClient.post<EmergencyOverride>('/recovery/rfid/emergency-override', payload);
}

export async function evaluateGateEntry(societyId: number, tagId: string): Promise<GateEvaluation> {
  return apiClient.get<GateEvaluation>('/recovery/rfid/gate-evaluate', {
    params: { societyId, tagId },
  });
}

export async function executeSurgicalPitrRestore(
  societyId: number,
  actorName = 'SRE_PITR',
): Promise<SurgicalPitrRestoreResult> {
  return apiClient.post<SurgicalPitrRestoreResult>('/recovery/rfid/pitr-restore', undefined, {
    params: { societyId, actorName },
  });
}

export async function checkBulkGuardrail(payload: {
  societyId: number;
  operationName: string;
  requestedRows: number;
  canaryRows: number;
  canaryGateDropPct: number;
  makerId: number;
  checkerId?: number;
  reason: string;
}): Promise<BulkMutationGuardrail> {
  return apiClient.post<BulkMutationGuardrail>('/recovery/rfid/guardrail-check', payload);
}

export async function listRfidTags(societyId: number): Promise<RfidTagSnapshot[]> {
  return apiClient.get<RfidTagSnapshot[]>('/recovery/rfid/tags', { params: { societyId } });
}

export async function listGuardrails(societyId: number): Promise<BulkMutationGuardrail[]> {
  return apiClient.get<BulkMutationGuardrail[]>('/recovery/rfid/guardrails', { params: { societyId } });
}
