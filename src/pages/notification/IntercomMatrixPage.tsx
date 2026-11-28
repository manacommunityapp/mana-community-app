import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  FormControlLabel,
  MenuItem,
  Paper,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import {
  evaluateOemWakeup,
  executeCascadeProbe,
  executeFamilyRace,
} from '../../services/notification/intercomMatrixService';
import type {
  AppLifecycleState,
  ChannelMatrixProbeResult,
  FamilyResolutionRaceResult,
  OemVendor,
  OemWakeupEvaluationResult,
} from '../../types/intercomMatrix';

export function IntercomMatrixPage(): React.ReactElement {
  const [tab, setTab] = useState(0);

  // Tab 0: Multi-Channel Cascade
  const [iceConnected, setIceConnected] = useState(false);
  const [packetLossPct, setPacketLossPct] = useState('22');
  const [pstnDtmf, setPstnDtmf] = useState('1');
  const [cascadeResult, setCascadeResult] = useState<ChannelMatrixProbeResult | null>(null);

  // Tab 1: Concurrent Family Resolution Race
  const [raceResult, setRaceResult] = useState<FamilyResolutionRaceResult | null>(null);

  // Tab 2: OEM Battery & Background Matrix
  const [oemVendor, setOemVendor] = useState<OemVendor>('XIAOMI_MIUI');
  const [appState, setAppState] = useState<AppLifecycleState>('KILLED_APP');
  const [autostart, setAutostart] = useState(false);
  const [oemResult, setOemResult] = useState<OemWakeupEvaluationResult | null>(null);

  const handleCascadeProbe = async (): Promise<void> => {
    try {
      const res = await executeCascadeProbe({
        communityId: 1,
        flatNumber: 'A-402',
        visitorName: 'Swiggy Rider',
        residentPhone: '9876543210',
        iceConnected,
        iceConnectionDurationMs: iceConnected ? 800 : 1850,
        packetLossPct: Number(packetLossPct || '0'),
        jitterMs: iceConnected ? 20 : 140,
        pstnDtmf: pstnDtmf || undefined,
      });
      setCascadeResult(res);
      toast.success(`Resolved via ${res.resolvedChannel} (${res.resolvedOutcome})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cascade probe failed');
    }
  };

  const handleFamilyRace = async (): Promise<void> => {
    try {
      const res = await executeFamilyRace({
        communityId: 1,
        flatNumber: 'B-902',
        visitorName: 'Urban Company',
        firstDeviceId: 'DEV-WIFE-IOS',
        firstDecision: 'APPROVE',
        secondDeviceId: 'DEV-HUSBAND-XIAOMI',
        secondDecision: 'DENY',
      });
      setRaceResult(res);
      toast.success(`Winner: ${res.winningDeviceId} (${res.winningDecision})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Family race test failed');
    }
  };

  const handleOemCheck = async (): Promise<void> => {
    try {
      const res = await evaluateOemWakeup({
        oemVendor,
        appState,
        fcmHighPriority: true,
        fcmTtlSeconds: 15,
        apnsVoipPushType: oemVendor === 'APPLE_IOS',
        oemAutostartWhitelisted: autostart,
        dozeExempted: autostart,
      });
      setOemResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'OEM evaluation failed');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }} gutterBottom>
        Real-Time Notifications &amp; e-Intercom Matrix Lab
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Verify FCM/APNs/WebRTC/PSTN-IVR/WhatsApp cascade, millisecond Approve-vs-Deny races, and Xiaomi/Vivo/Oppo/Samsung Doze wakeups.
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Multi-Channel Cascade" />
        <Tab label="Concurrent Family Race" />
        <Tab label="OEM Battery & Background Matrix" />
      </Tabs>

      {tab === 0 && (
        <Paper sx={{ p: 2.5, display: 'grid', gap: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
            <FormControlLabel
              control={<Switch checked={iceConnected} onChange={(e) => setIceConnected(e.target.checked)} />}
              label="WebRTC ICE Healthy"
            />
            <TextField label="Packet Loss %" value={packetLossPct} onChange={(e) => setPacketLossPct(e.target.value)} size="small" />
            <TextField select label="PSTN IVR DTMF" value={pstnDtmf} onChange={(e) => setPstnDtmf(e.target.value)} size="small">
              <MenuItem value="1">Press 1 (Approve)</MenuItem>
              <MenuItem value="2">Press 2 (Deny)</MenuItem>
              <MenuItem value="">No Answer (WhatsApp/SMS Fallback)</MenuItem>
            </TextField>
            <Button variant="contained" onClick={handleCascadeProbe}>Run Cascade Probe</Button>
          </Box>
          {cascadeResult && (
            <Alert severity="info">
              <strong>{cascadeResult.resolvedChannel} → {cascadeResult.resolvedOutcome}</strong>
              {cascadeResult.cascadeAuditLog.map((line) => (
                <Typography key={line} variant="body2">• {line}</Typography>
              ))}
            </Alert>
          )}
        </Paper>
      )}

      {tab === 1 && (
        <Paper sx={{ p: 2.5, display: 'grid', gap: 2 }}>
          <Button variant="contained" onClick={handleFamilyRace} sx={{ width: 'fit-content' }}>
            Simulate Millisecond Approve vs Deny Race
          </Button>
          {raceResult && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <Chip label={`Winner: ${raceResult.winningDeviceId} (${raceResult.winningDecision})`} color="success" />
              <Chip label={`Loser Rejected: ${String(raceResult.secondAttemptRejected)}`} color="primary" />
              <Chip label={`Still Ringing: ${raceResult.stillRingingDeviceCount}`} />
              <Chip label={`Missed-Call Badges: ${raceResult.missedCallBadgesCreated}`} />
              <Chip label={`Dismissal: ${raceResult.dismissalLatencyMs} ms`} />
            </Box>
          )}
        </Paper>
      )}

      {tab === 2 && (
        <Paper sx={{ p: 2.5, display: 'grid', gap: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
            <TextField select label="OEM Device" value={oemVendor} onChange={(e) => setOemVendor(e.target.value as OemVendor)} size="small">
              <MenuItem value="XIAOMI_MIUI">Xiaomi (MIUI)</MenuItem>
              <MenuItem value="VIVO_ORIGINOS">Vivo (OriginOS/Funtouch)</MenuItem>
              <MenuItem value="OPPO_COLOROS">Oppo (ColorOS)</MenuItem>
              <MenuItem value="SAMSUNG_ONEUI">Samsung (OneUI Deep Sleep)</MenuItem>
              <MenuItem value="STOCK_ANDROID">Stock Android (Doze)</MenuItem>
              <MenuItem value="APPLE_IOS">Apple iOS (CallKit / PushKit)</MenuItem>
            </TextField>
            <TextField select label="App State" value={appState} onChange={(e) => setAppState(e.target.value as AppLifecycleState)} size="small">
              <MenuItem value="FOREGROUND">Foreground</MenuItem>
              <MenuItem value="BACKGROUND">Background</MenuItem>
              <MenuItem value="KILLED_APP">Killed App (Force Stopped)</MenuItem>
              <MenuItem value="ANDROID_DOZE">Android Doze Mode</MenuItem>
              <MenuItem value="OEM_BATTERY_SAVER">Aggressive OEM Battery Saver</MenuItem>
            </TextField>
            <FormControlLabel
              control={<Switch checked={autostart} onChange={(e) => setAutostart(e.target.checked)} />}
              label="Autostart & Battery Exemption Enabled"
            />
            <Button variant="contained" onClick={handleOemCheck}>Evaluate Wakeup Matrix</Button>
          </Box>
          {oemResult && (
            <Alert severity={oemResult.reliablePushWakeup ? 'success' : 'warning'}>
              <strong>Fallback: {oemResult.recommendedFallbackChannel}</strong> (Push Reliable:{' '}
              {String(oemResult.reliablePushWakeup)})
              {oemResult.diagnostics.map((d) => (
                <Typography key={d} variant="body2">• {d}</Typography>
              ))}
            </Alert>
          )}
        </Paper>
      )}
    </Container>
  );
}
