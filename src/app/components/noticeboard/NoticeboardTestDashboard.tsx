import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, Megaphone, Mail, Bell, Users, Monitor, Send, Globe, ArrowRight, Eye, FileText } from 'lucide-react';
import { noticeboardTestService, type NoticeboardDashboard, type NoticeDeliveryTest, type AudienceSegmentTest, type DigitalSignageTest } from '../../../services/noticeboard/noticeboardTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO_DELIVERY: NoticeDeliveryTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'NTD-001', testCaseName: 'AGM notice — 30-day legal delivery with read receipts', scenario: 'AGM_NOTICE_30_DAY_LEGAL', noticeType: 'AGM Notice', noticeTitle: 'Annual General Meeting — 15 April 2024', targetResidents: 240, deliveredCount: 238, readCount: 195, acknowledgedCount: 180, deliveryRate: 99.2, readRate: 81.3, channelUsed: 'Push+Email+WhatsApp', pushSent: true, smsSent: false, emailSent: true, whatsappSent: true, retryAttempts: 2, legalReadReceipt: true, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'NTD-002', testCaseName: 'Maintenance hike notice — read receipt not enforced', scenario: 'MAINTENANCE_HIKE_READ_RECEIPT', noticeType: 'Maintenance Hike', noticeTitle: 'Maintenance Revised — ₹4.5/sqft effective July 2024', targetResidents: 240, deliveredCount: 240, readCount: 89, acknowledgedCount: 0, deliveryRate: 100.0, readRate: 37.1, channelUsed: 'Push+Email', pushSent: true, smsSent: false, emailSent: true, whatsappSent: false, retryAttempts: 0, legalReadReceipt: false, testResult: 'FAIL', failureReason: 'Maintenance hike is a legal notice — read receipt and acknowledgement should be mandatory but was not enforced' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'NTD-003', testCaseName: 'Emergency water shutdown — instant push to all', scenario: 'EMERGENCY_WATER_SHUTDOWN_PUSH', noticeType: 'Emergency', noticeTitle: 'Water Supply Shutdown — 2 Hours (Pipe Burst)', targetResidents: 240, deliveredCount: 237, readCount: 201, acknowledgedCount: 0, deliveryRate: 98.8, readRate: 83.8, channelUsed: 'Push+SMS', pushSent: true, smsSent: true, emailSent: false, whatsappSent: false, retryAttempts: 1, legalReadReceipt: false, testResult: 'PASS', failureReason: '' },
];

const DEMO_SEGMENTS: AudienceSegmentTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'SEG-001', testCaseName: 'Tower B plumbing notice — tower filter', scenario: 'TOWER_SPECIFIC_PLUMBING_NOTICE', segmentName: 'Tower B Residents', segmentCriteria: "tower = 'B'", expectedRecipients: 80, actualRecipients: 80, towerFilter: true, wingFilter: false, floorRangeFilter: false, ownerTenantFilter: false, languageFilter: false, noticeLanguage: 'English', translationAccurate: true, excludeListApplied: false, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'SEG-002', testCaseName: 'Owner-only AGM voting notice — tenants excluded', scenario: 'OWNER_ONLY_AGM_VOTING', segmentName: 'Flat Owners Only', segmentCriteria: "ownership = 'OWNER'", expectedRecipients: 180, actualRecipients: 180, towerFilter: false, wingFilter: false, floorRangeFilter: false, ownerTenantFilter: true, languageFilter: false, noticeLanguage: 'English', translationAccurate: true, excludeListApplied: false, testResult: 'PASS', failureReason: '' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'SEG-003', testCaseName: 'Hindi notice — translation inaccurate for legal terms', scenario: 'MULTILINGUAL_HINDI_NOTICE', segmentName: 'Hindi Preference', segmentCriteria: "language_pref = 'hi'", expectedRecipients: 95, actualRecipients: 95, towerFilter: false, wingFilter: false, floorRangeFilter: false, ownerTenantFilter: false, languageFilter: true, noticeLanguage: 'Hindi', translationAccurate: false, excludeListApplied: false, testResult: 'FAIL', failureReason: "Hindi translation of 'corpus fund' rendered as generic 'fund' — legal meaning lost" },
];

