import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { toast } from 'sonner';
import { createAdvertiser, listAdvertisers, updateAdvertiserStatus } from '../../services/adtech/adCampaignService';
import type { Advertiser } from '../../types/adtech';

const STATUSES = ['PROSPECT', 'CONTACTED', 'QUALIFIED', 'CONTRACTED', 'ACTIVE', 'REJECTED', 'CLOSED'];

export function AdvertiserWorkspacePage() {
  const [rows, setRows] = useState<Advertiser[]>([]);
  const [form, setForm] = useState({ companyName: '', brandName: '', contactName: '', contactEmail: '', contactPhone: '', websiteUrl: '', businessCategory: '', notes: '' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => { try { setRows(await listAdvertisers()); } catch { setError('Could not load advertisers'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null); setSaving(true);
    try {
      await createAdvertiser(form);
      setForm({ companyName: '', brandName: '', contactName: '', contactEmail: '', contactPhone: '', websiteUrl: '', businessCategory: '', notes: '' });
      toast.success('Advertiser lead added'); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not add advertiser'); }
    finally { setSaving(false); }
  };
  const changeStatus = async (row: Advertiser, status: string) => {
    try { await updateAdvertiserStatus(row.advertiserId, status, row.notes); toast.success('Advertiser status updated'); await load(); }
    catch { toast.error('Could not update advertiser status'); }
  };
  return <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }}>
    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Advertiser pipeline</Typography>
    <Typography sx={{ color: 'text.secondary', mb: 3 }}>Capture inbound interest and move prospects through Mana’s sales qualification process.</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Paper component="form" onSubmit={submit} variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>New advertiser enquiry</Typography>
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Company" value={form.companyName} onChange={e => setForm({ ...form, companyName: e.target.value })} required fullWidth />
          <TextField label="Brand" value={form.brandName} onChange={e => setForm({ ...form, brandName: e.target.value })} required fullWidth />
          <TextField label="Category" value={form.businessCategory} onChange={e => setForm({ ...form, businessCategory: e.target.value })} fullWidth />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Contact name" value={form.contactName} onChange={e => setForm({ ...form, contactName: e.target.value })} required fullWidth />
          <TextField label="Contact email" type="email" value={form.contactEmail} onChange={e => setForm({ ...form, contactEmail: e.target.value })} required fullWidth />
          <TextField label="Contact phone" value={form.contactPhone} onChange={e => setForm({ ...form, contactPhone: e.target.value })} required fullWidth />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Website (HTTPS)" value={form.websiteUrl} onChange={e => setForm({ ...form, websiteUrl: e.target.value })} fullWidth />
          <TextField label="Sales notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} fullWidth />
          <Button type="submit" variant="contained" disabled={saving}>Add prospect</Button>
        </Stack>
      </Stack>
    </Paper>
    <Paper variant="outlined"><Table size="small"><TableHead><TableRow>
      <TableCell>Company / brand</TableCell><TableCell>Contact</TableCell><TableCell>Category</TableCell><TableCell>Status</TableCell>
    </TableRow></TableHead><TableBody>{rows.map(row => <TableRow key={row.advertiserId}>
      <TableCell><b>{row.companyName}</b><br />{row.brandName}</TableCell>
      <TableCell>{row.contactName}<br />{row.contactEmail}<br />{row.contactPhone}</TableCell>
      <TableCell>{row.businessCategory ?? '—'}</TableCell>
      <TableCell><TextField select size="small" value={row.status} onChange={e => void changeStatus(row, e.target.value)}>{STATUSES.map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}</TextField></TableCell>
    </TableRow>)}</TableBody></Table></Paper>
  </Box>;
}
