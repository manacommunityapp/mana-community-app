import React, { useState, useEffect } from 'react';
import {
  UserMinus, FileText, Building2, CheckCircle, XCircle, AlertTriangle,
  Info, Shield, Key, ArrowUpDown
} from 'lucide-react';
import { tenantKycTestService, type TenantKycDashboard } from '../../../services/tenantkyc/tenantKycTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: TenantKycDashboard = {
  totalTests: 8, passed: 5, failed: 3, pending: 0, passRate: 62.5,
  moveOutTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'MVO-001', testCaseName: 'Clean move-out — all access revoked atomically', scenario: 'CLEAN_MOVE_OUT_ALL_REVOKED', flatNumber: 'A-401', tenantName: 'Priya Sharma', appAccessRevoked: true, guestPasscodesInvalidated: true, activePasscodesBeforeMoveOut: 3, activePasscodesAfterMoveOut: 0, rfidStickersDeactivated: true, dailyHelpUnlinked: true, gatePassBlocked: false, maintenanceDuesPending: false, pendingDuesAmount: 0, revocationDelayMs: 450, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'MVO-002', testCaseName: 'Move-out blocked — ₹4,500 unpaid dues', scenario: 'MOVE_OUT_WITH_PENDING_DUES', flatNumber: 'B-203', tenantName: 'Rahul Verma', appAccessRevoked: false, guestPasscodesInvalidated: false, activePasscodesBeforeMoveOut: 1, activePasscodesAfterMoveOut: 1, rfidStickersDeactivated: false, dailyHelpUnlinked: false, gatePassBlocked: true, maintenanceDuesPending: true, pendingDuesAmount: 4500, revocationDelayMs: 0, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'MVO-003', testCaseName: 'Guest passcode still works 2 hours post move-out', scenario: 'GUEST_PASSCODE_LEAK_AFTER_MOVE_OUT', flatNumber: 'C-102', tenantName: 'Ananya Reddy', appAccessRevoked: true, guestPasscodesInvalidated: false, activePasscodesBeforeMoveOut: 5, activePasscodesAfterMoveOut: 2, rfidStickersDeactivated: true, dailyHelpUnlinked: true, gatePassBlocked: false, maintenanceDuesPending: false, pendingDuesAmount: 0, revocationDelayMs: 7200000, testResult: 'FAIL', failureReason: '2 of 5 guest passcodes still valid — cache TTL not flushed on move-out event' },
  ],
  kycTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'KYC-001', testCaseName: 'Aadhaar upload — OCR extraction', scenario: 'AADHAAR_UPLOAD_OCR', documentType: 'AADHAAR', fileName: 'aadhaar_priya.jpg', fileSizeBytes: 1200000, maxAllowedSizeBytes: 5000000, fileSizeValid: true, ocrExtracted: true, ocrAccuracyPercent: 97.5, ocrExtractedName: 'Priya Sharma', actualName: 'Priya Sharma', watermarkApplied: true, watermarkText: 'MANA COMMUNITY - FOR VERIFICATION ONLY', managementPreviewRestricted: true, leaseExpiryReminderSent: false, leaseExpiryDate: '', reminderDaysBefore: 0, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'KYC-002', testCaseName: 'Oversize rental agreement — 12MB rejected', scenario: 'OVERSIZE_FILE_REJECTION', documentType: 'RENTAL_AGREEMENT', fileName: 'rental_agreement_scan.pdf', fileSizeBytes: 12500000, maxAllowedSizeBytes: 5000000, fileSizeValid: false, ocrExtracted: false, ocrAccuracyPercent: 0, ocrExtractedName: '', actualName: 'Rahul Verma', watermarkApplied: false, watermarkText: '', managementPreviewRestricted: false, leaseExpiryReminderSent: false, leaseExpiryDate: '', reminderDaysBefore: 0, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'KYC-003', testCaseName: '11-month lease expiry reminder — not sent', scenario: 'LEASE_EXPIRY_11_MONTH_REMINDER', documentType: 'RENTAL_AGREEMENT', fileName: 'lease_ananya.pdf', fileSizeBytes: 2300000, maxAllowedSizeBytes: 5000000, fileSizeValid: true, ocrExtracted: true, ocrAccuracyPercent: 92.0, ocrExtractedName: 'Ananya Reddy', actualName: 'Ananya Reddy', watermarkApplied: true, watermarkText: 'MANA COMMUNITY - FOR VERIFICATION ONLY', managementPreviewRestricted: true, leaseExpiryReminderSent: false, leaseExpiryDate: '2027-01-15', reminderDaysBefore: 30, testResult: 'FAIL', failureReason: 'Lease expiry reminder not triggered — cron job skipped December batch' },
  ],
  slotTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'SLT-001', testCaseName: '2nd move-in within quota — accepted', scenario: 'WITHIN_QUOTA_ACCEPTED', towerName: 'Tower A', maxMoveInsPerDay: 2, currentBookings: 1, requestedSlot: '10:00–13:00', freightElevatorWindow: '10:00–17:00', bookingAccepted: true, overlapDetected: false, overlapWith: '', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'SLT-002', testCaseName: '3rd move-in exceeds quota — not rejected', scenario: 'QUOTA_EXCEEDED_REJECTED', towerName: 'Tower B', maxMoveInsPerDay: 2, currentBookings: 2, requestedSlot: '14:00–17:00', freightElevatorWindow: '10:00–17:00', bookingAccepted: true, overlapDetected: false, overlapWith: '', testResult: 'FAIL', failureReason: '3rd booking accepted despite max 2/day quota — quota check bypassed' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', purple: 'bg-purple-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
      </div>
    </div>
  );
}

