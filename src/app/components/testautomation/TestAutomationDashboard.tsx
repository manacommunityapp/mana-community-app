import React, { useState, useEffect } from 'react';
import {
  Terminal, Smartphone, Cpu, CheckCircle, XCircle, AlertTriangle,
  GitBranch, FileCode, Wifi, Info, Percent, Clock, Layers, Zap
} from 'lucide-react';
import { testAutomationService, type AutomationDashboard } from '../../../services/testautomation/testAutomationService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: AutomationDashboard = {
  totalTests: 10, passed: 6, failed: 4, pending: 0, passRate: 60.0,
  totalExecutionTimeMs: 247100, apiSuites: 4, mobileSuites: 3, hwSimulators: 3,
  apiTests: [
    { id: 1, communityId: 'COMM-001', testSuiteCode: 'API-001', testSuiteName: 'Billing API regression — 142 endpoints', framework: 'REST_ASSURED', layer: 'API_REGRESSION', serviceName: 'billing-service', endpointOrTopic: 'POST /api/invoices/generate', httpMethod: 'POST', totalAssertions: 428, passedAssertions: 425, failedAssertions: 3, executionTimeMs: 45200, contractTestEnabled: false, consumerService: '', providerService: '', schemaBreakingChange: false, breakingChangeDescription: '', testResult: 'FAIL', failureReason: '3 assertions failed: pro-rata calculation off by ₹1 for leap year Feb' },
    { id: 2, communityId: 'COMM-001', testSuiteCode: 'API-002', testSuiteName: 'Pact contract — Billing → Notification', framework: 'PACT', layer: 'CONTRACT_CONSUMER', serviceName: 'billing-service', endpointOrTopic: 'kafka:payment-events', httpMethod: '', totalAssertions: 24, passedAssertions: 24, failedAssertions: 0, executionTimeMs: 8400, contractTestEnabled: true, consumerService: 'notification-service', providerService: 'billing-service', schemaBreakingChange: false, breakingChangeDescription: '', testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testSuiteCode: 'API-003', testSuiteName: 'Pact — Guard App → Visitor API schema break', framework: 'PACT', layer: 'CONTRACT_PROVIDER', serviceName: 'visitor-service', endpointOrTopic: 'GET /api/visitors/expected', httpMethod: 'GET', totalAssertions: 18, passedAssertions: 15, failedAssertions: 3, executionTimeMs: 6200, contractTestEnabled: true, consumerService: 'guard-app', providerService: 'visitor-service', schemaBreakingChange: true, breakingChangeDescription: "visitor_photo_url renamed to photo_uri in v2.3", testResult: 'FAIL', failureReason: 'Breaking schema change not backward-compatible' },
  ],
  mobileTests: [
    { id: 1, communityId: 'COMM-001', testSuiteCode: 'MOB-001', testSuiteName: 'E2E: Guard entry → Push → Resident approves', framework: 'APPIUM', platform: 'ANDROID', flowDescription: 'Guard scans visitor → API triggers FCM → Resident App taps Approve → Guard sees green', deviceModel: 'Samsung Galaxy A14', osVersion: 'Android 14', mockLocationInjected: true, mockLocationCoordinates: '12.9716° N, 77.5946° E', mockCameraInjected: true, mockCameraImagePath: '/fixtures/visitor_face_01.jpg', totalSteps: 8, completedSteps: 8, executionTimeMs: 34500, screenshotsCapured: 8, videoRecorded: true, pushNotificationVerified: true, crossAppFlowTested: true, guardAppAction: 'CREATE_VISITOR_ENTRY', residentAppAction: 'APPROVE_VISITOR', testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testSuiteCode: 'MOB-003', testSuiteName: 'Guard App offline → sync on reconnect', framework: 'ESPRESSO', platform: 'ANDROID', flowDescription: 'Guard offline → 3 entries in SQLite → reconnect → sync', deviceModel: 'Samsung Galaxy Tab A8', osVersion: 'Android 13', mockLocationInjected: true, mockLocationCoordinates: '12.9716° N, 77.5946° E', mockCameraInjected: false, mockCameraImagePath: '', totalSteps: 12, completedSteps: 11, executionTimeMs: 52000, screenshotsCapured: 12, videoRecorded: true, pushNotificationVerified: false, crossAppFlowTested: false, guardAppAction: 'OFFLINE_SYNC', residentAppAction: '', testResult: 'FAIL', failureReason: 'SQLite WAL file locked during camera capture — race condition' },
  ],
  hardwareTests: [
    { id: 1, communityId: 'COMM-001', testSuiteCode: 'HW-001', testSuiteName: 'RFID reader simulator — 200 readers', simulatorType: 'RFID_READER', simulatorLanguage: 'Python', concurrentDevices: 200, payloadsPerSecond: 400, testDurationSeconds: 300, totalPayloadsSent: 120000, totalPayloadsProcessed: 119850, droppedPayloads: 150, dropRatePercent: 0.125, p50LatencyMs: 45, p95LatencyMs: 120, p99LatencyMs: 380, maxLatencyMs: 1200, stagingEnvironment: true, protocolUsed: 'MQTT', peakMemoryMb: 2400, peakCpuPercent: 72.5, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testSuiteCode: 'HW-002', testSuiteName: 'OCPP EV charger — 50 chargers', simulatorType: 'OCPP_EV_CHARGER', simulatorLanguage: 'Node.js', concurrentDevices: 50, payloadsPerSecond: 100, testDurationSeconds: 600, totalPayloadsSent: 60000, totalPayloadsProcessed: 59200, droppedPayloads: 800, dropRatePercent: 1.33, p50LatencyMs: 85, p95LatencyMs: 250, p99LatencyMs: 850, maxLatencyMs: 4200, stagingEnvironment: true, protocolUsed: 'WebSocket (OCPP 1.6J)', peakMemoryMb: 1800, peakCpuPercent: 58.3, testResult: 'FAIL', failureReason: '1.33% drop rate exceeds 1% SLA. WebSocket pool exhausted.' },
    { id: 3, communityId: 'COMM-001', testSuiteCode: 'HW-003', testSuiteName: 'Smart water meter — 500 meters', simulatorType: 'SMART_WATER_METER', simulatorLanguage: 'Python', concurrentDevices: 500, payloadsPerSecond: 50, testDurationSeconds: 900, totalPayloadsSent: 45000, totalPayloadsProcessed: 45000, droppedPayloads: 0, dropRatePercent: 0, p50LatencyMs: 32, p95LatencyMs: 78, p99LatencyMs: 145, maxLatencyMs: 320, stagingEnvironment: true, protocolUsed: 'MQTT', peakMemoryMb: 800, peakCpuPercent: 28.1, testResult: 'PASS', failureReason: '' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

function StatCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  const bg: Record<string, string> = { blue: 'bg-blue-50', green: 'bg-green-50', red: 'bg-red-50', purple: 'bg-purple-50', indigo: 'bg-indigo-50', orange: 'bg-orange-50' };
  const fg: Record<string, string> = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600', indigo: 'text-indigo-600', orange: 'text-orange-600' };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${bg[color]}`}><Icon className={`w-5 h-5 ${fg[color]}`} /></div>
        <div><div className="text-2xl font-bold text-gray-900">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
      </div>
    </div>
  );
}

