import React, { useEffect, useState } from 'react';
import {
  FileCheck, Shield, Calendar, AlertTriangle, Play, CheckCircle, XCircle,
  Clock, DollarSign, Wrench, Building, ArrowRight, BarChart3, ChevronRight,
  Zap, Settings, Users, Package, TrendingUp, Bell
} from 'lucide-react';
import type {
  MatchResult, ApprovalStepResult, ApprovalWorkflow, VendorInvoice,
  PurchaseOrder, AmcContract, ExpiryAlert, MaintenanceSchedule,
  MatchSummary, AmcDashboard
} from '../../../services/procurement/vendorProcurementService';
import * as api from '../../../services/procurement/vendorProcurementService';
import { useTenantContext } from '../../../contexts/TenantContext';
import { ProcurementSourcingPanel } from './ProcurementSourcingPanel';

type Tab = 'sourcing' | 'matching' | 'amc';

export function VendorProcurementDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('matching');

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'sourcing', label: 'Requests & Quotes', icon: <Users size={18} /> },
    { key: 'matching', label: 'Three-Way Matching & Approvals', icon: <FileCheck size={18} /> },
    { key: 'amc', label: 'AMC & Preventive Maintenance', icon: <Settings size={18} /> },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Package className="text-indigo-600" size={28} />
          Vendor Procurement & AMC Management
        </h1>
        <p className="text-gray-500 mt-1">Three-way matching, maker-checker approvals, preventive maintenance scheduling</p>
      </div>

      <div className="flex gap-2 mb-6 border-b overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>{tab.icon} {tab.label}</button>
        ))}
      </div>

      {activeTab === 'sourcing' && <ProcurementSourcingPanel />}
      {activeTab === 'matching' && <MatchingPanel />}
      {activeTab === 'amc' && <AmcPanel />}
    </div>
  );
}

