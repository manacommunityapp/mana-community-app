import React, { useState, useEffect } from 'react';
import {
  Flame, ArrowDownUp, Timer, CheckCircle, XCircle, AlertTriangle,
  Info, Wifi, Smartphone, MemoryStick
} from 'lucide-react';
import { chaosResilienceTestService, type ChaosDashboard } from '../../../services/chaosresilience/chaosResilienceTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: ChaosDashboard = {
  totalTests: 8, passed: 5, failed: 3, pending: 0, passRate: 62.5,
  outageTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'OUT-001', testCaseName: 'FCM push 30s delay — SMS fallback', scenario: 'FCM_PUSH_DELAY_30S', serviceName: 'Firebase Cloud Messaging', injectedHttpStatus: 200, injectedDelayMs: 30000, injectedErrorType: 'TIMEOUT', fallbackChannel: 'SMS', fallbackTriggered: true, fallbackLatencyMs: 4500, userErrorMessageGraceful: true, userErrorMessage: 'Notification sent via SMS', dataLossPrevented: true, retryAttempted: true, retryCount: 3, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'OUT-002', testCaseName: 'Razorpay 502 — payment stuck in PENDING', scenario: 'RAZORPAY_502_ERROR', serviceName: 'Razorpay', injectedHttpStatus: 502, injectedDelayMs: 0, injectedErrorType: 'BAD_GATEWAY', fallbackChannel: 'NONE', fallbackTriggered: false, fallbackLatencyMs: 0, userErrorMessageGraceful: false, userErrorMessage: 'java.net.SocketException: Connection reset', dataLossPrevented: true, retryAttempted: true, retryCount: 3, testResult: 'FAIL', failureReason: 'Raw exception shown to user — payment stuck PENDING with no retry UI' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'OUT-003', testCaseName: 'SMS gateway timeout — IVR fallback', scenario: 'SMS_GATEWAY_TIMEOUT', serviceName: 'Msg91', injectedHttpStatus: 504, injectedDelayMs: 15000, injectedErrorType: 'GATEWAY_TIMEOUT', fallbackChannel: 'IVR_CALL', fallbackTriggered: true, fallbackLatencyMs: 8200, userErrorMessageGraceful: true, userErrorMessage: 'OTP sent via voice call', dataLossPrevented: true, retryAttempted: true, retryCount: 2, testResult: 'PASS', failureReason: '' },
  ],
  compatTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'BWC-001', testCaseName: '6-month old app v4.8 — new API v5.2', scenario: 'SIX_MONTH_OLD_APP_NEW_API', oldAppVersion: '4.8.0', currentApiVersion: '5.2.0', monthsOld: 6, jsonParsingSuccessful: true, unknownFieldsIgnored: 12, missingFieldsHandled: 3, parsingError: '', forceUpdatePromptShown: true, forceUpdateBlocking: false, appFunctionalAfterDismiss: true, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'BWC-002', testCaseName: 'v4.5 crashes on unknown enum value', scenario: 'ENUM_VALUE_UNKNOWN_HANDLED', oldAppVersion: '4.5.0', currentApiVersion: '5.2.0', monthsOld: 9, jsonParsingSuccessful: false, unknownFieldsIgnored: 8, missingFieldsHandled: 0, parsingError: 'com.google.gson.JsonSyntaxException: Unknown enum RFID_BLE', forceUpdatePromptShown: true, forceUpdateBlocking: true, appFunctionalAfterDismiss: false, testResult: 'FAIL', failureReason: 'App crashes on unknown enum RFID_BLE — Gson strict mode, no fallback' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'BWC-003', testCaseName: 'Critical force-update blocks app launch', scenario: 'CRITICAL_FORCE_UPDATE_BLOCKS', oldAppVersion: '4.2.0', currentApiVersion: '5.2.0', monthsOld: 12, jsonParsingSuccessful: false, unknownFieldsIgnored: 0, missingFieldsHandled: 0, parsingError: '', forceUpdatePromptShown: true, forceUpdateBlocking: true, appFunctionalAfterDismiss: false, testResult: 'PASS', failureReason: '' },
  ],
  soakTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'SOK-001', testCaseName: 'Guard tablet 12hr soak — continuous visitor entries', scenario: 'GUARD_TABLET_12HR_SOAK', deviceModel: 'Samsung Galaxy Tab A8', testDurationHours: 12, simulatedVisitorEntries: 1800, qrScansProcessed: 1800, memoryStartMb: 180, memoryEndMb: 340, memoryPeakMb: 380, memoryLeakDetected: true, memoryGrowthRatePerHour: 13.3, batteryTempStartCelsius: 28.5, batteryTempPeakCelsius: 41.2, batteryOverheatDetected: false, sqliteCorrupted: false, sqliteIntegrityErrors: 0, appCrashes: 0, anrEvents: 2, testResult: 'FAIL', failureReason: 'Memory grew 180→340MB over 12hrs — Bitmap cache not evicting QR frames' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'SOK-002', testCaseName: 'Resident app 8hr background — zero leaks', scenario: 'RESIDENT_APP_8HR_BACKGROUND', deviceModel: 'Xiaomi Redmi Note 12', testDurationHours: 8, simulatedVisitorEntries: 0, qrScansProcessed: 0, memoryStartMb: 95, memoryEndMb: 102, memoryPeakMb: 115, memoryLeakDetected: false, memoryGrowthRatePerHour: 0.9, batteryTempStartCelsius: 26, batteryTempPeakCelsius: 29.5, batteryOverheatDetected: false, sqliteCorrupted: false, sqliteIntegrityErrors: 0, appCrashes: 0, anrEvents: 0, testResult: 'PASS', failureReason: '' },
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