const DEMO_SIGNAGE: DigitalSignageTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'DSG-001', testCaseName: 'Lobby screen auto-rotation — 15s slots', scenario: 'LOBBY_SCREEN_AUTO_ROTATE', screenLocation: 'Main Lobby', contentType: 'Notice + Event + Ad', scheduledSlots: 8, displayedSlots: 8, autoRotation: true, rotationIntervalSec: 15, emergencyOverride: false, contentExpired: false, offlineMode: false, resolution: '1920x1080', brightnessAutoAdjust: true, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'DSG-002', testCaseName: 'Expired Diwali banner still on screen after 7 days', scenario: 'EXPIRED_CONTENT_NOT_REMOVED', screenLocation: 'Clubhouse Entrance', contentType: 'Event Banner', scheduledSlots: 5, displayedSlots: 5, autoRotation: true, rotationIntervalSec: 10, emergencyOverride: false, contentExpired: true, offlineMode: false, resolution: '1920x1080', brightnessAutoAdjust: false, testResult: 'FAIL', failureReason: 'Diwali event banner expired 7 days ago — still in rotation, auto-removal cron not triggered' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'DSG-003', testCaseName: 'Emergency fire drill override — all screens', scenario: 'EMERGENCY_OVERRIDE_ALL_SCREENS', screenLocation: 'All Screens', contentType: 'Emergency Alert', scheduledSlots: 1, displayedSlots: 1, autoRotation: false, rotationIntervalSec: 0, emergencyOverride: true, contentExpired: false, offlineMode: false, resolution: '1920x1080', brightnessAutoAdjust: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_DASHBOARD: NoticeboardDashboard = {
  totalTests: 9, passed: 6, failed: 3, pending: 0, passRate: 66.7,
  deliveryTests: DEMO_DELIVERY, segmentTests: DEMO_SEGMENTS, signageTests: DEMO_SIGNAGE,
};

type TabKey = 'delivery' | 'segment' | 'signage' | 'architecture';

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

const ChannelBadges: React.FC<{ push: boolean; sms: boolean; email: boolean; whatsapp: boolean }> = ({ push, sms, email, whatsapp }) => (
  <div className="flex gap-1 flex-wrap">
    {push && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Push</span>}
    {sms && <span className="text-xs bg-green-50 text-green-600 px-1.5 rounded">SMS</span>}
    {email && <span className="text-xs bg-purple-50 text-purple-600 px-1.5 rounded">Email</span>}
    {whatsapp && <span className="text-xs bg-emerald-50 text-emerald-600 px-1.5 rounded">WhatsApp</span>}
  </div>
);

