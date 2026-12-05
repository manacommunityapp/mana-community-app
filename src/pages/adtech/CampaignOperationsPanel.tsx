import React, { useState } from 'react';
import { Alert, Box, Button, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { toast } from 'sonner';
import { createCampaignActivation, updateCampaignActivation, updateCampaignLead } from '../../services/adtech/adCampaignService';
import type { AdCampaign, CampaignActivation, CampaignAuditEntry, CampaignLead } from '../../types/adtech';

interface Props {
  campaign: AdCampaign;
  audit: CampaignAuditEntry[];
  leads: CampaignLead[];
  activations: CampaignActivation[];
  onRefresh: () => Promise<void>;
}

function toLocal(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function CampaignOperationsPanel({ campaign, audit, leads, activations, onRefresh }: Props) {
  const [communityId, setCommunityId] = useState(campaign.targeting.societyIds?.[0] ?? '');
  const [activationType, setActivationType] = useState('SAMPLING');
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState(() => toLocal(campaign.startAt));
  const [endsAt, setEndsAt] = useState(() => toLocal(campaign.endAt));
  const [expected, setExpected] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const schedule = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError(null);
    try {
      await createCampaignActivation(campaign.campaignId, {
        communityId: Number(communityId), activationType, title: title.trim(),
        startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(),
        expectedAttendance: expected.trim() ? Number(expected) : undefined, operationalNotes: notes.trim() || undefined,
      });
      toast.success('Offline activation scheduled'); setTitle(''); setExpected(''); setNotes(''); await onRefresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not schedule activation'); }
    finally { setSaving(false); }
  };

  const markActivationComplete = async (activation: CampaignActivation) => {
    const raw = window.prompt('Actual attendance (optional)', activation.actualAttendance?.toString() ?? '');
    if (raw === null) return;
    const actualAttendance = raw.trim() ? Number(raw) : undefined;
    if (actualAttendance !== undefined && (!Number.isInteger(actualAttendance) || actualAttendance < 0)) { toast.error('Enter a non-negative whole number'); return; }
    try { await updateCampaignActivation(activation.activationId, { status: 'COMPLETED', actualAttendance }); toast.success('Activation reconciled'); await onRefresh(); }
    catch { toast.error('Could not reconcile activation'); }
  };

  return <Box sx={{ mt: 3, display: 'grid', gap: 2 }}>
    <Paper component="form" onSubmit={schedule} variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Offline activation schedule</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Stack spacing={2}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Community ID" type="number" value={communityId} onChange={e => setCommunityId(e.target.value)} required fullWidth />
          <TextField select label="Activation type" value={activationType} onChange={e => setActivationType(e.target.value)} fullWidth>
            {['SAMPLING', 'BRAND_EVENT', 'STORE_VISIT', 'TEST_DRIVE', 'QR_KIOSK'].map(type => <MenuItem key={type} value={type}>{type.replaceAll('_', ' ')}</MenuItem>)}
          </TextField>
          <TextField label="Title" value={title} onChange={e => setTitle(e.target.value)} required fullWidth />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField label="Starts" type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="Ends" type="datetime-local" value={endsAt} onChange={e => setEndsAt(e.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="Expected attendance" type="number" value={expected} onChange={e => setExpected(e.target.value)} slotProps={{ htmlInput: { min: 0 } }} fullWidth />
          <TextField label="Operational notes" value={notes} onChange={e => setNotes(e.target.value)} fullWidth />
          <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Schedule'}</Button>
        </Stack>
      </Stack>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Activations and reconciliation</Typography>
      <Table size="small"><TableHead><TableRow><TableCell>Event</TableCell><TableCell>Community</TableCell><TableCell>Date</TableCell><TableCell>Attendance</TableCell><TableCell>Status</TableCell><TableCell /></TableRow></TableHead>
        <TableBody>{activations.map(a => <TableRow key={a.activationId}><TableCell>{a.title}<br /><Typography variant="caption">{a.activationType}</Typography></TableCell><TableCell>{a.communityId}</TableCell><TableCell>{new Date(a.startsAt).toLocaleString()}</TableCell><TableCell>{a.actualAttendance ?? '—'} / {a.expectedAttendance ?? '—'}</TableCell><TableCell>{a.status}</TableCell><TableCell>{a.status !== 'COMPLETED' && a.status !== 'CANCELLED' && <Button size="small" onClick={() => void markActivationComplete(a)}>Reconcile</Button>}</TableCell></TableRow>)}</TableBody>
      </Table>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Opt-in leads</Typography>
      <Typography variant="caption" color="text.secondary">Resident identifiers remain in Mana’s operations workspace; campaign-level reporting is aggregate.</Typography>
      <Table size="small"><TableHead><TableRow><TableCell>Resident ID</TableCell><TableCell>Community</TableCell><TableCell>Submitted</TableCell><TableCell>Sales status</TableCell></TableRow></TableHead>
        <TableBody>{leads.map(lead => <TableRow key={lead.leadId}><TableCell>{lead.residentId}</TableCell><TableCell>{lead.communityId}</TableCell><TableCell>{new Date(lead.createdAt).toLocaleString()}</TableCell><TableCell><TextField select size="small" value={lead.status} onChange={e => void updateCampaignLead(lead.leadId, e.target.value).then(onRefresh).catch(() => toast.error('Could not update lead'))}>{['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED'].map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}</TextField></TableCell></TableRow>)}</TableBody>
      </Table>
    </Paper>
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Campaign audit history</Typography>
      <Table size="small"><TableHead><TableRow><TableCell>When</TableCell><TableCell>Action</TableCell><TableCell>State change</TableCell><TableCell>Operator</TableCell><TableCell>Detail</TableCell></TableRow></TableHead>
        <TableBody>{audit.map((entry, index) => <TableRow key={`${entry.action}-${entry.occurredAt}-${index}`}><TableCell>{new Date(entry.occurredAt).toLocaleString()}</TableCell><TableCell>{entry.action}</TableCell><TableCell>{entry.previousStatus ?? '—'} → {entry.newStatus ?? '—'}</TableCell><TableCell>{entry.actorId ?? 'System'}</TableCell><TableCell>{entry.detail ?? '—'}</TableCell></TableRow>)}</TableBody>
      </Table>
    </Paper>
  </Box>;
}
