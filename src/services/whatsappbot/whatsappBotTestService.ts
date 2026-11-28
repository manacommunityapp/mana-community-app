import axios from 'axios';

export interface InteractiveButtonTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  visitorName: string;
  whatsappAction: string;
  mobileAppAction: string;
  actionDelayMs: number;
  concurrentActions: boolean;
  singleWinnerLocked: boolean;
  winningAction: string;
  losingAction: string;
  duplicateWebhookReceived: boolean;
  webhookCount: number;
  webhookDeduped: boolean;
  testResult: string;
  failureReason: string;
}

export interface BotSessionTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  conversationFlow: string;
  sessionTimeoutMinutes: number;
  actualGapMinutes: number;
  sessionExpired: boolean;
  stateRecovered: boolean;
  userInput: string;
  invalidInputHandled: boolean;
  botResponse: string;
  pdfReceiptGenerated: boolean;
  paymentMethod: string;
  upiCallbackReceived: boolean;
  receiptGenerationDelayMs: number;
  testResult: string;
  failureReason: string;
}

export interface DltTemplateTest {
  id: number;
  communityId: string;
  testCaseCode: string;
  testCaseName: string;
  scenario: string;
  channel: string;
  templateName: string;
  dltEntityId: string;
  dltTemplateId: string;
  dltRegistered: boolean;
  language: string;
  variableCount: number;
  maxVariableChars: number;
  actualVariableChars: number;
  charLimitExceeded: boolean;
  deliverySuccessful: boolean;
  deliveryRatePercent: number;
  deliveryFailureReason: string;
  testResult: string;
  failureReason: string;
}

export interface WhatsappBotDashboard {
  totalTests: number;
  passed: number;
  failed: number;
  pending: number;
  passRate: number;
  buttonTests: InteractiveButtonTest[];
  sessionTests: BotSessionTest[];
  dltTests: DltTemplateTest[];
}

const API_BASE = '/api/whatsapp-bot-test';

export const whatsappBotTestService = {
  getDashboard: () => axios.get<WhatsappBotDashboard>(`${API_BASE}/dashboard`),
  seedDemo: () => axios.post<WhatsappBotDashboard>(`${API_BASE}/seed-demo`),
};
