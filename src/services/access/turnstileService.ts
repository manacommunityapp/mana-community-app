import { apiClient } from "../common/apiClient";

export type TurnstileDirection = "ENTRY" | "EXIT" | "BIDIRECTIONAL";
export type TurnstileStatus = "ONLINE" | "OFFLINE" | "MAINTENANCE" | "LOCKDOWN";
export type BiometricPersonType = "RESIDENT" | "DOMESTIC_STAFF" | "VENDOR_WORKER" | "SECURITY_GUARD";
export type AccessDecision =
  | "GRANTED_OPEN"
  | "DENIED_UNENROLLED"
  | "DENIED_OUTSIDE_HOURS"
  | "DENIED_REVOKED"
  | "DENIED_LOCKDOWN";

export interface BiometricTurnstileDto {
  id: number;
  turnstileIdentifier: string;
  turnstileName: string;
  communityId: number;
  gateLocation: string;
  direction: TurnstileDirection;
  status: TurnstileStatus;
  relayUnlockMs: number;
  lastHeartbeat?: string;
}

export interface VerifyFaceRequest {
  turnstileIdentifier: string;
  faceImageBase64?: string;
  faceEmbeddingHash?: string;
  confidenceScore?: number;
  livenessScore?: number;
  snapshotUrl?: string;
  deviceId?: string;
  deviceSignature?: string;
  deviceTimestamp?: string;
}

export interface VerifyFaceResult {
  turnstileIdentifier: string;
  decision: AccessDecision;
  relayUnlock: boolean;
  relayUnlockDurationMs: number;
  personName: string;
  personType: BiometricPersonType;
  unitNumber?: string;
  confidenceScore: number;
  message: string;
}

export interface BiometricAccessLogDto {
  id: number;
  turnstileId: number;
  turnstileName: string;
  personName: string;
  personType: BiometricPersonType;
  unitNumber?: string;
  confidenceScore: number;
  accessDecision: AccessDecision;
  failureReason?: string;
  snapshotUrl?: string;
  timestamp: string;
}

