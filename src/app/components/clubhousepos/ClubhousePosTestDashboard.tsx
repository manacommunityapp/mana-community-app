import React, { useEffect, useState } from 'react';
import { Coffee, Ticket, Zap, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface PosTabAuthTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  flatNumber: string; orderDescription: string; orderAmount: number; flatCreditLimit: number;
  currentTabBalance: number; creditLimitExceeded: boolean; authMethod: string; pinVerified: boolean;
  batchReconciled: boolean; batchTotal: number; ledgerTotal: number; ledgerMatchesBatch: boolean;
  testResult: string; failureReason: string;
}
interface GuestPassQuotaTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  amenityName: string; flatNumber: string; freeQuota: number; usedQuota: number; quotaExceeded: boolean;
  weekdayPrice: number; weekendPrice: number; chargedAmount: number; isWeekend: boolean;
  turnstileQrGenerated: boolean; qrSingleUseEnforced: boolean; qrExpired: boolean; qrExpiryMinutes: number;
  testResult: string; failureReason: string;
}
interface EvChargerOcppTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  chargerId: string; flatNumber: string; vehicleNumber: string; kwhConsumed: number; ratePerKwh: number;
  totalCharge: number; walletBalance: number; walletDeducted: boolean;
  powerCutDuringCharge: boolean; sessionResumedAfterPowerCut: boolean;
  socPercent: number; overstayDetected: boolean; overstayMinutes: number; overstayPenalty: number;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  posTests: PosTabAuthTest[]; guestTests: GuestPassQuotaTest[]; evTests: EvChargerOcppTest[];
}

const DEMO_POS: PosTabAuthTest[] = [
  { id: 1, testCaseCode: 'POS-001', testCaseName: 'Café order ₹380 billed to Tower B-804 within limit', scenario: 'FLAT_TAB_ORDER_WITHIN_LIMIT', flatNumber: 'Tower B - 804', orderDescription: '2x Cappuccino + Club Sandwich', orderAmount: 380, flatCreditLimit: 5000, currentTabBalance: 1200, creditLimitExceeded: false, authMethod: 'PIN', pinVerified: true, batchReconciled: true, batchTotal: 12400, ledgerTotal: 12400, ledgerMatchesBatch: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'POS-002', testCaseName: 'Credit limit exceeded — order not blocked', scenario: 'CREDIT_LIMIT_EXCEEDED_BLOCKED', flatNumber: 'Tower A - 302', orderDescription: 'Party order 15 items', orderAmount: 4800, flatCreditLimit: 5000, currentTabBalance: 4600, creditLimitExceeded: true, authMethod: 'PIN', pinVerified: true, batchReconciled: false, batchTotal: 0, ledgerTotal: 0, ledgerMatchesBatch: false, testResult: 'FAIL', failureReason: 'Tab balance ₹4,600 + order ₹4,800 = ₹9,400 exceeds ₹5,000 limit — credit check bypassed at POS' },
  { id: 3, testCaseCode: 'POS-003', testCaseName: 'Daily batch reconciliation — ₹240 mismatch', scenario: 'BATCH_LEDGER_MISMATCH', flatNumber: 'ALL', orderDescription: 'End-of-day batch', orderAmount: 0, flatCreditLimit: 0, currentTabBalance: 0, creditLimitExceeded: false, authMethod: '', pinVerified: false, batchReconciled: false, batchTotal: 18640, ledgerTotal: 18400, ledgerMatchesBatch: false, testResult: 'FAIL', failureReason: 'Batch total ₹18,640 vs ledger ₹18,400 — ₹240 discrepancy from 2 cancelled orders not reversed' },
];

