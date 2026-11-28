import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  MenuItem,
  Paper,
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
  getCrossSocietyProfile,
  getFlatDailyHelpHistory,
  recordDailyHelpGateEntry,
  recordDailyHelpGateExit,
  registerMultiSocietyWorker,
} from '../../services/dailyhelp/dailyHelpService';
import type {
  CrossSocietyStaffProfile,
  FlatAttendanceReconciliation,
  StaffGateScanResult,
} from '../../types/dailyHelp';

const COMMUNITY_ID = 101;
const FLAT_ID = 1001;

export function DailyHelpConsolePage(): React.ReactElement {
  const [staffUuid, setStaffUuid] = useState('cook-uuid-42');
  const [displayName, setDisplayName] = useState('Sunita Devi');
  const [category, setCategory] = useState('COOK');
  const [rawPhone, setRawPhone] = useState('9876543210');
  const [gateName, setGateName] = useState('Main Gate');
  const [profile, setProfile] = useState<CrossSocietyStaffProfile | null>(null);
  const [scanResult, setScanResult] = useState<StaffGateScanResult | null>(null);
  const [history, setHistory] = useState<FlatAttendanceReconciliation[]>([]);

  const handleAffiliateWorker = async (): Promise<void> => {
    try {
      const p = await registerMultiSocietyWorker({
        staffUuid,
        displayName,
        primaryCategory: category,
        rawPhone,
        communityId: COMMUNITY_ID,
      });
      setProfile(p);
      setStaffUuid(p.staffUuid);
      toast.success(`Linked ${p.displayName} across ${p.affiliatedCommunities.length} society(ies)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to link worker');
    }
  };

  const handleFetchProfile = async (): Promise<void> => {
    try {
      const p = await getCrossSocietyProfile(staffUuid);
      setProfile(p);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Worker profile lookup failed');
    }
  };

  const handleGateScan = async (direction: 'IN' | 'OUT'): Promise<void> => {
    try {
      const res =
        direction === 'IN'
          ? await recordDailyHelpGateEntry({ communityId: COMMUNITY_ID, staffUuid, gateName })
          : await recordDailyHelpGateExit({ communityId: COMMUNITY_ID, staffUuid, gateName });
      setScanResult(res);
      toast.success(res.message);

      const today = new Date().toISOString().slice(0, 10);
      const hist = await getFlatDailyHelpHistory(COMMUNITY_ID, FLAT_ID, today, today);
      setHistory(hist);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gate scan failed');
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" sx={{ fontWeight: 700 }} gutterBottom>
        Daily Help &amp; Multi-Society Staff Attendance
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Cross-society worker identity (`GlobalStaffProfile`), multi-flat scheduled arrival notifications, and dwell-window attendance tracking.
      </Typography>

      <Box sx={{ display: 'grid', gap: 3 }}>
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="h6" gutterBottom>
            Multi-Society Worker Profile &amp; Affiliation
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 2, mb: 2 }}>
            <TextField label="Staff UUID" value={staffUuid} onChange={(e) => setStaffUuid(e.target.value)} size="small" />
            <TextField label="Worker Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} size="small" />
            <TextField select label="Category" value={category} onChange={(e) => setCategory(e.target.value)} size="small">
              <MenuItem value="MAID">Maid</MenuItem>
              <MenuItem value="COOK">Cook</MenuItem>
              <MenuItem value="DRIVER">Driver</MenuItem>
              <MenuItem value="NANNY">Nanny</MenuItem>
            </TextField>
            <TextField label="Phone (SHA-256 Hashed)" value={rawPhone} onChange={(e) => setRawPhone(e.target.value)} size="small" />
            <Button variant="contained" onClick={handleAffiliateWorker}>Affiliate Worker</Button>
            <Button variant="outlined" onClick={handleFetchProfile}>Lookup Profile</Button>
          </Box>

          {profile && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <Chip label={`${profile.displayName} (${profile.primaryCategory})`} color="primary" />
              <Chip label={`Phone: ${profile.maskedPhone}`} />
              <Chip label={`Rating: ${profile.aggregateRating} (${profile.totalReviews} reviews)`} color="success" />
              {profile.affiliatedCommunities.map((c) => (
                <Chip key={c} label={`Society: ${c}`} variant="outlined" />
              ))}
            </Box>
          )}
        </Paper>

        <Paper sx={{ p: 2.5 }}>
          <Typography variant="h6" gutterBottom>
            Gate Entry/Exit Tracking &amp; Multi-Flat Notification Fan-Out
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
            <TextField label="Gate" value={gateName} onChange={(e) => setGateName(e.target.value)} size="small" />
            <Button variant="contained" color="success" onClick={() => void handleGateScan('IN')}>
              Scan Gate Entry (IN)
            </Button>
            <Button variant="contained" color="warning" onClick={() => void handleGateScan('OUT')}>
              Scan Gate Exit (OUT &amp; Reconcile Dwell)
            </Button>
          </Box>

          {scanResult && (
            <Alert severity="info">
              <strong>State: {scanResult.gateState}</strong> — {scanResult.message} (Notified{' '}
              {scanResult.notifiedResidentsCount} resident(s); Flats: {scanResult.notifiedFlatIds.join(', ') || 'None'})
            </Alert>
          )}
        </Paper>

        <Paper sx={{ p: 2.5 }}>
          <Typography variant="h6" gutterBottom>
            Flat Dwell Attendance History ({history.length})
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Flat</TableCell>
                <TableCell>Worker</TableCell>
                <TableCell>Service</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Dwell / Sched</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((row) => (
                <TableRow key={`${row.contractId}-${row.workDate}`}>
                  <TableCell>Flat {row.flatId}</TableCell>
                  <TableCell>{row.staffName}</TableCell>
                  <TableCell>{row.serviceType}</TableCell>
                  <TableCell>{row.workDate}</TableCell>
                  <TableCell>{row.actualDwellMinutes}/{row.scheduledMinutes} min</TableCell>
                  <TableCell><Chip size="small" label={row.status} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </Box>
    </Container>
  );
}
