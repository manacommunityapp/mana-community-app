import React, { useEffect, useState } from 'react';
import { ShieldCheck, Clock, Wallet, MapPin, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface ShiftHandoverTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  outgoingGuard: string; incomingGuard: string; shiftType: string;
  scheduledHandoverTime: string; actualHandoverTime: string; delayMinutes: number;
  checklistCompleted: boolean; checklistItems: number; itemsVerified: number;
  keyHandoverLogged: boolean; patrolRouteTransferred: boolean; gpsLocationVerified: boolean;
  testResult: string; failureReason: string;
}
interface AttendancePayrollTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  guardName: string; agencyName: string; totalShifts: number; presentDays: number; absentDays: number;
  overtimeHours: number; basicSalary: number; overtimePay: number; deductions: number; netPay: number;
  esicApplied: boolean; pfDeducted: boolean; esicAmount: number; pfAmount: number;
  payslipGenerated: boolean; paymentMode: string;
  testResult: string; failureReason: string;
}
interface PatrolComplianceTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  guardName: string; routeName: string; totalCheckpoints: number; scannedCheckpoints: number; missedCheckpoints: number;
  gpsTrackingEnabled: boolean; routeDeviationDetected: boolean; deviationMeters: number;
  scanMethod: string; nightVisionPhotoTaken: boolean; patrolDurationMinutes: number; expectedDurationMinutes: number;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  shiftTests: ShiftHandoverTest[]; payrollTests: AttendancePayrollTest[]; patrolTests: PatrolComplianceTest[];
}

const DEMO_SHIFTS: ShiftHandoverTest[] = [
  { id: 1, testCaseCode: 'SHF-001', testCaseName: 'Clean 8 AM shift change — full checklist', scenario: 'CLEAN_SHIFT_CHANGE_8AM', outgoingGuard: 'Raju Kumar', incomingGuard: 'Suresh Yadav', shiftType: 'Night → Day', scheduledHandoverTime: '08:00', actualHandoverTime: '08:03', delayMinutes: 3, checklistCompleted: true, checklistItems: 12, itemsVerified: 12, keyHandoverLogged: true, patrolRouteTransferred: true, gpsLocationVerified: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'SHF-002', testCaseName: 'Key handover not logged in system', scenario: 'KEY_HANDOVER_NOT_LOGGED', outgoingGuard: 'Vinod Singh', incomingGuard: 'Prakash Sharma', shiftType: 'Day → Evening', scheduledHandoverTime: '16:00', actualHandoverTime: '16:12', delayMinutes: 12, checklistCompleted: true, checklistItems: 12, itemsVerified: 10, keyHandoverLogged: false, patrolRouteTransferred: true, gpsLocationVerified: true, testResult: 'FAIL', failureReason: 'Physical keys exchanged but handover not logged — audit trail gap, 2 master keys unaccounted' },
  { id: 3, testCaseCode: 'SHF-003', testCaseName: 'GPS spoof detected during handover location check', scenario: 'GPS_SPOOF_AT_HANDOVER', outgoingGuard: 'Deepak Patel', incomingGuard: 'Ramesh Gupta', shiftType: 'Evening → Night', scheduledHandoverTime: '00:00', actualHandoverTime: '00:05', delayMinutes: 5, checklistCompleted: true, checklistItems: 12, itemsVerified: 12, keyHandoverLogged: true, patrolRouteTransferred: true, gpsLocationVerified: false, testResult: 'FAIL', failureReason: 'GPS location 2.3 km from society gate — mock location app detected on guard device' },
];

