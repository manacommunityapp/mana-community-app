import axios from 'axios';

const API_BASE = '/api/data-migration-test';

export interface BulkOnboardingTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; csvFileName: string; totalRows: number; validRows: number;
  invalidRows: number; duplicateRows: number;
  malformedPhoneNumbers: number; duplicateFlats: number;
  specialCharacterIssues: number; missingMandatoryFields: number;
  importDurationMs: number; rollbackOnError: boolean; rowsImported: number; rowsSkipped: number;
  testResult: string; failureReason: string; sampleErrors: string;
}

export interface AppUpgradeTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; fromVersion: string; toVersion: string;
  deviceModel: string; platform: string;
  sqliteRecordsBefore: number; sqliteRecordsAfter: number;
  dataLoss: boolean; recordsLost: number; dataLossDetail: string;
  offlineQueuePreserved: boolean; queuedItemsBefore: number; queuedItemsAfter: number;
  queuedItemsSyncedPostUpgrade: number;
  schemaMigrationSuccessful: boolean; schemaMigrationError: string; upgradeDurationMs: number;
  testResult: string; failureReason: string;
}

export interface LocalizationTest {
  id: number; communityId: string; testCaseCode: string; testCaseName: string;
  scenario: string; language: string; languageCode: string; screenName: string;
  deviceModel: string; screenWidthDp: number; fontScale: number;
  textTruncated: boolean; truncatedElement: string;
  buttonWrapped: boolean; wrappedButtonLabel: string;
  layoutBroken: boolean; layoutIssueDescription: string;
  audioPromptTested: boolean; audioPromptPlayed: boolean;
  audioPromptLanguage: string; audioPromptDurationMs: number;
  rtlLayoutCorrect: boolean; totalStrings: number; translatedStrings: number; missingTranslations: number;
  testResult: string; failureReason: string;
}

export interface MigrationDashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  onboardingTests: BulkOnboardingTest[];
  upgradeTests: AppUpgradeTest[];
  localizationTests: LocalizationTest[];
}

export const dataMigrationTestService = {
  getDashboard: () => axios.get<MigrationDashboard>(`${API_BASE}/dashboard`).then(r => r.data),
  seedDemo: () => axios.post(`${API_BASE}/seed-demo`).then(r => r.data),
};
