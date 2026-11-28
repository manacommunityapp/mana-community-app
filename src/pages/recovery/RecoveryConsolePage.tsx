import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import {
  checkBulkGuardrail,
  evaluateGateEntry,
  executeAdaptiveChunk,
  executeSurgicalPitrRestore,
  formatRupees,
  listBackfillItems,
  listBackfillJobs,
  listGuardrails,
  listRfidTags,
  seedGstBackfillDemo,
  simulate815AmCorruption,
  toggleEmergencyOverride,
} from '../../services/recovery/recoveryService';
import type {
  BulkMutationGuardrail,
  GateEvaluation,
  GstBackfillItem,
  GstBackfillJob,
  RfidTagSnapshot,
} from '../../types/recovery';

const SOCIETY_ID = 1;

export function RecoveryConsolePage(): React.ReactElement {
  const [tab, setTab] = useState(0);

  // Tab 0: Adaptive GST Backfill
  const [jobs, setJobs] = useState<GstBackfillJob[]>([]);
  const [selectedItems, setSelectedItems] = useState<GstBackfillItem[]>([]);
  const [replicaLagMs, setReplicaLagMs] = useState('25');
  const [primaryCpuPct, setPrimaryCpuPct] = useState('40');
  const [lastAimdMsg, setLastAimdMsg] = useState<string | null>(null);

  // Tab 1: 8:15 AM RFID Bulk Corruption Mitigation & PITR
  const [tags, setTags] = useState<RfidTagSnapshot[]>([]);
  const [gateEval, setGateEval] = useState<GateEvaluation | null>(null);
  const [guardrails, setGuardrails] = useState<BulkMutationGuardrail[]>([]);

  const loadAll = useCallback(async (): Promise<void> => {
    try {
      const [jList, tList, gList] = await Promise.all([
        listBackfillJobs(),
        listRfidTags(SOCIETY_ID),
        listGuardrails(SOCIETY_ID),
      ]);
      setJobs(jList);
      setTags(tList);
      setGuardrails(gList);
      if (jList[0]) {
        const items = await listBackfillItems(jList[0].jobId);
        setSelectedItems(items);
      }
    } catch {
      // Backend optional in offline preview
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSeedGstDemo = async (): Promise<void> => {
    try {
      const job = await seedGstBackfillDemo('INC-GST-UNDERBILL-3D');
      toast.success(`Staged dry-run manifest: ${job.affectedFlats} flats across ${job.affectedSocieties} societies`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to seed GST backfill');
    }
  };

  const handleRunChunk = async (jobId: string): Promise<void> => {
    try {
      const res = await executeAdaptiveChunk({
        jobId,
        replicaLagMs: Number(replicaLagMs || '0'),
        primaryCpuPct: Number(primaryCpuPct || '0'),
        lockWaitCount: 0,
      });
      setLastAimdMsg(`${res.aimdAction}: processed ${res.itemsProcessedInChunk} debit notes (batch=${res.job.currentBatchSize}, sleep=${res.job.sleepIntervalMs}ms)`);
      toast.info(res.aimdAction);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chunk execution failed');
    }
  };

  const handleSimulate815 = async (): Promise<void> => {
    try {
      await simulate815AmCorruption(SOCIETY_ID);
      toast.error('Simulated 8:15 AM bug: resident RFID tags marked INACTIVE');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Simulation failed');
    }
  };

  const handleEmergencyFlag = async (enabled: boolean): Promise<void> => {
    try {
      await toggleEmergencyOverride({
        societyId: SOCIETY_ID,
        enabled,
        activatedBy: 'ONCALL_SRE',
      });
      toast.success(`rfid.emergency_recovery_mode = ${String(enabled)}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to toggle override');
    }
  };

  const handleCheckGate = async (tagId: string): Promise<void> => {
    try {
      const res = await evaluateGateEntry(SOCIETY_ID, tagId);
      setGateEval(res);
      toast.info(`${tagId}: ${res.decision}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gate check failed');
    }
  };

  const handlePitrRestore = async (): Promise<void> => {
    try {
      const res = await executeSurgicalPitrRestore(SOCIETY_ID);
      toast.success(`Surgical PITR restored ${res.restoredCount} tags (skipped ${res.skippedBlacklistedOrUntouched})`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'PITR restore failed');
    }
  };

  const handleTestGuardrail = async (canaryDropPct: number): Promise<void> => {
    try {
      const res = await checkBulkGuardrail({
        societyId: SOCIETY_ID,
        operationName: 'RFID_DEACTIVATE',
        requestedRows: 4000,
        canaryRows: 10,
        canaryGateDropPct: canaryDropPct,
        makerId: 101,
        checkerId: canaryDropPct === 0 ? undefined : 102,
        reason: canaryDropPct === 0 ? 'Unapproved bulk job' : 'Canary rollout validation',
      });
      toast.warning(`${res.decision}: ${res.reason}`);
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Guardrail test failed');
    }
  };

  const activeJob = jobs[0];

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }} gutterBottom>
        Data Corruption Recovery, Backfills &amp; Operational Hygiene
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        AIMD replica-lag-aware GST debit-note backfills, 8:15 AM RFID gate emergency fail-soft override, and surgical PITR restoration.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Safe GST Debit-Note Backfill (AIMD Lag Throttle)" />
        <Tab label="8:15 AM RFID Corruption & Surgical PITR" />
      </Tabs>

      {tab === 0 && (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 2 }}>
              <Button variant="contained" onClick={handleSeedGstDemo}>
                Stage Dry-Run GST Manifest
              </Button>
              <TextField
                label="Replica Lag (ms)"
                value={replicaLagMs}
                onChange={(e) => setReplicaLagMs(e.target.value)}
                size="small"
              />
              <TextField
                label="Primary CPU (%)"
                value={primaryCpuPct}
                onChange={(e) => setPrimaryCpuPct(e.target.value)}
                size="small"
              />
              {activeJob && (
                <Button variant="outlined" onClick={() => void handleRunChunk(activeJob.jobId)}>
                  Execute Adaptive Chunk
                </Button>
              )}
            </Box>

            {lastAimdMsg && <Alert severity="info" sx={{ mb: 2 }}>{lastAimdMsg}</Alert>}

            {activeJob && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                <Chip label={`Status: ${activeJob.status}`} color={activeJob.status === 'PAUSED_REPLICA_LAG' ? 'error' : 'primary'} />
                <Chip label={`Progress: ${activeJob.processedItems}/${activeJob.affectedFlats} flats`} color="success" />
                <Chip label={`Batch Size: ${activeJob.currentBatchSize}`} />
                <Chip label={`Total Delta: ${formatRupees(activeJob.totalDeltaPaise)}`} />
                <Chip label={`Treasurers Notified: ${activeJob.treasurerNotifiedCount}/${activeJob.affectedSocieties}`} />
              </Box>
            )}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" gutterBottom>Idempotent Debit Note Manifest ({selectedItems.length})</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Debit Note #</TableCell>
                  <TableCell>Unit</TableCell>
                  <TableCell>Billed GST</TableCell>
                  <TableCell>Expected GST</TableCell>
                  <TableCell>Delta</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedItems.slice(0, 15).map((item) => (
                  <TableRow key={item.itemId}>
                    <TableCell>{item.debitNoteNumber}</TableCell>
                    <TableCell>{item.unitCode}</TableCell>
                    <TableCell>{formatRupees(item.billedGstPaise)}</TableCell>
                    <TableCell>{formatRupees(item.expectedGstPaise)}</TableCell>
                    <TableCell>{formatRupees(item.deltaPaise)}</TableCell>
                    <TableCell><Chip size="small" label={item.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Box>
      )}

      {tab === 1 && (
        <Box sx={{ display: 'grid', gap: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
              <Button variant="outlined" color="error" onClick={handleSimulate815}>
                Simulate 8:15 AM Bulk INACTIVE Bug
              </Button>
              <Button variant="contained" color="warning" onClick={() => void handleEmergencyFlag(true)}>
                Enable Emergency Gate Override (&lt;60s)
              </Button>
              <Button variant="contained" color="success" onClick={handlePitrRestore}>
                Run Surgical PITR Restore
              </Button>
              <Button variant="outlined" onClick={() => void handleCheckGate('RFID-1-0001')}>
                Test Resident Gate Scan
              </Button>
              <Button variant="outlined" onClick={() => void handleCheckGate('RFID-1-0010')}>
                Test Blacklisted Tag Scan
              </Button>
            </Box>

            {gateEval && (
              <Alert severity={gateEval.decision === 'DENY_BLACKLISTED' || gateEval.decision === 'DENY_INACTIVE' ? 'error' : 'success'}>
                <strong>{gateEval.tagId} → {gateEval.decision}</strong> — {gateEval.message}
              </Alert>
            )}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Blast-Radius Guardrails &amp; Canary Circuit Breaker</Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button size="small" variant="outlined" onClick={() => void handleTestGuardrail(0)}>
                  Test Row-Cap Block (4,000 rows)
                </Button>
                <Button size="small" variant="outlined" color="warning" onClick={() => void handleTestGuardrail(14)}>
                  Test Canary Auto-Abort (14% drop)
                </Button>
              </Box>
            </Box>
            {guardrails.map((g) => (
              <Typography key={g.guardId} variant="body2" sx={{ mb: 0.5 }}>
                • <strong>{g.decision}</strong> — {g.reason}
              </Typography>
            ))}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="h6" gutterBottom>Township RFID Snapshot State ({tags.length})</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Tag ID</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Flat</TableCell>
                  <TableCell>Pre-Incident</TableCell>
                  <TableCell>Live Status</TableCell>
                  <TableCell>Blacklist</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tags.map((t) => (
                  <TableRow key={t.tagId}>
                    <TableCell>{t.tagId}</TableCell>
                    <TableCell>{t.vehicleNumber}</TableCell>
                    <TableCell>{t.flatUnitCode}</TableCell>
                    <TableCell>{t.preIncidentStatus}</TableCell>
                    <TableCell><Chip size="small" label={t.tagStatus} color={t.tagStatus === 'ACTIVE' ? 'success' : 'error'} /></TableCell>
                    <TableCell>{t.blacklisted ? 'BLACKLISTED' : 'CLEAR'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </Box>
      )}
    </Container>
  );
}