function MatchingPanel() {
  const { communityId } = useTenantContext();
  const [invoices, setInvoices] = useState<VendorInvoice[]>([]);
  const [invoiceId, setInvoiceId] = useState<number | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [approvals, setApprovals] = useState<ApprovalWorkflow[]>([]);
  const [approvalResult, setApprovalResult] = useState<ApprovalStepResult | null>(null);
  const [summary, setSummary] = useState<MatchSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!communityId) {
      setInvoices([]);
      setApprovals([]);
      setSummary(null);
      setError('Community scope is unavailable. Sign in to a community to view procurement records.');
      return () => { active = false; };
    }
    setInvoices([]);
    setApprovals([]);
    setSummary(null);
    setMatchResult(null);
    setApprovalResult(null);
    setInvoiceId(null);
    setLoading(true);
    setError(null);
    Promise.all([api.getInvoices(communityId), api.getAllApprovals(communityId), api.getMatchSummary(communityId)])
      .then(([rows, approvalRows, matchSummary]) => {
        if (!active) return;
        setInvoices(rows);
        setApprovals(approvalRows);
        setSummary(matchSummary);
        setInvoiceId((current) => current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null);
      })
      .catch(() => {
        if (!active) return;
        setInvoices([]);
        setApprovals([]);
        setSummary(null);
        setError('Procurement data could not be loaded. Check the community connection and try again.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [communityId]);

  const handleMatch = async () => {
    if (!invoiceId || !communityId) return;
    setLoading(true);
    setError(null);
    setMatchResult(null);
    setApprovalResult(null);
    try {
      const r = await api.performMatch(invoiceId);
      setMatchResult(r);
    } catch {
      setError('The invoice match failed. No successful result is being shown.');
      setLoading(false);
      return;
    }
    try {
      const [approvalRows, matchSummary] = await Promise.all([
        api.getAllApprovals(communityId), api.getMatchSummary(communityId),
      ]);
      setApprovals(approvalRows);
      setSummary(matchSummary);
      setError(null);
    } catch {
      setError('The match was recorded, but the updated approvals and summary could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (wfId: number) => {
    setError(null);
    setLoading(true);
    let result: ApprovalStepResult;
    try {
      result = await api.processApproval(wfId, true, 'Approved after verification');
    } catch {
      setError('Approval was not recorded. Refresh and confirm you still have the required approval role.');
      setLoading(false);
      return;
    }
    setApprovalResult(result);
    try {
      if (communityId) setApprovals(await api.getAllApprovals(communityId));
    } catch {
      setError('Approval was recorded, but the approval queue could not be refreshed.');
    } finally {
      setLoading(false);
    }
  };

  const levelColors: Record<string, string> = {
    ESTATE_MANAGER: 'bg-blue-100 text-blue-800',
    TREASURER: 'bg-purple-100 text-purple-800',
    SECRETARY: 'bg-amber-100 text-amber-800',
  };

  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard icon={<FileCheck />} label="Total Invoices" value={summary.totalInvoices.toString()} color="indigo" />
          <StatCard icon={<CheckCircle />} label="Matched" value={summary.matched.toString()} color="green" />
          <StatCard icon={<XCircle />} label="Failed" value={summary.failed.toString()} color="red" />
          <StatCard icon={<Clock />} label="Pending Match" value={summary.pendingMatch.toString()} color="amber" />
          <StatCard icon={<Shield />} label="Pending Approval" value={summary.pendingApproval.toString()} color="purple" />
        </div>
      )}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><FileCheck size={20} className="text-indigo-600" /> PO → GRN → Invoice Three-Way Match</h3>
        <p className="text-sm text-gray-500 mb-4">Verify Purchase Order against Goods Receipt Note against Vendor Invoice. Amounts above ₹50,000 require sequential sign-off: Estate Manager → Treasurer → Secretary.</p>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <select value={invoiceId ?? ''} onChange={(event) => {
            setInvoiceId(event.target.value ? Number(event.target.value) : null);
            setMatchResult(null);
            setApprovalResult(null);
            setError(null);
          }} disabled={loading || invoices.length === 0}
            className="min-w-64 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100">
            {invoices.length === 0 ? <option value="">No vendor invoices available</option> : invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} · ₹{invoice.invoiceAmount.toLocaleString()}</option>
            ))}
          </select>
          <button onClick={handleMatch} disabled={loading || !invoiceId}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
            <FileCheck size={16} /> {loading ? 'Working…' : 'Run Three-Way Match'}
          </button>
          <span className="text-xs text-gray-500">{invoices.length} invoice(s) in this community</span>
        </div>
        {error && <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}
        {!loading && invoices.length === 0 && !error && <p className="text-sm text-gray-500">No vendor invoices are recorded for this community.</p>}

        {matchResult && (
          <div className={`mt-4 rounded-lg p-4 border ${matchResult.matched ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 mb-2">
              {matchResult.matched ? <CheckCircle className="text-green-600" size={20} /> : <XCircle className="text-red-600" size={20} />}
              <span className="font-semibold">{matchResult.resultType.replace(/_/g, ' ')}</span>
            </div>
            <p className="text-sm text-gray-700">{matchResult.details}</p>
          </div>
        )}
      </div>

      {approvals.length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Shield size={20} className="text-indigo-600" /> Maker-Checker Approval Pipeline</h3>
          <div className="flex items-center gap-2 mb-4 text-sm">
            {['ESTATE_MANAGER', 'TREASURER', 'SECRETARY'].map((level, i) => (
              <React.Fragment key={level}>
                <span className={`px-3 py-1 rounded-lg font-medium ${levelColors[level]}`}>{level.replace('_', ' ')}</span>
                {i < 2 && <ArrowRight size={16} className="text-gray-400" />}
              </React.Fragment>
            ))}
          </div>

          {approvals.map(wf => (
            <div key={wf.id} className="bg-gray-50 rounded-lg p-4 mb-3">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="text-sm font-medium">Invoice: {wf.invoiceNumber}</div>
                  <div className="text-xs text-gray-500">PO: {wf.poNumber} | Amount: ₹{wf.amount.toLocaleString()}</div>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  wf.status === 'FULLY_APPROVED' ? 'bg-green-100 text-green-800' :
                  wf.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                  'bg-amber-100 text-amber-800'
                }`}>{wf.status.replace(/_/g, ' ')}</span>
              </div>

              <div className="flex gap-2">
                {['ESTATE_MANAGER', 'TREASURER', 'SECRETARY'].map(level => {
                  const done = (level === 'ESTATE_MANAGER' && wf.estateManagerApprovedAt) ||
                               (level === 'TREASURER' && wf.treasurerApprovedAt) ||
                               (level === 'SECRETARY' && wf.secretaryApprovedAt);
                  const isCurrent = wf.currentLevel === level && wf.status !== 'FULLY_APPROVED' && wf.status !== 'REJECTED';
                  return (
                    <div key={level} className={`flex-1 rounded-lg p-2 text-center text-xs ${
                      done ? 'bg-green-100 text-green-800' : isCurrent ? 'bg-indigo-100 text-indigo-800 ring-2 ring-indigo-300' : 'bg-gray-200 text-gray-500'
                    }`}>
                      <div className="font-medium">{level.replace('_', ' ')}</div>
                      {done && <div className="mt-1"><CheckCircle size={14} className="inline" /> Approved</div>}
                      {isCurrent && (
                        <button onClick={() => handleApprove(wf.id)}
                          className="mt-1 bg-indigo-600 text-white px-2 py-0.5 rounded text-[10px] hover:bg-indigo-700">
                          Approve
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {approvalResult && (
            <div className={`mt-3 rounded-lg p-3 text-sm ${approvalResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {approvalResult.message}
            </div>
          )}
        </div>
      )}

      <WorkflowCard />
    </div>
  );
}

function AmcPanel() {
  const { communityId } = useTenantContext();
  const [contracts, setContracts] = useState<AmcContract[]>([]);
  const [alerts, setAlerts] = useState<ExpiryAlert[]>([]);
  const [schedules, setSchedules] = useState<MaintenanceSchedule[]>([]);
  const [dashboard, setDashboard] = useState<AmcDashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setContracts([]);
    setAlerts([]);
    setSchedules([]);
    setDashboard(null);
    setError(null);
  }, [communityId]);

  const handleLoadContracts = async () => {
    if (!communityId) {
      setError('Community scope is unavailable. Sign in to a community to view AMC contracts.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [c, a, d] = await Promise.all([
        api.getContracts(communityId), api.getExpiryAlerts(communityId), api.getAmcDashboard(communityId),
      ]);
      setContracts(c); setAlerts(a); setDashboard(d);
    } catch {
      setContracts([]); setAlerts([]); setDashboard(null);
      setError('AMC contracts could not be loaded for this community. Sample data is not shown.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!communityId) return;
    setLoading(true);
    setError(null);
    try {
      await api.generateSchedules(communityId, 3);
      const s = await api.getUpcomingMaintenance(communityId, 90);
      setSchedules(s);
    } catch {
      setSchedules([]);
      setError('Maintenance schedules could not be generated from this community’s contracts.');
    } finally {
      setLoading(false);
    }
  };

  const categoryIcons: Record<string, React.ReactNode> = {
    ELEVATOR: <Building size={16} />, DG_SET: <Zap size={16} />, STP: <Settings size={16} />,
    FIRE_SYSTEM: <AlertTriangle size={16} />, CCTV: <Shield size={16} />,
  };

  return (
    <div className="space-y-6">
      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          <StatCard icon={<Package />} label="Total Contracts" value={dashboard.totalContracts.toString()} color="indigo" />
          <StatCard icon={<CheckCircle />} label="Active" value={dashboard.active.toString()} color="green" />
          <StatCard icon={<Bell />} label="Expiring Soon" value={dashboard.expiringSoon.toString()} color="amber" />
          <StatCard icon={<XCircle />} label="Expired" value={dashboard.expired.toString()} color="red" />
          <StatCard icon={<AlertTriangle />} label="Overdue PM" value={dashboard.overdueSchedules.toString()} color="red" />
          <StatCard icon={<Calendar />} label="This Week" value={dashboard.upcomingThisWeek.toString()} color="blue" />
        </div>
      )}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2"><Settings size={20} className="text-indigo-600" /> AMC Contract & Preventive Maintenance Scheduler</h3>
        <p className="text-sm text-gray-500 mb-4">Review this community’s registered asset contracts, expiry alerts, and preventive maintenance schedules.</p>

        <div className="flex gap-3 mb-4">
          <button onClick={handleLoadContracts} disabled={loading}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
            <Play size={16} /> Load AMC Contracts
          </button>
          {contracts.length > 0 && (
            <button onClick={handleGenerate} disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
              <Calendar size={16} /> Generate 3-Month Schedule
            </button>
          )}
        </div>

        {error && <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}

        {alerts.length > 0 && (
          <div className="mb-4">
            <div className="text-sm font-semibold text-red-700 mb-2 flex items-center gap-1"><AlertTriangle size={14} /> Expiry Alerts ({alerts.length})</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {alerts.map((a, i) => (
                <div key={i} className={`rounded-lg p-3 border ${a.daysLeft <= 7 ? 'bg-red-50 border-red-300' : a.daysLeft <= 15 ? 'bg-amber-50 border-amber-300' : 'bg-yellow-50 border-yellow-300'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-medium">{a.assetIdentifier} — {a.vendorName}</div>
                      <div className="text-xs text-gray-600">{a.alertType.replace('_', ' ')}: {a.expiryDate}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${a.daysLeft <= 7 ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900'}`}>{a.daysLeft}d left</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">Annual value: ₹{a.annualValue.toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {contracts.length > 0 && (
          <div className="mb-4">
            <div className="text-sm font-semibold text-gray-700 mb-2">Active AMC Contracts</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50 text-left">
                  <th className="px-3 py-2">Asset</th><th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2">Vendor</th><th className="px-3 py-2">Interval</th>
                  <th className="px-3 py-2">End Date</th><th className="px-3 py-2">Value</th>
                  <th className="px-3 py-2">Status</th>
                </tr></thead>
                <tbody>
                  {contracts.map(c => (
                    <tr key={c.id} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono text-xs">{c.assetIdentifier}</td>
                      <td className="px-3 py-2 flex items-center gap-1">{categoryIcons[c.assetCategory]} {c.assetCategory.replace('_', ' ')}</td>
                      <td className="px-3 py-2">{c.vendorName}</td>
                      <td className="px-3 py-2">{c.serviceIntervalDays}d</td>
                      <td className="px-3 py-2">{c.endDate}</td>
                      <td className="px-3 py-2">₹{c.annualValue.toLocaleString()}</td>
                      <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        c.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                        c.status === 'EXPIRING_SOON' ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-800'
                      }`}>{c.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {schedules.length > 0 && (
          <div>
            <div className="text-sm font-semibold text-gray-700 mb-2">Generated Maintenance Schedule</div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {schedules.slice(0, 12).map((s, i) => {
                let checklist: { item: string; done: boolean }[] = [];
                try { checklist = JSON.parse(s.checklistJson || '[]'); } catch { /* ignore */ }
                return (
                  <div key={i} className={`rounded-lg border p-3 ${
                    s.status === 'OVERDUE' ? 'bg-red-50 border-red-200' :
                    s.status === 'COMPLETED' ? 'bg-green-50 border-green-200' :
                    'bg-white border-gray-200'
                  }`}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="text-sm font-medium">{s.assetIdentifier}</div>
                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                        s.status === 'UPCOMING' ? 'bg-blue-100 text-blue-800' :
                        s.status === 'OVERDUE' ? 'bg-red-100 text-red-800' :
                        'bg-green-100 text-green-800'
                      }`}>{s.status}</span>
                    </div>
                    <div className="text-xs text-gray-600 mb-2"><Calendar size={12} className="inline mr-1" />{s.scheduledDate}</div>
                    {checklist.length > 0 && (
                      <div className="space-y-1">
                        {checklist.slice(0, 3).map((c, j) => (
                          <div key={j} className="flex items-center gap-1 text-xs text-gray-600">
                            <div className={`w-3 h-3 rounded border ${c.done ? 'bg-green-500 border-green-500' : 'border-gray-300'}`} />
                            {c.item}
                          </div>
                        ))}
                        {checklist.length > 3 && <div className="text-[10px] text-gray-400">+{checklist.length - 3} more items</div>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {dashboard?.byCategory && Object.keys(dashboard.byCategory).length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Contracts by Category</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(dashboard.byCategory).map(([cat, count]) => (
              <div key={cat} className="bg-gray-50 rounded-lg p-3 text-center">
                <div className="flex justify-center mb-1">{categoryIcons[cat] || <Package size={16} />}</div>
                <div className="text-2xl font-bold text-indigo-700">{count}</div>
                <div className="text-xs text-gray-500">{cat.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function WorkflowCard() {
  return (
    <div className="bg-white rounded-xl border shadow-sm p-6">
      <h3 className="text-lg font-semibold mb-4">Approval State Machine</h3>
      <div className="flex items-center justify-center gap-3 flex-wrap">
        {[
          { label: 'Invoice Matched', color: 'bg-green-100 text-green-800' },
          { label: '> ₹50K?', color: 'bg-amber-100 text-amber-800' },
          { label: 'Estate Manager', color: 'bg-blue-100 text-blue-800' },
          { label: 'Treasurer', color: 'bg-purple-100 text-purple-800' },
          { label: 'Secretary', color: 'bg-indigo-100 text-indigo-800' },
          { label: 'Ready for payment', color: 'bg-green-200 text-green-900' },
        ].map((step, i) => (
          <React.Fragment key={i}>
            <span className={`px-3 py-2 rounded-lg text-xs font-medium ${step.color}`}>{step.label}</span>
            {i < 5 && <ChevronRight size={16} className="text-gray-400" />}
          </React.Fragment>
        ))}
      </div>
      <div className="mt-3 text-xs text-gray-500 text-center">Approval decisions are recorded here; payment settlement remains in the finance workflow.</div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colors: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600', green: 'bg-green-50 text-green-600', red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-600', purple: 'bg-purple-50 text-purple-600', blue: 'bg-blue-50 text-blue-600',
  };
  return (
    <div className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
      <div className={`p-2 rounded-lg ${colors[color] || colors.indigo}`}>{icon}</div>
      <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
    </div>
  );
}

export default VendorProcurementDashboard;
