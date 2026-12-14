import React, { useState, useEffect } from 'react';
import {
  Lock, Fingerprint, Car, CheckCircle, XCircle, AlertTriangle,
  Wifi, WifiOff, Eye, Shield, Info, Percent, Clock, Smartphone
} from 'lucide-react';
import { accessControlTestService, type AccessTestDashboard } from '../../../services/accesscontrol/accessControlTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: AccessTestDashboard = {
  totalTests: 12, passed: 8, failed: 3, pending: 1, passRate: 66.7,
  smartLockTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'SL-001', testCaseName: 'TOTP pin on offline lock — exact start boundary', scenario: 'EXACT_START_BOUNDARY', lockId: 'LOCK-A305', lockModel: 'Yale Assure 2 BLE', flatNumber: 'A-305', pinType: 'TOTP', generatedPin: '847291', validFrom: '2026-11-28T14:00:00', validUntil: '2026-11-28T16:00:00', clockDriftToleranceSec: 30, actualClockDriftSec: 0, internetConnected: false, pinAccepted: true, boundaryMinuteTest: true, earlyAccessBlocked: true, expiredAccessBlocked: true, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'SL-002', testCaseName: 'TOTP pin — 5-minute clock drift exceeds tolerance', scenario: 'CLOCK_DRIFT_5MIN', lockId: 'LOCK-B102', lockModel: 'Samsung SHP-DP609', flatNumber: 'B-102', pinType: 'TOTP', generatedPin: '293847', validFrom: '2026-11-28T10:00:00', validUntil: '2026-11-28T12:00:00', clockDriftToleranceSec: 30, actualClockDriftSec: 300, internetConnected: false, pinAccepted: false, boundaryMinuteTest: false, earlyAccessBlocked: false, expiredAccessBlocked: false, testResult: 'FAIL', failureReason: 'Lock accepted TOTP despite 5-min drift exceeding 30-sec tolerance' },
  ],
  biometricTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'BIO-001', testCaseName: 'Face recognition — normal lighting', scenario: 'FACE_RECOGNITION_NORMAL', gateId: 'GATE-MAIN', gateName: 'Main Gate', subjectName: 'Kamala Devi', subjectRole: 'Domestic Help', recognitionType: 'FACIAL', turnstileSyncLatencyMs: 180, multiGateSync: false, gatesPropagated: 1, totalGates: 3, propagationDelayMs: 0, spoofAttempt: false, spoofMethod: '', spoofRejected: false, lightingCondition: 'NORMAL', confidenceScore: 0.94, thresholdScore: 0.85, accessGranted: true, blacklisted: false, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'BIO-003', testCaseName: 'Anti-spoof — phone screen replay attack', scenario: 'ANTI_SPOOF_PHONE_SCREEN', gateId: 'GATE-SIDE', gateName: 'Side Gate', subjectName: 'Unknown', subjectRole: 'Intruder', recognitionType: 'FACIAL', turnstileSyncLatencyMs: 0, multiGateSync: false, gatesPropagated: 0, totalGates: 3, propagationDelayMs: 0, spoofAttempt: true, spoofMethod: 'Samsung Galaxy screen showing WhatsApp video', spoofRejected: false, lightingCondition: 'LOW_LIGHT', confidenceScore: 0.78, thresholdScore: 0.85, accessGranted: false, blacklisted: false, testResult: 'FAIL', failureReason: 'Video not rejected by anti-spoof. Liveness detection flagged uncertain.' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'BIO-004', testCaseName: 'Multi-gate blacklist propagation', scenario: 'MULTI_GATE_BLACKLIST_SYNC', gateId: 'GATE-MAIN', gateName: 'Main Gate', subjectName: 'Ramu Prasad', subjectRole: 'Domestic Help — Terminated', recognitionType: 'FACIAL', turnstileSyncLatencyMs: 220, multiGateSync: true, gatesPropagated: 2, totalGates: 3, propagationDelayMs: 4500, spoofAttempt: false, spoofMethod: '', spoofRejected: false, lightingCondition: 'NORMAL', confidenceScore: 0.96, thresholdScore: 0.85, accessGranted: false, blacklisted: true, testResult: 'PASS', failureReason: '' },
  ],
  vehicleTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'VH-001', testCaseName: 'Anti-passback — double ENTRY without EXIT', scenario: 'ANTI_PASSBACK_DOUBLE_ENTRY', vehicleNumber: 'KA-01-AB-1234', rfidTagId: 'RFID-001', gateId: 'GATE-MAIN', gateName: 'Main Gate Boom', basementLevel: 'B1', lastEvent: 'ENTRY', attemptedEvent: 'ENTRY', antiPassbackTriggered: true, entryAllowed: false, visitorParkingSpotsTotal: 0, visitorParkingSpotsUsed: 0, capacityLimitEnforced: false, overflowRedirected: false, redirectedTo: '', rfidReadDistanceCm: 150, rfidReadTimeMs: 80, boomBarrierOpened: false, boomBarrierResponseMs: 0, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'VH-004', testCaseName: 'Boom barrier response — >2 sec SLA breach', scenario: 'BOOM_BARRIER_RESPONSE_TIME', vehicleNumber: 'KA-01-GH-3456', rfidTagId: 'RFID-045', gateId: 'GATE-SIDE', gateName: 'Side Gate Boom', basementLevel: 'B1', lastEvent: 'EXIT', attemptedEvent: 'ENTRY', antiPassbackTriggered: false, entryAllowed: true, visitorParkingSpotsTotal: 0, visitorParkingSpotsUsed: 0, capacityLimitEnforced: false, overflowRedirected: false, redirectedTo: '', rfidReadDistanceCm: 180, rfidReadTimeMs: 120, boomBarrierOpened: true, boomBarrierResponseMs: 3400, testResult: 'FAIL', failureReason: 'Boom barrier 3.4 sec (SLA: <2 sec). Motor relay delay.' },
  ],
};

