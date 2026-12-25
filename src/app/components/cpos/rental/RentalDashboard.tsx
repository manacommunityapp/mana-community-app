import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Grid, Paper, Typography, Chip, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Alert,
} from '@mui/material';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import BuildIcon from '@mui/icons-material/Build';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { apiClient } from '../../../../services/common/apiClient';
import {
  automationService,
  type CommercialTenantKycAuditResponse,
  type LeaseRentEscalationResponse,
  type CommercialFitoutAuditResponse,
  type TenantChurnRenewalResponse,
} from '../../../../services/automation/automationService';

interface BackendCposLease {
  id: number;
  unitNumber?: string | null;
  tenantName?: string | null;
  tenantPhone?: string | null;
  monthlyRent?: number | null;
  depositAmount?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  daysToExpiry?: number | null;
  renewalStatus?: string | null;
  policeVerification?: boolean | null;
}

interface CommercialLeaseItem {
  id: string;
  tenantName: string;
  tradeName: string;
  tenantPhone: string;
  unit: string;
  monthlyRent: number;
  depositAmount: number;
  expiryDate: string;
  daysToExpiry: number | null;
  renewalStatus: string;
  policeVerification: boolean;
}

function mapBackendLease(raw: BackendCposLease): CommercialLeaseItem {
  const tenantName = raw.tenantName?.trim() || `Tenant #${raw.id}`;
  return {
    id: String(raw.id),
    tenantName,
    tradeName: tenantName,
    tenantPhone: raw.tenantPhone?.trim() || '',
    unit: raw.unitNumber?.trim() || 'Unassigned unit',
    monthlyRent: Number(raw.monthlyRent ?? 0) || 0,
    depositAmount: Number(raw.depositAmount ?? 0) || 0,
    expiryDate: raw.endDate || 'Not set',
    daysToExpiry: raw.daysToExpiry ?? null,
    renewalStatus: raw.renewalStatus || 'ACTIVE',
    policeVerification: Boolean(raw.policeVerification),
  };
}

