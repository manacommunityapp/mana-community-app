import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { toast } from 'sonner';
import { createCampaign } from '../../services/adtech/adCampaignService';
import type { AdCampaign, Advertiser, AdCreativeType, AdPlacement, CampaignObjective, CreateCampaignPayload } from '../../types/adtech';

interface CreateCampaignDialogProps {
  open: boolean;
  placements: AdPlacement[];
  advertisers: Advertiser[];
  onClose: () => void;
  onCreated: (campaign: AdCampaign) => void;
}

function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function CreateCampaignDialog({ open, placements, advertisers, onClose, onCreated }: CreateCampaignDialogProps) {
  const initialStart = useMemo(() => toLocalInput(new Date(Date.now() + 10 * 60_000)), []);
  const initialEnd = useMemo(() => toLocalInput(new Date(Date.now() + 30 * 24 * 60 * 60_000)), []);
  const [advertiserId, setAdvertiserId] = useState('');
  const [objective, setObjective] = useState<CampaignObjective>('AWARENESS');
  const [briefSummary, setBriefSummary] = useState('');
  const [placementId, setPlacementId] = useState('community_feed');
  const [name, setName] = useState('');
  const [budgetRupees, setBudgetRupees] = useState('');
  const [cpmRupees, setCpmRupees] = useState('');
  const [dailyCapRupees, setDailyCapRupees] = useState('');
  const [freqCap, setFreqCap] = useState('3');
  const [startAt, setStartAt] = useState(initialStart);
  const [endAt, setEndAt] = useState(initialEnd);
  const [cities, setCities] = useState('');
  const [societyIds, setSocietyIds] = useState('');
  const [creativeType, setCreativeType] = useState<AdCreativeType>('BANNER');
  const [assetUrl, setAssetUrl] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [ctaText, setCtaText] = useState('Learn more');
  const [headline, setHeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const qualifiedAdvertisers = advertisers.filter(a => ['QUALIFIED', 'CONTRACTED', 'ACTIVE'].includes(a.status));
  const selectedPlacement = placements.find(p => p.placementId === placementId) ?? placements[0];

  const reset = () => {
    setAdvertiserId(''); setObjective('AWARENESS'); setBriefSummary(''); setPlacementId(placements[0]?.placementId ?? 'community_feed');
    setName(''); setBudgetRupees(''); setCpmRupees('');
    setDailyCapRupees(''); setFreqCap('3'); setCities(''); setSocietyIds('');
    setCreativeType('BANNER'); setAssetUrl(''); setCtaUrl(''); setCtaText('Learn more');
    setHeadline(''); setStartAt(initialStart); setEndAt(initialEnd); setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const budget = Number(budgetRupees);
    const cpm = Number(cpmRupees);
    const daily = dailyCapRupees.trim() ? Number(dailyCapRupees) : null;
    if (!Number.isFinite(budget) || budget <= 0 || !Number.isFinite(cpm) || cpm <= 0
        || (daily !== null && (!Number.isFinite(daily) || daily <= 0))) {
      setError('Enter a positive budget and CPM. Daily budget must be positive when provided.');
      return;
    }
    if (selectedPlacement && cpm * 100 < selectedPlacement.minimumCpmPaise) {
      setError(`The selected placement rate card requires at least ₹${(selectedPlacement.minimumCpmPaise / 100).toFixed(2)} CPM.`);
      return;
    }
    if (!advertiserId || !selectedPlacement) { setError('Choose a qualified advertiser and placement.'); return; }
    const payload: CreateCampaignPayload = {
      advertiserId, name: name.trim(), objective, briefSummary: briefSummary.trim() || undefined,
      totalBudgetPaise: Math.round(budget * 100), cpmPaise: Math.round(cpm * 100),
      dailyCapPaise: daily === null ? undefined : Math.round(daily * 100),
      freqCapPerDay: Math.max(1, Math.min(50, Number.parseInt(freqCap, 10) || 3)),
      startAt: new Date(startAt).toISOString(), endAt: new Date(endAt).toISOString(),
      targeting: {
        cities: cities.split(',').map((item) => item.trim()).filter(Boolean),
        societyIds: societyIds.split(',').map((item) => item.trim()).filter(Boolean),
        placements: [selectedPlacement.placementId],
      },
      creative: {
        type: creativeType, assetUrl: assetUrl.trim(), ctaUrl: ctaUrl.trim(),
        ctaText: ctaText.trim(), headline: headline.trim(), weight: 100,
      },
    };
    setSubmitting(true);
    try {
      const campaign = await createCampaign(payload);
      toast.success('Draft campaign created. Submit it for review when ready.');
      onCreated(campaign);
      reset();
      onClose();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not create campaign';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} fullWidth maxWidth="md">
      <form onSubmit={submit}>
        <DialogTitle>Create sponsored campaign</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField select label="Qualified advertiser" value={advertiserId} onChange={e => setAdvertiserId(e.target.value)} required fullWidth>
              {qualifiedAdvertisers.map(a => <MenuItem key={a.advertiserId} value={a.advertiserId}>{a.brandName} · {a.companyName}</MenuItem>)}
            </TextField>
            {qualifiedAdvertisers.length === 0 && <Alert severity="info">Add an advertiser and qualify the account in Advertiser pipeline before creating campaigns.</Alert>}
            <TextField label="Campaign name" value={name} onChange={(e) => setName(e.target.value)} required fullWidth slotProps={{ htmlInput: { maxLength: 300 } }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField select label="Campaign outcome" value={objective} onChange={e => setObjective(e.target.value as CampaignObjective)} fullWidth>
                {(['AWARENESS', 'LEAD_GENERATION', 'STORE_VISITS', 'TEST_DRIVES', 'CONVERSIONS', 'OFFLINE_ACTIVATION'] as CampaignObjective[]).map(value => <MenuItem key={value} value={value}>{value.replaceAll('_', ' ')}</MenuItem>)}
              </TextField>
              <TextField select label="Placement" value={selectedPlacement?.placementId ?? ''} onChange={e => setPlacementId(e.target.value)} fullWidth>
                {placements.filter(p => p.residentActionSafe).map(p => <MenuItem key={p.placementId} value={p.placementId}>{p.name} · {p.widthPx}×{p.heightPx}</MenuItem>)}
              </TextField>
            </Stack>
            <TextField label="Campaign brief" value={briefSummary} onChange={e => setBriefSummary(e.target.value)} multiline minRows={2} fullWidth slotProps={{ htmlInput: { maxLength: 5000 } }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Total budget (₹)" type="number" value={budgetRupees} onChange={(e) => setBudgetRupees(e.target.value)} required fullWidth slotProps={{ htmlInput: { min: 1, step: '0.01' } }} />
              <TextField label="CPM (₹ per 1,000 impressions)" type="number" value={cpmRupees} onChange={(e) => setCpmRupees(e.target.value)} required fullWidth helperText={selectedPlacement ? `Rate card minimum ₹${(selectedPlacement.minimumCpmPaise / 100).toFixed(2)}` : undefined} slotProps={{ htmlInput: { min: selectedPlacement ? selectedPlacement.minimumCpmPaise / 100 : 0.01, step: '0.01' } }} />
              <TextField label="Daily cap (₹, optional)" type="number" value={dailyCapRupees} onChange={(e) => setDailyCapRupees(e.target.value)} fullWidth slotProps={{ htmlInput: { min: 0.01, step: '0.01' } }} />
              <TextField label="Daily frequency cap" type="number" value={freqCap} onChange={(e) => setFreqCap(e.target.value)} required fullWidth slotProps={{ htmlInput: { min: 1, max: 50 } }} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Starts" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Ends" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
            <TextField label="Cities (comma-separated, optional)" value={cities} onChange={(e) => setCities(e.target.value)} fullWidth />
            <TextField label="Community IDs (comma-separated, optional)" value={societyIds} onChange={(e) => setSocietyIds(e.target.value)} fullWidth helperText="Use verified Mana community IDs." />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField select label="Creative format" value={creativeType} onChange={(e) => setCreativeType(e.target.value as AdCreativeType)} fullWidth>
                {(selectedPlacement?.supportedCreativeTypes ?? []).map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
              </TextField>
              <TextField label="Headline" value={headline} onChange={(e) => setHeadline(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: 300 } }} />
            </Stack>
            <TextField label="Creative image URL (HTTPS)" value={assetUrl} onChange={(e) => setAssetUrl(e.target.value)} required fullWidth />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="CTA destination URL (HTTPS)" value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} required fullWidth />
              <TextField label="CTA label" value={ctaText} onChange={(e) => setCtaText(e.target.value)} fullWidth slotProps={{ htmlInput: { maxLength: 100 } }} />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={submitting || placements.length === 0 || qualifiedAdvertisers.length === 0}>
            {submitting ? 'Saving…' : 'Create draft'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
