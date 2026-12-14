import React, { useState, useEffect } from 'react';
import {
  Database, Upload, Smartphone, Globe, CheckCircle, XCircle, AlertTriangle,
  Info, FileSpreadsheet, ArrowUpCircle, Languages, Clock
} from 'lucide-react';
import { dataMigrationTestService, type MigrationDashboard } from '../../../services/datamigration/dataMigrationTestService';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

const DEMO: MigrationDashboard = {
  totalTests: 12, passed: 5, failed: 7, pending: 0, passRate: 41.7,
  onboardingTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'ONB-001', testCaseName: 'Clean CSV — 5,000 rows', scenario: 'CLEAN_CSV_5000_ROWS', csvFileName: 'green_valley_residents.csv', totalRows: 5000, validRows: 5000, invalidRows: 0, duplicateRows: 0, malformedPhoneNumbers: 0, duplicateFlats: 0, specialCharacterIssues: 0, missingMandatoryFields: 0, importDurationMs: 12400, rollbackOnError: true, rowsImported: 5000, rowsSkipped: 0, testResult: 'PASS', failureReason: '', sampleErrors: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'ONB-002', testCaseName: 'Malformed phone numbers — 12 invalid', scenario: 'MALFORMED_PHONE_NUMBERS', csvFileName: 'sunrise_towers_residents.csv', totalRows: 2000, validRows: 1988, invalidRows: 12, duplicateRows: 0, malformedPhoneNumbers: 12, duplicateFlats: 0, specialCharacterIssues: 0, missingMandatoryFields: 0, importDurationMs: 8200, rollbackOnError: true, rowsImported: 1988, rowsSkipped: 12, testResult: 'PASS', failureReason: '', sampleErrors: '+91-999-ABC-1234, 12345, +1-555-0100' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'ONB-003', testCaseName: 'Duplicate flats — unique constraint test', scenario: 'DUPLICATE_FLATS', csvFileName: 'lake_view_flats.csv', totalRows: 3000, validRows: 2955, invalidRows: 0, duplicateRows: 45, malformedPhoneNumbers: 0, duplicateFlats: 45, specialCharacterIssues: 0, missingMandatoryFields: 0, importDurationMs: 9800, rollbackOnError: true, rowsImported: 3000, rowsSkipped: 0, testResult: 'FAIL', failureReason: 'Unique constraint not enforced — 45 duplicate flat entries created', sampleErrors: 'A-101 (3×), B-205 (2×), C-301 (2×)' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'ONB-004', testCaseName: 'Telugu UTF-8 special characters', scenario: 'SPECIAL_CHARACTERS_UTF8', csvFileName: 'hyderabad_society.csv', totalRows: 1500, validRows: 1200, invalidRows: 300, duplicateRows: 0, malformedPhoneNumbers: 0, duplicateFlats: 0, specialCharacterIssues: 300, missingMandatoryFields: 0, importDurationMs: 7100, rollbackOnError: true, rowsImported: 1200, rowsSkipped: 300, testResult: 'FAIL', failureReason: 'Telugu names mojibake — server read CSV as ISO-8859-1 instead of UTF-8', sampleErrors: 'రాము → à°°à°¾à°®à±\u0081' },
  ],
  upgradeTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'UPG-001', testCaseName: 'Clean upgrade v5.1 → v5.2', scenario: 'CLEAN_UPGRADE', fromVersion: '5.1.0', toVersion: '5.2.0', deviceModel: 'Samsung Galaxy A14', platform: 'ANDROID', sqliteRecordsBefore: 1240, sqliteRecordsAfter: 1240, dataLoss: false, recordsLost: 0, dataLossDetail: '', offlineQueuePreserved: true, queuedItemsBefore: 0, queuedItemsAfter: 0, queuedItemsSyncedPostUpgrade: 0, schemaMigrationSuccessful: true, schemaMigrationError: '', upgradeDurationMs: 3200, testResult: 'PASS', failureReason: '' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'UPG-002', testCaseName: 'Upgrade with 15 pending offline entries', scenario: 'UPGRADE_WITH_PENDING_OFFLINE_QUEUE', fromVersion: '5.1.0', toVersion: '5.2.0', deviceModel: 'Xiaomi Redmi Note 12', platform: 'ANDROID', sqliteRecordsBefore: 890, sqliteRecordsAfter: 890, dataLoss: false, recordsLost: 0, dataLossDetail: '', offlineQueuePreserved: true, queuedItemsBefore: 15, queuedItemsAfter: 15, queuedItemsSyncedPostUpgrade: 15, schemaMigrationSuccessful: true, schemaMigrationError: '', upgradeDurationMs: 4800, testResult: 'PASS', failureReason: '' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'UPG-003', testCaseName: 'Schema change — 2 records lost', scenario: 'UPGRADE_WITH_SCHEMA_CHANGE', fromVersion: '5.0.3', toVersion: '5.2.0', deviceModel: 'Samsung Galaxy Tab A8', platform: 'ANDROID', sqliteRecordsBefore: 2100, sqliteRecordsAfter: 2098, dataLoss: true, recordsLost: 2, dataLossDetail: 'BLOB column inline migration dropped 2 records with photo attachments >5MB', offlineQueuePreserved: true, queuedItemsBefore: 3, queuedItemsAfter: 3, queuedItemsSyncedPostUpgrade: 3, schemaMigrationSuccessful: false, schemaMigrationError: 'ALTER TABLE complaints failed for oversized BLOB migration', upgradeDurationMs: 12400, testResult: 'FAIL', failureReason: '2 records lost during inline BLOB column migration' },
  ],
  localizationTests: [
    { id: 1, communityId: 'COMM-001', testCaseCode: 'L10N-001', testCaseName: 'Telugu text truncation on small screen', scenario: 'VERNACULAR_TEXT_TRUNCATION', language: 'Telugu', languageCode: 'te', screenName: 'Maintenance Invoice', deviceModel: 'Samsung Galaxy A03', screenWidthDp: 320, fontScale: 1.0, textTruncated: true, truncatedElement: 'Invoice description field — "నిర్వహణ ఛార్జీలు" cut to "నిర్వ..."', buttonWrapped: false, wrappedButtonLabel: '', layoutBroken: false, layoutIssueDescription: '', audioPromptTested: false, audioPromptPlayed: false, audioPromptLanguage: '', audioPromptDurationMs: 0, rtlLayoutCorrect: true, totalStrings: 0, translatedStrings: 0, missingTranslations: 0, testResult: 'FAIL', failureReason: 'Telugu maintenance label truncated on 320dp screen' },
    { id: 2, communityId: 'COMM-001', testCaseCode: 'L10N-002', testCaseName: 'Hindi 1.5× font scale overlap', scenario: 'LARGE_FONT_SCALE_OVERFLOW', language: 'Hindi', languageCode: 'hi', screenName: 'Dashboard Cards', deviceModel: 'Xiaomi Redmi 9A', screenWidthDp: 360, fontScale: 1.5, textTruncated: false, truncatedElement: '', buttonWrapped: true, wrappedButtonLabel: 'भुगतान करें (Pay Now)', layoutBroken: true, layoutIssueDescription: 'Card height overflow — amount overlaps status badge at 1.5× scale', audioPromptTested: false, audioPromptPlayed: false, audioPromptLanguage: '', audioPromptDurationMs: 0, rtlLayoutCorrect: true, totalStrings: 0, translatedStrings: 0, missingTranslations: 0, testResult: 'FAIL', failureReason: 'Hindi text at 1.5× font scale causes card overflow' },
    { id: 3, communityId: 'COMM-001', testCaseCode: 'L10N-003', testCaseName: 'Kannada audio voice prompt', scenario: 'AUDIO_VOICE_PROMPT', language: 'Kannada', languageCode: 'kn', screenName: 'Guard Entry Prompt', deviceModel: 'Samsung Galaxy A14', screenWidthDp: 412, fontScale: 1.0, textTruncated: false, truncatedElement: '', buttonWrapped: false, wrappedButtonLabel: '', layoutBroken: false, layoutIssueDescription: '', audioPromptTested: true, audioPromptPlayed: true, audioPromptLanguage: 'Kannada', audioPromptDurationMs: 3200, rtlLayoutCorrect: true, totalStrings: 0, translatedStrings: 0, missingTranslations: 0, testResult: 'PASS', failureReason: '' },
    { id: 4, communityId: 'COMM-001', testCaseCode: 'L10N-004', testCaseName: 'Tamil — 13 missing translations', scenario: 'MISSING_TRANSLATIONS', language: 'Tamil', languageCode: 'ta', screenName: 'Full App Scan', deviceModel: 'Poco M4 Pro', screenWidthDp: 393, fontScale: 1.0, textTruncated: false, truncatedElement: '', buttonWrapped: false, wrappedButtonLabel: '', layoutBroken: false, layoutIssueDescription: '', audioPromptTested: false, audioPromptPlayed: false, audioPromptLanguage: '', audioPromptDurationMs: 0, rtlLayoutCorrect: true, totalStrings: 245, translatedStrings: 232, missingTranslations: 13, testResult: 'FAIL', failureReason: '13/245 strings missing Tamil translation — fallback to English shown' },
    { id: 5, communityId: 'COMM-001', testCaseCode: 'L10N-005', testCaseName: 'Marathi currency format ₹1,23,456.78', scenario: 'CURRENCY_FORMAT', language: 'Marathi', languageCode: 'mr', screenName: 'Invoice Detail', deviceModel: 'Realme Narzo 50A', screenWidthDp: 360, fontScale: 1.0, textTruncated: false, truncatedElement: '', buttonWrapped: false, wrappedButtonLabel: '', layoutBroken: false, layoutIssueDescription: '', audioPromptTested: false, audioPromptPlayed: false, audioPromptLanguage: '', audioPromptDurationMs: 0, rtlLayoutCorrect: true, totalStrings: 0, translatedStrings: 0, missingTranslations: 0, testResult: 'PASS', failureReason: '' },
  ],
};