export interface AccessLogPage {
  content: BiometricAccessLogDto[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface EnrollBiometricRequest {
  userId: number;
  communityId: number;
  personType: BiometricPersonType;
  personName: string;
  unitNumber?: string;
  faceImageBase64?: string;
  faceEmbeddingHash?: string;
  faceFeatureVersion?: string;
  timeWindowStart?: string;
  timeWindowEnd?: string;
  allowedDays?: string;
}

export type KioskPunchType = "CLOCK_IN" | "CLOCK_OUT" | "GATE_ACCESS" | "VISITOR_CHECKIN";

export interface OfflinePunchRecord {
  id: string;
  turnstileIdentifier: string;
  timestamp: string;
  faceImageBase64?: string;
  faceEmbeddingHash?: string;
  confidenceScore?: number;
  snapshotUrl?: string;
  punchType: KioskPunchType;
  personName?: string;
  personType?: BiometricPersonType;
  unitOrDept?: string;
  isLivenessVerified?: boolean;
  deviceId?: string;
  deviceSignature?: string;
  latitude?: number;
  longitude?: number;
  synced: boolean;
  syncedAt?: string;
  decision?: AccessDecision;
}

export interface KioskConfig {
  turnstileIdentifier: string;
  kioskName: string;
  mode: "TURNSTILE_GATE" | "STAFF_ATTENDANCE" | "VISITOR_KIOSK";
  minConfidenceThreshold: number;
  relayUnlockDurationMs: number;
  livenessDetectionEnabled: boolean;
  audioFeedbackEnabled: boolean;
  autoCaptureIntervalMs: number;
  offlineModeAllowed: boolean;
  adminPin: string;
}

export interface KioskAttestationCredentials {
  deviceId: string;
  turnstileIdentifier: string;
  deviceName: string;
  communityId: number;
  hmacSecret: string;
}

export interface VerifierStatus {
  configured: boolean;
  engine: string;
}

export interface KioskAttendancePunchRequest {
  turnstileIdentifier: string;
  faceImageBase64: string;
  punchType: KioskPunchType;
  snapshotUrl?: string;
  deviceTimestamp?: string;
  deviceTimestampRaw?: string;
  latitude?: number;
  longitude?: number;
  deviceId?: string;
  deviceSignature?: string;
}

export interface KioskAttendancePunchResult extends VerifyFaceResult {
  attendanceRecordId?: number;
  shiftName?: string;
  workHoursToday?: string;
  punchType: KioskPunchType;
  contractorAgencyName?: string;
  autoAssignedShift?: boolean;
  maskDetected?: boolean;
  live?: boolean;
}

const OFFLINE_STORAGE_KEY = "mana_kiosk_offline_punches";
const KIOSK_ATTESTATION_KEY = "mana_kiosk_device_credentials";

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export const turnstileService = {
  async getVerifierStatus(): Promise<VerifierStatus> {
    return apiClient.get<VerifierStatus>("/v1/access/turnstiles/verifier-status");
  },

  async attestKioskDevice(turnstileIdentifier: string, deviceName: string): Promise<KioskAttestationCredentials> {
    const creds = await apiClient.post<KioskAttestationCredentials>(
      `/v1/access/turnstiles/${encodeURIComponent(turnstileIdentifier)}/attest-device`,
      { deviceName }
    );
    localStorage.setItem(KIOSK_ATTESTATION_KEY, JSON.stringify(creds));
    return creds;
  },

  getStoredAttestation(): KioskAttestationCredentials | null {
    try {
      const raw = localStorage.getItem(KIOSK_ATTESTATION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  clearStoredAttestation(): void {
    localStorage.removeItem(KIOSK_ATTESTATION_KEY);
  },

  async signImageCapture(
    creds: KioskAttestationCredentials,
    turnstileIdentifier: string,
    timestampRaw: string,
    faceImageBase64: string
  ): Promise<string> {
    const imgHash = await sha256Hex(faceImageBase64);
    return hmacSha256Hex(creds.hmacSecret, `${turnstileIdentifier}|${timestampRaw}|${imgHash}`);
  },

  async signOfflineRecord(
    creds: KioskAttestationCredentials,
    turnstileIdentifier: string,
    punchId: string,
    timestampRaw: string,
    faceImageBase64: string
  ): Promise<string> {
    const imgHash = await sha256Hex(faceImageBase64);
    return hmacSha256Hex(creds.hmacSecret, `${turnstileIdentifier}|${punchId}|${timestampRaw}|${imgHash}`);
  },
  async getTurnstiles(communityId: number): Promise<BiometricTurnstileDto[]> {
    return apiClient.get<BiometricTurnstileDto[]>(`/v1/access/turnstiles/community/${communityId}`);
  },

  async enrollUser(req: EnrollBiometricRequest): Promise<void> {
    return apiClient.post<void>("/v1/access/turnstiles/enroll", req);
  },

  async verifyFace(req: VerifyFaceRequest): Promise<VerifyFaceResult> {
    return apiClient.post<VerifyFaceResult>("/v1/access/turnstiles/verify-face", req);
  },

  async recordKioskAttendance(req: KioskAttendancePunchRequest): Promise<KioskAttendancePunchResult> {
    return apiClient.post<KioskAttendancePunchResult>("/v1/access/turnstiles/kiosk-attendance", req);
  },

  async getAccessLogs(communityId: number, page = 0, size = 15): Promise<AccessLogPage> {
    return apiClient.get<AccessLogPage>(`/v1/access/turnstiles/logs/${communityId}?page=${page}&size=${size}`);
  },

  async updateStatus(turnstileId: number, status: TurnstileStatus): Promise<void> {
    return apiClient.put<void>(`/v1/access/turnstiles/${turnstileId}/status?status=${status}`, {});
  },

  // ── Offline Punch Queue Management ──────────────────────────────────────────
  getOfflinePunches(): OfflinePunchRecord[] {
    try {
      const raw = localStorage.getItem(OFFLINE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveOfflinePunch(punch: OfflinePunchRecord): void {
    try {
      const list = this.getOfflinePunches();
      list.push(punch);
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.error("Failed to save offline punch", e);
    }
  },

  clearSyncedOfflinePunches(): void {
    try {
      const remaining = this.getOfflinePunches().filter((p) => !p.synced);
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(remaining));
    } catch (e) {
      console.error("Failed to clear synced offline punches", e);
    }
  },

  async syncOfflinePunches(): Promise<{ synced: number; failed: number }> {
    const punches = this.getOfflinePunches().filter((p) => !p.synced);
    if (punches.length === 0) return { synced: 0, failed: 0 };

    let synced = 0;
    let failed = 0;

    try {
      // Send HMAC-signed batch to backend sync endpoint
      const result = await apiClient.post<{ syncedCount: number; failedCount: number }>(
        "/v1/access/turnstiles/sync-offline-punches",
        { punches }
      );
      synced = result.syncedCount ?? 0;
      failed = result.failedCount ?? Math.max(0, punches.length - synced);
    } catch {
      return { synced: 0, failed: punches.length };
    }

    if (synced === punches.length && failed === 0) {
      const remaining = this.getOfflinePunches().filter((item) => !punches.some((p) => p.id === item.id));
      localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(remaining));
    }

    return { synced, failed };
  },

  async getBiometricDeltasSince(communityId: number, sinceVersion = 0): Promise<any[]> {
    return apiClient.get<any[]>(`/v1/access/turnstiles/deltas/${communityId}?sinceVersion=${sinceVersion}`);
  },

  async revokeBiometricKillSwitch(userId: number, reason?: string): Promise<any> {
    return apiClient.post<any>(`/v1/access/turnstiles/revoke/${userId}`, { reason });
  },

  async evaluateApbSwipe(payload: {
    communityId?: number;
    zoneId?: string;
    credentialId: string;
    direction?: "ENTRY" | "EXIT";
    turnstileId?: string;
    irPersonsDetected?: number;
  }): Promise<any> {
    return apiClient.post<any>("/v1/access/turnstiles/apb-swipe", payload);
  },
};
