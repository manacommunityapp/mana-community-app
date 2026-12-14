import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Accessibility, Smartphone, Monitor, ArrowUpCircle, Eye, Keyboard, ArrowRight, Cpu, Shield } from 'lucide-react';
import { accessibilityTestService, type AccessibilityDashboard, type WcagComplianceTest, type DeviceFragmentationTest, type OsUpgradeTest } from '../../../services/accessibility/accessibilityTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO_WCAG: WcagComplianceTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'WCG-001', testCaseName: 'Visitor log — screen reader announces form fields', scenario: 'VISITOR_LOG_SCREEN_READER', pageName: 'Visitor Pre-Approval', wcagLevel: 'AA', criterionId: '1.3.1', criterionName: 'Info and Relationships', screenReaderCompatible: true, keyboardNavigable: true, contrastRatio: 5.2, requiredContrast: 4.5, altTextPresent: true, ariaLabelsCorrect: true, focusIndicatorVisible: true, toolUsed: 'NVDA + Chrome', testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'WCG-002', testCaseName: 'Payment page — contrast ratio 2.8:1 on amount field', scenario: 'PAYMENT_KEYBOARD_ONLY', pageName: 'Maintenance Payment', wcagLevel: 'AA', criterionId: '1.4.3', criterionName: 'Contrast (Minimum)', screenReaderCompatible: true, keyboardNavigable: true, contrastRatio: 2.8, requiredContrast: 4.5, altTextPresent: true, ariaLabelsCorrect: false, focusIndicatorVisible: false, toolUsed: 'axe DevTools', testResult: 'FAIL', failureReason: 'Amount input field contrast 2.8:1 — below WCAG AA minimum 4.5:1' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'WCG-003', testCaseName: 'SOS button — voice control activation', scenario: 'EMERGENCY_SOS_VOICE_CONTROL', pageName: 'Emergency SOS', wcagLevel: 'A', criterionId: '2.1.1', criterionName: 'Keyboard', screenReaderCompatible: true, keyboardNavigable: true, contrastRatio: 8.1, requiredContrast: 4.5, altTextPresent: true, ariaLabelsCorrect: true, focusIndicatorVisible: true, toolUsed: 'VoiceOver iOS', testResult: 'PASS', failureReason: '' },
];

const DEMO_DEVICES: DeviceFragmentationTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'DEV-001', testCaseName: 'Samsung Galaxy M12 — 2GB RAM budget device', scenario: 'BUDGET_ANDROID_2GB_RAM', deviceModel: 'Samsung Galaxy M12', osName: 'Android', osVersion: '12', screenSize: '6.5" HD+', ramMb: 2048, browserEngine: 'Chromium 109', responsiveLayout: true, touchTargetSize: true, notchSafeArea: false, lowEndPerformance: false, loadTimeSec: 8.2, targetLoadTimeSec: 3.0, crashFree: false, testResult: 'FAIL', failureReason: 'Dashboard OOM crash on 2GB device — 8.2s load time' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'DEV-002', testCaseName: 'iPhone SE 3rd gen — small screen layout', scenario: 'IPHONE_SE_SMALL_SCREEN', deviceModel: 'iPhone SE (3rd gen)', osName: 'iOS', osVersion: '17.2', screenSize: '4.7" Retina', ramMb: 4096, browserEngine: 'WebKit', responsiveLayout: true, touchTargetSize: false, notchSafeArea: true, lowEndPerformance: false, loadTimeSec: 2.1, targetLoadTimeSec: 3.0, crashFree: true, testResult: 'FAIL', failureReason: 'Gate pass buttons 32x32px — below 44px iOS minimum' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'DEV-003', testCaseName: 'Galaxy Tab S9 — landscape layout', scenario: 'TABLET_LANDSCAPE_LAYOUT', deviceModel: 'Galaxy Tab S9', osName: 'Android', osVersion: '14', screenSize: '11" WQXGA', ramMb: 8192, browserEngine: 'Chromium 120', responsiveLayout: true, touchTargetSize: true, notchSafeArea: false, lowEndPerformance: false, loadTimeSec: 1.4, targetLoadTimeSec: 3.0, crashFree: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_OS: OsUpgradeTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'OSU-001', testCaseName: 'Android 13 → 14 — photo permission change', scenario: 'ANDROID_13_TO_14_PERMISSIONS', platform: 'Android', previousVersion: '13', upgradedVersion: '14', appLaunchSuccess: true, dataIntact: true, pushTokenRefreshed: true, biometricWorking: true, deepLinksWorking: true, backgroundSyncWorking: true, permissionsRetained: false, deprecatedApiUsed: 'READ_EXTERNAL_STORAGE', testResult: 'FAIL', failureReason: 'Photo picker permission not migrated — visitor photo upload crashes' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'OSU-002', testCaseName: 'iOS 16 → 17 — push token refresh', scenario: 'IOS_16_TO_17_PUSH_CHANGE', platform: 'iOS', previousVersion: '16.6', upgradedVersion: '17.0', appLaunchSuccess: true, dataIntact: true, pushTokenRefreshed: true, biometricWorking: true, deepLinksWorking: true, backgroundSyncWorking: true, permissionsRetained: true, deprecatedApiUsed: '', testResult: 'PASS', failureReason: '' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'OSU-003', testCaseName: 'Android 12 — exact alarm removed for reminders', scenario: 'ANDROID_12_EXACT_ALARM_REMOVED', platform: 'Android', previousVersion: '11', upgradedVersion: '12', appLaunchSuccess: true, dataIntact: true, pushTokenRefreshed: true, biometricWorking: true, deepLinksWorking: true, backgroundSyncWorking: false, permissionsRetained: true, deprecatedApiUsed: 'setExactAndAllowWhileIdle', testResult: 'FAIL', failureReason: 'Maintenance reminders silently fail — SCHEDULE_EXACT_ALARM not declared' },
];

