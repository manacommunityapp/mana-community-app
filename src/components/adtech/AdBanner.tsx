import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Box,
  Skeleton,
  Chip,
  Button,
  Typography,
  Tooltip,
  Avatar,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Checkbox,
  FormControlLabel,
  TextField,
} from '@mui/material';
import { requestAd, fireImpression, fireClick, submitCampaignLead } from '../../services/adtech/adCampaignService';
import type { AdResponse } from '../../types/adtech';

interface AdBannerProps {
  placementId: string;
}

export function AdBanner({ placementId }: AdBannerProps) {
  const [loading, setLoading] = useState(true);
  const [ad, setAd] = useState<AdResponse | null>(null);
  const [leadOpen, setLeadOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [leadNote, setLeadNote] = useState('');
  const [leadSaving, setLeadSaving] = useState(false);
  const [viewable, setViewable] = useState(false);
  const impressionFiredRef = useRef(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const visibleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadAd = useCallback(async () => {
    setLoading(true);
    impressionFiredRef.current = false;

    try {
      const response = await requestAd({ placementId });

      if (!response) {
        setAd(null);
        setLoading(false);
        return;
      }

      const delay = response.budgetPacingDelayMs ?? 0;
      if (delay > 0) {
        setTimeout(() => {
          setAd(response);
          setLoading(false);
        }, delay);
      } else {
        setAd(response);
        setLoading(false);
      }
    } catch {
      setAd(null);
      setLoading(false);
    }
  }, [placementId]);

  useEffect(() => {
    loadAd();
  }, [loadAd]);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || !ad || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        if (!visibleTimerRef.current && !impressionFiredRef.current) {
          visibleTimerRef.current = setTimeout(() => {
            impressionFiredRef.current = true;
            setViewable(true);
            void fireImpression({ impressionId: ad.impressionId, campaignId: ad.campaignId,
              placementId, firedAt: new Date().toISOString(), viewable: true });
          }, 1000);
        }
      } else if (visibleTimerRef.current) {
        clearTimeout(visibleTimerRef.current);
        visibleTimerRef.current = null;
      }
    }, { threshold: [0, 0.5, 1] });
    observer.observe(node);
    return () => { observer.disconnect(); if (visibleTimerRef.current) clearTimeout(visibleTimerRef.current); };
  }, [ad, placementId]);

  const handleCtaClick = useCallback(() => {
    if (!ad) return;
    if (ad.objective === 'LEAD_GENERATION') { setLeadOpen(true); return; }
    if (impressionFiredRef.current) void fireClick(ad.impressionId, ad.campaignId);
    window.open(ad.creative.ctaUrl, '_blank', 'noopener,noreferrer');
  }, [ad]);

  const submitLead = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ad || !viewable || !consent) return;
    setLeadSaving(true);
    try {
      await submitCampaignLead(ad.campaignId, ad.impressionId, true, leadNote.trim() || undefined);
      void fireClick(ad.impressionId, ad.campaignId);
      setLeadOpen(false); setConsent(false); setLeadNote('');
      window.alert('Your request was shared with Mana Community’s campaign team.');
    } catch { window.alert('Could not submit your request. Please try again.'); }
    finally { setLeadSaving(false); }
  };

  if (loading) {
    return (
      <Box sx={{ width: '100%', borderRadius: 2, overflow: 'hidden' }}>
        <Skeleton variant="rectangular" width="100%" height={200} />
        <Box sx={{ p: 1 }}>
          <Skeleton width="40%" height={20} />
          <Skeleton width="60%" height={36} sx={{ mt: 1 }} />
        </Box>
      </Box>
    );
  }

  if (!ad) return null;

  const { creative, freqCapRemaining } = ad;
  const isLastImpression = freqCapRemaining === 1;

  const adBadge = (
    <Chip
      label="Ad"
      variant="outlined"
      size="small"
      sx={{
        fontSize: '0.65rem',
        height: 20,
        bgcolor: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(4px)',
      }}
    />
  );

  return (
    <Box
      ref={cardRef}
      sx={{
        width: '100%',
        borderRadius: 2,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        position: 'relative',
      }}
    >
      {/* Image area */}
      <Box sx={{ position: 'relative' }}>
        {/* Brand logo + name — top-left */}
        {(creative.brandLogoUrl || creative.brandName) && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              bgcolor: 'rgba(255,255,255,0.85)',
              backdropFilter: 'blur(4px)',
              borderRadius: 2,
              px: 1,
              py: 0.5,
              zIndex: 1,
            }}
          >
            {creative.brandLogoUrl && (
              <Avatar
                src={creative.brandLogoUrl}
                alt={creative.brandName ?? 'Brand'}
                sx={{ width: 20, height: 20 }}
              />
            )}
            {creative.brandName && (
              <Typography variant="caption" sx={{ fontWeight: 600, lineHeight: 1 }}>
                {creative.brandName}
              </Typography>
            )}
          </Box>
        )}

        {/* Ad badge — top-right */}
        <Box
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            zIndex: 1,
          }}
        >
          {isLastImpression ? (
            <Tooltip
              title="Last impression today"
              placement="left"
              arrow
            >
              {adBadge}
            </Tooltip>
          ) : (
            adBadge
          )}
        </Box>

        {/* Creative image */}
        <Box
          component="img"
          src={creative.assetUrl}
          alt={creative.headline ?? creative.brandName ?? 'Ad'}
          sx={{
            width: '100%',
            display: 'block',
            objectFit: 'cover',
            maxHeight: 240,
          }}
        />
      </Box>

      {/* CTA area */}
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {creative.headline && (
          <Typography variant="body2" noWrap sx={{ flex: 1, fontWeight: 500 }}>
            {creative.headline}
          </Typography>
        )}
        <Button
          variant="contained"
          size="small"
          onClick={handleCtaClick}
          sx={{ flexShrink: 0 }}
        >
          {creative.ctaText ?? 'Learn More'}
        </Button>
      </Box>
      {ad.objective === 'LEAD_GENERATION' && <Dialog open={leadOpen} onClose={() => setLeadOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={submitLead}>
          <DialogTitle>Request campaign information</DialogTitle>
          <DialogContent>
            <Typography color="text.secondary" sx={{ mb: 2 }}>Mana will share your request with its campaign operations team so they can follow up using your resident account.</Typography>
            {!viewable && <Typography color="warning.main" variant="body2" sx={{ mb: 1 }}>Keep the ad in view for a moment before submitting.</Typography>}
            <TextField label="Optional note" value={leadNote} onChange={e => setLeadNote(e.target.value)} fullWidth multiline minRows={2} slotProps={{ htmlInput: { maxLength: 1000 } }} />
            <FormControlLabel control={<Checkbox checked={consent} onChange={e => setConsent(e.target.checked)} />} label="I agree that Mana Community may contact me about this offer." />
          </DialogContent>
          <DialogActions><Button onClick={() => setLeadOpen(false)}>Cancel</Button><Button type="submit" variant="contained" disabled={!consent || !viewable || leadSaving}>{leadSaving ? 'Sending…' : 'Send request'}</Button></DialogActions>
        </form>
      </Dialog>}
    </Box>
  );
}
