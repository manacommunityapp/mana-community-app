import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router';
import {
  Box,
  Typography,
  CircularProgress,
  Paper,
  Divider,
  Chip,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@mui/material';
import { getCampaign, getCampaignAudit, getCampaignReport, listCampaignActivations, listCampaignLeads } from '../../services/adtech/adCampaignService';
import { BudgetPaceBar } from '../../components/adtech/BudgetPaceBar';
import { FreqCapIndicator } from '../../components/adtech/FreqCapIndicator';
import type { AdCampaign, CampaignActivation, CampaignAuditEntry, CampaignLead, CampaignReport, CampaignStatus } from '../../types/adtech';
import { CampaignOperationsPanel } from './CampaignOperationsPanel';
import { CreateVoucherDialog } from './CreateVoucherDialog';

function StatusChip({ status }: { status: CampaignStatus }) {
  const map: Record<CampaignStatus, { label: string; color: 'success' | 'warning' | 'error' | 'default' | 'info' }> = {
    ACTIVE:     { label: 'Active',     color: 'success' },
    PAUSED:     { label: 'Paused',     color: 'warning' },
    EXHAUSTED:  { label: 'Exhausted',  color: 'error'   },
    COMPLETED:  { label: 'Completed', color: 'info'    },
    DRAFT:      { label: 'Draft',      color: 'default' },
    SCHEDULED:  { label: 'Scheduled', color: 'info'    },
    IN_REVIEW:  { label: 'In review', color: 'warning' },
  };
  const { label, color } = map[status] ?? { label: status, color: 'default' };
  return <Chip label={label} color={color} sx={{ fontWeight: 600 }} />;
}

export function AdAnalyticsPage() {
  const { campaignId } = useParams<{ campaignId: string }>();
  const [campaign, setCampaign] = useState<AdCampaign | null>(null);
  const [report, setReport] = useState<CampaignReport | null>(null);
  const [audit, setAudit] = useState<CampaignAuditEntry[]>([]);
  const [leads, setLeads] = useState<CampaignLead[]>([]);
  const [activations, setActivations] = useState<CampaignActivation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voucherDialogOpen, setVoucherDialogOpen] = useState(false);

  const load = useCallback(async () => {
    if (!campaignId) {
      setError('No campaign ID provided');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [data, reportData, auditRows, leadRows, activationRows] = await Promise.all([
        getCampaign(campaignId), getCampaignReport(campaignId), getCampaignAudit(campaignId),
        listCampaignLeads(campaignId), listCampaignActivations(campaignId),
      ]);
      setCampaign(data);
      setReport(reportData);
      setAudit(auditRows);
      setLeads(leadRows);
      setActivations(activationRows);
    } catch {
      setError('Failed to load campaign analytics');
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !campaign || !report) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error ?? 'Campaign not found'}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 900, mx: 'auto' }}>
      {/* Campaign header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 3, gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {campaign.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {campaign.brandName} · {campaign.campaignId}
          </Typography>
        </Box>
        <StatusChip status={campaign.status} />
      </Box>

      {/* Budget & Freq Cap */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mb: 3 }}>
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
            Budget Pacing
          </Typography>
          <BudgetPaceBar
            spentPaise={campaign.spentPaise}
            totalBudgetPaise={campaign.totalBudgetPaise}
            isHalted={campaign.status === 'PAUSED' || campaign.status === 'EXHAUSTED'}
          />
          {campaign.dailyCapPaise !== undefined && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Daily cap:{' '}
              {(campaign.dailyCapPaise / 100).toLocaleString('en-IN', {
                style: 'currency',
                currency: 'INR',
                maximumFractionDigits: 0,
              })}
            </Typography>
          )}
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
            Frequency Cap Details
          </Typography>
          <FreqCapIndicator
            impressionCount={0}
            capLimit={campaign.freqCapPerDay}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
            Cap limit: {campaign.freqCapPerDay} impressions / user / day
          </Typography>
        </Paper>
      </Box>

      {/* Targeting */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1.5 }}>
          Targeting
        </Typography>
        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Cities
            </Typography>
            <Typography variant="body2">
              {campaign.targeting.cities?.join(', ') ?? 'All cities'}
            </Typography>
          </Box>
          <Divider orientation="vertical" flexItem />
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Flat Types
            </Typography>
            <Typography variant="body2">
              {campaign.targeting.flatTypes?.join(', ') ?? 'All types'}
            </Typography>
          </Box>
          <Divider orientation="vertical" flexItem />
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Segments
            </Typography>
            <Typography variant="body2">
              {campaign.targeting.segments?.join(', ') ?? 'All segments'}
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 2, mb: 3 }}>
        {[
          ['Billable impressions', report.impressions.toLocaleString('en-IN')],
          ['Unique reach', report.uniqueReach.toLocaleString('en-IN')],
          ['Clicks', report.clicks.toLocaleString('en-IN')],
          ['Click-through rate', `${report.clickThroughRate.toFixed(2)}%`],
          ['Viewable impressions', report.viewableImpressions.toLocaleString('en-IN')],
          ['Average frequency', report.averageFrequency.toFixed(2)],
          ['Opt-in leads', report.leads.toLocaleString('en-IN')],
          ['Offline activations', report.offlineActivations.toLocaleString('en-IN')],
          ['Activation attendance', report.activationAttendance.toLocaleString('en-IN')],
          ['Voucher claims', report.voucherClaims.toLocaleString('en-IN')],
          ['Voucher redemptions', report.voucherRedemptions.toLocaleString('en-IN')],
        ].map(([label, value]) => (
          <Paper key={label} variant="outlined" sx={{ p: 2 }}>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>{value}</Typography>
          </Paper>
        ))}
      </Box>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Recorded spend</Typography>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {(report.spentPaise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })}
            </Typography>
            <Typography variant="caption" color="text.secondary">Results are aggregated across residents; no resident-level data is shown.</Typography>
          </Box>
          <Button variant="outlined" onClick={() => setVoucherDialogOpen(true)}>Create offline offer</Button>
        </Box>
      </Paper>
      <Paper variant="outlined" sx={{ p: 2, mt: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>Placement and community results</Typography>
        <Table size="small"><TableHead><TableRow><TableCell>Placement</TableCell><TableCell>Community</TableCell><TableCell>Impressions</TableCell><TableCell>Viewable</TableCell><TableCell>Reach</TableCell><TableCell>Clicks</TableCell><TableCell>Leads</TableCell><TableCell>Voucher claims</TableCell><TableCell>Redemptions</TableCell><TableCell>Spend</TableCell></TableRow></TableHead>
          <TableBody>{report.breakdowns.map(row => <TableRow key={`${row.placementId}-${row.communityId}`}>
            <TableCell>{row.placementId}</TableCell><TableCell>{row.communityId}</TableCell><TableCell>{row.impressions.toLocaleString('en-IN')}</TableCell><TableCell>{row.viewableImpressions.toLocaleString('en-IN')}</TableCell><TableCell>{row.uniqueReach.toLocaleString('en-IN')}</TableCell><TableCell>{row.clicks.toLocaleString('en-IN')}</TableCell><TableCell>{row.leads.toLocaleString('en-IN')}</TableCell><TableCell>{row.voucherClaims.toLocaleString('en-IN')}</TableCell><TableCell>{row.voucherRedemptions.toLocaleString('en-IN')}</TableCell><TableCell>{(row.spentPaise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' })}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
      </Paper>
      <CampaignOperationsPanel campaign={campaign} audit={audit} leads={leads} activations={activations} onRefresh={load} />
      <CreateVoucherDialog open={voucherDialogOpen} campaign={campaign} onClose={() => setVoucherDialogOpen(false)} />
    </Box>
  );
}
