import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Divider, Paper, Stack, TextField, Typography } from '@mui/material';
import { KioskScannerPanel } from '../../components/voucher/KioskScannerPanel';
import { provisionKioskDevice } from '../../services/adtech/voucherService';

const KIOSK_ID_KEY = 'mana-kiosk-id';
const KIOSK_SECRET_KEY = 'mana-kiosk-secret';

export default function KioskPage(): React.ReactElement {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [kioskId, setKioskId] = useState(() => sessionStorage.getItem(KIOSK_ID_KEY) ?? '');
  const [kioskSecret, setKioskSecret] = useState(() => sessionStorage.getItem(KIOSK_SECRET_KEY) ?? '');
  const [deviceIdInput, setDeviceIdInput] = useState(kioskId);
  const [secretInput, setSecretInput] = useState(kioskSecret);
  const [communityId, setCommunityId] = useState('');
  const [label, setLabel] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [provisioning, setProvisioning] = useState(false);

  useEffect(() => {
    const handleOnline = (): void => setIsOnline(true);
    const handleOffline = (): void => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => { window.removeEventListener('online', handleOnline); window.removeEventListener('offline', handleOffline); };
  }, []);

  const connect = () => {
    if (!deviceIdInput.trim() || !secretInput.trim()) { setError('Enter the kiosk ID and its secret.'); return; }
    sessionStorage.setItem(KIOSK_ID_KEY, deviceIdInput.trim());
    sessionStorage.setItem(KIOSK_SECRET_KEY, secretInput.trim());
    setKioskId(deviceIdInput.trim()); setKioskSecret(secretInput.trim()); setError(null); setNotice(null);
  };

  const provision = async (event: React.FormEvent) => {
    event.preventDefault(); setProvisioning(true); setError(null); setNotice(null);
    try {
      const credential = await provisionKioskDevice({ kioskId: deviceIdInput.trim(), communityId: Number(communityId), label: label.trim() || undefined });
      setDeviceIdInput(credential.kioskId); setSecretInput(credential.secret);
      setKioskId(credential.kioskId); setKioskSecret(credential.secret);
      sessionStorage.setItem(KIOSK_ID_KEY, credential.kioskId); sessionStorage.setItem(KIOSK_SECRET_KEY, credential.secret);
      setNotice('Device provisioned. Its secret is stored in this browser session and is shown only once.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not provision kiosk'); }
    finally { setProvisioning(false); }
  };

  return <Box sx={{ minHeight: '100vh', bgcolor: '#0a0a0a', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', px: 2, py: 4 }}>
    <Box sx={{ textAlign: 'center', mb: 3 }}>
      <Typography variant="h4" sx={{ color: '#fff', letterSpacing: 1, fontWeight: 800 }}>🎁 Community Activation Kiosk</Typography>
      <Typography variant="subtitle1" sx={{ color: 'rgba(255,255,255,0.6)', mt: 0.5 }}>Authenticated online redemption; offline voucher scanning is unavailable</Typography>
      {kioskId && <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace' }}>{kioskId}</Typography>}
    </Box>
    <Paper variant="outlined" sx={{ width: '100%', maxWidth: 720, p: 2, mb: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Connect or provision a device</Typography>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 1 }}>{notice}</Alert>}
      <Stack component="form" onSubmit={provision} spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField label="Kiosk ID" value={deviceIdInput} onChange={e => setDeviceIdInput(e.target.value)} required fullWidth />
          <TextField label="Community ID" type="number" value={communityId} onChange={e => setCommunityId(e.target.value)} required fullWidth />
          <TextField label="Device label" value={label} onChange={e => setLabel(e.target.value)} fullWidth />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField label="Device secret" type="password" value={secretInput} onChange={e => setSecretInput(e.target.value)} required fullWidth />
          <Button variant="outlined" onClick={connect}>Connect existing</Button>
          <Button variant="contained" type="submit" disabled={provisioning}>{provisioning ? 'Provisioning…' : 'Provision / rotate secret'}</Button>
        </Stack>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Provisioning requires an admin account. Treat the device secret like a password; rotating it disables the previous secret.</Typography>
    </Paper>
    <Divider sx={{ width: '100%', maxWidth: 720, borderColor: 'rgba(255,255,255,0.12)', mb: 3 }} />
    {kioskId && kioskSecret ? <Paper sx={{ width: '100%', maxWidth: 720, bgcolor: '#fff', color: '#111', borderRadius: 3, overflow: 'hidden' }}>
      <KioskScannerPanel kioskId={kioskId} kioskSecret={kioskSecret} isOnline={isOnline} />
    </Paper> : <Alert severity="info" sx={{ width: '100%', maxWidth: 720 }}>Connect a provisioned kiosk device to begin scanning.</Alert>}
  </Box>;
}
