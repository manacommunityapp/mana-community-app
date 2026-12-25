import React, { useEffect, useState } from 'react';
import { MessageSquare, Bot, FileText, Shield, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';
import { isSample, useSampleDataNotice } from "../../../hooks/useSampleDataNotice";

interface InteractiveButtonTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  visitorName: string; whatsappAction: string; mobileAppAction: string; actionDelayMs: number;
  concurrentActions: boolean; singleWinnerLocked: boolean; winningAction: string; losingAction: string;
  duplicateWebhookReceived: boolean; webhookCount: number; webhookDeduped: boolean;
  testResult: string; failureReason: string;
}
interface BotSessionTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  conversationFlow: string; sessionTimeoutMinutes: number; actualGapMinutes: number;
  sessionExpired: boolean; stateRecovered: boolean; userInput: string; invalidInputHandled: boolean;
  botResponse: string; pdfReceiptGenerated: boolean; paymentMethod: string;
  upiCallbackReceived: boolean; receiptGenerationDelayMs: number;
  testResult: string; failureReason: string;
}
interface DltTemplateTest {
  id: number; testCaseCode: string; testCaseName: string; scenario: string;
  channel: string; templateName: string; dltEntityId: string; dltTemplateId: string;
  dltRegistered: boolean; language: string; variableCount: number; maxVariableChars: number;
  actualVariableChars: number; charLimitExceeded: boolean; deliverySuccessful: boolean;
  deliveryRatePercent: number; deliveryFailureReason: string;
  testResult: string; failureReason: string;
}
interface Dashboard {
  totalTests: number; passed: number; failed: number; pending: number; passRate: number;
  buttonTests: InteractiveButtonTest[]; sessionTests: BotSessionTest[]; dltTests: DltTemplateTest[];
}

const DEMO_BUTTONS: InteractiveButtonTest[] = [
  { id: 1, testCaseCode: 'WHA-001', testCaseName: 'Approve WA + Deny App simultaneously', scenario: 'APPROVE_WA_DENY_APP_CONCURRENT', visitorName: 'Delivery Agent Swiggy', whatsappAction: 'APPROVE', mobileAppAction: 'DENY', actionDelayMs: 120, concurrentActions: true, singleWinnerLocked: true, winningAction: 'APPROVE', losingAction: 'DENY', duplicateWebhookReceived: false, webhookCount: 1, webhookDeduped: true, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'WHA-002', testCaseName: 'Duplicate Meta webhook — both processed', scenario: 'DUPLICATE_META_WEBHOOK', visitorName: 'Amazon Delivery', whatsappAction: 'APPROVE', mobileAppAction: '', actionDelayMs: 0, concurrentActions: false, singleWinnerLocked: false, winningAction: 'APPROVE', losingAction: '', duplicateWebhookReceived: true, webhookCount: 3, webhookDeduped: false, testResult: 'FAIL', failureReason: '3 duplicate Meta webhooks processed — idempotency key not checked, visitor approved 3 times in audit log' },
  { id: 3, testCaseCode: 'WHA-003', testCaseName: 'Stale button tapped after visitor already left', scenario: 'STALE_BUTTON_AFTER_RESOLUTION', visitorName: 'Plumber Raju', whatsappAction: 'APPROVE', mobileAppAction: '', actionDelayMs: 0, concurrentActions: false, singleWinnerLocked: true, winningAction: 'ALREADY_RESOLVED', losingAction: '', duplicateWebhookReceived: false, webhookCount: 1, webhookDeduped: true, testResult: 'PASS', failureReason: '' },
  { id: 4, testCaseCode: 'WHA-004', testCaseName: 'Family member conflict — spouse approve, resident deny', scenario: 'FAMILY_MEMBER_CONFLICT', visitorName: 'Courier BlueDart', whatsappAction: 'APPROVE', mobileAppAction: 'DENY', actionDelayMs: 350, concurrentActions: true, singleWinnerLocked: true, winningAction: 'APPROVE', losingAction: 'DENY', duplicateWebhookReceived: false, webhookCount: 1, webhookDeduped: true, testResult: 'PASS', failureReason: '' },
];