const NoticeboardTestDashboard: React.FC = () => {
  const [data, setData] = useState<NoticeboardDashboard>(DEMO_DASHBOARD);
  useSampleDataNotice(isSample(data, DEMO_DASHBOARD));
  const [activeTab, setActiveTab] = useState<TabKey>('delivery');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    noticeboardTestService.getDashboard()
      .then(res => setData(res.data))
      .catch(() => setData(DEMO_DASHBOARD))
      .finally(() => setLoading(false));
  }, []);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'delivery', label: 'Notice Delivery & Receipts', icon: <Send className="w-4 h-4" /> },
    { key: 'segment', label: 'Audience Segmentation', icon: <Users className="w-4 h-4" /> },
    { key: 'signage', label: 'Digital Signage', icon: <Monitor className="w-4 h-4" /> },
    { key: 'architecture', label: 'Architecture', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-indigo-600" /> Digital Noticeboard & Read-Receipt Testing
          </h1>
          <p className="text-sm text-gray-500 mt-1">Notice delivery, legal read receipts, audience segmentation & digital signage</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Total Tests</p><p className="text-2xl font-bold text-gray-900">{data.totalTests}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Passed</p><p className="text-2xl font-bold text-green-600">{data.passed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Failed</p><p className="text-2xl font-bold text-red-600">{data.failed}</p></div>
        <div className="bg-white rounded-lg border p-4"><p className="text-xs text-gray-500 uppercase">Pass Rate</p><p className="text-2xl font-bold text-indigo-600">{data.passRate}%</p></div>
      </div>

      <div className="border-b">
        <nav className="flex gap-4">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'delivery' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Bell className="w-5 h-5 text-indigo-600" /> Notice Delivery & Legal Read Receipt Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-indigo-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Notice</th>
                  <th className="text-left p-3 font-medium text-gray-700">Delivery</th>
                  <th className="text-left p-3 font-medium text-gray-700">Channels</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.deliveryTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.noticeType}</div>
                      <div className="text-xs text-gray-500 max-w-xs truncate">{t.noticeTitle}</div>
                      {t.legalReadReceipt && <span className="text-xs bg-purple-100 text-purple-700 px-1.5 rounded mt-1 inline-block">Legal Notice</span>}
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.deliveredCount}/{t.targetResidents} delivered</div>
                      <div className="flex items-center gap-1 text-xs text-gray-500"><Eye className="w-3 h-3" /> {t.readCount} read ({t.readRate}%)</div>
                      {t.acknowledgedCount > 0 && <div className="text-xs text-green-600">{t.acknowledgedCount} acknowledged</div>}
                      {t.retryAttempts > 0 && <div className="text-xs text-yellow-600">{t.retryAttempts} retries</div>}
                    </td>
                    <td className="p-3"><ChannelBadges push={t.pushSent} sms={t.smsSent} email={t.emailSent} whatsapp={t.whatsappSent} /></td>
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

      {activeTab === 'segment' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Users className="w-5 h-5 text-indigo-600" /> Audience Segmentation Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-indigo-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Segment</th>
                  <th className="text-left p-3 font-medium text-gray-700">Recipients</th>
                  <th className="text-left p-3 font-medium text-gray-700">Filters</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.segmentTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.segmentName}</div>
                      <div className="text-xs text-gray-500 font-mono">{t.segmentCriteria}</div>
                    </td>
                    <td className="p-3">
                      <div className={`text-gray-900 ${t.expectedRecipients !== t.actualRecipients ? 'text-red-600' : ''}`}>
                        {t.actualRecipients}/{t.expectedRecipients}
                      </div>
                      {t.languageFilter && <div className="text-xs mt-1"><Globe className="w-3 h-3 inline" /> {t.noticeLanguage} {t.translationAccurate ? <span className="text-green-600">Accurate</span> : <span className="text-red-600">Inaccurate</span>}</div>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {t.towerFilter && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Tower</span>}
                        {t.wingFilter && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Wing</span>}
                        {t.floorRangeFilter && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Floor</span>}
                        {t.ownerTenantFilter && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Owner/Tenant</span>}
                        {t.languageFilter && <span className="text-xs bg-blue-50 text-blue-600 px-1.5 rounded">Language</span>}
                        {t.excludeListApplied && <span className="text-xs bg-red-50 text-red-600 px-1.5 rounded">Exclude List</span>}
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

      {activeTab === 'signage' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Monitor className="w-5 h-5 text-indigo-600" /> Digital Signage Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-indigo-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Screen</th>
                  <th className="text-left p-3 font-medium text-gray-700">Content</th>
                  <th className="text-left p-3 font-medium text-gray-700">Features</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.signageTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.screenLocation}</div>
                      <div className="text-xs text-gray-500">{t.resolution}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.contentType}</div>
                      <div className="text-xs text-gray-500">{t.displayedSlots}/{t.scheduledSlots} slots</div>
                      {t.contentExpired && <span className="text-xs text-red-600">Content Expired</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1">
                        {t.autoRotation && <span className="text-xs text-gray-600">Rotation: {t.rotationIntervalSec}s</span>}
                        {t.emergencyOverride && <span className="text-xs bg-red-50 text-red-600 px-1 rounded">Emergency Override</span>}
                        {t.brightnessAutoAdjust && <span className="text-xs text-gray-500">Auto-Brightness</span>}
                        {t.offlineMode && <span className="text-xs bg-yellow-50 text-yellow-600 px-1 rounded">Offline</span>}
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
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><FileText className="w-5 h-5 text-indigo-600" /> Noticeboard Test Architecture</h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Send className="w-4 h-4 text-indigo-600" /> Multi-Channel Delivery</h3>
              <div className="space-y-2 text-sm">
                {['Push notification via FCM/APNs', 'SMS via DLT-registered templates', 'Email with PDF attachment support', 'WhatsApp via Business API', 'Retry logic with exponential backoff'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-indigo-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Mail className="w-4 h-4 text-indigo-600" /> Legal Read Receipts</h3>
              <div className="space-y-2 text-sm">
                {['RERA-mandated 30-day notice period', 'Mandatory acknowledgement for hikes', 'Timestamped receipt with IP/device', 'Audit trail for compliance disputes', 'Non-delivery escalation to management'].map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700"><ArrowRight className="w-3 h-3 text-indigo-500 flex-shrink-0" /> {s}</div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 col-span-2 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Monitor className="w-4 h-4 text-indigo-600" /> Digital Signage Network</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-indigo-50 rounded p-3">
                  <div className="font-medium text-indigo-800">Content Management</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Auto-rotation with scheduling</li>
                    <li>Expiry-based content removal</li>
                    <li>Priority queue for notices</li>
                  </ul>
                </div>
                <div className="bg-indigo-50 rounded p-3">
                  <div className="font-medium text-indigo-800">Emergency Mode</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Override all screens instantly</li>
                    <li>Fire drill / evacuation alerts</li>
                    <li>Auto-brightness for visibility</li>
                  </ul>
                </div>
                <div className="bg-indigo-50 rounded p-3">
                  <div className="font-medium text-indigo-800">Hardware</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>Offline cached content</li>
                    <li>Portrait/landscape auto-switch</li>
                    <li>Multi-tower sync via MQTT</li>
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

export default NoticeboardTestDashboard;