const DEMO_DASHBOARD: AccessibilityDashboard = {
  totalTests: 9, passed: 3, failed: 6, pending: 0, passRate: 33.3,
  wcagTests: DEMO_WCAG, deviceTests: DEMO_DEVICES, osTests: DEMO_OS,
};

type TabKey = 'wcag' | 'device' | 'os' | 'architecture';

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

const AccessibilityTestDashboard: React.FC = () => {
  const [data, setData] = useState<AccessibilityDashboard>(DEMO_DASHBOARD);
  useSampleDataNotice(isSample(data, DEMO_DASHBOARD));
  const [activeTab, setActiveTab] = useState<TabKey>('wcag');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    accessibilityTestService.getDashboard()
      .then(res => setData(res.data))
      .catch(() => setData(DEMO_DASHBOARD))
      .finally(() => setLoading(false));
  }, []);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'wcag', label: 'WCAG Compliance', icon: <Eye className="w-4 h-4" /> },
    { key: 'device', label: 'Device Fragmentation', icon: <Smartphone className="w-4 h-4" /> },
    { key: 'os', label: 'OS Upgrade', icon: <ArrowUpCircle className="w-4 h-4" /> },
    { key: 'architecture', label: 'Architecture', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Accessibility className="w-7 h-7 text-violet-600" /> Accessibility & Device Fragmentation Testing
          </h1>
          <p className="text-sm text-gray-500 mt-1">WCAG compliance, device matrix, OS upgrade compatibility & screen reader audit</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Total Tests</p><p className="text-2xl font-bold text-gray-900">{data.totalTests}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Passed</p><p className="text-2xl font-bold text-green-600">{data.passed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Failed</p><p className="text-2xl font-bold text-red-600">{data.failed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Pass Rate</p><p className="text-2xl font-bold text-violet-600">{data.passRate}%</p></div>
      </div>

      <div className="border-b">
        <nav className="flex gap-4">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key ? 'border-violet-600 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'wcag' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Eye className="w-5 h-5 text-violet-600" /> WCAG Compliance Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-violet-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Page / Criterion</th>
                  <th className="text-left p-3 font-medium text-gray-700">Contrast</th>
                  <th className="text-left p-3 font-medium text-gray-700">Checks</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.wcagTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.pageName}</div>
                      <div className="text-xs text-gray-500">{t.criterionId} — {t.criterionName}</div>
                      <span className="text-xs bg-violet-100 text-violet-700 px-1.5 rounded">WCAG {t.wcagLevel}</span>
                    </td>
                    <td className="p-3">
                      <div className={`font-mono ${t.contrastRatio >= t.requiredContrast ? 'text-green-600' : 'text-red-600'}`}>
                        {t.contrastRatio}:1
                      </div>
                      <div className="text-xs text-gray-500">Min: {t.requiredContrast}:1</div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs ${t.screenReaderCompatible ? 'text-green-600' : 'text-red-600'}`}>{t.screenReaderCompatible ? '✓' : '✗'} Screen Reader</span>
                        <span className={`text-xs ${t.keyboardNavigable ? 'text-green-600' : 'text-red-600'}`}>{t.keyboardNavigable ? '✓' : '✗'} Keyboard Nav</span>
                        <span className={`text-xs ${t.ariaLabelsCorrect ? 'text-green-600' : 'text-red-600'}`}>{t.ariaLabelsCorrect ? '✓' : '✗'} ARIA Labels</span>
                        <span className={`text-xs ${t.focusIndicatorVisible ? 'text-green-600' : 'text-red-600'}`}>{t.focusIndicatorVisible ? '✓' : '✗'} Focus Indicator</span>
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

      {activeTab === 'device' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Smartphone className="w-5 h-5 text-violet-600" /> Device Fragmentation Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-violet-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Device</th>
                  <th className="text-left p-3 font-medium text-gray-700">Performance</th>
                  <th className="text-left p-3 font-medium text-gray-700">Checks</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.deviceTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.deviceModel}</div>
                      <div className="text-xs text-gray-500">{t.osName} {t.osVersion} &middot; {t.screenSize}</div>
                      <div className="text-xs text-gray-400">{t.ramMb}MB RAM &middot; {t.browserEngine}</div>
                    </td>
                    <td className="p-3">
                      <div className={`font-mono ${t.loadTimeSec <= t.targetLoadTimeSec ? 'text-green-600' : 'text-red-600'}`}>
                        {t.loadTimeSec}s
                      </div>
                      <div className="text-xs text-gray-500">Target: {t.targetLoadTimeSec}s</div>
                      <span className={`text-xs ${t.crashFree ? 'text-green-600' : 'text-red-600'}`}>{t.crashFree ? 'Crash-free' : 'Crashed'}</span>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs ${t.responsiveLayout ? 'text-green-600' : 'text-red-600'}`}>{t.responsiveLayout ? '✓' : '✗'} Responsive</span>
                        <span className={`text-xs ${t.touchTargetSize ? 'text-green-600' : 'text-red-600'}`}>{t.touchTargetSize ? '✓' : '✗'} Touch Targets</span>
                        {t.notchSafeArea && <span className="text-xs text-green-600">✓ Notch Safe</span>}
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

      {activeTab === 'os' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><ArrowUpCircle className="w-5 h-5 text-violet-600" /> OS Upgrade Compatibility Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-violet-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Upgrade</th>
                  <th className="text-left p-3 font-medium text-gray-700">Checks</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.osTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.platform} {t.previousVersion} → {t.upgradedVersion}</div>
                      {t.deprecatedApiUsed && <div className="text-xs text-orange-600 mt-1">Deprecated: {t.deprecatedApiUsed}</div>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-0.5">
                        <span className={`text-xs ${t.appLaunchSuccess ? 'text-green-600' : 'text-red-600'}`}>{t.appLaunchSuccess ? '✓' : '✗'} App Launch</span>
                        <span className={`text-xs ${t.dataIntact ? 'text-green-600' : 'text-red-600'}`}>{t.dataIntact ? '✓' : '✗'} Data Intact</span>
                        <span className={`text-xs ${t.pushTokenRefreshed ? 'text-green-600' : 'text-red-600'}`}>{t.pushTokenRefreshed ? '✓' : '✗'} Push Token</span>
                        <span className={`text-xs ${t.biometricWorking ? 'text-green-600' : 'text-red-600'}`}>{t.biometricWorking ? '✓' : '✗'} Biometric</span>
                        <span className={`text-xs ${t.permissionsRetained ? 'text-green-600' : 'text-red-600'}`}>{t.permissionsRetained ? '✓' : '✗'} Permissions</span>
                        <span className={`text-xs ${t.backgroundSyncWorking ? 'text-green-600' : 'text-red-600'}`}>{t.backgroundSyncWorking ? '✓' : '✗'} Background Sync</span>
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
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Cpu className="w-5 h-5 text-violet-600" /> Accessibility Test Architecture</h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Eye className="w-4 h-4 text-violet-600" /> WCAG 2.1 AA Coverage</h3>
              <div className="space-y-2 text-sm">
                {['Perceivable: contrast, alt text, captions', 'Operable: keyboard, timing, navigation', 'Understandable: readable, predictable, input assist', 'Robust: compatible with assistive tech', 'Tools: axe, NVDA, VoiceOver, Lighthouse'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-violet-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Smartphone className="w-4 h-4 text-violet-600" /> Device Matrix</h3>
              <div className="space-y-2 text-sm">
                {['Budget Android (2GB RAM, HD screen)', 'iPhone SE (small 4.7" screen)', 'Foldable devices (screen transitions)', 'Tablets (landscape + multi-window)', 'JioBook / low-end browsers'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-violet-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 col-span-2 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Shield className="w-4 h-4 text-violet-600" /> OS Upgrade Testing Strategy</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-violet-50 rounded p-3">
                  <div className="font-medium text-violet-800">Pre-Release</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Beta SDK early adoption</li>
                    <li>Deprecated API scan (lint)</li>
                    <li>Permission model diff</li>
                  </ul>
                </div>
                <div className="bg-violet-50 rounded p-3">
                  <div className="font-medium text-violet-800">Upgrade Day</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Smoke test on day-1 build</li>
                    <li>Push token refresh check</li>
                    <li>Biometric re-enrollment</li>
                  </ul>
                </div>
                <div className="bg-violet-50 rounded p-3">
                  <div className="font-medium text-violet-800">Post-Upgrade</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Crash rate monitoring (7d)</li>
                    <li>Background task audit</li>
                    <li>Play/App Store target bump</li>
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

export default AccessibilityTestDashboard;