export default function TestAutomationDashboard() {
  const [tab, setTab] = useState<'api' | 'mobile' | 'hardware' | 'architecture'>('api');
  const [data, setData] = useState<AutomationDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await testAutomationService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'api' as const, label: 'API & Contract Tests', icon: FileCode },
    { key: 'mobile' as const, label: 'Mobile UI Automation', icon: Smartphone },
    { key: 'hardware' as const, label: 'Hardware Simulators', icon: Cpu },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Terminal className="w-7 h-7 text-violet-600" />Test Automation & CI/CD Pipeline</h1>
          <p className="text-sm text-gray-500 mt-1">API regression, Pact contracts, Appium mobile, hardware simulators</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Layers} label="Total Suites" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Clock} label="Total Runtime" value={`${(data.totalExecutionTimeMs / 1000).toFixed(0)}s`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-violet-500 text-violet-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'api' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.apiTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testSuiteCode}</span>{t.testSuiteName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Framework</span><div className="font-bold">{t.framework}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Layer</span><div className="font-bold text-[10px]">{t.layer.replace(/_/g, ' ')}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Assertions</span><div className="font-bold">{t.passedAssertions}/{t.totalAssertions}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Runtime</span><div className="font-bold">{(t.executionTimeMs / 1000).toFixed(1)}s</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Schema Break</span><div className={`font-bold ${t.schemaBreakingChange ? 'text-red-600' : 'text-green-600'}`}>{t.schemaBreakingChange ? 'YES' : 'No'}</div></div>
              </div>
              {t.contractTestEnabled && <div className="mt-2 text-xs text-blue-600"><GitBranch className="w-3 h-3 inline mr-1" />Contract: {t.consumerService} → {t.providerService}</div>}
              {t.schemaBreakingChange && <div className="mt-1 text-xs text-red-600">{t.breakingChangeDescription}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'mobile' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.mobileTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testSuiteCode}</span>{t.testSuiteName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="text-xs text-gray-600 mb-3">{t.flowDescription}</div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Framework</span><div className="font-bold">{t.framework}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Device</span><div className="font-bold">{t.deviceModel}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Steps</span><div className="font-bold">{t.completedSteps}/{t.totalSteps}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Runtime</span><div className="font-bold">{(t.executionTimeMs / 1000).toFixed(1)}s</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Cross-app</span><div className={`font-bold ${t.crossAppFlowTested ? 'text-green-600' : 'text-gray-400'}`}>{t.crossAppFlowTested ? 'Yes' : 'No'}</div></div>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                {t.mockLocationInjected && <span>Mock GPS</span>}
                {t.mockCameraInjected && <span>Mock Camera</span>}
                {t.videoRecorded && <span>Video recorded</span>}
                <span>{t.screenshotsCapured} screenshots</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'hardware' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.hardwareTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testSuiteCode}</span>{t.testSuiteName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Devices</span><div className="font-bold">{t.concurrentDevices}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Payloads/s</span><div className="font-bold">{t.payloadsPerSecond}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Drop Rate</span><div className={`font-bold ${t.dropRatePercent > 1 ? 'text-red-600' : 'text-green-600'}`}>{t.dropRatePercent}%</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">P95 Latency</span><div className="font-bold">{t.p95LatencyMs}ms</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Protocol</span><div className="font-bold">{t.protocolUsed}</div></div>
              </div>
              <div className="flex gap-4 mt-2 text-xs text-gray-500">
                <span>Lang: {t.simulatorLanguage}</span>
                <span>Peak CPU: {t.peakCpuPercent}%</span>
                <span>Peak RAM: {t.peakMemoryMb}MB</span>
                <span>Sent: {t.totalPayloadsSent.toLocaleString()} / Processed: {t.totalPayloadsProcessed.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">CI/CD Test Automation Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
CI/CD Pipeline (bi-weekly mobile + daily backend):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PR Merge → Build → Unit Tests → API Regression (REST Assured)
  → Pact Contract Verification → Integration Tests
  → Mobile UI (Appium/Espresso) → Hardware Sim → Deploy Staging
  → Smoke Tests → Canary 5% → Full Rollout

Consumer-Driven Contract Testing (Pact):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Consumer (Guard App) publishes contract → Pact Broker
Provider (Visitor Service) verifies contract on each PR
Breaking change detected → PR blocked → forces API versioning

Hardware Simulator Architecture:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Python/Node.js scripts simulate device protocols:
  RFID readers → MQTT publish to staging broker
  EV chargers → WebSocket (OCPP 1.6J) to central system
  Water meters → MQTT with periodic telemetry payloads
  Boom barriers → REST API calls simulating RFID trigger events
Each simulator spawns N concurrent goroutines/workers.
SLA: <1% drop rate, P95 < 500ms, P99 < 2s
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
