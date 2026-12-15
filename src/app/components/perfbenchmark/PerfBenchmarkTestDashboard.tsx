import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Gauge, Zap, Activity, Shield, Server, ArrowRight, Globe, BarChart3, Timer } from 'lucide-react';
import { perfBenchmarkTestService, type PerfBenchmarkDashboard, type LoadTestResult, type SyntheticMonitorTest, type FrontendPerfTest } from '../../../services/perfbenchmark/perfBenchmarkTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO_LOAD: LoadTestResult[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'LDT-001', testCaseName: 'Dashboard — 100 concurrent users', scenario: 'DASHBOARD_100_CONCURRENT', endpointPath: '/api/dashboard', concurrentUsers: 100, requestsPerSecond: 200, p50LatencyMs: 45, p95LatencyMs: 180, p99LatencyMs: 320, targetP95Ms: 200, errorRate: 0.0, throughputRps: 195, toolUsed: 'k6', durationMinutes: 10, slaBreached: false, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'LDT-002', testCaseName: 'Visitor log — peak 500 RPS, DB pool exhausted', scenario: 'VISITOR_LOG_PEAK_500_RPS', endpointPath: '/api/visitor-log', concurrentUsers: 300, requestsPerSecond: 500, p50LatencyMs: 120, p95LatencyMs: 2800, p99LatencyMs: 8500, targetP95Ms: 500, errorRate: 12.4, throughputRps: 380, toolUsed: 'k6', durationMinutes: 5, slaBreached: true, testResult: 'FAIL', failureReason: 'p95 latency 2800ms (target 500ms) — HikariCP pool exhausted at 300 concurrent' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'LDT-003', testCaseName: 'Gate open API — real-time SLA 100ms', scenario: 'GATE_OPEN_API_REALTIME', endpointPath: '/api/gate/open', concurrentUsers: 50, requestsPerSecond: 100, p50LatencyMs: 22, p95LatencyMs: 68, p99LatencyMs: 95, targetP95Ms: 100, errorRate: 0.0, throughputRps: 99, toolUsed: 'k6', durationMinutes: 15, slaBreached: false, testResult: 'PASS', failureReason: '' },
];

const DEMO_MONITORS: SyntheticMonitorTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'SYN-001', testCaseName: 'API health check — 1 min interval', scenario: 'API_HEALTH_CHECK_1MIN', monitorName: 'API Health', monitorType: 'HTTP', targetUrl: '/api/health', checkIntervalMin: 1, uptimePercent: 99.97, targetUptimePercent: 99.95, incidentCount: 1, avgResponseMs: 28, sslCertValid: true, sslExpiryDays: 45, alertConfigured: true, alertChannel: 'Slack #ops + PagerDuty', testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'SYN-002', testCaseName: 'SSL cert — 8 days to expiry, no alert', scenario: 'SSL_CERT_EXPIRY_WARNING', monitorName: 'SSL Cert Watch', monitorType: 'SSL', targetUrl: 'https://app.manacommunity.in', checkIntervalMin: 60, uptimePercent: 100.0, targetUptimePercent: 99.9, incidentCount: 0, avgResponseMs: 0, sslCertValid: true, sslExpiryDays: 8, alertConfigured: false, alertChannel: '', testResult: 'FAIL', failureReason: 'SSL cert expires in 8 days — no alert configured' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'SYN-003', testCaseName: 'Payment flow synthetic — Razorpay test mode', scenario: 'PAYMENT_END_TO_END_FLOW', monitorName: 'Payment E2E', monitorType: 'Browser', targetUrl: '/pay/maintenance', checkIntervalMin: 15, uptimePercent: 98.2, targetUptimePercent: 99.5, incidentCount: 4, avgResponseMs: 3200, sslCertValid: true, sslExpiryDays: 45, alertConfigured: true, alertChannel: 'Slack #payments', testResult: 'FAIL', failureReason: '98.2% uptime (target 99.5%) — 4 incidents, webhook timeout' },
];

const DEMO_FRONTEND: FrontendPerfTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'FPF-001', testCaseName: 'Dashboard LCP — 2.8s on 4G throttled', scenario: 'DASHBOARD_LCP_BUDGET', pageName: 'Resident Dashboard', lcpMs: 2800, targetLcpMs: 2500, fidMs: 45, targetFidMs: 100, clsScore: 0.05, targetCls: 0.1, ttfbMs: 380, bundleSizeKb: 420, targetBundleSizeKb: 350, lighthouseScore: 72, lazyLoadEnabled: false, imageSrcsetUsed: false, testResult: 'FAIL', failureReason: 'LCP 2.8s (budget 2.5s) — hero image 1.2MB not lazy loaded' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'FPF-002', testCaseName: 'Gate pass page — CLS 0.03, clean layout', scenario: 'GATE_PASS_TTFB', pageName: 'Gate Pass Approval', lcpMs: 1200, targetLcpMs: 2500, fidMs: 28, targetFidMs: 100, clsScore: 0.03, targetCls: 0.1, ttfbMs: 190, bundleSizeKb: 180, targetBundleSizeKb: 350, lighthouseScore: 94, lazyLoadEnabled: true, imageSrcsetUsed: true, testResult: 'PASS', failureReason: '' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'FPF-003', testCaseName: 'Payment page — CLS layout shift on widget load', scenario: 'PAYMENT_PAGE_CLS_SHIFT', pageName: 'Maintenance Payment', lcpMs: 1800, targetLcpMs: 2500, fidMs: 55, targetFidMs: 100, clsScore: 0.28, targetCls: 0.1, ttfbMs: 220, bundleSizeKb: 290, targetBundleSizeKb: 350, lighthouseScore: 68, lazyLoadEnabled: true, imageSrcsetUsed: false, testResult: 'FAIL', failureReason: 'CLS 0.28 (target <0.1) — Razorpay iframe shifts layout' },
];

