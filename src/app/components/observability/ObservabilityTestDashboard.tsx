import React, { useEffect, useState } from 'react';
import { Activity, Gauge, Rocket, Bell, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface ApiLatencyTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  endpoint: string; httpMethod: string; p50Ms: number; p95Ms: number; p99Ms: number; slaMs: number; slaMet: boolean;
  requestCount: number; errorCount: number; errorRate: number;
  slowQueryDetected: boolean; slowQueryMs: number;
  testResult: string; failureReason: string;
}
interface ReleaseTelemetryTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  releaseVersion: string; previousVersion: string; rolloutPercent: number;
  crashCount: number; crashRate: number; previousCrashRate: number; crashRateRegression: boolean;
  anrCount: number; anrRate: number; featureFlagEnabled: boolean; featureFlagName: string;
  adoptionPercent: number; autoRollbackTriggered: boolean;
  testResult: string; failureReason: string;
}
interface AlertEscalationTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  alertName: string; severity: string; channel: string;
  triggerThreshold: number; actualValue: number; alertFired: boolean; alertDelaySeconds: number;
  escalated: boolean; escalatedTo: string; escalationDelayMinutes: number;
  acknowledged: boolean; resolved: boolean; mttrMinutes: number;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  latencyTests: ApiLatencyTest[]; releaseTests: ReleaseTelemetryTest[]; alertTests: AlertEscalationTest[];
}

const DEMO_LATENCY: ApiLatencyTest[] = [
  { id: 1, testCaseCode: 'LAT-001', testCaseName: 'Dashboard load P95 within 2s SLA', scenario: 'DASHBOARD_LOAD_P95', endpoint: '/api/dashboard/summary', httpMethod: 'GET', p50Ms: 320, p95Ms: 1850, p99Ms: 2400, slaMs: 2000, slaMet: true, requestCount: 5000, errorCount: 12, errorRate: 0.24, slowQueryDetected: false, slowQueryMs: 0, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'LAT-002', testCaseName: 'Visitor log API — N+1 slow query detected', scenario: 'VISITOR_LOG_API_SLOW_QUERY', endpoint: '/api/visitors/log', httpMethod: 'GET', p50Ms: 890, p95Ms: 4200, p99Ms: 6800, slaMs: 1000, slaMet: false, requestCount: 1200, errorCount: 3, errorRate: 0.25, slowQueryDetected: true, slowQueryMs: 3400, testResult: 'FAIL', failureReason: 'N+1 query on visitor_photos join — 3400ms slow query, P95 at 4200ms (SLA: 1000ms)' },
  { id: 3, testCaseCode: 'LAT-003', testCaseName: 'Real-time gate response under 500ms', scenario: 'REAL_TIME_GATE_RESPONSE', endpoint: '/api/gate/verify', httpMethod: 'POST', p50Ms: 85, p95Ms: 220, p99Ms: 380, slaMs: 500, slaMet: true, requestCount: 8000, errorCount: 2, errorRate: 0.025, slowQueryDetected: false, slowQueryMs: 0, testResult: 'PASS', failureReason: '' },
];