const resultColor = (r: string) => {
  const m: Record<string, string> = { PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' };
  return m[r] || 'bg-gray-100 text-gray-600';
};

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

export default function AccessControlTestDashboard() {
  const [tab, setTab] = useState<'locks' | 'biometric' | 'vehicle' | 'architecture'>('locks');
  const [data, setData] = useState<AccessTestDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await accessControlTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'locks' as const, label: 'Smart Locks & Offline PINs', icon: Lock },
    { key: 'biometric' as const, label: 'Biometrics & Anti-Spoof', icon: Fingerprint },
    { key: 'vehicle' as const, label: 'Vehicle RFID & Parking', icon: Car },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Lock className="w-7 h-7 text-blue-600" />Smart Access Control Testing</h1>
          <p className="text-sm text-gray-500 mt-1">Offline TOTP locks, facial recognition anti-spoof, RFID anti-passback</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Shield} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Percent} label="Pass Rate" value={`${data.passRate.toFixed(1)}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'locks' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.smartLockTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Lock</span><div className="font-bold">{t.lockModel}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">PIN Type</span><div className="font-bold">{t.pinType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Internet</span><div className={`font-bold ${t.internetConnected ? 'text-green-600' : 'text-red-600'}`}>{t.internetConnected ? 'Online' : 'Offline'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Clock Drift</span><div className={`font-bold ${t.actualClockDriftSec > t.clockDriftToleranceSec ? 'text-red-600' : 'text-green-600'}`}>{t.actualClockDriftSec}s / {t.clockDriftToleranceSec}s</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Expired Blocked</span><div className={`font-bold ${t.expiredAccessBlocked ? 'text-green-600' : 'text-red-600'}`}>{t.expiredAccessBlocked ? 'Yes' : 'No'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'biometric' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.biometricTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Subject</span><div className="font-bold">{t.subjectName} ({t.subjectRole})</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Confidence</span><div className={`font-bold ${t.confidenceScore >= t.thresholdScore ? 'text-green-600' : 'text-red-600'}`}>{(t.confidenceScore * 100).toFixed(0)}% / {(t.thresholdScore * 100).toFixed(0)}%</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Lighting</span><div className="font-bold">{t.lightingCondition.replace(/_/g, ' ')}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Spoof</span><div className={`font-bold ${t.spoofAttempt ? (t.spoofRejected ? 'text-green-600' : 'text-red-600') : 'text-gray-400'}`}>{t.spoofAttempt ? (t.spoofRejected ? 'Rejected' : 'Not detected') : 'N/A'}</div></div>
              </div>
              {t.multiGateSync && <div className="mt-2 text-xs text-blue-600">Blacklist propagated to {t.gatesPropagated}/{t.totalGates} gates in {t.propagationDelayMs}ms</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'vehicle' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.vehicleTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Vehicle</span><div className="font-bold">{t.vehicleNumber}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Last → Attempt</span><div className="font-bold">{t.lastEvent} → {t.attemptedEvent}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Anti-passback</span><div className={`font-bold ${t.antiPassbackTriggered ? 'text-orange-600' : 'text-green-600'}`}>{t.antiPassbackTriggered ? 'Triggered' : 'OK'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Barrier</span><div className={`font-bold ${t.boomBarrierResponseMs > 2000 ? 'text-red-600' : 'text-green-600'}`}>{t.boomBarrierResponseMs > 0 ? `${t.boomBarrierResponseMs}ms` : 'Blocked'}</div></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Access Control Test Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Offline Smart Lock TOTP Flow:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Server generates TOTP seed → Lock stores seed locally
Visitor request → Server generates time-bound PIN
PIN valid window: [start_time - drift, end_time + drift]
Lock validates against local clock → ±30 sec tolerance
No internet needed — pure TOTP with shared secret

Anti-Passback State Machine:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
OUTSIDE ──[ENTRY scan]──→ INSIDE
INSIDE  ──[EXIT scan]───→ OUTSIDE
INSIDE  ──[ENTRY scan]──→ BLOCKED (anti-passback violation)
OUTSIDE ──[EXIT scan]───→ BLOCKED (tailgating detection)

Biometric Anti-Spoof Pipeline:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Camera capture → Liveness detection (3D depth / blink / micro-movement)
  → If LIVE → Face encoding → Match against registered faces
  → If SPOOF → Reject + log spoof attempt + alert guard
Lighting compensation: IR fallback for low-light / night
Confidence threshold: 85% match required, 95% for high-security zones
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
