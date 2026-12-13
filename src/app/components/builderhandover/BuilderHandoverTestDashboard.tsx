import React, { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, HardHat, Camera, Wrench, IndianRupee, FileCheck, ShieldAlert, ArrowRight, Building2, Landmark } from 'lucide-react';
import { builderHandoverTestService, type BuilderHandoverDashboard, type SnagListTest, type CorpusFundTest } from '../../../services/builderhandover/builderHandoverTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO_SNAG_TESTS: SnagListTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'SNG-001', testCaseName: 'Cracked tile logged with photo annotation', scenario: 'CRACK_TILE_LOGGED_WITH_PHOTO', flatNumber: 'Tower A - 302', roomName: 'Master Bedroom', defectType: 'Cracked floor tile', severity: 'Medium', photoAnnotated: true, assignedContractor: 'RK Tiles & Flooring', contractorTrade: 'Civil', slaDays: 7, actualDays: 5, slaBreached: false, reinspectionDone: true, signedOff: true, possessionBlocked: false, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'SNG-002', testCaseName: 'Seepage high severity — possession not blocked', scenario: 'SEEPAGE_HIGH_SEVERITY_BLOCKS_POSSESSION', flatNumber: 'Tower B - 1105', roomName: 'Bathroom', defectType: 'Wall seepage behind shower', severity: 'High', photoAnnotated: true, assignedContractor: 'Waterproof Solutions Ltd', contractorTrade: 'Plumbing', slaDays: 14, actualDays: 0, slaBreached: false, reinspectionDone: false, signedOff: false, possessionBlocked: false, testResult: 'FAIL', failureReason: 'High-severity seepage snag open but possession certificate generated — blocking rule not enforced' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'SNG-003', testCaseName: 'Electrical fault — SLA 10 days breached, no escalation', scenario: 'SLA_BREACH_NO_ESCALATION', flatNumber: 'Tower C - 804', roomName: 'Kitchen', defectType: 'Dead power outlet near chimney', severity: 'Medium', photoAnnotated: true, assignedContractor: 'Bright Electricals', contractorTrade: 'Electrical', slaDays: 10, actualDays: 18, slaBreached: true, reinspectionDone: false, signedOff: false, possessionBlocked: false, testResult: 'FAIL', failureReason: 'SLA breached by 8 days — no auto-escalation to project manager, contractor not penalized' },
  { id: 4, communityId: 'COMM-001', testCaseCode: 'SNG-004', testCaseName: 'Re-inspection loop — 3rd attempt sign-off', scenario: 'REINSPECTION_LOOP_3_ATTEMPTS', flatNumber: 'Tower A - 607', roomName: 'Living Room', defectType: 'Uneven wall plastering', severity: 'Low', photoAnnotated: true, assignedContractor: 'BuildRight Contractors', contractorTrade: 'Civil', slaDays: 7, actualDays: 21, slaBreached: true, reinspectionDone: true, signedOff: true, possessionBlocked: false, testResult: 'PASS', failureReason: '' },
];

