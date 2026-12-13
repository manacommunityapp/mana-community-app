import React, { useState, useEffect } from 'react';
import {
  ShoppingBag, Clock, Wallet, Truck, CheckCircle, XCircle, AlertTriangle,
  Info, Calendar, CreditCard, Package
} from 'lucide-react';
import { dailySubscriptionTestService, type SubscriptionDashboard } from '../../../services/dailysubscription/dailySubscriptionTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: SubscriptionDashboard = {
  totalTests: 9, passed: 6, failed: 3, pending: 0, passRate: 66.7,
  cutoffTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'CUT-001', testCaseName: 'Order at 11:59:59 PM — before cutoff', scenario: 'CUTOFF_BOUNDARY_11_59_59', subscriptionType: 'Milk', vendorName: 'Country Delight', cutoffTime: '00:00:00', orderModificationTime: '23:59:59', beforeCutoff: true, modificationAccepted: true, vacationModeEnabled: false, vacationStartDate: '', vacationEndDate: '', skippedDays: 0, skippedDaysBilled: false, billingCorrect: true, expectedAmount: 68, actualAmount: 68, varianceAmount: 0, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'CUT-002', testCaseName: 'Order at 12:00:01 AM — after cutoff', scenario: 'CUTOFF_BOUNDARY_12_00_01', subscriptionType: 'Milk', vendorName: 'Country Delight', cutoffTime: '00:00:00', orderModificationTime: '00:00:01', beforeCutoff: false, modificationAccepted: true, vacationModeEnabled: false, vacationStartDate: '', vacationEndDate: '', skippedDays: 0, skippedDaysBilled: false, billingCorrect: false, expectedAmount: 0, actualAmount: 68, varianceAmount: 68, testResult: 'FAIL', failureReason: 'Order modification accepted 1 second after cutoff — should have been rejected' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'CUT-003', testCaseName: 'Vacation pause 5 days — billing check', scenario: 'VACATION_PAUSE_RESUME', subscriptionType: 'Bread', vendorName: 'BB Daily', cutoffTime: '22:00:00', orderModificationTime: '', beforeCutoff: true, modificationAccepted: true, vacationModeEnabled: true, vacationStartDate: '2026-12-01', vacationEndDate: '2026-12-05', skippedDays: 5, skippedDaysBilled: false, billingCorrect: true, expectedAmount: 780, actualAmount: 780, varianceAmount: 0, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'CUT-004', testCaseName: 'Modification during dispatch window', scenario: 'MODIFICATION_DURING_DISPATCH', subscriptionType: 'Newspaper', vendorName: 'Local Vendor', cutoffTime: '04:00:00', orderModificationTime: '04:45:00', beforeCutoff: false, modificationAccepted: false, vacationModeEnabled: false, vacationStartDate: '', vacationEndDate: '', skippedDays: 0, skippedDaysBilled: false, billingCorrect: true, expectedAmount: 12, actualAmount: 12, varianceAmount: 0, testResult: 'PASS', failureReason: '' },
  ],
  walletTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'WAL-001', testCaseName: 'Low wallet ₹15 before ₹68 batch run', scenario: 'LOW_BALANCE_BEFORE_BATCH', walletBalanceBefore: 15, walletBalanceAfter: 15, orderAmount: 68, refundAmount: 0, batchRunTime: '05:00:00', lowBalanceAlertSent: true, subscriptionPaused: true, autoRefundTriggered: false, refundDelayMs: 0, vendorAction: 'SKIP', refundReason: '', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'WAL-002', testCaseName: 'Out-of-stock instant refund', scenario: 'OUT_OF_STOCK_INSTANT_REFUND', walletBalanceBefore: 500, walletBalanceAfter: 568, orderAmount: 68, refundAmount: 68, batchRunTime: '05:00:00', lowBalanceAlertSent: false, subscriptionPaused: false, autoRefundTriggered: true, refundDelayMs: 1200, vendorAction: 'OUT_OF_STOCK', refundReason: 'Vendor marked Toned Milk 500ml out of stock', testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'WAL-003', testCaseName: 'Concurrent debit race condition', scenario: 'CONCURRENT_DEBIT_RACE_CONDITION', walletBalanceBefore: 100, walletBalanceAfter: -36, orderAmount: 68, refundAmount: 0, batchRunTime: '05:00:00', lowBalanceAlertSent: false, subscriptionPaused: false, autoRefundTriggered: false, refundDelayMs: 0, vendorAction: 'DELIVERED', refundReason: '', testResult: 'FAIL', failureReason: 'Wallet went negative ₹-36 — two debits processed without atomic lock' },
  ],
  riderTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'RDR-001', testCaseName: 'Single rider 15 packages — batch check-in', scenario: 'SINGLE_RIDER_15_PACKAGES', riderName: 'Ravi Kumar', totalPackages: 15, flatsToDeliver: 15, batchCheckInCompleted: true, individualNotificationsSent: 15, notificationsDelivered: 14, notificationsFailed: 1, partialExitAllowed: false, packagesDelivered: 15, packagesReturned: 0, reconciliationCorrect: true, reconciliationMismatch: '', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'RDR-002', testCaseName: 'Partial delivery — 3 returned, exit reconciliation', scenario: 'PARTIAL_DELIVERY_EXIT', riderName: 'Suresh Babu', totalPackages: 12, flatsToDeliver: 12, batchCheckInCompleted: true, individualNotificationsSent: 12, notificationsDelivered: 12, notificationsFailed: 0, partialExitAllowed: true, packagesDelivered: 9, packagesReturned: 3, reconciliationCorrect: false, reconciliationMismatch: 'Guard logged 2 returned but rider had 3 — 1 package unaccounted', testResult: 'FAIL', failureReason: 'Exit reconciliation mismatch: 1 package unaccounted at gate' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', purple: 'bg-purple-50', orange: 'bg-orange-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600', orange: 'text-orange-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
      </div>
    </div>
  );
}

