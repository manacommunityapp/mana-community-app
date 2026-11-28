export type OemVendor =
  | 'XIAOMI_MIUI'
  | 'VIVO_ORIGINOS'
  | 'OPPO_COLOROS'
  | 'SAMSUNG_ONEUI'
  | 'STOCK_ANDROID'
  | 'APPLE_IOS';

export type AppLifecycleState =
  | 'FOREGROUND'
  | 'BACKGROUND'
  | 'KILLED_APP'
  | 'ANDROID_DOZE'
  | 'OEM_BATTERY_SAVER';

export interface OemWakeupEvaluationResult {
  oemVendor: OemVendor;
  appState: AppLifecycleState;
  payloadCompliant: boolean;
  reliablePushWakeup: boolean;
  recommendedFallbackChannel: string;
  requiredTransportHeaders: Record<string, string>;
  diagnostics: string[];
}

export interface ChannelMatrixProbeResult {
  fcmDozeCompliant: boolean;
  apnsVoipConfigured: boolean;
  resolvedChannel: 'WEBRTC_VOIP' | 'GSM_PSTN_IVR' | 'FLASH_SMS_WHATSAPP';
  resolvedOutcome: 'APPROVED' | 'DENIED' | 'PENDING_RESPONSE';
  failoverReason?: string | null;
  cascadeAuditLog: string[];
}

export interface FamilyResolutionRaceResult {
  callId: string;
  winningDeviceId: string;
  winningDecision: string;
  secondAttemptRejected: boolean;
  stillRingingDeviceCount: number;
  missedCallBadgesCreated: number;
  dismissalLatencyMs: number;
}