const DEMO_CORPUS_TESTS: CorpusFundTest[] = [
  { id: 1, communityId: 'COMM-001', testCaseCode: 'CRP-001', testCaseName: 'Opening balance locked at handover', scenario: 'OPENING_BALANCE_LOCKED', openingBalance: 4500000, corpusFundAmount: 12000000, gstInputCredit: 180000, escrowDisputedAmount: 0, balanceLocked: true, gstCarryoverCorrect: true, escrowTracked: true, pendingVendorBills: 0, pendingBillAmount: 0, handoverSnapshotGenerated: true, handoverDate: '2024-03-15', rwaAccepted: true, testResult: 'PASS', failureReason: '' },
  { id: 2, communityId: 'COMM-001', testCaseCode: 'CRP-002', testCaseName: 'GST input credit ₹1.8L not carried over to RWA', scenario: 'GST_INPUT_CREDIT_CARRYOVER', openingBalance: 4500000, corpusFundAmount: 12000000, gstInputCredit: 180000, escrowDisputedAmount: 0, balanceLocked: true, gstCarryoverCorrect: false, escrowTracked: true, pendingVendorBills: 0, pendingBillAmount: 0, handoverSnapshotGenerated: true, handoverDate: '2024-03-15', rwaAccepted: false, testResult: 'FAIL', failureReason: 'GST input credit ₹1,80,000 not transferred to RWA GSTIN — builder retained credit post-handover' },
  { id: 3, communityId: 'COMM-001', testCaseCode: 'CRP-003', testCaseName: '3 disputed vendor bills in escrow — ₹4.2L', scenario: 'ESCROW_DISPUTED_VENDOR_BILLS', openingBalance: 4500000, corpusFundAmount: 12000000, gstInputCredit: 180000, escrowDisputedAmount: 420000, balanceLocked: true, gstCarryoverCorrect: true, escrowTracked: true, pendingVendorBills: 3, pendingBillAmount: 420000, handoverSnapshotGenerated: true, handoverDate: '2024-03-15', rwaAccepted: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_DASHBOARD: BuilderHandoverDashboard = {
  totalTests: 7, passed: 4, failed: 3, pending: 0, passRate: 57.1,
  snagTests: DEMO_SNAG_TESTS, corpusTests: DEMO_CORPUS_TESTS,
};

type TabKey = 'snag' | 'corpus' | 'architecture';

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

const formatCurrency = (amount: number) => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount}`;
};

const BuilderHandoverTestDashboard: React.FC = () => {
  const [data, setData] = useState<BuilderHandoverDashboard>(DEMO_DASHBOARD);
  useSampleDataNotice(isSample(data, DEMO_DASHBOARD));
  const [activeTab, setActiveTab] = useState<TabKey>('snag');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    builderHandoverTestService.getDashboard()
      .then(res => setData(res.data))
      .catch(() => setData(DEMO_DASHBOARD))
      .finally(() => setLoading(false));
  }, []);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'snag', label: 'Snag List & Defects', icon: <Camera className="w-4 h-4" /> },
    { key: 'corpus', label: 'Corpus Fund & Handover', icon: <Landmark className="w-4 h-4" /> },
    { key: 'architecture', label: 'Architecture', icon: <Building2 className="w-4 h-4" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <HardHat className="w-7 h-7 text-teal-600" /> Builder Handover & Snag List Testing
          </h1>
          <p className="text-sm text-gray-500 mt-1">Snag tracking, defect lifecycle, corpus fund handover & financial reconciliation</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-xs text-gray-500 uppercase">Total Tests</p>
          <p className="text-2xl font-bold text-gray-900">{data.totalTests}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-xs text-gray-500 uppercase">Passed</p>
          <p className="text-2xl font-bold text-green-600">{data.passed}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-xs text-gray-500 uppercase">Failed</p>
          <p className="text-2xl font-bold text-red-600">{data.failed}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-xs text-gray-500 uppercase">Pass Rate</p>
          <p className="text-2xl font-bold text-teal-600">{data.passRate}%</p>
        </div>
      </div>

      <div className="border-b">
        <nav className="flex gap-4">
          {tabs.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === tab.key ? 'border-teal-600 text-teal-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'snag' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Wrench className="w-5 h-5 text-teal-600" /> Snag List & Defect Tracking Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-teal-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-left p-3 font-medium text-gray-700">Flat / Room</th>
                  <th className="text-left p-3 font-medium text-gray-700">Defect</th>
                  <th className="text-left p-3 font-medium text-gray-700">Contractor</th>
                  <th className="text-left p-3 font-medium text-gray-700">SLA</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.snagTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.flatNumber}</div>
                      <div className="text-xs text-gray-500">{t.roomName}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.defectType}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-1.5 py-0.5 rounded ${t.severity === 'High' ? 'bg-red-100 text-red-700' : t.severity === 'Medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>{t.severity}</span>
                        {t.photoAnnotated && <span className="text-xs text-gray-400 flex items-center gap-0.5"><Camera className="w-3 h-3" /> Photo</span>}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-gray-900">{t.assignedContractor}</div>
                      <div className="text-xs text-gray-500">{t.contractorTrade}</div>
                    </td>
                    <td className="p-3">
                      <div className={`text-sm ${t.slaBreached ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                        {t.actualDays > 0 ? `${t.actualDays}/${t.slaDays} days` : `SLA: ${t.slaDays}d`}
                      </div>
                      {t.slaBreached && <div className="text-xs text-red-500">Breached</div>}
                      <div className="flex gap-1 mt-1">
                        {t.reinspectionDone && <span className="text-xs bg-blue-50 text-blue-600 px-1 rounded">Reinspected</span>}
                        {t.signedOff && <span className="text-xs bg-green-50 text-green-600 px-1 rounded">Signed Off</span>}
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

      {activeTab === 'corpus' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><IndianRupee className="w-5 h-5 text-teal-600" /> Corpus Fund & Financial Handover Tests</h2>
          <div className="bg-white rounded-lg border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-teal-50">
                <tr>
                  <th className="text-left p-3 font-medium text-gray-700">Test Case</th>
                  <th className="text-right p-3 font-medium text-gray-700">Corpus Fund</th>
                  <th className="text-right p-3 font-medium text-gray-700">GST Credit</th>
                  <th className="text-right p-3 font-medium text-gray-700">Escrow Disputed</th>
                  <th className="text-left p-3 font-medium text-gray-700">Checks</th>
                  <th className="text-left p-3 font-medium text-gray-700">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.corpusTests.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="p-3">
                      <div className="font-medium text-gray-900">{t.testCaseCode}</div>
                      <div className="text-xs text-gray-500">{t.testCaseName}</div>
                      <div className="text-xs text-gray-400 mt-1">Handover: {t.handoverDate}</div>
                    </td>
                    <td className="p-3 text-right font-mono text-gray-900">{formatCurrency(t.corpusFundAmount)}</td>
                    <td className="p-3 text-right font-mono text-gray-900">{formatCurrency(t.gstInputCredit)}</td>
                    <td className="p-3 text-right">
                      {t.escrowDisputedAmount > 0 ? (
                        <div>
                          <span className="font-mono text-red-600">{formatCurrency(t.escrowDisputedAmount)}</span>
                          <div className="text-xs text-gray-500">{t.pendingVendorBills} bills</div>
                        </div>
                      ) : <span className="text-gray-400">None</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1">
                        <span className={`text-xs ${t.balanceLocked ? 'text-green-600' : 'text-red-600'}`}>{t.balanceLocked ? '✓' : '✗'} Balance Locked</span>
                        <span className={`text-xs ${t.gstCarryoverCorrect ? 'text-green-600' : 'text-red-600'}`}>{t.gstCarryoverCorrect ? '✓' : '✗'} GST Carryover</span>
                        <span className={`text-xs ${t.handoverSnapshotGenerated ? 'text-green-600' : 'text-red-600'}`}>{t.handoverSnapshotGenerated ? '✓' : '✗'} Snapshot</span>
                        <span className={`text-xs ${t.rwaAccepted ? 'text-green-600' : 'text-red-600'}`}>{t.rwaAccepted ? '✓' : '✗'} RWA Accepted</span>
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
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2"><Building2 className="w-5 h-5 text-teal-600" /> Builder Handover Test Architecture</h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Camera className="w-4 h-4 text-teal-600" /> Snag Lifecycle</h3>
              <div className="space-y-2 text-sm">
                {['Photo + annotation capture', 'Severity classification → contractor routing', 'SLA countdown with breach escalation', 'Re-inspection loop (max 3 attempts)', 'Sign-off → possession gate'].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700">
                    <ArrowRight className="w-3 h-3 text-teal-500 flex-shrink-0" /> {step}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><Landmark className="w-4 h-4 text-teal-600" /> Corpus Fund Flow</h3>
              <div className="space-y-2 text-sm">
                {['Opening balance snapshot at handover', 'GST input credit carryover to RWA GSTIN', 'Escrow for disputed vendor bills', 'Builder vs RWA balance reconciliation', 'RWA acceptance & audit trail'].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-gray-700">
                    <ArrowRight className="w-3 h-3 text-teal-500 flex-shrink-0" /> {step}
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-lg border p-5 col-span-2 space-y-4">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-teal-600" /> RERA Compliance Gates</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-teal-50 rounded p-3">
                  <div className="font-medium text-teal-800">Pre-Handover</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>• All high-severity snags closed</li>
                    <li>• OC obtained & uploaded</li>
                    <li>• Common area completion 100%</li>
                  </ul>
                </div>
                <div className="bg-teal-50 rounded p-3">
                  <div className="font-medium text-teal-800">During Handover</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>• Corpus fund audit & lock</li>
                    <li>• GST credit transfer to RWA</li>
                    <li>• Vendor contract assignment</li>
                  </ul>
                </div>
                <div className="bg-teal-50 rounded p-3">
                  <div className="font-medium text-teal-800">Post-Handover</div>
                  <ul className="mt-2 space-y-1 text-gray-600">
                    <li>• Defect liability period (5yr)</li>
                    <li>• Escrow dispute resolution</li>
                    <li>• Builder responsibility expiry</li>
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

export default BuilderHandoverTestDashboard;
