import React, { useState, useEffect } from 'react';
import {
  Users, Briefcase, IndianRupee, AlertTriangle,
  CreditCard, FileText, TrendingUp, TrendingDown, ChevronRight,
  Banknote, Receipt, RefreshCw
} from 'lucide-react';
import type {
  StaffPayrollDashboard as DashboardType, AdvanceInstallment
} from '../../../services/staffpayroll/staffPayrollService';
import { staffPayrollService } from '../../../services/staffpayroll/staffPayrollService';

const formatCurrency = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const statusColor = (s: string) => {
  const map: Record<string, string> = {
    CALCULATED: 'bg-yellow-100 text-yellow-800', APPROVED: 'bg-blue-100 text-blue-800',
    PAID: 'bg-green-100 text-green-800', DISPUTED: 'bg-red-100 text-red-800',
    DRAFT: 'bg-gray-100 text-gray-800', ACTIVE: 'bg-green-100 text-green-800',
    FULLY_REPAID: 'bg-blue-100 text-blue-800', TERMINATED_PENDING: 'bg-orange-100 text-orange-800',
    WRITTEN_OFF: 'bg-red-100 text-red-800', DEDUCTED: 'bg-green-100 text-green-800',
    SCHEDULED: 'bg-yellow-100 text-yellow-800', SKIPPED: 'bg-red-100 text-red-800',
    WAIVED: 'bg-purple-100 text-purple-800',
  };
  return map[s] || 'bg-gray-100 text-gray-800';
};

const roleIcon = (r: string) => {
  const map: Record<string, string> = { MAID: '🧹', COOK: '👨‍🍳', NANNY: '👶', DRIVER: '🚗', GARDENER: '🌿', WATCHMAN: '💂', TUTOR: '📚', PHYSIOTHERAPIST: '💪' };
  return map[r] || '👤';
};

const cycleLabel = (c: string) => {
  const map: Record<string, string> = { FIRST_TO_FIRST: '1st–1st', TENTH_TO_TENTH: '10th–10th', FIFTEENTH_TO_FIFTEENTH: '15th–15th', CUSTOM: 'Custom' };
  return map[c] || c;
};

