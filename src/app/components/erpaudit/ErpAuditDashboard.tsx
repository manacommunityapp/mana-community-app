import React, { useState, useEffect } from 'react';
import {
  FileText, CreditCard, CheckCircle, XCircle, Clock, AlertTriangle,
  ArrowRight, Shield, Users, DollarSign, Info, Percent, TrendingUp
} from 'lucide-react';
import { erpAuditService, type AuditDashboard, type InvoiceTestCase, type PaymentWebhookTest, type MakerCheckerTest } from '../../../services/erpaudit/erpAuditService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: AuditDashboard = {
  totalTests: 14, passed: 10, failed: 3, pending: 1, passRate: 71.4,
  invoiceTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'INV-001', testCaseName: 'Mid-month move-in pro-rata (15th)', scenario: 'MID_MONTH_MOVE_IN', flatNumber: 'A-305', moveInDate: '2026-11-15', billingPeriodStart: '2026-11-01', billingPeriodEnd: '2026-11-30', totalDaysInMonth: 30, occupiedDays: 16, fullMonthAmount: 8500, proRataAmount: 4533.33, gstRate: 18, gstAmount: 816, gstExempt: false, gstExemptionReason: '', lateFeeRate: 0, lateFeeAmount: 0, compoundInterest: false, overdueDays: 0, totalExpected: 5349.33, totalActual: 5349.33, variance: 0, manualWaiverApplied: false, waiverApprovedBy: '', waiverReason: '', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'INV-002', testCaseName: 'GST exemption below ₹7,500 threshold', scenario: 'GST_BELOW_THRESHOLD', flatNumber: 'B-102', moveInDate: '2026-01-01', billingPeriodStart: '2026-11-01', billingPeriodEnd: '2026-11-30', totalDaysInMonth: 30, occupiedDays: 30, fullMonthAmount: 7000, proRataAmount: 7000, gstRate: 0, gstAmount: 0, gstExempt: true, gstExemptionReason: 'Monthly charge ₹7,000 below ₹7,500 GST threshold per unit', lateFeeRate: 0, lateFeeAmount: 0, compoundInterest: false, overdueDays: 0, totalExpected: 7000, totalActual: 7000, variance: 0, manualWaiverApplied: false, waiverApprovedBy: '', waiverReason: '', testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'INV-004', testCaseName: 'Compound late-payment interest (90 days overdue)', scenario: 'COMPOUND_LATE_INTEREST', flatNumber: 'D-201', moveInDate: '2024-03-01', billingPeriodStart: '2026-08-01', billingPeriodEnd: '2026-08-31', totalDaysInMonth: 31, occupiedDays: 31, fullMonthAmount: 9500, proRataAmount: 9500, gstRate: 18, gstAmount: 1710, gstExempt: false, gstExemptionReason: '', lateFeeRate: 1.5, lateFeeAmount: 513.42, compoundInterest: true, overdueDays: 90, totalExpected: 11723.42, totalActual: 11580, variance: -143.42, manualWaiverApplied: false, waiverApprovedBy: '', waiverReason: '', testResult: 'FAIL', failureReason: 'Simple interest applied instead of compound. Expected ₹513.42 late fee, got ₹427.50' },
    { id: 5, communityId: 'COMM-001', testCaseCode: 'INV-005', testCaseName: 'Manual waiver with Secretary approval', scenario: 'MANUAL_WAIVER', flatNumber: 'E-502', moveInDate: '2025-01-01', billingPeriodStart: '2026-11-01', billingPeriodEnd: '2026-11-30', totalDaysInMonth: 30, occupiedDays: 30, fullMonthAmount: 8500, proRataAmount: 8500, gstRate: 18, gstAmount: 1530, gstExempt: false, gstExemptionReason: '', lateFeeRate: 1.5, lateFeeAmount: 0, compoundInterest: false, overdueDays: 45, totalExpected: 10030, totalActual: 10030, variance: 0, manualWaiverApplied: true, waiverApprovedBy: 'Dr. Meena Sharma (Secretary)', waiverReason: 'Medical emergency', testResult: 'PASS', failureReason: '' },
  ],
  webhookTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'WH-001', testCaseName: 'Delayed webhook — 30 min after timeout', scenario: 'DELAYED_WEBHOOK_30MIN', transactionId: 'TXN-20261128-001', gatewayName: 'Razorpay', amount: 10030, webhookStatus: 'PAYMENT_SUCCESS', paymentInitiatedAt: '2026-11-28T10:00:00', webhookReceivedAt: '2026-11-28T10:32:00', webhookDelaySeconds: 1920, duplicateCallbackCount: 1, idempotencyHandled: true, walletAutoAdjusted: false, walletBalanceBefore: 0, walletBalanceAfter: 0, bounceType: 'NONE', bounceReason: '', autoReversalTriggered: false, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'WH-004', testCaseName: 'Bounced cheque — insufficient funds', scenario: 'BOUNCED_CHEQUE', transactionId: 'CHQ-20261125-001', gatewayName: 'HDFC Bank', amount: 14160, webhookStatus: 'PAYMENT_BOUNCED', paymentInitiatedAt: '2026-11-25T09:00:00', webhookReceivedAt: '2026-11-27T14:00:00', webhookDelaySeconds: 190800, duplicateCallbackCount: 1, idempotencyHandled: true, walletAutoAdjusted: true, walletBalanceBefore: 14160, walletBalanceAfter: 0, bounceType: 'INSUFFICIENT_FUNDS', bounceReason: 'Insufficient funds in savings account XXXX1234', autoReversalTriggered: true, testResult: 'FAIL', failureReason: 'Bounce penalty ₹500 not auto-added to next invoice' },
  ],
  makerCheckerTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'MC-001', testCaseName: '3-level expense approval', scenario: 'THREE_LEVEL_APPROVAL', expenseDescription: 'Annual lift maintenance contract — Schindler India', expenseAmount: 450000, makerRole: 'Estate Manager', makerName: 'Rajesh Nair', checkerRole: 'Treasurer', checkerName: 'Arvind Patel', finalApproverRole: 'Secretary', finalApproverName: 'Dr. Meena Sharma', approvalChain: 'ESTATE_MANAGER_TREASURER_SECRETARY', makerApproved: true, checkerApproved: true, finalApproved: true, autoEscalated: false, escalationHours: 0, tallyLedgerName: 'Lift Maintenance', tallyVoucherType: 'Purchase', debitTotal: 450000, creditTotal: 450000, balanceDifference: 0, doubleEntryValid: true, exportFormat: 'XML', testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'MC-003', testCaseName: 'Tally XML export — Debit/Credit mismatch', scenario: 'DEBIT_CREDIT_MISMATCH', expenseDescription: 'Swimming pool chlorination chemicals', expenseAmount: 35000, makerRole: 'Estate Manager', makerName: 'Rajesh Nair', checkerRole: 'Treasurer', checkerName: 'Arvind Patel', finalApproverRole: '', finalApproverName: '', approvalChain: 'TREASURER_SECRETARY', makerApproved: true, checkerApproved: true, finalApproved: false, autoEscalated: false, escalationHours: 0, tallyLedgerName: 'Pool Maintenance', tallyVoucherType: 'Payment', debitTotal: 35000, creditTotal: 34650, balanceDifference: 350, doubleEntryValid: false, exportFormat: 'XML', testResult: 'FAIL', failureReason: '₹350 debit-credit mismatch: TDS deduction not reflected in credit side' },
  ],
};