const DEMO_SESSIONS: BotSessionTest[] = [
  { id: 1, testCaseCode: 'BOT-001', testCaseName: 'Pay dues — 45 min gap, session expired', scenario: 'PAY_DUES_SESSION_EXPIRED_45MIN', conversationFlow: 'Pay dues → Select flat → (45 min gap) → Confirm', sessionTimeoutMinutes: 30, actualGapMinutes: 45, sessionExpired: true, stateRecovered: false, userInput: 'Confirm', invalidInputHandled: true, botResponse: "Your session expired. Type 'Pay dues' to start again.", pdfReceiptGenerated: false, paymentMethod: '', upiCallbackReceived: false, receiptGenerationDelayMs: 0, testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'BOT-002', testCaseName: 'PDF receipt after UPI intent callback', scenario: 'PDF_RECEIPT_AFTER_UPI_CALLBACK', conversationFlow: 'Pay dues → UPI intent → Payment success → PDF receipt', sessionTimeoutMinutes: 30, actualGapMinutes: 2, sessionExpired: false, stateRecovered: true, userInput: '', invalidInputHandled: false, botResponse: 'Payment of ₹4,500 received. Here is your receipt:', pdfReceiptGenerated: true, paymentMethod: 'UPI_INTENT', upiCallbackReceived: true, receiptGenerationDelayMs: 3200, testResult: 'PASS', failureReason: '' },
  { id: 3, testCaseCode: 'BOT-003', testCaseName: "Invalid input 'asdf' mid-flow — no crash", scenario: 'INVALID_TEXT_INPUT_HANDLED', conversationFlow: "Pay dues → Select flat → 'asdf'", sessionTimeoutMinutes: 30, actualGapMinutes: 0, sessionExpired: false, stateRecovered: false, userInput: 'asdf', invalidInputHandled: false, botResponse: '', pdfReceiptGenerated: false, paymentMethod: '', upiCallbackReceived: false, receiptGenerationDelayMs: 0, testResult: 'FAIL', failureReason: 'Bot returned HTTP 500 on invalid input — NullPointerException in flow parser' },
];

const DEMO_DLTS: DltTemplateTest[] = [
  { id: 1, testCaseCode: 'DLT-001', testCaseName: 'SMS OTP template — DLT registered', scenario: 'SMS_TEMPLATE_MATCH_CHECK', channel: 'SMS', templateName: 'otp_login', dltEntityId: '1101456789012345', dltTemplateId: '1107167890123456', dltRegistered: true, language: 'English', variableCount: 1, maxVariableChars: 6, actualVariableChars: 6, charLimitExceeded: false, deliverySuccessful: true, deliveryRatePercent: 99.2, deliveryFailureReason: '', testResult: 'PASS', failureReason: '' },
  { id: 2, testCaseCode: 'DLT-002', testCaseName: 'WhatsApp utility template — variable overflow', scenario: 'VARIABLE_CHAR_LIMIT_EXCEEDED', channel: 'WHATSAPP', templateName: 'maintenance_reminder', dltEntityId: '1101456789012345', dltTemplateId: '1107167890123457', dltRegistered: true, language: 'Hindi', variableCount: 3, maxVariableChars: 30, actualVariableChars: 48, charLimitExceeded: true, deliverySuccessful: false, deliveryRatePercent: 0, deliveryFailureReason: 'Variable {{flat_address}} exceeded 30 char limit — 48 chars sent', testResult: 'FAIL', failureReason: 'Hindi template variable overflow — flat address truncated, delivery blocked by Meta' },
  { id: 3, testCaseCode: 'DLT-003', testCaseName: 'Telugu regional language SMS delivery', scenario: 'REGIONAL_LANGUAGE_DELIVERY', channel: 'SMS', templateName: 'visitor_alert_te', dltEntityId: '1101456789012345', dltTemplateId: '1107167890123458', dltRegistered: true, language: 'Telugu', variableCount: 2, maxVariableChars: 20, actualVariableChars: 16, charLimitExceeded: false, deliverySuccessful: true, deliveryRatePercent: 94.8, deliveryFailureReason: '', testResult: 'PASS', failureReason: '' },
];

const DEMO: Dashboard = { totalTests: 10, passed: 7, failed: 3, pending: 0, passRate: 70.0, buttonTests: DEMO_BUTTONS, sessionTests: DEMO_SESSIONS, dltTests: DEMO_DLTS };

const badge = (r: string) => r === 'PASS' ? <span className="flex items-center gap-1 text-green-600"><CheckCircle size={14}/> PASS</span> : r === 'FAIL' ? <span className="flex items-center gap-1 text-red-600"><XCircle size={14}/> FAIL</span> : <span className="flex items-center gap-1 text-yellow-600"><Clock size={14}/> {r}</span>;

const tabs = ['Interactive Buttons & Webhooks', 'Bot Session & Payments', 'DLT & Template Compliance', 'Architecture'];

