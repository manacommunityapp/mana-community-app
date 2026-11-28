import { describe, it, expect } from 'vitest';
import {
  evaluateAppUpdateGate,
  normalizeLegacyClientPayload,
  resolvePushOutageChannel,
} from './appVersionAndFallbackService';

describe('appVersionAndFallbackService (Production Readiness)', () => {
  it('enforces blocking critical force-update vs dismissible soft update', () => {
    expect(evaluateAppUpdateGate('3.1.0', '3.5.0', '4.2.0')).toEqual({
      enforcement: 'CRITICAL_FORCE_UPDATE',
      promptShown: true,
      blocking: true,
      canDismiss: false,
    });

    expect(evaluateAppUpdateGate('3.8.0', '3.5.0', '4.2.0')).toEqual({
      enforcement: 'SOFT_UPDATE_RECOMMENDED',
      promptShown: true,
      blocking: false,
      canDismiss: true,
    });
  });

  it('upcasts legacy 6-month-old JSON fields cleanly', () => {
    expect(
      normalizeLegacyClientPayload({
        flat_no: 'A-301',
        resident_id: '42',
        due_amt: '3250.75',
      }),
    ).toEqual({
      flatNumber: 'A-301',
      userId: 42,
      amount: 3250.75,
      schemaVersion: 'v1-compat',
    });
  });

  it('cascades delayed FCM push to VoIP/IVR call', () => {
    expect(resolvePushOutageChannel(7500, false)).toEqual({
      effectiveChannel: 'VOIP_THEN_IVR_CALL',
      fallbackTriggered: true,
    });
    expect(resolvePushOutageChannel(420, false)).toEqual({
      effectiveChannel: 'FCM_PUSH',
      fallbackTriggered: false,
    });
  });
});