const DEMO_RELEASE: ReleaseTelemetryTest[] = [
  { id: 1, testCaseCode: 'REL-001', testCaseName: 'Staged rollout 5% — crash rate stable', scenario: 'STAGED_ROLLOUT_5_PERCENT', releaseVersion: '4.2.1', previousVersion: '4.2.0', rolloutPercent: 5, crashCount: 3, crashRate: 0.12, previousCrashRate: 0.11, crashRateRegression: false, anrCount: 1, anrRate: 0.04, featureFlagEnabled: true, featureFlagName: 'new_gate_ui', adoptionPercent: 5, autoRollbackTriggered: false, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'REL-002', testCaseName: 'Crash rate regression — 0.11% → 0.89% at 25% rollout', scenario: 'CRASH_RATE_REGRESSION_DETECTED', releaseVersion: '4.2.1', previousVersion: '4.2.0', rolloutPercent: 25, crashCount: 42, crashRate: 0.89, previousCrashRate: 0.11, crashRateRegression: true, anrCount: 8, anrRate: 0.17, featureFlagEnabled: true, featureFlagName: 'new_gate_ui', adoptionPercent: 25, autoRollbackTriggered: false, testResult: 'FAIL', failureReason: 'Crash rate jumped 8x at 25% rollout (0.89% vs 0.11% baseline) — auto-rollback threshold 1.0% not triggered yet' },
  { id: 3, testCaseCode: 'REL-003', testCaseName: 'Auto-rollback triggered at 1.2% crash rate', scenario: 'AUTO_ROLLBACK_THRESHOLD', releaseVersion: '4.2.1', previousVersion: '4.2.0', rolloutPercent: 50, crashCount: 120, crashRate: 1.2, previousCrashRate: 0.11, crashRateRegression: true, anrCount: 15, anrRate: 0.3, featureFlagEnabled: false, featureFlagName: 'new_gate_ui', adoptionPercent: 0, autoRollbackTriggered: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_ALERTS: AlertEscalationTest[] = [
  { id: 1, testCaseCode: 'ALR-001', testCaseName: 'CPU 92% — PagerDuty alert fired in 30s', scenario: 'CPU_THRESHOLD_ALERT_FIRED', alertName: 'High CPU Usage', severity: 'Warning', channel: 'PagerDuty', triggerThreshold: 80, actualValue: 92, alertFired: true, alertDelaySeconds: 30, escalated: true, escalatedTo: 'DevOps Lead', escalationDelayMinutes: 5, acknowledged: true, resolved: true, mttrMinutes: 12, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'ALR-002', testCaseName: 'Disk 95% full — alert not escalated', scenario: 'DISK_FULL_NOT_ESCALATED', alertName: 'Disk Space Critical', severity: 'Critical', channel: 'Slack', triggerThreshold: 90, actualValue: 95, alertFired: true, alertDelaySeconds: 45, escalated: false, escalatedTo: '', escalationDelayMinutes: 0, acknowledged: false, resolved: false, mttrMinutes: 0, testResult: 'FAIL', failureReason: 'Critical disk alert fired but not escalated to PagerDuty — Slack-only channel, no oncall acknowledgement after 2 hours' },
  { id: 3, testCaseCode: 'ALR-003', testCaseName: 'Payment failure spike — silent, no alert configured', scenario: 'SILENT_FAILURE_NO_ALERT', alertName: 'Payment Gateway Errors', severity: 'Critical', channel: '', triggerThreshold: 5, actualValue: 47, alertFired: false, alertDelaySeconds: 0, escalated: false, escalatedTo: '', escalationDelayMinutes: 0, acknowledged: false, resolved: false, mttrMinutes: 0, testResult: 'FAIL', failureReason: '47 payment failures in 15 min — no alert configured for payment gateway error rate, discovered manually after 3 hours' },
];

const DEMO: Dashboard = { totalTests: 9, passed: 5, failed: 4, pending: 0, passRate: 55.6, latencyTests: DEMO_LATENCY, releaseTests: DEMO_RELEASE, alertTests: DEMO_ALERTS };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabs = ['API Latency & SLA', 'Release Telemetry & Rollout', 'Alerts & Escalation', 'Architecture'];

export default function ObservabilityTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/observability-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && typeof d === 'object' && typeof d.totalTests === 'number' ? { ...DEMO, ...d } : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <Activity className="text-cyan-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Observability, Analytics & Release Telemetry Testing</h1>
          <p className="text-sm text-gray-500">API latency SLAs, release rollout metrics, alert escalation</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: data.totalTests, color: 'bg-cyan-50 text-cyan-700' },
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
          <button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-cyan-600 text-cyan-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Gauge size={18}/> API Latency & SLA Compliance</h2>
          {data.latencyTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-cyan-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Endpoint:</span> <span className="font-mono text-xs">{t.httpMethod} {t.endpoint}</span></div>
                <div><span className="font-medium">SLA:</span> {t.slaMs}ms {t.slaMet ? '✓ Met' : '✗ Breached'}</div>
                <div><span className="font-medium">Requests:</span> {t.requestCount.toLocaleString()} ({t.errorRate}% errors)</div>
              </div>
              <div className="grid grid-cols-4 gap-4 text-sm">
                <div className="bg-green-50 rounded p-2 text-center"><div className="text-xs text-gray-500">P50</div><div className="font-bold text-green-700">{t.p50Ms}ms</div></div>
                <div className={`${t.p95Ms <= t.slaMs ? 'bg-green-50' : 'bg-red-50'} rounded p-2 text-center`}><div className="text-xs text-gray-500">P95</div><div className={`font-bold ${t.p95Ms <= t.slaMs ? 'text-green-700' : 'text-red-700'}`}>{t.p95Ms}ms</div></div>
                <div className="bg-orange-50 rounded p-2 text-center"><div className="text-xs text-gray-500">P99</div><div className="font-bold text-orange-700">{t.p99Ms}ms</div></div>
                <div className="bg-blue-50 rounded p-2 text-center"><div className="text-xs text-gray-500">SLA</div><div className="font-bold text-blue-700">{t.slaMs}ms</div></div>
              </div>
              {t.slowQueryDetected && <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">Slow query detected: {t.slowQueryMs}ms</div>}
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Rocket size={18}/> Release Telemetry & Rollout</h2>
          {data.releaseTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-cyan-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Version:</span> {t.previousVersion} → {t.releaseVersion}</div>
                <div><span className="font-medium">Rollout:</span> {t.rolloutPercent}%</div>
                <div><span className="font-medium">Adoption:</span> {t.adoptionPercent}%</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Crash Rate:</span> <span className={t.crashRateRegression ? 'text-red-600 font-bold' : 'text-green-600'}>{t.crashRate}%</span> (was {t.previousCrashRate}%)</div>
                <div><span className="font-medium">ANR:</span> {t.anrCount} ({t.anrRate}%)</div>
                <div><span className="font-medium">Flag:</span> {t.featureFlagName}: {t.featureFlagEnabled ? 'ON' : 'OFF'}</div>
              </div>
              {t.autoRollbackTriggered && <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded font-medium">Auto-rollback triggered — feature flag disabled, rollout halted</div>}
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Bell size={18}/> Alerts & Escalation</h2>
          {data.alertTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-cyan-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Alert:</span> {t.alertName}</div>
                <div><span className="font-medium">Severity:</span> <span className={t.severity === 'Critical' ? 'text-red-700 font-bold' : 'text-orange-600'}>{t.severity}</span></div>
                <div><span className="font-medium">Channel:</span> {t.channel || '⚠ None configured'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Threshold:</span> {t.actualValue}/{t.triggerThreshold}</div>
                <div><span className="font-medium">Fired:</span> {t.alertFired ? `✓ in ${t.alertDelaySeconds}s` : '✗ Not fired'}</div>
                <div><span className="font-medium">Escalated:</span> {t.escalated ? `✓ → ${t.escalatedTo}` : '✗ Not escalated'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Acknowledged:</span> {t.acknowledged ? '✓' : '✗'}</div>
                <div><span className="font-medium">Resolved:</span> {t.resolved ? '✓' : '✗'}</div>
                <div><span className="font-medium">MTTR:</span> {t.mttrMinutes > 0 ? `${t.mttrMinutes} min` : '— Unresolved'}</div>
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
              <h3 className="font-semibold text-cyan-700 mb-2">API Performance</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>P50/P95/P99 latency tracking per endpoint</li>
                <li>SLA compliance monitoring (gate 500ms, dashboard 2s)</li>
                <li>Slow query detection with distributed tracing</li>
                <li>Error rate and connection pool monitoring</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-cyan-700 mb-2">Release Management</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Staged rollout (5% → 25% → 50% → 100%)</li>
                <li>Crash rate regression detection vs baseline</li>
                <li>Auto-rollback at 1.0% crash rate threshold</li>
                <li>Feature flag gradual enable/disable</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-cyan-700 mb-2">Alerting & Oncall</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Multi-channel alerts (PagerDuty, Slack, Email)</li>
                <li>Escalation path with acknowledgement tracking</li>
                <li>MTTR SLA tracking and breach detection</li>
                <li>Silent failure and alert gap detection</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-cyan-700 mb-2">Test Coverage</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Latency SLA boundary testing</li>
                <li>Rollout stage gate progression</li>
                <li>Alert escalation chain verification</li>
                <li>Observability gap and dead-letter detection</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