export default function DailySubscriptionTestDashboard() {
  const [tab, setTab] = useState<'cutoff' | 'wallet' | 'rider' | 'architecture'>('cutoff');
  const [data, setData] = useState<SubscriptionDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await dailySubscriptionTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'cutoff' as const, label: 'Cutoff & Vacation', icon: Clock },
    { key: 'wallet' as const, label: 'Wallet & Refunds', icon: Wallet },
    { key: 'rider' as const, label: 'Rider Batching', icon: Truck },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><ShoppingBag className="w-7 h-7 text-amber-600" />Daily Subscriptions & Delivery Testing</h1>
          <p className="text-sm text-gray-500 mt-1">Cutoff windows, wallet auto-debits, rider batch reconciliation</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Package} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={CreditCard} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'cutoff' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.cutoffTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Type</span><div className="font-bold">{t.subscriptionType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Vendor</span><div className="font-bold">{t.vendorName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Cutoff</span><div className="font-bold">{t.cutoffTime}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Modified At</span><div className="font-bold">{t.orderModificationTime || '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Billing</span><div className={`font-bold ${t.billingCorrect ? 'text-green-600' : 'text-red-600'}`}>{t.billingCorrect ? 'Correct' : `Variance ₹${t.varianceAmount}`}</div></div>
              </div>
              {t.vacationModeEnabled && <div className="mt-2 text-xs text-blue-600"><Calendar className="w-3 h-3 inline mr-1" />Vacation: {t.vacationStartDate} to {t.vacationEndDate} ({t.skippedDays} days skipped)</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'wallet' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.walletTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Balance Before</span><div className="font-bold">₹{t.walletBalanceBefore}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Balance After</span><div className={`font-bold ${t.walletBalanceAfter < 0 ? 'text-red-600' : ''}`}>₹{t.walletBalanceAfter}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Order</span><div className="font-bold">₹{t.orderAmount}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Refund</span><div className="font-bold">{t.refundAmount > 0 ? `₹${t.refundAmount}` : '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Batch Run</span><div className="font-bold">{t.batchRunTime}</div></div>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                {t.lowBalanceAlertSent && <span className="text-orange-600">Low balance alert sent</span>}
                {t.subscriptionPaused && <span className="text-orange-600">Subscription paused</span>}
                {t.autoRefundTriggered && <span className="text-green-600">Auto-refund in {t.refundDelayMs}ms</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'rider' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.riderTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Rider</span><div className="font-bold">{t.riderName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Packages</span><div className="font-bold">{t.totalPackages}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Delivered</span><div className="font-bold text-green-600">{t.packagesDelivered}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Returned</span><div className={`font-bold ${t.packagesReturned > 0 ? 'text-orange-600' : ''}`}>{t.packagesReturned}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Notifications</span><div className="font-bold">{t.notificationsDelivered}/{t.individualNotificationsSent}</div></div>
              </div>
              {t.reconciliationMismatch && <div className="mt-2 text-xs text-red-600">{t.reconciliationMismatch}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Subscription & Delivery Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Daily Subscription Lifecycle:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Resident subscribes (Milk/Bread/Newspaper) → Vendor onboarded
  → Daily cutoff window (vendor-specific: 10PM / midnight / 4AM)
  → Batch wallet debit at 5:00 AM → Low-balance alert if insufficient
  → Vendor dispatch → Rider batch check-in at gate
  → Individual flat notifications → Delivery confirmation
  → Partial exit reconciliation (packages in vs. out)

Vacation & Billing:
━━━━━━━━━━━━━━━━━━
Vacation mode → skip specific dates → no wallet debit on skipped days
  → Resume auto-delivery → pro-rata monthly billing

Wallet & Refund Flow:
━━━━━━━━━━━━━━━━━━━━━
Wallet balance check → atomic debit (pessimistic lock)
  → Vendor marks "Out of Stock" → instant auto-refund
  → Undelivered item → refund within SLA (< 2 seconds)
  → Race condition guard: SELECT FOR UPDATE on wallet row
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