const DEMO_GUEST: GuestPassQuotaTest[] = [
  { id: 1, testCaseCode: 'GST-001', testCaseName: '2nd free guest pass — pool, within quota', scenario: 'FREE_QUOTA_WITHIN_LIMIT', amenityName: 'Swimming Pool', flatNumber: 'Tower C - 1201', freeQuota: 2, usedQuota: 1, quotaExceeded: false, weekdayPrice: 150, weekendPrice: 300, chargedAmount: 0, isWeekend: false, turnstileQrGenerated: true, qrSingleUseEnforced: true, qrExpired: false, qrExpiryMinutes: 30, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'GST-002', testCaseName: '3rd guest weekend — ₹300 charged correctly', scenario: 'QUOTA_EXCEEDED_WEEKEND_CHARGE', amenityName: 'Swimming Pool', flatNumber: 'Tower C - 1201', freeQuota: 2, usedQuota: 2, quotaExceeded: true, weekdayPrice: 150, weekendPrice: 300, chargedAmount: 300, isWeekend: true, turnstileQrGenerated: true, qrSingleUseEnforced: true, qrExpired: false, qrExpiryMinutes: 30, testResult: 'PASS', failureReason: '' },
  { id: 3, testCaseCode: 'GST-003', testCaseName: 'QR code reused at turnstile — not blocked', scenario: 'DOUBLE_SCAN_SAME_QR', amenityName: 'Gym', flatNumber: 'Tower A - 505', freeQuota: 2, usedQuota: 0, quotaExceeded: false, weekdayPrice: 150, weekendPrice: 300, chargedAmount: 0, isWeekend: false, turnstileQrGenerated: true, qrSingleUseEnforced: false, qrExpired: false, qrExpiryMinutes: 30, testResult: 'FAIL', failureReason: 'Same QR scanned twice at gym turnstile — single-use flag not enforced, 2 entries on 1 pass' },
];

const DEMO_EV: EvChargerOcppTest[] = [
  { id: 1, testCaseCode: 'EVC-001', testCaseName: 'Normal charge session — 12.4 kWh billed correctly', scenario: 'NORMAL_CHARGE_SESSION', chargerId: 'EV-PARK-B1-03', flatNumber: 'Tower B - 804', vehicleNumber: 'KA-01-EV-5678', kwhConsumed: 12.4, ratePerKwh: 8.5, totalCharge: 105.4, walletBalance: 500, walletDeducted: true, powerCutDuringCharge: false, sessionResumedAfterPowerCut: false, socPercent: 100, overstayDetected: false, overstayMinutes: 0, overstayPenalty: 0, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'EVC-002', testCaseName: 'Power cut mid-charge — session not resumed', scenario: 'POWER_CUT_MID_CHARGE_RESUME', chargerId: 'EV-PARK-B2-01', flatNumber: 'Tower A - 302', vehicleNumber: 'MH-02-EV-1234', kwhConsumed: 6.2, ratePerKwh: 8.5, totalCharge: 52.7, walletBalance: 300, walletDeducted: true, powerCutDuringCharge: true, sessionResumedAfterPowerCut: false, socPercent: 45, overstayDetected: false, overstayMinutes: 0, overstayPenalty: 0, testResult: 'FAIL', failureReason: 'OCPP session not resumed after 8-min power cut — car stuck at 45% SoC, billed for 6.2 kWh but charge incomplete' },
  { id: 3, testCaseCode: 'EVC-003', testCaseName: 'Overstay 45 min after 100% — penalty not applied', scenario: 'OVERSTAY_PENALTY_AFTER_100_PERCENT', chargerId: 'EV-PARK-B1-03', flatNumber: 'Tower C - 1201', vehicleNumber: 'KA-05-EV-9999', kwhConsumed: 18.6, ratePerKwh: 8.5, totalCharge: 158.1, walletBalance: 800, walletDeducted: true, powerCutDuringCharge: false, sessionResumedAfterPowerCut: false, socPercent: 100, overstayDetected: true, overstayMinutes: 45, overstayPenalty: 0, testResult: 'FAIL', failureReason: 'Car at 100% SoC for 45 min — overstay penalty ₹5/min not triggered, charger blocked for others' },
];