const resultColor = (r: string) => {
  const m: Record<string, string> = { PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800', SKIPPED: 'bg-gray-100 text-gray-600' };
  return m[r] || 'bg-gray-100 text-gray-600';
};

function StatCard({ icon: Icon, label, value, color, sub }: { icon: React.ElementType; label: string; value: string | number; color: string; sub?: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', yellow: 'bg-yellow-50', purple: 'bg-purple-50', indigo: 'bg-indigo-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', yellow: 'text-yellow-600', purple: 'text-purple-600', indigo: 'text-indigo-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div>
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-xs text-gray-500">{label}</div>
          {sub && <div className="text-[10px] text-gray-400 mt-0.5">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

function TestRow({ code, name, result, failure }: { code: string; name: string; result: string; failure: string }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(result)}`}>{result}</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{code}</span>{name}</div>
        {failure && <div className="text-xs text-red-600 mt-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3 flex-shrink-0" /> {failure}</div>}
      </div>
    </div>
  );
}

export default function ErpAuditDashboard() {
  const [tab, setTab] = useState<'invoice' | 'webhook' | 'maker' | 'architecture'>('invoice');
  const [data, setData] = useState<AuditDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => { try { setData(await erpAuditService.getDashboard()); } catch {} finally { setLoading(false); } })();
  }, []);

  const tabs = [
    { key: 'invoice' as const, label: 'Invoice & Tax Edge Cases', icon: FileText },
    { key: 'webhook' as const, label: 'Payment Gateway Chaos', icon: CreditCard },
    { key: 'maker' as const, label: 'Maker-Checker & Tally', icon: Users },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><DollarSign className="w-7 h-7 text-emerald-600" />ERP Audit & Financial Testing</h1>
          <p className="text-sm text-gray-500 mt-1">Invoice pro-rata, GST thresholds, webhook chaos, Tally reconciliation</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={FileText} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Percent} label="Pass Rate" value={`${data.passRate.toFixed(1)}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'invoice' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50"><h3 className="font-semibold text-gray-900">Invoice & Tax Test Cases</h3></div>
            <div className="p-4 space-y-3">
              {data.invoiceTests.map(t => (
                <div key={t.id} className="p-4 rounded-lg border border-gray-200">
                  <TestRow code={t.testCaseCode} name={t.testCaseName} result={t.testResult} failure={t.failureReason} />
                  <div className="grid grid-cols-4 gap-3 mt-3 text-xs">
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Flat</span><div className="font-bold">{t.flatNumber}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Pro-rata</span><div className="font-bold">₹{t.proRataAmount.toLocaleString()}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">GST</span><div className="font-bold">{t.gstExempt ? 'Exempt' : `₹${t.gstAmount.toLocaleString()} (${t.gstRate}%)`}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Variance</span><div className={`font-bold ${t.variance !== 0 ? 'text-red-600' : 'text-green-600'}`}>₹{t.variance}</div></div>
                  </div>
                  {t.manualWaiverApplied && <div className="mt-2 text-xs text-blue-600">Waiver: {t.waiverApprovedBy} — {t.waiverReason}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'webhook' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50"><h3 className="font-semibold text-gray-900">Payment Gateway & Webhook Chaos Tests</h3></div>
            <div className="p-4 space-y-3">
              {data.webhookTests.map(t => (
                <div key={t.id} className="p-4 rounded-lg border border-gray-200">
                  <TestRow code={t.testCaseCode} name={t.testCaseName} result={t.testResult} failure={t.failureReason} />
                  <div className="grid grid-cols-4 gap-3 mt-3 text-xs">
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Gateway</span><div className="font-bold">{t.gatewayName}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Amount</span><div className="font-bold">₹{t.amount.toLocaleString()}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Delay</span><div className="font-bold">{t.webhookDelaySeconds > 60 ? `${(t.webhookDelaySeconds / 60).toFixed(0)} min` : `${t.webhookDelaySeconds}s`}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Idempotent</span><div className={`font-bold ${t.idempotencyHandled ? 'text-green-600' : 'text-red-600'}`}>{t.idempotencyHandled ? 'Yes' : 'No'}</div></div>
                  </div>
                  {t.bounceType !== 'NONE' && <div className="mt-2 text-xs text-orange-600">Bounce: {t.bounceType} — {t.bounceReason}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'maker' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50"><h3 className="font-semibold text-gray-900">Maker-Checker & Tally Reconciliation Tests</h3></div>
            <div className="p-4 space-y-3">
              {data.makerCheckerTests.map(t => (
                <div key={t.id} className="p-4 rounded-lg border border-gray-200">
                  <TestRow code={t.testCaseCode} name={t.testCaseName} result={t.testResult} failure={t.failureReason} />
                  <div className="grid grid-cols-4 gap-3 mt-3 text-xs">
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Expense</span><div className="font-bold">₹{t.expenseAmount.toLocaleString()}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Chain</span><div className="font-bold text-[10px]">{t.approvalChain.replace(/_/g, ' ')}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Debit=Credit</span><div className={`font-bold ${t.doubleEntryValid ? 'text-green-600' : 'text-red-600'}`}>{t.doubleEntryValid ? 'Valid' : `Δ ₹${t.balanceDifference}`}</div></div>
                    <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Export</span><div className="font-bold">{t.exportFormat || 'N/A'}</div></div>
                  </div>
                  <div className="flex gap-3 mt-2 text-xs">
                    <span className={t.makerApproved ? 'text-green-600' : 'text-gray-400'}>{t.makerApproved ? '✓' : '○'} {t.makerRole}: {t.makerName}</span>
                    <span className={t.checkerApproved ? 'text-green-600' : 'text-gray-400'}>{t.checkerApproved ? '✓' : '○'} {t.checkerRole}: {t.checkerName}</span>
                    {t.finalApproverRole && <span className={t.finalApproved ? 'text-green-600' : 'text-gray-400'}>{t.finalApproved ? '✓' : '○'} {t.finalApproverRole}: {t.finalApproverName}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'architecture' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Invoice & Tax Edge Case Architecture</h3>
            <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
              <pre className="whitespace-pre-wrap text-gray-700">{`
Pro-rata Billing Calculation:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
pro_rata = full_month × (occupied_days / total_days_in_month)

GST Threshold Rule (Section 9, CGST Act):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
IF monthly_maintenance ≤ ₹7,500 PER UNIT → GST Exempt
IF monthly_maintenance > ₹7,500 PER UNIT → 18% GST on FULL amount

Late Fee Interest:
━━━━━━━━━━━━━━━━━
Simple:   late_fee = principal × rate × months
Compound: late_fee = principal × ((1 + rate)^months - 1)

Webhook Idempotency:
━━━━━━━━━━━━━━━━━━━
1. Payment initiated → status = PENDING
2. Webhook arrives → check idempotency_key (transaction_id)
3. If already processed → return 200, no double credit
4. If delayed > 30 min → check if timeout already refunded
5. Duplicate callbacks → deduplicate by transaction_id + status

Maker-Checker Flow:
━━━━━━━━━━━━━━━━━━
Expense ≤ ₹10,000  → Auto-approve
₹10K–₹1L          → EM → Treasurer
₹1L–₹5L           → EM → Treasurer → Secretary
> ₹5L              → EM → Treasurer → Secretary → AGM vote

Tally Export Validation:
━━━━━━━━━━━━━━━━━━━━━━━
∑ Debits MUST = ∑ Credits (penny-exact)
Every voucher → validate ledger mapping
TDS deductions → separate contra entry required
              `}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