const RentalDashboard: React.FC = () => {
  const [leases, setLeases] = useState<CommercialLeaseItem[]>([]);
  const [leasesLoading, setLeasesLoading] = useState(true);
  const [leasesError, setLeasesError] = useState<string | null>(null);
  const [selectedLease, setSelectedLease] = useState<CommercialLeaseItem | null>(null);

  const loadLeases = useCallback(async () => {
    setLeasesLoading(true);
    setLeasesError(null);
    try {
      const data = await apiClient.get<BackendCposLease[]>('/cpos/leases');
      const mapped = (Array.isArray(data) ? data : []).map(mapBackendLease);
      setLeases(mapped);
      setSelectedLease((prev) => (prev ? mapped.find((l) => l.id === prev.id) ?? mapped[0] ?? null : mapped[0] ?? null));
    } catch (err) {
      setLeases([]);
      setSelectedLease(null);
      setLeasesError(err instanceof Error ? err.message : 'Unable to load leases from the server.');
    } finally {
      setLeasesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeases();
  }, [loadLeases]);

  const kpiSummary = useMemo(() => {
    const activeCount = leases.length;
    const totalRent = leases.reduce((sum, l) => sum + l.monthlyRent, 0);
    const verifiedCount = leases.filter((l) => l.policeVerification).length;
    const verifiedRate = activeCount > 0 ? `${Math.round((verifiedCount / activeCount) * 100)}%` : '—';
    const expiringSoon = leases.filter((l) => l.daysToExpiry != null && l.daysToExpiry <= 30).length;
    return [
      { label: 'Active Leases', val: activeCount.toLocaleString('en-IN'), color: '#4F6AF5' },
      { label: 'Monthly Rent Roll', val: `₹${totalRent.toLocaleString('en-IN')}`, color: '#10B981' },
      { label: 'Police Verification', val: verifiedRate, color: '#06B6D4' },
      { label: 'Leases Expiring (30 days)', val: String(expiringSoon), color: '#F59E0B' },
    ];
  }, [leases]);

  // 1. Tenant KYC Audit State
  const [kycLoading, setKycLoading] = useState(false);
  const [kycResult, setKycResult] = useState<CommercialTenantKycAuditResponse | null>(null);
  const [kycError, setKycError] = useState<string | null>(null);
  const [kycOpen, setKycOpen] = useState(false);

  // 2. Lease Escalation & GST State
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationResult, setEscalationResult] = useState<LeaseRentEscalationResponse | null>(null);
  const [escalationError, setEscalationError] = useState<string | null>(null);
  const [escalationOpen, setEscalationOpen] = useState(false);

  // 3. Commercial Fitout State
  const [fitoutLoading, setFitoutLoading] = useState(false);
  const [fitoutResult, setFitoutResult] = useState<CommercialFitoutAuditResponse | null>(null);
  const [fitoutError, setFitoutError] = useState<string | null>(null);
  const [fitoutOpen, setFitoutOpen] = useState(false);

  // 4. Tenant Churn & Renewal State
  const [churnLoading, setChurnLoading] = useState(false);
  const [churnResult, setChurnResult] = useState<TenantChurnRenewalResponse | null>(null);
  const [churnError, setChurnError] = useState<string | null>(null);
  const [churnOpen, setChurnOpen] = useState(false);

  // KYC Trigger
  const handleTriggerKyc = async (lease: CommercialLeaseItem) => {
    setSelectedLease(lease);
    setKycResult(null);
    setKycError(null);
    setKycLoading(true);
    setKycOpen(true);
    try {
      const res = await automationService.screenCommercialTenantKyc({
        tenantName: lease.tenantName,
        tradeName: lease.tradeName,
        requestedUnitId: lease.unit,
        proposedMonthlyRent: lease.monthlyRent,
      });
      setKycResult(res);
    } catch (err) {
      setKycError(err instanceof Error ? err.message : 'KYC screening failed.');
    } finally {
      setKycLoading(false);
    }
  };

  // Rent Escalation Trigger
  const handleTriggerEscalation = async (lease: CommercialLeaseItem) => {
    setSelectedLease(lease);
    setEscalationResult(null);
    setEscalationError(null);
    setEscalationLoading(true);
    setEscalationOpen(true);
    try {
      const res = await automationService.calculateLeaseRentEscalation({
        leaseId: lease.id,
        tenantName: lease.tenantName,
        unitNumber: lease.unit,
        currentBaseRent: lease.monthlyRent,
        effectiveDate: lease.expiryDate,
        gstRatePercent: 18,
      });
      setEscalationResult(res);
    } catch (err) {
      setEscalationError(err instanceof Error ? err.message : 'Rent escalation calculation failed.');
    } finally {
      setEscalationLoading(false);
    }
  };

  // Fitout Inspector Trigger
  const handleTriggerFitout = async (lease: CommercialLeaseItem) => {
    setSelectedLease(lease);
    setFitoutResult(null);
    setFitoutError(null);
    setFitoutLoading(true);
    setFitoutOpen(true);
    try {
      const res = await automationService.inspectCommercialFitout({
        unitId: lease.unit,
        tenantName: lease.tenantName,
        fitoutStage: 'PRE_HANDOVER_INSPECTION',
      });
      setFitoutResult(res);
    } catch (err) {
      setFitoutError(err instanceof Error ? err.message : 'Fitout inspection failed.');
    } finally {
      setFitoutLoading(false);
    }
  };

  // Churn & Renewal Trigger
  const handleTriggerChurn = async (lease: CommercialLeaseItem) => {
    setSelectedLease(lease);
    setChurnResult(null);
    setChurnError(null);
    setChurnLoading(true);
    setChurnOpen(true);
    try {
      const res = await automationService.predictTenantChurnRenewal({
        leaseId: lease.id,
        tenantName: lease.tenantName,
        unitId: lease.unit,
        leaseExpiryDate: lease.expiryDate,
        currentRent: lease.monthlyRent,
      });
      setChurnResult(res);
    } catch (err) {
      setChurnError(err instanceof Error ? err.message : 'Tenant renewal prediction failed.');
    } finally {
      setChurnLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1 }}>
            <AttachMoneyIcon sx={{ color: '#10B981' }} /> Commercial Tenancy & Lease CRM
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            Live tenant leases, KYC screening, escalation schedules, fitout audits, and renewal checks
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          <Button
            variant="outlined"
            disabled={!selectedLease}
            onClick={() => selectedLease && handleTriggerKyc(selectedLease)}
            startIcon={<VerifiedUserIcon sx={{ color: '#4F6AF5' }} />}
            sx={{ borderColor: 'rgba(79,106,245,0.4)', color: '#fff', textTransform: 'none' }}
          >
            AI KYC Screener
          </Button>
          <Button
            variant="outlined"
            disabled={!selectedLease}
            onClick={() => selectedLease && handleTriggerEscalation(selectedLease)}
            startIcon={<TrendingUpIcon sx={{ color: '#10B981' }} />}
            sx={{ borderColor: 'rgba(16,185,129,0.4)', color: '#fff', textTransform: 'none' }}
          >
            AI Escalation & GST
          </Button>
          <Button
            variant="outlined"
            disabled={!selectedLease}
            onClick={() => selectedLease && handleTriggerFitout(selectedLease)}
            startIcon={<BuildIcon sx={{ color: '#F59E0B' }} />}
            sx={{ borderColor: 'rgba(245,158,11,0.4)', color: '#fff', textTransform: 'none' }}
          >
            AI Fitout Inspector
          </Button>
          <Button
            variant="outlined"
            disabled={!selectedLease}
            onClick={() => selectedLease && handleTriggerChurn(selectedLease)}
            startIcon={<AutorenewIcon sx={{ color: '#EC4899' }} />}
            sx={{ borderColor: 'rgba(236,72,153,0.4)', color: '#fff', textTransform: 'none' }}
          >
            AI Churn & Renewal
          </Button>
        </Box>
      </Box>

      {leasesError && (
        <Alert
          severity="error"
          action={<Button color="inherit" size="small" onClick={() => void loadLeases()}>Retry</Button>}
        >
          {leasesError}
        </Alert>
      )}

      {/* KPI Stats */}
      <Grid container spacing={2.5}>
        {kpiSummary.map((s, i) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
            <Paper sx={{ p: 2.5, borderRadius: '16px', borderTop: `4px solid ${s.color}`, bgcolor: 'rgba(255,255,255,0.03)' }}>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>{s.label}</Typography>
              <Typography variant="h6" sx={{ color: '#fff', fontWeight: 800, mt: 0.5 }}>{s.val}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Commercial Tenancies Directory */}
      <Paper sx={{ p: 3, borderRadius: '20px', bgcolor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <StorefrontIcon sx={{ color: '#06B6D4' }} /> Commercial Tenancies & Leases
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
              Leases loaded directly from CPOS lease management (`/api/cpos/leases`)
            </Typography>
          </Box>
          <Chip
            label={`${leases.length} Active ${leases.length === 1 ? 'Lease' : 'Leases'}`}
            size="small"
            sx={{ bgcolor: 'rgba(79,106,245,0.15)', color: '#4F6AF5', fontWeight: 700 }}
          />
        </Box>

        {leasesLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress size={32} />
          </Box>
        ) : leases.length === 0 ? (
          <Alert severity="info">No active leases found for this community.</Alert>
        ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ '& th': { color: 'rgba(255,255,255,0.6)', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.1)' } }}>
                <TableCell>Tenant</TableCell>
                <TableCell>Unit & Deposit</TableCell>
                <TableCell>Monthly Rent</TableCell>
                <TableCell>Verification</TableCell>
                <TableCell>Lease Expiry</TableCell>
                <TableCell align="right">AI CRM Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leases.map((lease) => (
                <TableRow
                  key={lease.id}
                  selected={selectedLease?.id === lease.id}
                  onClick={() => setSelectedLease(lease)}
                  sx={{ cursor: 'pointer', '& td': { color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.05)' } }}
                >
                  <TableCell>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.875rem' }}>{lease.tradeName}</Typography>
                    {lease.tenantPhone && (
                      <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>{lease.tenantPhone}</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: '0.85rem' }}>{lease.unit}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>
                      Deposit: ₹{lease.depositAmount.toLocaleString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 700, color: '#10B981' }}>
                      ₹{lease.monthlyRent.toLocaleString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={lease.policeVerification ? 'Police Verified' : 'Pending KYC'}
                      size="small"
                      sx={{
                        bgcolor: lease.policeVerification ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                        color: lease.policeVerification ? '#10B981' : '#F59E0B',
                        fontWeight: 700,
                        fontSize: '0.7rem',
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: '0.85rem' }}>{lease.expiryDate}</Typography>
                    {lease.daysToExpiry != null && lease.daysToExpiry <= 30 && (
                      <Chip label={lease.renewalStatus} size="small" sx={{ bgcolor: 'rgba(245,158,11,0.2)', color: '#F59E0B', fontSize: '0.65rem', height: 18 }} />
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={(e) => { e.stopPropagation(); void handleTriggerKyc(lease); }}
                        sx={{ fontSize: '0.7rem', py: 0.25, px: 1, borderColor: 'rgba(79,106,245,0.4)', color: '#818CF8', textTransform: 'none' }}
                      >
                        KYC
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={(e) => { e.stopPropagation(); void handleTriggerEscalation(lease); }}
                        sx={{ fontSize: '0.7rem', py: 0.25, px: 1, borderColor: 'rgba(16,185,129,0.4)', color: '#34D399', textTransform: 'none' }}
                      >
                        Escalation
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={(e) => { e.stopPropagation(); void handleTriggerFitout(lease); }}
                        sx={{ fontSize: '0.7rem', py: 0.25, px: 1, borderColor: 'rgba(245,158,11,0.4)', color: '#FBBF24', textTransform: 'none' }}
                      >
                        Fitout
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={(e) => { e.stopPropagation(); void handleTriggerChurn(lease); }}
                        sx={{ fontSize: '0.7rem', py: 0.25, px: 1, borderColor: 'rgba(236,72,153,0.4)', color: '#F472B6', textTransform: 'none' }}
                      >
                        Renewal
                      </Button>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </Paper>

      {/* ── 1. AI Tenant KYC Audit Dialog ────────────────────────────── */}
      <Dialog open={kycOpen} onClose={() => setKycOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <VerifiedUserIcon sx={{ color: '#4F6AF5' }} />
          AI Commercial Tenant KYC Screener
        </DialogTitle>
        <DialogContent dividers>
          {kycLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size={36} />
            </Box>
          ) : kycError ? (
            <Alert severity="error">{kycError}</Alert>
          ) : kycResult ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedLease?.tradeName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Unit: {selectedLease?.unit}</Typography>
                </Box>
                <Chip
                  label={kycResult.verificationStatus}
                  color={kycResult.verificationStatus === 'VERIFIED' ? 'success' : 'warning'}
                  sx={{ fontWeight: 800 }}
                />
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Corporate Risk Score</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#10B981' }}>{kycResult.riskScore} / 100</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Security Deposit Policy</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>{kycResult.recommendedSecurityDepositMonths} Months</Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Chip icon={<CheckCircleIcon />} label={`GSTIN: ${kycResult.gstinStatus}`} size="small" color="success" variant="outlined" />
                <Chip icon={<CheckCircleIcon />} label={`CIN: ${kycResult.cinStatus}`} size="small" color="success" variant="outlined" />
                <Chip label={`Litigation: ${kycResult.litigationFlags?.length === 0 ? 'Clear' : 'Pending'}`} size="small" variant="outlined" />
              </Box>

              {kycResult.recommendations && kycResult.recommendations.length > 0 && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                    Lease Risk Governance Directives
                  </Typography>
                  <Box component="ul" sx={{ pl: 2, m: 0.5, fontSize: '0.85rem' }}>
                    {kycResult.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <Alert severity="info">No audit data available</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setKycOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── 2. AI Rent Escalation & GST Dialog ────────────────────────── */}
      <Dialog open={escalationOpen} onClose={() => setEscalationOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TrendingUpIcon sx={{ color: '#10B981' }} />
          AI Lease Rent Escalation & GST Schedule
        </DialogTitle>
        <DialogContent dividers>
          {escalationLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size={36} />
            </Box>
          ) : escalationError ? (
            <Alert severity="error">{escalationError}</Alert>
          ) : escalationResult ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedLease?.tradeName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Unit {selectedLease?.unit}</Typography>
                </Box>
              </Box>

              <Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">New Escalated Base Rent</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>₹{escalationResult.newBaseRent?.toLocaleString('en-IN')}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">CAM Charges</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>₹{escalationResult.camChargesTotal?.toLocaleString('en-IN')}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">GST (18% CGST + SGST)</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#F59E0B' }}>₹{escalationResult.gstAmount?.toLocaleString('en-IN')}</Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">Total Monthly Payable</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: '#10B981' }}>₹{escalationResult.totalMonthlyPayable?.toLocaleString('en-IN')}</Typography>
                  </Grid>
                </Grid>
              </Paper>

              {escalationResult.annualSchedule && escalationResult.annualSchedule.length > 0 && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                    Multi-Year Forward Escalation Schedule
                  </Typography>
                  <Table size="small" sx={{ mt: 1 }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Year</TableCell>
                        <TableCell>Base Rent</TableCell>
                        <TableCell>CAM</TableCell>
                        <TableCell>Monthly Total (incl GST)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {escalationResult.annualSchedule.map((s) => (
                        <TableRow key={s.year}>
                          <TableCell sx={{ fontWeight: 700 }}>Year {s.year}</TableCell>
                          <TableCell>₹{s.baseRent?.toLocaleString('en-IN')}</TableCell>
                          <TableCell>₹{s.cam?.toLocaleString('en-IN')}</TableCell>
                          <TableCell sx={{ fontWeight: 800, color: '#10B981' }}>₹{s.totalMonthly?.toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              )}
            </Box>
          ) : (
            <Alert severity="info">No calculation data available</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEscalationOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── 3. AI Commercial Fitout Inspector Dialog ──────────────────── */}
      <Dialog open={fitoutOpen} onClose={() => setFitoutOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <BuildIcon sx={{ color: '#F59E0B' }} />
          AI Commercial Unit Fitout Compliance Audit
        </DialogTitle>
        <DialogContent dividers>
          {fitoutLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size={36} />
            </Box>
          ) : fitoutError ? (
            <Alert severity="error">{fitoutError}</Alert>
          ) : fitoutResult ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedLease?.tradeName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Unit: {selectedLease?.unit}</Typography>
                </Box>
                <Chip
                  label={fitoutResult.fitoutStatus}
                  color={fitoutResult.fitoutStatus === 'APPROVED' ? 'success' : 'warning'}
                  sx={{ fontWeight: 800 }}
                />
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Fitout Compliance Score</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#10B981' }}>{fitoutResult.complianceScore} / 100</Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Next Inspection Date</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{fitoutResult.nextInspectionDate}</Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Chip
                  icon={<CheckCircleIcon />}
                  label={`Fire Safety NOC: ${fitoutResult.fireSafetyApproved ? 'Approved' : 'Pending'}`}
                  size="small"
                  color={fitoutResult.fireSafetyApproved ? 'success' : 'warning'}
                  variant="outlined"
                />
                <Chip
                  icon={<CheckCircleIcon />}
                  label={`Structural Clearance: ${fitoutResult.structuralClearance ? 'Certified' : 'Pending'}`}
                  size="small"
                  color={fitoutResult.structuralClearance ? 'success' : 'warning'}
                  variant="outlined"
                />
              </Box>

              {fitoutResult.passedItems && fitoutResult.passedItems.length > 0 && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                    Passed Technical Checklist ({fitoutResult.passedItems.length})
                  </Typography>
                  <Box component="ul" sx={{ pl: 2, m: 0.5, fontSize: '0.85rem' }}>
                    {fitoutResult.passedItems.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <Alert severity="info">No fitout inspection data</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFitoutOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── 4. AI Tenant Churn & Renewal Predictor Dialog ──────────────── */}
      <Dialog open={churnOpen} onClose={() => setChurnOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AutorenewIcon sx={{ color: '#EC4899' }} />
          AI Tenant Retention & Churn Predictor
        </DialogTitle>
        <DialogContent dividers>
          {churnLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size={36} />
            </Box>
          ) : churnError ? (
            <Alert severity="error">{churnError}</Alert>
          ) : churnResult ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{selectedLease?.tradeName}</Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Expiry: {selectedLease?.expiryDate}</Typography>
                </Box>
                <Chip
                  label={`${churnResult.churnRisk} CHURN RISK`}
                  color={churnResult.churnRisk === 'LOW' ? 'success' : churnResult.churnRisk === 'MODERATE' ? 'warning' : 'error'}
                  sx={{ fontWeight: 800 }}
                />
              </Box>

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Renewal Likelihood</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: (churnResult.renewalLikelihoodPercent ?? 0) > 70 ? '#10B981' : '#F59E0B' }}>
                      {churnResult.renewalLikelihoodPercent}%
                    </Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                    <Typography variant="caption" color="text.secondary">Estimated Vacancy Loss</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#EF4444' }}>
                      ₹{churnResult.predictedVacancyLoss?.toLocaleString('en-IN')}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              {churnResult.suggestedIncentives && churnResult.suggestedIncentives.length > 0 && (
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                    AI Recommended Retention Incentives
                  </Typography>
                  <Box component="ul" sx={{ pl: 2, m: 0.5, fontSize: '0.85rem' }}>
                    {churnResult.suggestedIncentives.map((inc, i) => (
                      <li key={i}>{inc}</li>
                    ))}
                  </Box>
                </Box>
              )}

              {churnResult.recommendedAccountAction && (
                <Alert severity={churnResult.churnRisk === 'LOW' ? 'success' : 'info'} sx={{ fontSize: '0.85rem' }}>
                  <strong>Account Executive Action:</strong> {churnResult.recommendedAccountAction}
                </Alert>
              )}
            </Box>
          ) : (
            <Alert severity="info">No prediction data available</Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setChurnOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RentalDashboard;
