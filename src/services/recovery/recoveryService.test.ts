import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../apiClient';
import {
  checkBulkGuardrail,
  computeNextAimdBatch,
  evaluateGateEntry,
  executeAdaptiveChunk,
} from './recoveryService';

vi.mock('../apiClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('recoveryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('computes AIMD batch adjustments cleanly from replication lag', () => {
    expect(computeNextAimdBatch(100, 15)).toEqual({
      nextBatchSize: 125,
      action: 'ADDITIVE_INCREASE',
    });
    expect(computeNextAimdBatch(100, 620)).toEqual({
      nextBatchSize: 50,
      action: 'CIRCUIT_PAUSE_MULTIPLICATIVE_DECREASE',
    });
  });

  it('invokes adaptive chunk, RFID gate emergency check, and bulk guardrail APIs', async () => {
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      itemsProcessedInChunk: 0,
      aimdAction: 'CIRCUIT_PAUSE_MULTIPLICATIVE_DECREASE',
      job: { status: 'PAUSED_REPLICA_LAG', currentBatchSize: 50 },
    });
    const chunk = await executeAdaptiveChunk({
      jobId: 'job-1',
      replicaLagMs: 650,
      primaryCpuPct: 45,
      lockWaitCount: 0,
    });
    expect(chunk.job.status).toBe('PAUSED_REPLICA_LAG');

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      decision: 'PROVISIONAL_EMERGENCY_PASS',
      emergencyOverrideApplied: true,
    });
    const gate = await evaluateGateEntry(1, 'RFID-1-0001');
    expect(gate.decision).toBe('PROVISIONAL_EMERGENCY_PASS');

    vi.mocked(apiClient.post).mockResolvedValueOnce({
      decision: 'CANARY_ABORTED',
    });
    const guard = await checkBulkGuardrail({
      societyId: 1,
      operationName: 'RFID_DEACTIVATE',
      requestedRows: 4000,
      canaryRows: 10,
      canaryGateDropPct: 12,
      makerId: 101,
      checkerId: 102,
      reason: 'Canary drop test',
    });
    expect(guard.decision).toBe('CANARY_ABORTED');
  });
});
