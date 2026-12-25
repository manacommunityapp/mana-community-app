import React, { useEffect, useState } from 'react';
import { Lock, Eye, Shield, Camera, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface DpdpConsentTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  dataCategory: string; consentPurpose: string; consentCollected: boolean; consentWithdrawable: boolean;
  dataMinimized: boolean; retentionPolicyEnforced: boolean; retentionDays: number; actualRetentionDays: number;
  childDataProtected: boolean; childAge: number; parentalConsentObtained: boolean;
  testResult: string; failureReason: string;
}
interface CctvForensicsTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  cameraId: string; cameraLocation: string; retentionDays: number; footageEncrypted: boolean;
  accessLogged: boolean; accessRequestedBy: string; accessApprovedBy: string; watermarked: boolean;
  chainOfCustodyMaintained: boolean; exportFormat: string; hashVerified: boolean;
  testResult: string; failureReason: string;
}
interface SecurityAuditTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  endpoint: string; httpMethod: string; attackVector: string; inputSanitized: boolean;
  sqlInjectionBlocked: boolean; xssBlocked: boolean; rateLimitEnforced: boolean;
  requestsPerMinute: number; rateLimitThreshold: number; vulnerabilitySeverity: string;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  consentTests: DpdpConsentTest[]; cctvTests: CctvForensicsTest[]; securityTests: SecurityAuditTest[];
}

const DEMO_CONSENT: DpdpConsentTest[] = [
  { id: 1, testCaseCode: 'DPD-001', testCaseName: 'Resident consent collected at registration', scenario: 'RESIDENT_CONSENT_COLLECTION', dataCategory: 'Personal + Contact', consentPurpose: 'Society management, billing, communication', consentCollected: true, consentWithdrawable: true, dataMinimized: true, retentionPolicyEnforced: true, retentionDays: 365, actualRetentionDays: 340, childDataProtected: false, childAge: 0, parentalConsentObtained: false, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'DPD-002', testCaseName: 'Data retained 540 days — exceeds 365 day policy', scenario: 'RETENTION_PERIOD_EXCEEDED', dataCategory: 'Visitor logs', consentPurpose: 'Security audit trail', consentCollected: true, consentWithdrawable: true, dataMinimized: false, retentionPolicyEnforced: false, retentionDays: 365, actualRetentionDays: 540, childDataProtected: false, childAge: 0, parentalConsentObtained: false, testResult: 'FAIL', failureReason: 'Visitor logs retained 540 days (policy: 365) — auto-purge job not running, 175 days over limit' },
  { id: 3, testCaseCode: 'DPD-003', testCaseName: 'Child (age 12) data — parental consent missing', scenario: 'CHILD_DATA_PARENTAL_CONSENT', dataCategory: 'Minor resident profile', consentPurpose: 'Child safety tracking', consentCollected: true, consentWithdrawable: true, dataMinimized: true, retentionPolicyEnforced: true, retentionDays: 365, actualRetentionDays: 90, childDataProtected: false, childAge: 12, parentalConsentObtained: false, testResult: 'FAIL', failureReason: 'Child (12 yrs) profile created without verifiable parental consent — DPDP Act Section 9 violation' },
];