const resultColor = (r: string) => ({ PASS: 'bg-green-100 text-green-800', FAIL: 'bg-red-100 text-red-800', PENDING: 'bg-yellow-100 text-yellow-800' }[r] || 'bg-gray-100 text-gray-600');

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

export default function DataMigrationTestDashboard() {
  const [tab, setTab] = useState<'onboarding' | 'upgrade' | 'localization' | 'architecture'>('onboarding');
  const [data, setData] = useState<MigrationDashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => { try { setData(await dataMigrationTestService.getDashboard()); } catch {} finally { setLoading(false); } })(); }, []);

  const tabs = [
    { key: 'onboarding' as const, label: 'Bulk CSV Onboarding', icon: Upload },
    { key: 'upgrade' as const, label: 'App Upgrade & SQLite', icon: ArrowUpCircle },
    { key: 'localization' as const, label: 'Vernacular & L10N', icon: Languages },
    { key: 'architecture' as const, label: 'Architecture', icon: Info },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Database className="w-7 h-7 text-teal-600" />Data Migration, Upgrade & Localization</h1>
          <p className="text-sm text-gray-500 mt-1">CSV bulk import, SQLite upgrade paths, vernacular language testing</p>
        </div>
        {loading && <span className="text-sm text-gray-400 animate-pulse">Loading...</span>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={FileSpreadsheet} label="Total Tests" value={data.totalTests} color="blue" />
        <StatCard icon={CheckCircle} label="Passed" value={data.passed} color="green" />
        <StatCard icon={XCircle} label="Failed" value={data.failed} color="red" />
        <StatCard icon={Globe} label="Pass Rate" value={`${data.passRate}%`} color="purple" />
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 text-sm font-medium transition-colors ${tab === t.key ? 'border-teal-500 text-teal-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'onboarding' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.onboardingTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">File</span><div className="font-bold truncate">{t.csvFileName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Total Rows</span><div className="font-bold">{t.totalRows.toLocaleString()}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Imported</span><div className="font-bold text-green-600">{t.rowsImported.toLocaleString()}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Skipped</span><div className={`font-bold ${t.rowsSkipped > 0 ? 'text-orange-600' : ''}`}>{t.rowsSkipped}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Duration</span><div className="font-bold">{(t.importDurationMs / 1000).toFixed(1)}s</div></div>
              </div>
              {t.sampleErrors && <div className="mt-2 text-xs text-gray-500">Sample errors: <span className="font-mono">{t.sampleErrors}</span></div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'upgrade' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.upgradeTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Version</span><div className="font-bold">v{t.fromVersion} → v{t.toVersion}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Device</span><div className="font-bold text-[10px]">{t.deviceModel}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Records</span><div className="font-bold">{t.sqliteRecordsBefore} → {t.sqliteRecordsAfter}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Data Loss</span><div className={`font-bold ${t.dataLoss ? 'text-red-600' : 'text-green-600'}`}>{t.dataLoss ? `${t.recordsLost} lost` : 'None'}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Duration</span><div className="font-bold">{(t.upgradeDurationMs / 1000).toFixed(1)}s</div></div>
              </div>
              {t.dataLossDetail && <div className="mt-2 text-xs text-red-600">{t.dataLossDetail}</div>}
              {t.queuedItemsBefore > 0 && <div className="mt-1 text-xs text-blue-600">Offline queue: {t.queuedItemsBefore} items → {t.queuedItemsSyncedPostUpgrade} synced post-upgrade</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'localization' && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          {data.localizationTests.map(t => (
            <div key={t.id} className="p-4 rounded-lg border border-gray-200">
              <div className="flex items-start gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${resultColor(t.testResult)}`}>{t.testResult}</span>
                <div><div className="text-sm font-medium text-gray-900"><span className="font-mono text-xs text-gray-500 mr-2">{t.testCaseCode}</span>{t.testCaseName}</div>
                {t.failureReason && <div className="text-xs text-red-600 mt-1"><AlertTriangle className="w-3 h-3 inline mr-1" />{t.failureReason}</div>}</div>
              </div>
              <div className="grid grid-cols-5 gap-2 text-xs">
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Language</span><div className="font-bold">{t.language} ({t.languageCode})</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Screen</span><div className="font-bold text-[10px]">{t.screenName}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Device</span><div className="font-bold text-[10px]">{t.deviceModel}</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Width</span><div className="font-bold">{t.screenWidthDp}dp</div></div>
                <div className="bg-gray-50 rounded p-2"><span className="text-gray-500">Font Scale</span><div className="font-bold">{t.fontScale}×</div></div>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                {t.textTruncated && <span className="text-orange-600">Truncated: {t.truncatedElement}</span>}
                {t.buttonWrapped && <span className="text-orange-600">Button wrapped: {t.wrappedButtonLabel}</span>}
                {t.layoutBroken && <span className="text-red-600">Layout: {t.layoutIssueDescription}</span>}
                {t.audioPromptTested && <span className="text-blue-600">Audio {t.audioPromptLanguage} {t.audioPromptDurationMs}ms</span>}
                {t.missingTranslations > 0 && <span className="text-orange-600">{t.missingTranslations}/{t.totalStrings} missing</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'architecture' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Migration & Localization Architecture</h3>
          <div className="bg-gray-50 rounded-lg p-4 font-mono text-xs leading-relaxed">
            <pre className="whitespace-pre-wrap text-gray-700">{`
Bulk CSV Onboarding Pipeline:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CSV Upload → Encoding Detection (UTF-8 / ISO-8859-1 / Windows-1252)
  → Schema Validation (headers, mandatory fields)
  → Row-Level Validation (phone regex, flat uniqueness, UTF-8 names)
  → Duplicate Detection (flat + tower composite key)
  → Batch Insert (1000 rows/batch) → Rollback on threshold breach
  → Summary Report (imported / skipped / errors with sample)

App Upgrade & SQLite Migration:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
App Store Update → Pre-flight Check (SQLite integrity_check)
  → Schema Migration (ALTER TABLE / CREATE TABLE new)
  → Data Migration (row-by-row with BLOB size guard)
  → Offline Queue Preservation (WAL checkpoint before migration)
  → Post-upgrade Sync (queued items → server)
  → Downgrade Prevention (version gate in SharedPreferences)

Vernacular Localization Testing:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Languages: Telugu (te), Hindi (hi), Kannada (kn), Tamil (ta), Marathi (mr)
Font Scale: 1.0×, 1.3×, 1.5× (Android accessibility)
Screen widths: 320dp (budget), 360dp (mid), 393dp+
Tests: text truncation, button wrapping, card overflow,
  audio TTS prompts, missing translation fallback, ₹ INR format
            `}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
