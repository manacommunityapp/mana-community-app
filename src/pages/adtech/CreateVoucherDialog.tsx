import React, { useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { toast } from 'sonner';
import { createCampaignVoucher } from '../../services/adtech/voucherService';
import type { AdCampaign } from '../../types/adtech';

interface CreateVoucherDialogProps {
  open: boolean;
  campaign: AdCampaign;
  onClose: () => void;
}

function toLocalInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function CreateVoucherDialog({ open, campaign, onClose }: CreateVoucherDialogProps) {
  const [societyId, setSocietyId] = useState('');
  const [productName, setProductName] = useState('');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [validFrom, setValidFrom] = useState(() => toLocalInput(campaign.startAt));
  const [validUntil, setValidUntil] = useState(() => toLocalInput(campaign.endAt));
  const [maxClaims, setMaxClaims] = useState('');
  const [kioskLocation, setKioskLocation] = useState('');
  const [kioskOpenFrom, setKioskOpenFrom] = useState('');
  const [kioskOpenUntil, setKioskOpenUntil] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!/^\d+$/.test(societyId.trim()) || !productName.trim()) {
      setError('Enter a Mana community ID and offer name.');
      return;
    }
    setSaving(true);
    try {
      await createCampaignVoucher({
        campaignId: campaign.campaignId,
        productName: productName.trim(),
        productImageUrl: productImageUrl.trim() || undefined,
        description: description.trim() || undefined,
        societyId: societyId.trim(),
        validFrom: new Date(validFrom).toISOString(),
        validUntil: new Date(validUntil).toISOString(),
        maxClaims: maxClaims.trim() ? Number.parseInt(maxClaims, 10) : undefined,
        kioskLocation: kioskLocation.trim() || undefined,
        kioskOpenFrom: kioskOpenFrom.trim() || undefined,
        kioskOpenUntil: kioskOpenUntil.trim() || undefined,
      });
      toast.success('Community voucher offer created');
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create voucher offer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>Create offline offer</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info">This offer is signed for QR redemption at an approved community kiosk.</Alert>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Community ID" value={societyId} onChange={(event) => setSocietyId(event.target.value)} required />
            <TextField label="Offer / product name" value={productName} onChange={(event) => setProductName(event.target.value)} required slotProps={{ htmlInput: { maxLength: 255 } }} />
            <TextField label="Description" value={description} onChange={(event) => setDescription(event.target.value)} multiline minRows={2} slotProps={{ htmlInput: { maxLength: 5000 } }} />
            <TextField label="Product image URL (HTTPS)" value={productImageUrl} onChange={(event) => setProductImageUrl(event.target.value)} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Valid from" type="datetime-local" value={validFrom} onChange={(event) => setValidFrom(event.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Valid until" type="datetime-local" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} required fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
            <TextField label="Maximum claims (optional)" type="number" value={maxClaims} onChange={(event) => setMaxClaims(event.target.value)} slotProps={{ htmlInput: { min: 0 } }} />
            <TextField label="Kiosk location" value={kioskLocation} onChange={(event) => setKioskLocation(event.target.value)} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Kiosk opens" type="time" value={kioskOpenFrom} onChange={(event) => setKioskOpenFrom(event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Kiosk closes" type="time" value={kioskOpenUntil} onChange={(event) => setKioskOpenUntil(event.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Create offer'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}