const DEMO_DASHBOARD: PerfBenchmarkDashboard = {
  totalTests: 9, passed: 3, failed: 6, pending: 0, passRate: 33.3,
  loadTests: DEMO_LOAD, monitorTests: DEMO_MONITORS, frontendTests: DEMO_FRONTEND,
};

type TabKey = 'load' | 'monitor' | 'frontend' | 'architecture';

const StatusBadge: React.FC<{ result: string }> = ({ result }) => {
  const styles: Record<string, string> = {
    PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800',
    SKIPPED: 'bg-gray-100 text-gray-800', PENDING: 'bg-yellow-100 text-yellow-800',
  };
  const icons: Record<string, React.ReactNode> = {
    PASS: <CheckCircle className="w-3 h-3" />, FAIL: <XCircle className="w-3 h-3" />,
    PENDING: <Clock className="w-3 h-3" />,
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${styles[result] || styles.PENDING}`}>
      {icons[result]} {result}
    </span>
  );
};

const PerfBenchmarkTestDashboard: React.FC = () => {
  const [data, setData] = useState<PerfBenchmarkDashboard>(DEMO_DASHBOARD);
  useSampleDataNotice(isSample(data, DEMO_DASHBOARD));
  const [activeTab, setActiveTab] = useState<TabKey>('load');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    perfBenchmarkTestService.getDashboard()
      .then(res => setData(res.data))
      .catch(() => setData(DEMO_DASHBOARD))
      .finally(() => setLoading(false));
  }, []);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'load', label: 'Load Testing', icon: <Zap className="w-4 h-4" /> },
    { key: 'monitor', label: 'Synthetic Monitoring', icon: <Activity className="w-4 h-4" /> },
    { key: 'frontend', label: 'Core Web Vitals', icon: <BarChart3 className="w-4 h-4" /> },
    { key: 'architecture', label: 'Architecture', icon: <Server className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Gauge className="w-7 h-7 text-rose-600" /> Performance Benchmarking & Synthetic Monitoring
          </h1>
          <p className="text-sm text-gray-500 mt-1">Load testing, uptime monitoring, Core Web Vitals & frontend performance budgets</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Total Tests</p><p className="text-2xl font-bold text-gray-900">{data.totalTests}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Passed</p><p className="text-2xl font-bold text-green-600">{data.passed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Failed</p><p className="text-2xl font-bold text-red-600">{data.failed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Pass Rate</p><p className="text-2xl font-bold text-rose-600">{data.passRate}%</p></div>
      </div>

      <div className="border-b">
        <nav className="flex gap-4">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key ? 'border-rose-600 text-rose-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'load' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Zap className="w-5 h-5 text-rose-600" /> Load & Stress Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-rose-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Endpoint</th>
                  <th className="text-right p-3 font-medium text-gray-700">p95 Latency</th>
                  <th className="text-right p-3 font-medium text-gray-700">Error Rate</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.loadTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-mono text-gray-900 text-xs">{t.endpointPath}</div>
                      <div className="text-xs text-gray-500">{t.concurrentUsers} users &middot; {t.requestsPerSecond} RPS &middot; {t.durationMinutes}min</div>
                      <div className="text-xs text-gray-400">Tool: {t.toolUsed}</div>
                    </td>
                    <td className="p-3 text-right">
                      <div className={`font-mono ${t.p95LatencyMs <= t.targetP95Ms ? 'text-green-600' : 'text-red-600'}`}>
                        {t.p95LatencyMs}ms
                      </div>
                      <div className="text-xs text-gray-500">Target: {t.targetP95Ms}ms</div>
                      <div className="text-xs text-gray-400">p50: {t.p50LatencyMs}ms &middot; p99: {t.p99LatencyMs}ms</div>
                    </td>
                    <td className="p-3 text-right">
                      <span className={`font-mono ${t.errorRate > 0 ? 'text-red-600' : 'text-green-600'}`}>{t.errorRate}%</span>
                      <div className="text-xs text-gray-500">{t.throughputRps} RPS actual</div>
                    </td>
                    <td className="p-3">
                      <StatusBadge result={t.testResult} />
                      {t.failureReason && <div className="text-xs text-red-500 mt-1 max-w-xs">{t.failureReason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'monitor' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Activity className="w-5 h-5 text-rose-600" /> Synthetic Monitoring Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-rose-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Monitor</th>
                  <th className="text-right p-3 font-medium text-gray-700">Uptime</th>
                  <th className="text-left p-3 font-medium text-gray-700">SSL / Alerts</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.monitorTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.monitorName}</div>
                      <div className="text-xs text-gray-500">{t.monitorType} &middot; every {t.checkIntervalMin}min</div>
                      <div className="text-xs font-mono text-gray-400">{t.targetUrl}</div>
                    </td>
                    <td className="p-3 text-right">
                      <div className={`font-mono ${t.uptimePercent >= t.targetUptimePercent ? 'text-green-600' : 'text-red-600'}`}>
                        {t.uptimePercent}%
                      </div>
                      <div className="text-xs text-gray-500">Target: {t.targetUptimePercent}%</div>
                      {t.incidentCount > 0 && <div className="text-xs text-orange-600">{t.incidentCount} incidents</div>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1">
                        <span className={`text-xs ${t.sslCertValid ? 'text-green-600' : 'text-red-600'}`}>
                          SSL: {t.sslExpiryDays}d {t.sslExpiryDays <= 14 ? '⚠️' : ''}
                        </span>
                        <span className={`text-xs ${t.alertConfigured ? 'text-green-600' : 'text-red-600'}`}>
                          {t.alertConfigured ? `✓ ${t.alertChannel}` : '✗ No alert'}
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <StatusBadge result={t.testResult} />
                      {t.failureReason && <div className="text-xs text-red-500 mt-1 max-w-xs">{t.failureReason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'frontend' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-rose-600" /> Core Web Vitals & Frontend Performance</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-rose-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Page</th>
                  <th className="text-right p-3 font-medium text-gray-700">LCP</th>
                  <th className="text-right p-3 font-medium text-gray-700">CLS</th>
                  <th className="text-right p-3 font-medium text-gray-700">Lighthouse</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.frontendTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.pageName}</div>
                      <div className="text-xs text-gray-500">{t.bundleSizeKb}KB / {t.targetBundleSizeKb}KB target</div>
                      <div className="flex gap-1 mt-1">
                        {t.lazyLoadEnabled && <span className="text-xs bg-green-50 text-green-600 px-1 rounded">Lazy</span>}
                        {t.imageSrcsetUsed && <span className="text-xs bg-blue-50 text-blue-600 px-1 rounded">srcset</span>}
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <div className={`font-mono ${t.lcpMs <= t.targetLcpMs ? 'text-green-600' : 'text-red-600'}`}>
                        {(t.lcpMs / 1000).toFixed(1)}s
                      </div>
                      <div className="text-xs text-gray-500">Target: {(t.targetLcpMs / 1000).toFixed(1)}s</div>
                    </td>
                    <td className="p-3 text-right">
                      <div className={`font-mono ${t.clsScore <= t.targetCls ? 'text-green-600' : 'text-red-600'}`}>
                        {t.clsScore}
                      </div>
                      <div className="text-xs text-gray-500">Target: &lt;{t.targetCls}</div>
                    </td>
                    <td className="p-3 text-right">
                      <div className={`text-lg font-bold ${t.lighthouseScore >= 90 ? 'text-green-600' : t.lighthouseScore >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                        {t.lighthouseScore}
                      </div>
                    </td>
                    <td className="p-3">
                      <StatusBadge result={t.testResult} />
                      {t.failureReason && <div className="text-xs text-red-500 mt-1 max-w-xs">{t.failureReason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'architecture' && (
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Server className="w-5 h-5 text-rose-600" /> Performance Test Architecture</h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Zap className="w-4 h-4 text-rose-600" /> Load Testing</h3>
              <div className="space-y-2 text-sm">
                {['k6 scripts with realistic user flows', 'Ramp-up → steady state → spike → cool-down', 'DB connection pool saturation checks', 'P95/P99 latency SLA validation', 'Error rate budgets per endpoint'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-rose-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Globe className="w-4 h-4 text-rose-600" /> Synthetic Monitoring</h3>
              <div className="space-y-2 text-sm">
                {['HTTP health checks every 60s', 'Browser-based flow recording', 'SSL certificate expiry tracking', 'Multi-region probe locations', 'PagerDuty + Slack alert routing'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-rose-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 col-span-2 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Timer className="w-4 h-4 text-rose-600" /> Performance Budgets</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-rose-50 rounded p-3">
                  <div className="font-medium text-rose-800">Core Web Vitals</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>LCP &lt; 2.5s (4G throttled)</li>
                    <li>FID &lt; 100ms</li>
                    <li>CLS &lt; 0.1</li>
                  </ul>
                </div>
                <div className="bg-rose-50 rounded p-3">
                  <div className="font-medium text-rose-800">Bundle Budgets</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>JS bundle &lt; 350KB gzipped</li>
                    <li>Image lazy-load mandatory</li>
                    <li>Service worker caching</li>
                  </ul>
                </div>
                <div className="bg-rose-50 rounded p-3">
                  <div className="font-medium text-rose-800">API SLAs</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Gate API: p95 &lt; 100ms</li>
                    <li>Dashboard: p95 &lt; 200ms</li>
                    <li>Uptime: 99.95%</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PerfBenchmarkTestDashboard;
