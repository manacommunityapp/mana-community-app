import React, { useEffect, useState } from 'react';
import { Building2, DoorOpen, Dumbbell, Receipt, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface FederatedGateTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  sourceTower: string; destinationTower: string; visitorType: string; crossTowerPassValid: boolean;
  centralGateSync: boolean; syncDelayMs: number; rfidRecognizedAcrossTowers: boolean;
  anprCameraMatched: boolean; vehicleNumber: string; boomBarrierOpened: boolean;
  testResult: string; failureReason: string;
}
interface SharedAmenityTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  amenityName: string; bookingTower: string; amenityTower: string; crossTowerBookingAllowed: boolean;
  quotaEnforced: boolean; towerQuota: number; currentBookings: number; doubleBookingBlocked: boolean;
  billingToCorrectTower: boolean; amountCharged: number; billingPeriod: string;
  testResult: string; failureReason: string;
}
interface ConsolidatedBillingTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  towerName: string; invoiceType: string; towerAmount: number; federationLevy: number;
  totalAmount: number; gstApplied: boolean; gstAmount: number; invoiceMerged: boolean;
  paymentSplitCorrect: boolean; paymentGateway: string; receiptGenerated: boolean;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  gateTests: FederatedGateTest[]; amenityTests: SharedAmenityTest[]; billingTests: ConsolidatedBillingTest[];
}