const DEMO_PAYROLL: AttendancePayrollTest[] = [
  { id: 1, testCaseCode: 'PAY-001', testCaseName: 'Monthly salary calculation — 26 days present', scenario: 'MONTHLY_SALARY_CORRECT', guardName: 'Raju Kumar', agencyName: 'SecureGuard Services', totalShifts: 30, presentDays: 26, absentDays: 4, overtimeHours: 8, basicSalary: 15000, overtimePay: 1500, deductions: 2600, netPay: 13900, esicApplied: true, pfDeducted: true, esicAmount: 600, pfAmount: 1800, payslipGenerated: true, paymentMode: 'Bank Transfer', testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'PAY-002', testCaseName: 'Overtime at double rate — not applied', scenario: 'OVERTIME_CALCULATION_DOUBLE_RATE', guardName: 'Suresh Yadav', agencyName: 'SecureGuard Services', totalShifts: 30, presentDays: 30, absentDays: 0, overtimeHours: 16, basicSalary: 15000, overtimePay: 1600, deductions: 2400, netPay: 14200, esicApplied: true, pfDeducted: true, esicAmount: 600, pfAmount: 1800, payslipGenerated: true, paymentMode: 'Bank Transfer', testResult: 'FAIL', failureReason: '16 hrs OT calculated at 1x rate (₹1,600) instead of 2x (₹3,200) — guard underpaid ₹1,600' },
  { id: 3, testCaseCode: 'PAY-003', testCaseName: 'ESIC + PF deduction verification', scenario: 'ESIC_PF_DEDUCTION_CHECK', guardName: 'Vinod Singh', agencyName: 'AllSafe Securities', totalShifts: 30, presentDays: 28, absentDays: 2, overtimeHours: 0, basicSalary: 18000, overtimePay: 0, deductions: 3240, netPay: 14760, esicApplied: true, pfDeducted: true, esicAmount: 1440, pfAmount: 2160, payslipGenerated: true, paymentMode: 'Bank Transfer', testResult: 'PASS', failureReason: '' },
];

const DEMO_PATROL: PatrolComplianceTest[] = [
  { id: 1, testCaseCode: 'PTR-001', testCaseName: 'All 8 checkpoints scanned in sequence', scenario: 'ALL_CHECKPOINTS_SCANNED', guardName: 'Raju Kumar', routeName: 'Perimeter Route A', totalCheckpoints: 8, scannedCheckpoints: 8, missedCheckpoints: 0, gpsTrackingEnabled: true, routeDeviationDetected: false, deviationMeters: 0, scanMethod: 'NFC', nightVisionPhotoTaken: true, patrolDurationMinutes: 42, expectedDurationMinutes: 45, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'PTR-002', testCaseName: 'Checkpoint 5 missed — no alert generated', scenario: 'MISSED_CHECKPOINT_ALERT', guardName: 'Deepak Patel', routeName: 'Basement Route B', totalCheckpoints: 6, scannedCheckpoints: 5, missedCheckpoints: 1, gpsTrackingEnabled: true, routeDeviationDetected: true, deviationMeters: 85, scanMethod: 'QR', nightVisionPhotoTaken: false, patrolDurationMinutes: 28, expectedDurationMinutes: 35, testResult: 'FAIL', failureReason: 'Checkpoint 5 (Basement B2 stairwell) skipped — alert not sent to supervisor, patrol marked complete' },
];

const DEMO: Dashboard = { totalTests: 8, passed: 4, failed: 4, pending: 0, passRate: 50.0, shiftTests: DEMO_SHIFTS, payrollTests: DEMO_PAYROLL, patrolTests: DEMO_PATROL };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabList = ['Shift Handover & Checklist', 'Attendance & Payroll', 'Patrol Compliance', 'Architecture'];

