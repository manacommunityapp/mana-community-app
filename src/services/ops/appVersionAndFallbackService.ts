export type UpdateEnforcement =
  | 'UP_TO_DATE'
  | 'SOFT_UPDATE_RECOMMENDED'
  | 'CRITICAL_FORCE_UPDATE';

export interface AppVersionEvaluation {
  enforcement: UpdateEnforcement;
  promptShown: boolean;
  blocking: boolean;
  canDismiss: boolean;
}

export function compareSemVer(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .slice(0, 3)
      .map((n) => Number.parseInt(n.replace(/\D/g, '') || '0', 10));
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function evaluateAppUpdateGate(
  clientVersion: string,
  minCriticalVersion: string,
  recommendedVersion: string,
): AppVersionEvaluation {
  if (compareSemVer(clientVersion, minCriticalVersion) < 0) {
    return {
      enforcement: 'CRITICAL_FORCE_UPDATE',
      promptShown: true,
      blocking: true,
      canDismiss: false,
    };
  }
  if (compareSemVer(clientVersion, recommendedVersion) < 0) {
    return {
      enforcement: 'SOFT_UPDATE_RECOMMENDED',
      promptShown: true,
      blocking: false,
      canDismiss: true,
    };
  }
  return {
    enforcement: 'UP_TO_DATE',
    promptShown: false,
    blocking: false,
    canDismiss: true,
  };
}

export function normalizeLegacyClientPayload(payload: Record<string, unknown>) {
  return {
    flatNumber: String(payload.flatNumber ?? payload.flat_no ?? ''),
    userId: Number(payload.userId ?? payload.resident_id ?? 0),
    amount: Number(payload.amount ?? payload.due_amt ?? 0),
    schemaVersion: String(payload.schemaVersion ?? 'v1-compat'),
  };
}

export function resolvePushOutageChannel(latencyMs: number, hasError: boolean) {
  if (hasError || latencyMs > 5000) {
    return {
      effectiveChannel: 'VOIP_THEN_IVR_CALL' as const,
      fallbackTriggered: true,
    };
  }
  return {
    effectiveChannel: 'FCM_PUSH' as const,
    fallbackTriggered: false,
  };
}