const DEMO_GATES: FederatedGateTest[] = [
  { id: 1, testCaseCode: 'GATE-001', testCaseName: 'Cross-tower visitor pass — Tower A to Tower C', scenario: 'CROSS_TOWER_VISITOR_PASS', sourceTower: 'Tower A', destinationTower: 'Tower C', visitorType: 'Delivery', crossTowerPassValid: true, centralGateSync: true, syncDelayMs: 230, rfidRecognizedAcrossTowers: false, anprCameraMatched: false, vehicleNumber: '', boomBarrierOpened: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'GATE-002', testCaseName: 'ANPR vehicle parked in wrong tower lot', scenario: 'ANPR_VEHICLE_WRONG_TOWER_PARKING', sourceTower: 'Tower B', destinationTower: 'Tower D', visitorType: 'Resident', crossTowerPassValid: true, centralGateSync: true, syncDelayMs: 180, rfidRecognizedAcrossTowers: true, anprCameraMatched: true, vehicleNumber: 'KA-01-MH-9876', boomBarrierOpened: true, testResult: 'FAIL', failureReason: 'ANPR allowed Tower B resident into Tower D parking — cross-tower parking restriction not enforced' },
  { id: 3, testCaseCode: 'GATE-003', testCaseName: 'Emergency vehicle — all gates open simultaneously', scenario: 'EMERGENCY_VEHICLE_ALL_GATES_OPEN', sourceTower: 'Main Gate', destinationTower: 'ALL', visitorType: 'Ambulance', crossTowerPassValid: true, centralGateSync: true, syncDelayMs: 45, rfidRecognizedAcrossTowers: false, anprCameraMatched: true, vehicleNumber: 'KA-01-AM-1234', boomBarrierOpened: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_AMENITIES: SharedAmenityTest[] = [
  { id: 1, testCaseCode: 'AMN-001', testCaseName: 'Cross-tower pool booking within quota', scenario: 'CROSS_TOWER_POOL_BOOKING', amenityName: 'Swimming Pool', bookingTower: 'Tower A', amenityTower: 'Tower C', crossTowerBookingAllowed: true, quotaEnforced: true, towerQuota: 10, currentBookings: 7, doubleBookingBlocked: false, billingToCorrectTower: true, amountCharged: 500, billingPeriod: 'Monthly', testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'AMN-002', testCaseName: 'Club house quota exceeded — booking not blocked', scenario: 'CLUB_HOUSE_QUOTA_EXCEEDED', amenityName: 'Club House', bookingTower: 'Tower B', amenityTower: 'Tower A', crossTowerBookingAllowed: true, quotaEnforced: false, towerQuota: 5, currentBookings: 8, doubleBookingBlocked: false, billingToCorrectTower: true, amountCharged: 2000, billingPeriod: 'Per Event', testResult: 'FAIL', failureReason: 'Tower B exceeded quota of 5 bookings (8 current) — quota enforcement bypassed for club house' },
  { id: 3, testCaseCode: 'AMN-003', testCaseName: 'Billing split correctly across 3 towers', scenario: 'BILLING_SPLIT_ACROSS_TOWERS', amenityName: 'Common Parking', bookingTower: 'Federation', amenityTower: 'ALL', crossTowerBookingAllowed: true, quotaEnforced: true, towerQuota: 100, currentBookings: 67, doubleBookingBlocked: true, billingToCorrectTower: true, amountCharged: 15000, billingPeriod: 'Quarterly', testResult: 'PASS', failureReason: '' },
];

const DEMO_BILLING: ConsolidatedBillingTest[] = [
  { id: 1, testCaseCode: 'BIL-001', testCaseName: 'Multi-tower consolidated invoice generation', scenario: 'MULTI_TOWER_CONSOLIDATED_INVOICE', towerName: 'Tower A + Tower B', invoiceType: 'Maintenance', towerAmount: 45000, federationLevy: 5000, totalAmount: 50000, gstApplied: true, gstAmount: 9000, invoiceMerged: true, paymentSplitCorrect: true, paymentGateway: 'Razorpay', receiptGenerated: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'BIL-002', testCaseName: 'GST split across separate legal entities', scenario: 'GST_SPLIT_ACROSS_ENTITIES', towerName: 'Tower C (Entity 1) + Tower D (Entity 2)', invoiceType: 'Maintenance + Amenity', towerAmount: 60000, federationLevy: 8000, totalAmount: 68000, gstApplied: true, gstAmount: 12240, invoiceMerged: false, paymentSplitCorrect: false, paymentGateway: 'Razorpay', receiptGenerated: true, testResult: 'FAIL', failureReason: 'GST credited to Entity 1 GSTIN for both towers — Entity 2 share ₹4,320 misallocated' },
  { id: 3, testCaseCode: 'BIL-003', testCaseName: 'Federation levy calculation — pro-rata by flat count', scenario: 'FEDERATION_LEVY_CALCULATION', towerName: 'ALL (4 towers, 480 flats)', invoiceType: 'Federation Levy', towerAmount: 0, federationLevy: 240000, totalAmount: 240000, gstApplied: false, gstAmount: 0, invoiceMerged: true, paymentSplitCorrect: true, paymentGateway: 'Razorpay', receiptGenerated: true, testResult: 'PASS', failureReason: '' },
];

const DEMO: Dashboard = { totalTests: 9, passed: 6, failed: 3, pending: 0, passRate: 66.7, gateTests: DEMO_GATES, amenityTests: DEMO_AMENITIES, billingTests: DEMO_BILLING };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabs = ['Federated Gates & Access', 'Shared Amenities & Booking', 'Consolidated Billing & GST', 'Architecture'];

export default function MegaTownshipTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/mega-township-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && typeof d === 'object' && typeof d.totalTests === 'number' ? { ...DEMO, ...d } : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Building2 className="text-purple-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Multi-Phase Mega-Township & Federation Testing</h1>
          <p className="text-sm text-gray-500">Federated gates, shared amenities, consolidated billing across towers</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: data.totalTests, color: 'bg-purple-50 text-purple-700' },
          { label: 'Passed', value: data.passed, color: 'bg-emerald-50 text-emerald-700' },
          { label: 'Failed', value: data.failed, color: 'bg-red-50 text-red-700' },
          { label: 'Pass Rate', value: `${data.passRate}%`, color: 'bg-blue-50 text-blue-700' },
        ].map(c => (
          <div key={c.label} className={`${c.color} rounded-lg p-4 text-center`}>
            <div className="text-2xl font-bold">{c.value}</div>
            <div className="text-xs mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 border-b">
        {tabs.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-purple-600 text-purple-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><DoorOpen size={18}/> Federated Gate & Cross-Tower Access</h2>
          {data.gateTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-purple-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Route:</span> {t.sourceTower} → {t.destinationTower}</div>
                <div><span className="font-medium">Visitor:</span> {t.visitorType}</div>
                <div><span className="font-medium">Sync Delay:</span> {t.syncDelayMs}ms</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">RFID Cross-Tower:</span> {t.rfidRecognizedAcrossTowers ? '✓' : '—'}</div>
                <div><span className="font-medium">ANPR:</span> {t.anprCameraMatched ? `✓ ${t.vehicleNumber}` : '—'}</div>
                <div><span className="font-medium">Boom Barrier:</span> {t.boomBarrierOpened ? '✓ Opened' : '✗ Closed'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Dumbbell size={18}/> Shared Amenities & Cross-Tower Booking</h2>
          {data.amenityTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-purple-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Amenity:</span> {t.amenityName}</div>
                <div><span className="font-medium">Booking:</span> {t.bookingTower} → {t.amenityTower}</div>
                <div><span className="font-medium">Amount:</span> ₹{t.amountCharged.toLocaleString()} ({t.billingPeriod})</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Quota:</span> {t.currentBookings}/{t.towerQuota} {t.quotaEnforced ? '(enforced)' : '(NOT enforced)'}</div>
                <div><span className="font-medium">Double Booking:</span> {t.doubleBookingBlocked ? '✓ Blocked' : '— Allowed'}</div>
                <div><span className="font-medium">Billing:</span> {t.billingToCorrectTower ? '✓ Correct tower' : '✗ Wrong tower'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Receipt size={18}/> Consolidated Billing & GST</h2>
          {data.billingTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-purple-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Tower:</span> {t.towerName}</div>
                <div><span className="font-medium">Type:</span> {t.invoiceType}</div>
                <div><span className="font-medium">Total:</span> ₹{t.totalAmount.toLocaleString()}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Tower Amt:</span> ₹{t.towerAmount.toLocaleString()} + Levy: ₹{t.federationLevy.toLocaleString()}</div>
                <div><span className="font-medium">GST:</span> {t.gstApplied ? `₹${t.gstAmount.toLocaleString()}` : 'N/A'}</div>
                <div><span className="font-medium">Split:</span> {t.paymentSplitCorrect ? '✓ Correct' : '✗ Incorrect'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 3 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Architecture & Test Strategy</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-purple-700 mb-2">Federation Model</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Multi-tower with central federation layer</li>
                <li>Cross-tower visitor pass propagation</li>
                <li>ANPR + RFID recognition across tower boundaries</li>
                <li>Emergency vehicle all-gate override</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-purple-700 mb-2">Shared Amenity Governance</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Per-tower quota enforcement for shared amenities</li>
                <li>Double-booking prevention across federation</li>
                <li>Billing routing to correct tower entity</li>
                <li>Peak-hour surge pricing validation</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-purple-700 mb-2">Financial Federation</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Consolidated invoice across legal entities</li>
                <li>GST split per GSTIN for multi-entity townships</li>
                <li>Federation levy pro-rata calculation</li>
                <li>Partial payment allocation across towers</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-purple-700 mb-2">Test Coverage</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Cross-tower access control boundaries</li>
                <li>Quota enforcement and bypass detection</li>
                <li>Multi-entity GST compliance</li>
                <li>Federation levy fairness validation</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