export default function GuardPayrollTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/guard-payroll-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && typeof d === 'object' && typeof d.totalTests === 'number' ? { ...DEMO, ...d } : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <ShieldCheck className="text-orange-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Guard Shift Handover, Attendance & Payroll Testing</h1>
          <p className="text-sm text-gray-500">Shift handover, patrol compliance, attendance payroll with ESIC/PF</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: data.totalTests, color: 'bg-orange-50 text-orange-700' },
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
        {tabList.map((t, i) => (
          <button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-orange-600 text-orange-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Clock size={18}/> Shift Handover & Checklist</h2>
          {data.shiftTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-orange-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Shift:</span> {t.shiftType}</div>
                <div><span className="font-medium">Out:</span> {t.outgoingGuard} → <span className="font-medium">In:</span> {t.incomingGuard}</div>
                <div><span className="font-medium">Time:</span> {t.scheduledHandoverTime} → {t.actualHandoverTime} (+{t.delayMinutes}m)</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-sm">
                <div className={t.checklistCompleted ? 'text-green-600' : 'text-red-600'}>Checklist: {t.itemsVerified}/{t.checklistItems}</div>
                <div className={t.keyHandoverLogged ? 'text-green-600' : 'text-red-600'}>Keys: {t.keyHandoverLogged ? '✓' : '✗'}</div>
                <div className={t.patrolRouteTransferred ? 'text-green-600' : 'text-red-600'}>Route: {t.patrolRouteTransferred ? '✓' : '✗'}</div>
                <div className={t.gpsLocationVerified ? 'text-green-600' : 'text-red-600'}>GPS: {t.gpsLocationVerified ? '✓' : '✗'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Wallet size={18}/> Attendance & Payroll</h2>
          {data.payrollTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-orange-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Guard:</span> {t.guardName}</div>
                <div><span className="font-medium">Agency:</span> {t.agencyName}</div>
                <div><span className="font-medium">Present:</span> {t.presentDays}/{t.totalShifts} days</div>
              </div>
              <div className="grid grid-cols-4 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Basic:</span> ₹{t.basicSalary.toLocaleString()}</div>
                <div><span className="font-medium">OT ({t.overtimeHours}h):</span> ₹{t.overtimePay.toLocaleString()}</div>
                <div><span className="font-medium">Deductions:</span> ₹{t.deductions.toLocaleString()}</div>
                <div><span className="font-medium">Net:</span> ₹{t.netPay.toLocaleString()}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div>ESIC: {t.esicApplied ? `₹${t.esicAmount}` : 'N/A'}</div>
                <div>PF: {t.pfDeducted ? `₹${t.pfAmount}` : 'N/A'}</div>
                <div>Payslip: {t.payslipGenerated ? '✓ Generated' : '✗ Pending'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><MapPin size={18}/> Patrol Compliance</h2>
          {data.patrolTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-orange-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Guard:</span> {t.guardName}</div>
                <div><span className="font-medium">Route:</span> {t.routeName}</div>
                <div><span className="font-medium">Method:</span> {t.scanMethod}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Checkpoints:</span> {t.scannedCheckpoints}/{t.totalCheckpoints} {t.missedCheckpoints > 0 ? `(${t.missedCheckpoints} missed)` : ''}</div>
                <div><span className="font-medium">Duration:</span> {t.patrolDurationMinutes}/{t.expectedDurationMinutes} min</div>
                <div><span className="font-medium">Deviation:</span> {t.routeDeviationDetected ? `⚠ ${t.deviationMeters}m` : '✓ On route'}</div>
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
              <h3 className="font-semibold text-orange-700 mb-2">Shift Management</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>8/16/24-hour shift rotation with handover checklist</li>
                <li>Key handover audit trail with physical verification</li>
                <li>GPS location verification at handover point</li>
                <li>Mock location / GPS spoof detection</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-orange-700 mb-2">Payroll & Compliance</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Overtime at double rate per labor law</li>
                <li>ESIC (3.25%) + PF (12%) statutory deductions</li>
                <li>Multi-agency guard payroll splitting</li>
                <li>PDF payslip generation and distribution</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-orange-700 mb-2">Patrol & Tracking</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>NFC/QR checkpoint scanning with sequence validation</li>
                <li>GPS route deviation detection with meter-level accuracy</li>
                <li>Night vision photo capture at checkpoints</li>
                <li>Missed checkpoint real-time supervisor alerts</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-orange-700 mb-2">Test Coverage</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Handover delay and incomplete checklist scenarios</li>
                <li>Overtime miscalculation detection</li>
                <li>GPS spoof and route deviation alerting</li>
                <li>Panic button SOS integration</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