export default function ChaosResilienceTestDashboard() {
  const [tab, setTab] = useState<'outage' | 'compat' | 'soak' | 'architecture'>('outage');
  const [data, setData] = useState<ChaosDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await chaosResilienceTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'outage' as const, label: 'Third-Party Outages', icon: Wifi },
    { key: 'compat' as const, label: 'Backward Compatibility', icon: ArrowDownUp },
    { key: 'soak' as const, label: 'Soak & Stability', icon: Timer },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Flame className="w-7 h-7 text-rose-600" />Chaos, Resilience & Upgrade Testing</h1>
          <p className="text-sm text-gray-500 mt-1">Third-party fault injection, backward compatibility, 12-hour soak tests</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={MemoryStick} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-rose-500 text-rose-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'outage' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.outageTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Service</span><div className="font-bold">{t.serviceName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Injected</span><div className="font-bold text-red-600">{t.injectedHttpStatus} {t.injectedErrorType}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Fallback</span><div className={`font-bold ${t.fallbackTriggered ? 'text-green-600' : 'text-gray-400'}`}>{t.fallbackTriggered ? t.fallbackChannel.replace(/_/g, ' ') : 'None'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Retries</span><div className="font-bold">{t.retryCount}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">User Msg</span><div className={`font-bold ${t.userErrorMessageGraceful ? 'text-green-600' : 'text-red-600'}`}>{t.userErrorMessageGraceful ? 'Graceful' : 'RAW ERROR'}</div></div>
              </div>
              {!t.userErrorMessageGraceful && <div className="mt-2 text-xs text-red-600 font-mono truncate">{t.userErrorMessage}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'compat' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.compatTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">App Version</span><div className="font-bold">v{t.oldAppVersion}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">API Version</span><div className="font-bold">v{t.currentApiVersion}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Age</span><div className="font-bold">{t.monthsOld} months</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">JSON Parse</span><div className={`font-bold ${t.jsonParsingSuccessful ? 'text-green-600' : 'text-red-600'}`}>{t.jsonParsingSuccessful ? 'OK' : 'FAILED'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Force Update</span><div className="font-bold">{t.forceUpdateBlocking ? 'Blocking' : 'Non-blocking'}</div></div>
              </div>
              {t.parsingError && <div className="mt-2 text-xs text-red-600 font-mono truncate">{t.parsingError}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'soak' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.soakTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Device</span><div className="font-bold text-[10px]">{t.deviceModel}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Duration</span><div className="font-bold">{t.testDurationHours}hrs</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Memory</span><div className={`font-bold ${t.memoryLeakDetected ? 'text-red-600' : ''}`}>{t.memoryStartMb}→{t.memoryEndMb}MB</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Battery</span><div className={`font-bold ${t.batteryOverheatDetected ? 'text-red-600' : ''}`}>{t.batteryTempPeakCelsius}°C peak</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">SQLite</span><div className={`font-bold ${t.sqliteCorrupted ? 'text-red-600' : 'text-green-600'}`}>{t.sqliteCorrupted ? 'CORRUPTED' : 'Healthy'}</div></div>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                <span>Visitors: {t.simulatedVisitorEntries.toLocaleString()}</span>
                <span>QR scans: {t.qrScansProcessed.toLocaleString()}</span>
                <span>Crashes: {t.appCrashes}</span>
                <span>ANRs: {t.anrEvents}</span>
                <span>Leak rate: {t.memoryGrowthRatePerHour}MB/hr</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Chaos & Resilience Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Fault Injection Strategy (Toxiproxy / WireMock):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Proxy sits between app and third-party APIs in staging:
  FCM → inject 30s delay → verify SMS fallback triggers
  Razorpay → return 502 → verify graceful error + retry queue
  SMS (Msg91) → 504 timeout → verify IVR voice call fallback
  S3 → connection timeout → verify local cache serves stale data

Backward Compatibility Matrix:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
API versioning via Accept-Version header + URL prefix
  → Old app ignores unknown JSON fields (Gson lenient mode)
  → New enum values → @SerializedName with UNKNOWN fallback
  → Force-update: critical (blocking) vs. soft (dismissible)
  → Contract: new fields MUST have server-side defaults

Soak Test Harness:
━━━━━━━━━━━━━━━━━━
Android Profiler + LeakCanary + custom telemetry agent
  → 12-hour continuous run simulating peak morning traffic
  → Metrics: heap size, bitmap cache, SQLite WAL growth
  → Battery: thermal throttling detection via BatteryManager
  → Thresholds: <5MB/hr growth, <45°C peak, 0 SQLite errors
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