const DEMO: Dashboard = { totalTests: 9, passed: 4, failed: 5, pending: 0, passRate: 44.4, posTests: DEMO_POS, guestTests: DEMO_GUEST, evTests: DEMO_EV };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabs = ['Clubhouse POS & Flat Tab', 'Guest Pass Quotas & QR', 'EV Charger OCPP & Overstay', 'Architecture'];

export default function ClubhousePosTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/clubhouse-pos-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && typeof d === 'object' && typeof d.totalTests === 'number' ? { ...DEMO, ...d } : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Coffee className="text-amber-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clubhouse Café POS, Guest Passes & EV Charging Testing</h1>
          <p className="text-sm text-gray-500">Flat-tab billing, guest pass quotas, OCPP EV charger telemetry</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[{ label: 'Total Tests', value: data.totalTests, color: 'bg-amber-50 text-amber-700' }, { label: 'Passed', value: data.passed, color: 'bg-emerald-50 text-emerald-700' }, { label: 'Failed', value: data.failed, color: 'bg-red-50 text-red-700' }, { label: 'Pass Rate', value: `${data.passRate}%`, color: 'bg-blue-50 text-blue-700' }].map(c => (
          <div key={c.label} className={`${c.color} rounded-lg p-4 text-center`}><div className="text-2xl font-bold">{c.value}</div><div className="text-xs mt-1">{c.label}</div></div>
        ))}
      </div>

      <div className="flex gap-2 border-b">
        {tabs.map((t, i) => (<button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-amber-600 text-amber-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>))}
      </div>

      {tab === 0 && (<div className="space-y-3"><h2 className="text-lg font-semibold flex items-center gap-2"><Coffee size={18}/> POS Flat-Tab Authorization & Reconciliation</h2>
        {data.posTests.map(t => (<div key={t.id} className="border rounded-lg p-4 space-y-2">
          <div className="flex justify-between items-start"><div><span className="font-mono text-xs text-amber-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>{badge(t.testResult)}</div>
          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Flat:</span> {t.flatNumber}</div>
            <div><span className="font-medium">Order:</span> {t.orderDescription}</div>
            <div><span className="font-medium">Amount:</span> ₹{t.orderAmount.toLocaleString()}</div>
          </div>
          {t.flatCreditLimit > 0 && <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Tab Balance:</span> ₹{t.currentTabBalance.toLocaleString()}</div>
            <div><span className="font-medium">Limit:</span> ₹{t.flatCreditLimit.toLocaleString()} {t.creditLimitExceeded ? '⚠ Exceeded' : '✓'}</div>
            <div><span className="font-medium">Auth:</span> {t.authMethod} {t.pinVerified ? '✓ Verified' : ''}</div>
          </div>}
          {t.batchTotal > 0 && <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Batch:</span> ₹{t.batchTotal.toLocaleString()}</div>
            <div><span className="font-medium">Ledger:</span> ₹{t.ledgerTotal.toLocaleString()}</div>
            <div><span className="font-medium">Match:</span> {t.ledgerMatchesBatch ? '✓' : `✗ ₹${(t.batchTotal - t.ledgerTotal).toLocaleString()} gap`}</div>
          </div>}
          {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
        </div>))}
      </div>)}

      {tab === 1 && (<div className="space-y-3"><h2 className="text-lg font-semibold flex items-center gap-2"><Ticket size={18}/> Guest Pass Quotas & Turnstile QR</h2>
        {data.guestTests.map(t => (<div key={t.id} className="border rounded-lg p-4 space-y-2">
          <div className="flex justify-between items-start"><div><span className="font-mono text-xs text-amber-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>{badge(t.testResult)}</div>
          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Amenity:</span> {t.amenityName}</div>
            <div><span className="font-medium">Flat:</span> {t.flatNumber}</div>
            <div><span className="font-medium">Quota:</span> {t.usedQuota}/{t.freeQuota} used {t.quotaExceeded ? '⚠ Over' : ''}</div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Price:</span> {t.isWeekend ? `₹${t.weekendPrice} (weekend)` : `₹${t.weekdayPrice} (weekday)`}</div>
            <div><span className="font-medium">Charged:</span> {t.chargedAmount > 0 ? `₹${t.chargedAmount}` : 'Free'}</div>
            <div><span className="font-medium">QR:</span> {t.qrSingleUseEnforced ? '✓ Single-use' : '✗ Reusable'} ({t.qrExpiryMinutes}min)</div>
          </div>
          {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
        </div>))}
      </div>)}

      {tab === 2 && (<div className="space-y-3"><h2 className="text-lg font-semibold flex items-center gap-2"><Zap size={18}/> EV Charger OCPP & Overstay Penalties</h2>
        {data.evTests.map(t => (<div key={t.id} className="border rounded-lg p-4 space-y-2">
          <div className="flex justify-between items-start"><div><span className="font-mono text-xs text-amber-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>{badge(t.testResult)}</div>
          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Charger:</span> {t.chargerId}</div>
            <div><span className="font-medium">Vehicle:</span> {t.vehicleNumber} ({t.flatNumber})</div>
            <div><span className="font-medium">SoC:</span> {t.socPercent}%</div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
            <div><span className="font-medium">Energy:</span> {t.kwhConsumed} kWh × ₹{t.ratePerKwh}/kWh</div>
            <div><span className="font-medium">Total:</span> ₹{t.totalCharge}</div>
            <div><span className="font-medium">Wallet:</span> ₹{t.walletBalance} {t.walletDeducted ? '✓' : '✗'}</div>
          </div>
          {t.powerCutDuringCharge && <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">Power cut during charge — Resume: {t.sessionResumedAfterPowerCut ? '✓' : '✗ Not resumed'}</div>}
          {t.overstayDetected && <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">Overstay: {t.overstayMinutes} min — Penalty: {t.overstayPenalty > 0 ? `₹${t.overstayPenalty}` : '✗ Not applied'}</div>}
          {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
        </div>))}
      </div>)}

      {tab === 3 && (<div className="space-y-4"><h2 className="text-lg font-semibold">Architecture & Test Strategy</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="border rounded-lg p-4"><h3 className="font-semibold text-amber-700 mb-2">Clubhouse POS</h3><ul className="text-sm text-gray-600 space-y-1 list-disc list-inside"><li>Flat-tab billing with 4-digit PIN or push approval</li><li>Credit limit enforcement per flat</li><li>Daily POS batch reconciliation with general ledger</li><li>Cancelled order reversal and audit trail</li></ul></div>
          <div className="border rounded-lg p-4"><h3 className="font-semibold text-amber-700 mb-2">Guest Pass Quotas</h3><ul className="text-sm text-gray-600 space-y-1 list-disc list-inside"><li>2 free guests/month, then weekday/weekend pricing</li><li>Turnstile QR with single-use enforcement</li><li>QR expiry after 30 minutes</li><li>Peak hour capacity management</li></ul></div>
          <div className="border rounded-lg p-4"><h3 className="font-semibold text-amber-700 mb-2">EV Charger OCPP</h3><ul className="text-sm text-gray-600 space-y-1 list-disc list-inside"><li>OCPP 1.6J start/stop session management</li><li>Power-cut mid-charge session resume</li><li>kWh-to-wallet billing accuracy</li><li>Overstay penalty ₹5/min after 100% SoC</li></ul></div>
          <div className="border rounded-lg p-4"><h3 className="font-semibold text-amber-700 mb-2">Test Coverage</h3><ul className="text-sm text-gray-600 space-y-1 list-disc list-inside"><li>Credit limit boundary testing</li><li>Batch-to-ledger reconciliation gaps</li><li>QR single-use and expiry edge cases</li><li>OCPP heartbeat timeout and fault handling</li></ul></div>
        </div>
      </div>)}
    </div>
  );
}