export default function StaffPayrollDashboard() {
  const [activeTab, setActiveTab] = useState<'payroll' | 'advances'>('payroll');
  const [dashboard, setDashboard] = useState<DashboardType>({ totalStaff: 0, activeContracts: 0, totalMonthlyWages: 0, totalPaid: 0, totalPending: 0, totalAdvancesOutstanding: 0, staffByRole: {}, contractsByCycle: {}, staffSummaries: [], payrolls: [], advances: [], contracts: [] });
  const [installments, setInstallments] = useState<AdvanceInstallment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<number | null>(null);
  const [selectedAdvance, setSelectedAdvance] = useState<number | null>(null);

  const loadDashboard = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const [payroll, advances] = await Promise.all([
        staffPayrollService.getDashboard(),
        staffPayrollService.getAdvanceDashboard(),
      ]);
      setDashboard({ ...payroll, advances: advances.advances });
      setInstallments(advances.installments);
    } catch {
      setDashboard({ totalStaff: 0, activeContracts: 0, totalMonthlyWages: 0, totalPaid: 0, totalPending: 0, totalAdvancesOutstanding: 0, staffByRole: {}, contractsByCycle: {}, staffSummaries: [], payrolls: [], advances: [], contracts: [] });
      setInstallments([]);
      setLoadError('Payroll data could not be loaded from the server. Check the connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadDashboard(false); }, []);

  const tabs = [
    { key: 'payroll' as const, label: 'Multi-Employer Payroll', icon: Briefcase },
    { key: 'advances' as const, label: 'Salary Advances & EMI', icon: CreditCard },
  ];

  const staffPayrolls = selectedStaff
    ? dashboard.payrolls.filter(p => p.staffId === selectedStaff)
    : dashboard.payrolls;

  const staffContracts = selectedStaff
    ? dashboard.contracts.filter(c => c.staffId === selectedStaff)
    : dashboard.contracts;

  const advanceInstallments = selectedAdvance
    ? installments.filter(i => i.advanceId === selectedAdvance)
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-100 rounded-lg"><Users className="w-6 h-6 text-indigo-600" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Domestic Staff Payroll</h1>
            <p className="text-sm text-gray-500">Multi-employer wages, advances & split-household accounting</p>
          </div>
          </div>
          <button onClick={() => void loadDashboard()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b px-6">
        <div className="flex gap-1">
          {tabs.map(t => (
            <button key={t.key} onClick={() => { setActiveTab(t.key); setSelectedStaff(null); setSelectedAdvance(null); }}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === t.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 max-w-7xl mx-auto">
        {loading && <p role="status" className="mb-4 rounded-lg border bg-white p-4 text-sm text-gray-600">Loading live payroll records…</p>}
        {loadError && <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"><span>{loadError}</span><button onClick={() => void loadDashboard()} className="font-semibold underline">Retry</button></div>}
        {activeTab === 'payroll' ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Total Staff', value: dashboard.totalStaff, icon: Users, color: 'bg-indigo-500' },
                { label: 'Active Contracts', value: dashboard.activeContracts, icon: Briefcase, color: 'bg-blue-500' },
                { label: 'Monthly Wages', value: formatCurrency(dashboard.totalMonthlyWages), icon: IndianRupee, color: 'bg-green-500' },
                { label: 'Advance Outstanding', value: formatCurrency(dashboard.totalAdvancesOutstanding), icon: AlertTriangle, color: 'bg-orange-500' },
              ].map((c, i) => (
                <div key={i} className="bg-white rounded-xl border p-4 flex items-start gap-3">
                  <div className={`p-2 ${c.color} rounded-lg`}><c.icon className="w-5 h-5 text-white" /></div>
                  <div><p className="text-xs text-gray-500">{c.label}</p><p className="text-xl font-bold text-gray-900">{c.value}</p></div>
                </div>
              ))}
            </div>

            {/* Salary Cycle Distribution */}
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {Object.entries(dashboard.contractsByCycle).map(([cycle, count]) => (
                <div key={cycle} className="bg-white rounded-xl border p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{cycleLabel(cycle)}</span>
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{count} contracts</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${(count / dashboard.activeContracts) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Staff Summary Table */}
            <div className="bg-white rounded-xl border mb-6">
              <div className="px-4 py-3 border-b"><h3 className="font-semibold text-gray-900">Staff Roster</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Staff', 'Role', 'Code', 'Employers', 'Monthly Salary', 'Advance Due', ''].map(h => (
                        <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dashboard.staffSummaries.map(s => (
                      <tr key={s.staffId} className={`hover:bg-gray-50 cursor-pointer ${selectedStaff === s.staffId ? 'bg-indigo-50' : ''}`}
                        onClick={() => setSelectedStaff(selectedStaff === s.staffId ? null : s.staffId)}>
                        <td className="px-4 py-3 font-medium">{s.name}</td>
                        <td className="px-4 py-3"><span className="flex items-center gap-1">{roleIcon(s.role)} {s.role}</span></td>
                        <td className="px-4 py-3 text-gray-500 font-mono text-xs">{s.staffCode}</td>
                        <td className="px-4 py-3">{s.employers} flats</td>
                        <td className="px-4 py-3 font-semibold text-green-700">{formatCurrency(s.totalMonthlySalary)}</td>
                        <td className="px-4 py-3">{s.advanceOutstanding > 0 ? <span className="text-orange-600 font-semibold">{formatCurrency(s.advanceOutstanding)}</span> : <span className="text-gray-400">—</span>}</td>
                        <td className="px-4 py-3"><ChevronRight className="w-4 h-4 text-gray-400" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payroll Ledger */}
            <div className="bg-white rounded-xl border mb-6">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">
                  {selectedStaff ? `Payroll — ${dashboard.staffSummaries.find(s => s.staffId === selectedStaff)?.name}` : 'All Payroll Ledgers'}
                </h3>
                {selectedStaff && <button onClick={() => setSelectedStaff(null)} className="text-xs text-indigo-600 hover:underline">Show all</button>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Staff', 'Employer', 'Cycle', 'Present', 'Absent', 'Half', 'Leaves', 'Gross', 'Deductions', 'Net Pay', 'Status'].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {staffPayrolls.map(p => {
                      const contract = dashboard.contracts.find(c => c.id === p.contractId);
                      return (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-3 py-3 font-medium">{p.staffName}</td>
                          <td className="px-3 py-3">
                            <div>{p.employerName}</div>
                            <div className="text-xs text-gray-500">{p.employerFlatNumber}</div>
                          </td>
                          <td className="px-3 py-3 text-xs">{contract ? cycleLabel(contract.salaryCycle) : '—'}<br /><span className="text-gray-400">{p.cycleStartDate} → {p.cycleEndDate}</span></td>
                          <td className="px-3 py-3 text-green-700 font-medium">{p.daysPresent}d</td>
                          <td className="px-3 py-3 text-red-600">{p.daysAbsent}d</td>
                          <td className="px-3 py-3 text-yellow-600">{p.halfDays}d</td>
                          <td className="px-3 py-3">
                            <span className="text-blue-600">{p.paidLeaves}PL</span>
                            {p.weeklyOffs > 0 && <span className="text-gray-400 ml-1">{p.weeklyOffs}WO</span>}
                          </td>
                          <td className="px-3 py-3 font-medium">{formatCurrency(p.grossSalary)}</td>
                          <td className="px-3 py-3">
                            {p.attendanceDeduction > 0 && <div className="text-red-600 text-xs">-{formatCurrency(p.attendanceDeduction)} att</div>}
                            {p.advanceDeduction > 0 && <div className="text-orange-600 text-xs">-{formatCurrency(p.advanceDeduction)} adv</div>}
                            {p.attendanceDeduction === 0 && p.advanceDeduction === 0 && <span className="text-gray-400">—</span>}
                          </td>
                          <td className="px-3 py-3 font-bold text-gray-900">{formatCurrency(p.netPayable)}</td>
                          <td className="px-3 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(p.status)}`}>{p.status}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Contracts Detail for selected staff */}
            {selectedStaff && (
              <div className="bg-white rounded-xl border">
                <div className="px-4 py-3 border-b"><h3 className="font-semibold text-gray-900">Employer Contracts</h3></div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                  {staffContracts.map(c => (
                    <div key={c.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-gray-900">{c.employerName}</h4>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{c.status}</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-gray-500">Flat</span><span>{c.employerFlatNumber}, {c.employerTowerName}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Salary</span><span className="font-semibold text-green-700">{formatCurrency(c.monthlySalary)}/mo</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Daily Rate</span><span>{formatCurrency(c.dailyRate)}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Cycle</span><span className="font-medium">{cycleLabel(c.salaryCycle)}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Half-Day Rule</span><span className="text-xs">{c.halfDayRule.replace(/_/g, ' ')}</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Paid Leaves</span><span>{c.paidLeavesPerMonth}/mo</span></div>
                        <div className="flex justify-between"><span className="text-gray-500">Sunday Off</span><span>{c.weeklyOffSunday ? '✓' : '✗'}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Advance Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Total Disbursed', value: formatCurrency(dashboard.advances.reduce((sum, advance) => sum + advance.principalAmount, 0)), icon: Banknote, color: 'bg-blue-500' },
                { label: 'Total Repaid', value: formatCurrency(dashboard.advances.reduce((sum, advance) => sum + advance.amountRepaid, 0)), icon: TrendingUp, color: 'bg-green-500' },
                { label: 'Outstanding', value: formatCurrency(dashboard.advances.reduce((sum, advance) => sum + advance.outstandingBalance, 0)), icon: TrendingDown, color: 'bg-orange-500' },
                { label: 'Settlement Pending', value: formatCurrency(dashboard.advances.filter(advance => advance.status === 'TERMINATED_PENDING').reduce((sum, advance) => sum + (advance.settlementAmount ?? 0), 0)), icon: AlertTriangle, color: 'bg-red-500' },
              ].map((c, i) => (
                <div key={i} className="bg-white rounded-xl border p-4 flex items-start gap-3">
                  <div className={`p-2 ${c.color} rounded-lg`}><c.icon className="w-5 h-5 text-white" /></div>
                  <div><p className="text-xs text-gray-500">{c.label}</p><p className="text-xl font-bold text-gray-900">{c.value}</p></div>
                </div>
              ))}
            </div>

            {/* Advances Table */}
            <div className="bg-white rounded-xl border mb-6">
              <div className="px-4 py-3 border-b"><h3 className="font-semibold text-gray-900">Salary Advances</h3></div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Staff', 'Employer', 'Amount', 'EMI', 'Progress', 'Outstanding', 'Method', 'Purpose', 'Status', ''].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dashboard.advances.map(a => (
                      <tr key={a.id} className={`hover:bg-gray-50 cursor-pointer ${selectedAdvance === a.id ? 'bg-indigo-50' : ''}`}
                        onClick={() => setSelectedAdvance(selectedAdvance === a.id ? null : a.id)}>
                        <td className="px-3 py-3 font-medium">{a.staffName}</td>
                        <td className="px-3 py-3"><div>{a.employerName}</div><div className="text-xs text-gray-500">{a.employerFlatNumber}</div></td>
                        <td className="px-3 py-3 font-semibold">{formatCurrency(a.principalAmount)}</td>
                        <td className="px-3 py-3">{formatCurrency(a.emiAmount)} × {a.totalInstallments}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div className="bg-green-500 h-2 rounded-full" style={{ width: `${(a.installmentsPaid / a.totalInstallments) * 100}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{a.installmentsPaid}/{a.totalInstallments}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-semibold text-orange-600">{formatCurrency(a.outstandingBalance)}</td>
                        <td className="px-3 py-3"><span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{a.paymentMethod}</span></td>
                        <td className="px-3 py-3 text-xs text-gray-600">{a.purpose || '—'}</td>
                        <td className="px-3 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(a.status)}`}>{a.status.replace(/_/g, ' ')}</span></td>
                        <td className="px-3 py-3"><ChevronRight className="w-4 h-4 text-gray-400" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Termination Alert */}
            {dashboard.advances.filter(a => a.status === 'TERMINATED_PENDING').map(a => (
              <div key={a.id} className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-orange-800">Settlement Pending — {a.staffName}</h4>
                    <p className="text-sm text-orange-700 mt-1">
                      Contract terminated on {a.terminationDate}. Settlement amount: <strong>{formatCurrency(a.settlementAmount || 0)}</strong> outstanding.
                      Original advance of {formatCurrency(a.principalAmount)} for "{a.purpose}" — {a.installmentsPaid} of {a.totalInstallments} EMIs paid before termination.
                    </p>
                    <div className="mt-2 flex gap-2">
                      <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded">
                        📄 Receipt (EN): {a.receiptUrlEn}
                      </span>
                      <span className="text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded">
                        📄 रसीद (HI): {a.receiptUrlHi}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Amortization Schedule */}
            {selectedAdvance && (
              <div className="bg-white rounded-xl border mb-6">
                <div className="px-4 py-3 border-b flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">
                    Amortization Schedule — {dashboard.advances.find(a => a.id === selectedAdvance)?.staffName}
                  </h3>
                  <button onClick={() => setSelectedAdvance(null)} className="text-xs text-indigo-600 hover:underline">Close</button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        {['#', 'Due Date', 'Payroll Month', 'EMI Amount', 'Balance After', 'Status', 'Deducted At', 'Remarks'].map(h => (
                          <th key={h} className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {advanceInstallments.map(inst => (
                        <tr key={inst.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-xs">{inst.installmentNumber}</td>
                          <td className="px-4 py-3">{inst.dueDate}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{inst.payrollMonth}</td>
                          <td className="px-4 py-3 font-semibold">{formatCurrency(inst.amount)}</td>
                          <td className="px-4 py-3">{formatCurrency(inst.balanceAfterDeduction)}</td>
                          <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(inst.status)}`}>{inst.status}</span></td>
                          <td className="px-4 py-3 text-xs text-gray-500">{inst.deductedAt || '—'}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{inst.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Bilingual Receipt Info */}
            <div className="bg-white rounded-xl border">
              <div className="px-4 py-3 border-b"><h3 className="font-semibold text-gray-900">Bilingual Payment Receipts</h3></div>
              <div className="p-4 grid md:grid-cols-2 gap-4">
                {dashboard.advances.map(a => (
                  <div key={a.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium">{a.staffName}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(a.status)}`}>{a.status.replace(/_/g, ' ')}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Receipt className="w-4 h-4 text-blue-500" />
                        <span className="text-gray-600">English Receipt:</span>
                        <span className="text-blue-600 text-xs">{a.receiptUrlEn || 'Not generated'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <FileText className="w-4 h-4 text-green-500" />
                        <span className="text-gray-600">Hindi Receipt (रसीद):</span>
                        <span className="text-green-600 text-xs">{a.receiptUrlHi || 'Not generated'}</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-2">
                        {a.paymentMethod === 'UPI' && `UPI Txn: ${a.upiTransactionId}`}
                        {a.paymentMethod === 'CASH' && 'Cash payment — manual receipt'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