export default function TenantKycTestDashboard() {
  const [tab, setTab] = useState<'moveout' | 'kyc' | 'slots' | 'architecture'>('moveout');
  const [data, setData] = useState<TenantKycDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await tenantKycTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'moveout' as const, label: 'Move-Out & Revocation', icon: UserMinus },
    { key: 'kyc' as const, label: 'KYC & Documents', icon: FileText },
    { key: 'slots' as const, label: 'Service Lift Slots', icon: ArrowUpDown },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Building2 className="w-7 h-7 text-sky-600" />Tenant Move-In/Out & KYC Lifecycle</h1>
          <p className="text-sm text-gray-500 mt-1">Atomic access revocation, Aadhaar OCR, lease expiry, freight elevator quotas</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Shield} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Key} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-sky-500 text-sky-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'moveout' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.moveOutTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Flat</span><div className="font-bold">{t.flatNumber}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Tenant</span><div className="font-bold">{t.tenantName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">App Access</span><div className={`font-bold ${t.appAccessRevoked ? 'text-green-600' : 'text-red-600'}`}>{t.appAccessRevoked ? 'Revoked' : 'Active'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Passcodes</span><div className="font-bold">{t.activePasscodesBeforeMoveOut} → {t.activePasscodesAfterMoveOut}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Dues</span><div className={`font-bold ${t.maintenanceDuesPending ? 'text-red-600' : 'text-green-600'}`}>{t.maintenanceDuesPending ? `₹${t.pendingDuesAmount}` : 'Clear'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'kyc' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.kycTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Doc Type</span><div className="font-bold">{t.documentType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">File Size</span><div className={`font-bold ${t.fileSizeValid ? '' : 'text-red-600'}`}>{(t.fileSizeBytes / 1_000_000).toFixed(1)}MB</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">OCR</span><div className="font-bold">{t.ocrExtracted ? `${t.ocrAccuracyPercent}%` : '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Watermark</span><div className={`font-bold ${t.watermarkApplied ? 'text-green-600' : 'text-gray-400'}`}>{t.watermarkApplied ? 'Applied' : '—'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Lease Expiry</span><div className="font-bold">{t.leaseExpiryDate || '—'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'slots' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.slotTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Tower</span><div className="font-bold">{t.towerName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Quota</span><div className="font-bold">{t.currentBookings}/{t.maxMoveInsPerDay}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Requested</span><div className="font-bold">{t.requestedSlot}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Window</span><div className="font-bold">{t.freightElevatorWindow}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Accepted</span><div className={`font-bold ${t.bookingAccepted && t.testResult === 'FAIL' ? 'text-red-600' : t.bookingAccepted ? 'text-green-600' : 'text-gray-600'}`}>{t.bookingAccepted ? 'Yes' : 'No'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Tenant Lifecycle & KYC Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Atomic Move-Out Revocation (single transaction):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Trigger: MC marks "Move-Out Complete" →
  1. Revoke app access (invalidate JWT + refresh tokens)
  2. Invalidate all active guest passcodes (flush cache TTL)
  3. Deactivate RFID vehicle stickers (async to access control)
  4. Unlink daily help associations (maid, cook, driver)
  5. Block gate pass generation
  → All within single DB transaction + event bus fanout
  → Pre-check: maintenance dues must be ₹0

KYC Document Pipeline:
━━━━━━━━━━━━━━━━━━━━
Upload → File size check (max 5MB) → Virus scan
  → OCR extraction (Aadhaar: name, number; Rental: dates, parties)
  → Watermark injection ("FOR VERIFICATION ONLY")
  → MC preview with restricted download
  → 11-month lease expiry cron → 30-day reminder

Service Lift Slot Quota:
━━━━━━━━━━━━━━━━━━━━━━━
Max 2 move-ins per tower per day, 10AM–5PM freight elevator only
  → Booking → quota check → overlap detection → confirmation
  → Cancel/rebook allowed until 24hrs before slot
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
