import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { toast } from 'sonner';
import { decideCommunityPlacement, listCommunityInventory, listPlacements, requestCommunityPlacement } from '../../services/adtech/adCampaignService';
import type { AdPlacement, CommunityInventory } from '../../types/adtech';

export function CommunityInventoryPage() {
  const [rows, setRows] = useState<CommunityInventory[]>([]);
  const [placements, setPlacements] = useState<AdPlacement[]>([]);
  const [rate, setRate] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { try { const [inventory, catalog] = await Promise.all([listCommunityInventory(), listPlacements()]); setRows(inventory); setPlacements(catalog); } catch { setError('Could not load community inventory'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const request = async () => {
    try { await requestCommunityPlacement({ placementId: placements[0]?.placementId ?? 'community_feed' }); toast.success('Participation request sent for the active community'); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not request placement'); }
  };
  const decide = async (row: CommunityInventory, status: string) => {
    try { await decideCommunityPlacement(row.communityId, row.placementId, status, rate[row.communityId] ? Math.round(Number(rate[row.communityId]) * 100) : row.minimumCpmPaise); toast.success(`Community placement ${status.toLowerCase()}`); await load(); }
    catch { toast.error('Could not update community placement'); }
  };
  return <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1100, mx: 'auto' }}>
    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Community placement inventory</Typography>
    <Typography sx={{ color: 'text.secondary', mb: 3 }}>Only communities that approve a placement are eligible for resident ad delivery.</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: 'center' }}><Button variant="outlined" onClick={() => void request()}>Request participation for active community</Button><Typography variant="caption" color="text.secondary">Current placement inventory: {placements.map(p => `${p.name} (${p.widthPx}×${p.heightPx})`).join(', ') || 'loading'}</Typography></Stack>
    <Paper variant="outlined"><Table size="small"><TableHead><TableRow>
      <TableCell>Community ID</TableCell><TableCell>Placement</TableCell><TableCell>Status</TableCell><TableCell>Minimum CPM (₹)</TableCell><TableCell align="right">Decision</TableCell>
    </TableRow></TableHead><TableBody>{rows.map(row => <TableRow key={`${row.communityId}-${row.placementId}`}>
      <TableCell>{row.communityId}</TableCell><TableCell>{row.placementId}</TableCell><TableCell>{row.participationStatus}</TableCell>
      <TableCell><TextField size="small" type="number" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} value={rate[row.communityId] ?? (row.minimumCpmPaise == null ? '' : String(row.minimumCpmPaise / 100))} onChange={e => setRate({ ...rate, [row.communityId]: e.target.value })} /></TableCell>
      <TableCell align="right"><Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}><Button size="small" onClick={() => void decide(row, 'APPROVED')}>Approve</Button><Button size="small" color="warning" onClick={() => void decide(row, 'PAUSED')}>Pause</Button><Button size="small" color="error" onClick={() => void decide(row, 'REJECTED')}>Reject</Button></Stack></TableCell>
    </TableRow>)}</TableBody></Table></Paper>
  </Box>;
}
