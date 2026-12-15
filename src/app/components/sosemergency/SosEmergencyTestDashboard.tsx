import React, { useState, useEffect } from 'react';
import {
  AlertTriangle, Phone, Radio, Users, CheckCircle, XCircle, Shield,
  Baby, Volume2, Wifi, WifiOff, Info, Percent, MapPin, Bell
} from 'lucide-react';
import { sosEmergencyTestService, type SosDashboard } from '../../../services/sosemergency/sosEmergencyTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: SosDashboard = {
  totalTests: 10, passed: 7, failed: 3, pending: 0, passRate: 70.0,
  childExitTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'CE-001', testCaseName: 'Unaccompanied child exit — alert triggered', scenario: 'UNACCOMPANIED_ALERT', childName: 'Aarav Sharma', childAge: 6, flatNumber: 'A-305', requestedBy: 'Guard Rajan', requestedByRole: 'GUARD', primaryParentOnlyLock: false, overrideAttempted: false, overrideBlocked: false, overrideAttemptedBy: '', ivrTriggered: true, ivrTimeoutSeconds: 0, ivrAnswered: true, ivrCalledNumber: '+91-98765-43210', backupContactTriggered: false, backupContactName: '', autoAlertToGuard: true, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'CE-002', testCaseName: 'Primary Parent Only lock — grandparent override blocked', scenario: 'PRIMARY_PARENT_LOCK_OVERRIDE_ATTEMPT', childName: 'Ananya Patel', childAge: 4, flatNumber: 'B-102', requestedBy: 'Meera Patel (Grandmother)', requestedByRole: 'FAMILY_MEMBER', primaryParentOnlyLock: true, overrideAttempted: true, overrideBlocked: true, overrideAttemptedBy: 'Meera Patel (Grandmother)', ivrTriggered: true, ivrTimeoutSeconds: 0, ivrAnswered: false, ivrCalledNumber: '+91-98765-11111', backupContactTriggered: true, backupContactName: 'Rahul Patel (Father)', autoAlertToGuard: true, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'CE-004', testCaseName: 'Unauthorized person pickup attempt', scenario: 'UNAUTHORIZED_PERSON_ATTEMPT', childName: 'Isha Reddy', childAge: 5, flatNumber: 'D-201', requestedBy: 'Unknown Male', requestedByRole: 'UNKNOWN', primaryParentOnlyLock: true, overrideAttempted: true, overrideBlocked: true, overrideAttemptedBy: 'Unknown Male', ivrTriggered: true, ivrTimeoutSeconds: 0, ivrAnswered: true, ivrCalledNumber: '+91-98765-33333', backupContactTriggered: false, backupContactName: '', autoAlertToGuard: true, testResult: 'FAIL', failureReason: 'Guard tablet did not show HIGH ALERT banner for unauthorized person' },
  ],
  panicTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'SOS-001', testCaseName: 'Elevator SOS — 1-bar 2G, SMS fallback', scenario: 'LOW_SIGNAL_ELEVATOR_SOS', triggeredBy: 'Mrs. Kamala Devi, A-305', location: 'Tower A, Lift #2, Floor 7', signalStrength: '2G', signalBars: 1, primaryChannel: 'HTTP_PUSH', fallbackChannel: 'SMS', httpDelivered: false, httpLatencyMs: 15000, smsFallbackTriggered: true, smsDelivered: true, smsLatencyMs: 3200, guardTabletSilentMode: true, sirenOverrideTriggered: true, sirenAudible: true, totalRecipientsTargeted: 3, totalRecipientsReached: 3, deliverySuccessPercent: 100, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'SOS-003', testCaseName: 'Mass SOS load test — 50 concurrent triggers', scenario: 'MASS_SOS_LOAD_TEST', triggeredBy: 'Load Test Harness', location: 'All towers', signalStrength: '4G', signalBars: 4, primaryChannel: 'HTTP_PUSH', fallbackChannel: 'SMS', httpDelivered: true, httpLatencyMs: 2400, smsFallbackTriggered: false, smsDelivered: false, smsLatencyMs: 0, guardTabletSilentMode: false, sirenOverrideTriggered: false, sirenAudible: false, totalRecipientsTargeted: 150, totalRecipientsReached: 142, deliverySuccessPercent: 94, testResult: 'FAIL', failureReason: '8 of 150 notifications dropped. FCM batch limit hit.' },
  ],
  broadcastTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'EB-001', testCaseName: 'Tower-specific fire evacuation — Tower B only', scenario: 'TOWER_SPECIFIC_EVACUATION', emergencyType: 'FIRE', affectedTower: 'Tower B', residentsInTower: 240, staffInTower: 8, activeVisitorsInTower: 12, totalTargeted: 260, totalReached: 255, falsePositives: 0, geoFencingAccurate: true, nonAffectedTowerExcluded: true, nonAffectedResidentsWronglyAlerted: 0, broadcastLatencyMs: 1800, channelUsed: 'HTTP Push + SMS + PA System', testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'EB-002', testCaseName: 'Gas leak alert — visitors included, geo-fence bleed', scenario: 'VISITOR_INCLUDED_IN_ALERT', emergencyType: 'GAS_LEAK', affectedTower: 'Tower A', residentsInTower: 320, staffInTower: 12, activeVisitorsInTower: 25, totalTargeted: 357, totalReached: 350, falsePositives: 3, geoFencingAccurate: true, nonAffectedTowerExcluded: true, nonAffectedResidentsWronglyAlerted: 3, broadcastLatencyMs: 2100, channelUsed: 'HTTP Push + SMS', testResult: 'FAIL', failureReason: '3 residents from adjacent Tower C received alert — Bluetooth beacon overlap' },
  ],
};