const DEMO_CCTV: CctvForensicsTest[] = [
  { id: 1, testCaseCode: 'CTV-001', testCaseName: 'CCTV footage encrypted at rest — AES-256', scenario: 'FOOTAGE_ENCRYPTION_AT_REST', cameraId: 'CAM-GATE-01', cameraLocation: 'Main Gate', retentionDays: 30, footageEncrypted: true, accessLogged: true, accessRequestedBy: '', accessApprovedBy: '', watermarked: false, chainOfCustodyMaintained: true, exportFormat: '', hashVerified: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'CTV-002', testCaseName: 'Unauthorized download — committee member bypassed approval', scenario: 'UNAUTHORIZED_DOWNLOAD_BLOCKED', cameraId: 'CAM-PARK-03', cameraLocation: 'Parking Basement B1', retentionDays: 30, footageEncrypted: true, accessLogged: true, accessRequestedBy: 'Committee Member Sharma', accessApprovedBy: '', watermarked: false, chainOfCustodyMaintained: false, exportFormat: 'MP4', hashVerified: false, testResult: 'FAIL', failureReason: 'Committee member downloaded 4GB footage without secretary approval — access control bypass via admin panel' },
  { id: 3, testCaseCode: 'CTV-003', testCaseName: 'Police request — watermarked export with chain of custody', scenario: 'POLICE_REQUEST_COMPLIANCE', cameraId: 'CAM-LOBBY-02', cameraLocation: 'Tower A Lobby', retentionDays: 30, footageEncrypted: true, accessLogged: true, accessRequestedBy: 'Inspector Patil, Koramangala PS', accessApprovedBy: 'Secretary Reddy', watermarked: true, chainOfCustodyMaintained: true, exportFormat: 'MP4', hashVerified: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_SECURITY: SecurityAuditTest[] = [
  { id: 1, testCaseCode: 'SEC-001', testCaseName: 'SQL injection on visitor search endpoint', scenario: 'SQL_INJECTION_VISITOR_SEARCH', endpoint: '/api/visitors/search', httpMethod: 'GET', attackVector: "' OR 1=1 --", inputSanitized: true, sqlInjectionBlocked: true, xssBlocked: false, rateLimitEnforced: true, requestsPerMinute: 30, rateLimitThreshold: 60, vulnerabilitySeverity: 'Critical', testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'SEC-002', testCaseName: 'XSS in noticeboard post — script tag not sanitized', scenario: 'XSS_NOTICEBOARD_POST', endpoint: '/api/noticeboard', httpMethod: 'POST', attackVector: "<script>alert('xss')</script>", inputSanitized: false, sqlInjectionBlocked: false, xssBlocked: false, rateLimitEnforced: true, requestsPerMinute: 5, rateLimitThreshold: 10, vulnerabilitySeverity: 'High', testResult: 'FAIL', failureReason: 'Script tag rendered in noticeboard HTML — stored XSS vulnerability, affects all residents viewing the post' },
  { id: 3, testCaseCode: 'SEC-003', testCaseName: 'OTP rate limit — 200 requests in 1 min not blocked', scenario: 'RATE_LIMIT_OTP_ENDPOINT', endpoint: '/api/auth/send-otp', httpMethod: 'POST', attackVector: 'Automated 200 req/min', inputSanitized: true, sqlInjectionBlocked: false, xssBlocked: false, rateLimitEnforced: false, requestsPerMinute: 200, rateLimitThreshold: 5, vulnerabilitySeverity: 'Critical', testResult: 'FAIL', failureReason: 'OTP endpoint allowed 200 requests/min (limit: 5) — rate limiter not applied, SMS cost ₹400 in 1 min' },
];

const DEMO: Dashboard = { totalTests: 9, passed: 4, failed: 5, pending: 0, passRate: 44.4, consentTests: DEMO_CONSENT, cctvTests: DEMO_CCTV, securityTests: DEMO_SECURITY };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabs = ['DPDP Consent & Retention', 'CCTV Forensics & Chain of Custody', 'Security Audit & Pen Testing', 'Architecture'];

export default function DataPrivacyTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/data-privacy-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && typeof d === 'object' && typeof d.totalTests === 'number' ? { ...DEMO, ...d } : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Lock className="text-red-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Data Privacy (DPDP Act), Security & Forensics Testing</h1>
          <p className="text-sm text-gray-500">DPDP consent, CCTV forensics, OWASP security audit</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: data.totalTests, color: 'bg-red-50 text-red-700' },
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
          <button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-red-600 text-red-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Eye size={18}/> DPDP Act Consent & Data Retention</h2>
          {data.consentTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-red-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Category:</span> {t.dataCategory}</div>
                <div><span className="font-medium">Purpose:</span> {t.consentPurpose}</div>
                <div><span className="font-medium">Consent:</span> {t.consentCollected ? '✓' : '✗'} | Withdrawable: {t.consentWithdrawable ? '✓' : '✗'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Retention:</span> {t.actualRetentionDays}/{t.retentionDays} days {t.retentionPolicyEnforced ? '' : '⚠ NOT enforced'}</div>
                <div><span className="font-medium">Minimized:</span> {t.dataMinimized ? '✓' : '✗'}</div>
                {t.childAge > 0 && <div><span className="font-medium">Child ({t.childAge}yr):</span> Parental: {t.parentalConsentObtained ? '✓' : '✗ Missing'}</div>}
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Camera size={18}/> CCTV Forensics & Chain of Custody</h2>
          {data.cctvTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-red-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Camera:</span> {t.cameraId} ({t.cameraLocation})</div>
                <div><span className="font-medium">Encrypted:</span> {t.footageEncrypted ? '✓ AES-256' : '✗'}</div>
                <div><span className="font-medium">Retention:</span> {t.retentionDays} days</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                {t.accessRequestedBy && <div><span className="font-medium">Requested by:</span> {t.accessRequestedBy}</div>}
                {t.accessApprovedBy && <div><span className="font-medium">Approved by:</span> {t.accessApprovedBy}</div>}
                <div><span className="font-medium">Chain:</span> {t.chainOfCustodyMaintained ? '✓ Maintained' : '✗ Broken'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Watermark:</span> {t.watermarked ? '✓' : '—'}</div>
                <div><span className="font-medium">Hash:</span> {t.hashVerified ? '✓ Verified' : '✗ Not verified'}</div>
                {t.exportFormat && <div><span className="font-medium">Format:</span> {t.exportFormat}</div>}
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Shield size={18}/> Security Audit & Penetration Testing</h2>
          {data.securityTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-red-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Endpoint:</span> <span className="font-mono text-xs">{t.httpMethod} {t.endpoint}</span></div>
                <div><span className="font-medium">Attack:</span> <span className="font-mono text-xs">{t.attackVector}</span></div>
                <div><span className="font-medium">Severity:</span> <span className={t.vulnerabilitySeverity === 'Critical' ? 'text-red-700 font-bold' : 'text-orange-600 font-semibold'}>{t.vulnerabilitySeverity}</span></div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Input Sanitized:</span> {t.inputSanitized ? '✓' : '✗'}</div>
                <div><span className="font-medium">SQLi Block:</span> {t.sqlInjectionBlocked ? '✓' : '—'} | XSS: {t.xssBlocked ? '✓' : '✗'}</div>
                <div><span className="font-medium">Rate Limit:</span> {t.rateLimitEnforced ? `✓ ${t.rateLimitThreshold}/min` : `✗ ${t.requestsPerMinute} allowed`}</div>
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
              <h3 className="font-semibold text-red-700 mb-2">DPDP Act Compliance</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Consent collection with purpose limitation</li>
                <li>Data minimization and retention period enforcement</li>
                <li>Right to erasure (Section 12) implementation</li>
                <li>Child data protection with parental consent (Section 9)</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-red-700 mb-2">CCTV & Digital Forensics</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>AES-256 encryption at rest for footage</li>
                <li>Access logging with approval workflow</li>
                <li>Watermarked export with SHA-256 hash chain</li>
                <li>Police request compliance with chain of custody</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-red-700 mb-2">OWASP Top 10 Testing</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>SQL injection on search and filter endpoints</li>
                <li>Stored XSS on user-generated content</li>
                <li>Rate limiting on OTP and authentication</li>
                <li>IDOR and role escalation checks</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-red-700 mb-2">Test Coverage</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Consent lifecycle (collect → use → withdraw → erase)</li>
                <li>CCTV access control bypass detection</li>
                <li>Penetration testing on critical API endpoints</li>
                <li>JWT token expiry and reuse validation</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