export default function WhatsappBotTestDashboard() {
  const [data, setData] = useState<Dashboard>(DEMO);
  useSampleDataNotice(isSample(data, DEMO));
  const [tab, setTab] = useState(0);

  useEffect(() => {
    fetch('/api/whatsapp-bot-test/dashboard')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(d => setData(d && !Array.isArray(d) && Array.isArray(d.buttonTests) ? d : DEMO))
      .catch(() => setData(DEMO));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <MessageSquare className="text-green-600" size={28}/>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">WhatsApp & Conversational Bot Flow Testing</h1>
          <p className="text-sm text-gray-500">Interactive buttons, bot sessions, DLT/TRAI template compliance</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Tests', value: data.totalTests, color: 'bg-green-50 text-green-700' },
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
          <button key={t} onClick={() => setTab(i)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>{t}</button>
        ))}
      </div>

      {tab === 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><MessageSquare size={18}/> Interactive Buttons & Webhook Dedup</h2>
          {data.buttonTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-green-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Visitor:</span> {t.visitorName}</div>
                <div><span className="font-medium">WA Action:</span> {t.whatsappAction}{t.mobileAppAction ? ` / App: ${t.mobileAppAction}` : ''}</div>
                <div><span className="font-medium">Delay:</span> {t.actionDelayMs}ms</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Concurrent:</span> {t.concurrentActions ? 'Yes' : 'No'}</div>
                <div><span className="font-medium">Winner Lock:</span> {t.singleWinnerLocked ? `✓ ${t.winningAction}` : '✗ No lock'}</div>
                <div><span className="font-medium">Webhooks:</span> {t.webhookCount}x {t.webhookDeduped ? '(deduped)' : '(NOT deduped)'}</div>
              </div>
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 1 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Bot size={18}/> Bot Session & Payment Flows</h2>
          {data.sessionTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-green-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded font-mono">{t.conversationFlow}</div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Timeout:</span> {t.sessionTimeoutMinutes}min / Actual gap: {t.actualGapMinutes}min</div>
                <div><span className="font-medium">Expired:</span> {t.sessionExpired ? 'Yes' : 'No'} | Recovery: {t.stateRecovered ? '✓' : '✗'}</div>
                <div><span className="font-medium">Input:</span> {t.userInput || '—'}</div>
              </div>
              {t.pdfReceiptGenerated && <div className="text-sm text-green-700 bg-green-50 p-2 rounded"><FileText size={14} className="inline mr-1"/> PDF receipt generated via {t.paymentMethod} in {t.receiptGenerationDelayMs}ms</div>}
              {t.botResponse && <div className="text-sm text-gray-700 italic">Bot: "{t.botResponse}"</div>}
              {t.failureReason && <div className="text-sm text-red-600 bg-red-50 p-2 rounded flex items-start gap-1"><AlertTriangle size={14} className="mt-0.5 shrink-0"/> {t.failureReason}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 2 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Shield size={18}/> DLT & TRAI Template Compliance</h2>
          {data.dltTests.map(t => (
            <div key={t.id} className="border rounded-lg p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div><span className="font-mono text-xs text-green-600">{t.testCaseCode}</span> <span className="font-medium ml-2">{t.testCaseName}</span></div>
                {badge(t.testResult)}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Channel:</span> {t.channel}</div>
                <div><span className="font-medium">Template:</span> {t.templateName}</div>
                <div><span className="font-medium">Language:</span> {t.language}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">DLT Entity:</span> <span className="font-mono text-xs">{t.dltEntityId}</span></div>
                <div><span className="font-medium">DLT Template:</span> <span className="font-mono text-xs">{t.dltTemplateId}</span></div>
                <div><span className="font-medium">Registered:</span> {t.dltRegistered ? '✓' : '✗'}</div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Variables:</span> {t.variableCount} ({t.actualVariableChars}/{t.maxVariableChars} chars)</div>
                <div><span className="font-medium">Char Overflow:</span> {t.charLimitExceeded ? '⚠ Yes' : 'No'}</div>
                <div><span className="font-medium">Delivery:</span> {t.deliverySuccessful ? `✓ ${t.deliveryRatePercent}%` : '✗ Failed'}</div>
              </div>
              {t.deliveryFailureReason && <div className="text-sm text-orange-700 bg-orange-50 p-2 rounded">{t.deliveryFailureReason}</div>}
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
              <h3 className="font-semibold text-green-700 mb-2">WhatsApp Business API</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Meta webhook deduplication via idempotency keys</li>
                <li>Interactive button approve/deny with single-winner locking</li>
                <li>Stale button handling after visitor resolution</li>
                <li>Family member concurrent action conflict resolution</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-green-700 mb-2">Bot Session Management</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>30-minute session timeout with graceful expiry</li>
                <li>State recovery after payment callback</li>
                <li>Invalid input handling without HTTP 500</li>
                <li>PDF receipt generation after UPI intent callback</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-green-700 mb-2">DLT / TRAI Compliance</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>DLT entity & template ID registration verification</li>
                <li>Variable character limit enforcement per template</li>
                <li>Regional language (Hindi/Telugu/Tamil) delivery testing</li>
                <li>SMS vs WhatsApp vs RCS channel routing</li>
              </ul>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold text-green-700 mb-2">Test Coverage</h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Concurrent action race conditions</li>
                <li>Webhook idempotency and dedup</li>
                <li>Session timeout boundary (30 min)</li>
                <li>TRAI DLT scrubbing and template matching</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