const resultColor = (r: string) => {
  const m: Record<string, string> = { PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' };
  return m[r] || 'bg-gray-100 text-gray-600';
};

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

export default function SosEmergencyTestDashboard() {
  const [tab, setTab] = useState<'child' | 'panic' | 'broadcast' | 'architecture'>('child');
  const [data, setData] = useState<SosDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await sosEmergencyTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'child' as const, label: 'Child Exit Guardrails', icon: Baby },
    { key: 'panic' as const, label: 'Panic / Lift SOS', icon: Phone },
    { key: 'broadcast' as const, label: 'Emergency Broadcast', icon: Radio },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><AlertTriangle className="w-7 h-7 text-red-600" />SOS & Emergency Broadcast Testing</h1>
          <p className="text-sm text-gray-500 mt-1">Child exit guardrails, low-signal panic SOS, geo-targeted evacuation</p>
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
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-red-500 text-red-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'child' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.childExitTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Child</span><div className="font-bold">{t.childName} (age {t.childAge})</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Requested By</span><div className="font-bold">{t.requestedBy}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Parent Lock</span><div className={`font-bold ${t.primaryParentOnlyLock ? 'text-orange-600' : 'text-gray-500'}`}>{t.primaryParentOnlyLock ? 'ACTIVE' : 'Off'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Override</span><div className={`font-bold ${t.overrideAttempted ? (t.overrideBlocked ? 'text-green-600' : 'text-red-600') : 'text-gray-400'}`}>{t.overrideAttempted ? (t.overrideBlocked ? 'Blocked' : 'Allowed!') : 'None'}</div></div>
              </div>
              <div className="flex gap-4 mt-2 text-xs">
                {t.ivrTriggered && <span className={t.ivrAnswered ? 'text-green-600' : 'text-orange-600'}><Phone className="w-3 h-3 inline mr-1" />IVR {t.ivrAnswered ? 'answered' : 'unanswered'}{t.ivrTimeoutSeconds > 0 ? ` (${t.ivrTimeoutSeconds}s timeout)` : ''}</span>}
                {t.backupContactTriggered && <span className="text-blue-600"><Users className="w-3 h-3 inline mr-1" />Backup: {t.backupContactName}</span>}
                {t.autoAlertToGuard && <span className="text-indigo-600"><Bell className="w-3 h-3 inline mr-1" />Guard alerted</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'panic' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.panicTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Signal</span><div className="font-bold">{t.signalStrength} ({t.signalBars} bar{t.signalBars !== 1 ? 's' : ''})</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Primary</span><div className={`font-bold ${t.httpDelivered ? 'text-green-600' : 'text-red-600'}`}>{t.primaryChannel} — {t.httpDelivered ? `${t.httpLatencyMs}ms` : 'Failed'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Fallback</span><div className={`font-bold ${t.smsFallbackTriggered ? (t.smsDelivered ? 'text-green-600' : 'text-red-600') : 'text-gray-400'}`}>{t.smsFallbackTriggered ? `SMS ${t.smsDelivered ? `delivered ${t.smsLatencyMs}ms` : 'failed'}` : 'Not needed'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Reached</span><div className="font-bold">{t.totalRecipientsReached}/{t.totalRecipientsTargeted} ({t.deliverySuccessPercent}%)</div></div>
              </div>
              {t.guardTabletSilentMode && t.sirenOverrideTriggered && <div className="mt-2 text-xs text-orange-600"><Volume2 className="w-3 h-3 inline mr-1" />Guard tablet on silent — siren override {t.sirenAudible ? 'worked' : 'FAILED'}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'broadcast' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.broadcastTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Emergency</span><div className="font-bold text-red-600">{t.emergencyType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Tower</span><div className="font-bold">{t.affectedTower}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Reached</span><div className="font-bold">{t.totalReached}/{t.totalTargeted}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">False Positives</span><div className={`font-bold ${t.falsePositives > 0 ? 'text-red-600' : 'text-green-600'}`}>{t.falsePositives}</div></div>
              </div>
              <div className="mt-2 text-xs text-gray-500">Channel: {t.channelUsed} • Latency: {t.broadcastLatencyMs}ms • Geo-fence: {t.geoFencingAccurate ? 'Accurate' : 'Inaccurate'}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">SOS & Emergency Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Child Exit Escalation Chain:
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Child at gate → Guard scans child ID
  → IF "Primary Parent Only" lock active:
       ONLY primary parent can authorize (not grandparent/nanny/uncle)
  → IVR call to primary parent
       └─ Answered within 60s → Parent approves/denies
       └─ Unanswered 60s → Escalate to backup contact
            └─ Backup answered → Backup authorizes
            └─ All unanswered → AUTO DENY + Guard alert

Low-Signal SOS Fallback:
━━━━━━━━━━━━━━━━━━━━━━
1. HTTP Push (primary) — works on 3G/4G/WiFi
2. If HTTP fails (timeout 10s) → SMS fallback
3. If SMS fails → Voice call to nearest guard station
4. Guard tablet on SILENT → System override with SIREN
   (Android AudioManager.STREAM_ALARM bypasses silent mode)

Geo-Targeted Broadcast:
━━━━━━━━━━━━━━━━━━━━━━
Target = residents + staff + checked-in visitors in affected tower
  → Bluetooth beacons per tower → device location mapping
  → Push notification via FCM/APNs (batch max 500 per request)
  → SMS for devices without push token
  → PA system intercom for common areas
Edge case: beacon overlap at tower boundaries → 5m tightening needed
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
