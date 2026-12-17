import { stompClient } from "./stompClient";
import type { CommMessageView, SendMessagePayload } from "./commService";
import { generateClientUuid } from "./commService";

export type CommWsEventType =
  | "MESSAGE_SEND"
  | "MESSAGE_ACK"
  | "MESSAGE_NEW"
  | "MESSAGE_DELIVERED"
  | "MESSAGE_READ"
  | "TYPING_START"
  | "TYPING_STOP"
  | "USER_PRESENCE"
  | "MESSAGE_EDIT"
  | "MESSAGE_DELETE"
  | "REACTION_ADD"
  | "REACTION_REMOVE"
  | "SYNC_REQUEST"
  | "SYNC_COMPLETE";

export interface CommWsEnvelope<T = any> {
  eventType: CommWsEventType;
  eventId: string;
  conversationId?: string;
  messageId?: string;
  clientMessageId?: string;
  seqNo?: number;
  actorUserId?: number;
  timestamp: string;
  payload: T;
}

interface OutboxEntry {
  conversationId: string;
  payload: SendMessagePayload;
  queuedAt: number;
}

const OFFLINE_QUEUE_KEY = "mana_comm_offline_outbox_v1";

function loadQueue(): OutboxEntry[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OutboxEntry[]) : [];
  } catch {
    return [];
  }
}

function saveQueue(items: OutboxEntry[]) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items.slice(-100)));
  } catch {
    // ignore storage quota errors
  }
}

class CommWsService {
  private deviceId: string;

  constructor() {
    this.deviceId = `web_${generateClientUuid().slice(0, 12)}`;
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  subscribeUserStream(userId: number, handler: (env: CommWsEnvelope) => void): () => void {
    return stompClient.subscribe(`/topic/comm/user/${userId}`, (raw) => {
      if (raw && typeof raw === "object") {
        handler(raw as CommWsEnvelope);
      }
    });
  }

  subscribeConversation(conversationId: string, handler: (env: CommWsEnvelope) => void): () => void {
    return stompClient.subscribe(`/topic/comm/conversation/${conversationId}`, (raw) => {
      if (raw && typeof raw === "object") {
        handler(raw as CommWsEnvelope);
      }
    });
  }

  sendMessageWs(conversationId: string, message: SendMessagePayload): boolean {
    const clientMessageId = message.clientMessageId || generateClientUuid();
    const enriched = { ...message, clientMessageId };

    if (!stompClient.connected) {
      const q = loadQueue();
      q.push({ conversationId, payload: enriched, queuedAt: Date.now() });
      saveQueue(q);
      return false;
    }

    stompClient.publish("/app/comm/command", {
      eventType: "MESSAGE_SEND",
      conversationId,
      clientMessageId,
      deviceId: this.deviceId,
      message: enriched,
    });
    return true;
  }

  flushOfflineQueue(): number {
    if (!stompClient.connected) return 0;
    const queue = loadQueue();
    if (queue.length === 0) return 0;

    let sent = 0;
    const remaining: OutboxEntry[] = [];
    for (const item of queue) {
      try {
        stompClient.publish("/app/comm/command", {
          eventType: "MESSAGE_SEND",
          conversationId: item.conversationId,
          clientMessageId: item.payload.clientMessageId,
          deviceId: this.deviceId,
          message: item.payload,
        });
        sent++;
      } catch {
        remaining.push(item);
      }
    }
    saveQueue(remaining);
    return sent;
  }

  sendTyping(conversationId: string, typing: boolean) {
    if (!stompClient.connected) return;
    stompClient.publish("/app/comm/command", {
      eventType: typing ? "TYPING_START" : "TYPING_STOP",
      conversationId,
      deviceId: this.deviceId,
    });
  }

  sendDelivered(conversationId: string, messageId: string) {
    if (!stompClient.connected) return;
    stompClient.publish("/app/comm/command", {
      eventType: "MESSAGE_DELIVERED",
      conversationId,
      messageId,
      deviceId: this.deviceId,
    });
  }

  sendRead(conversationId: string, afterSeq: number, messageId?: string) {
    if (!stompClient.connected) return;
    stompClient.publish("/app/comm/command", {
      eventType: "MESSAGE_READ",
      conversationId,
      afterSeq,
      messageId,
      deviceId: this.deviceId,
    });
  }

  requestSync(conversationId: string, afterSeq: number) {
    if (!stompClient.connected) return;
    stompClient.publish("/app/comm/command", {
      eventType: "SYNC_REQUEST",
      conversationId,
      afterSeq,
      deviceId: this.deviceId,
    });
  }

  sendDeviceHeartbeat(viewingConversationId: string | null) {
    if (!stompClient.connected) return;
    stompClient.publish("/app/comm/device/heartbeat", {
      deviceId: this.deviceId,
      viewingConversationId,
    });
  }
}

export const commWsService = new CommWsService();
export type { CommMessageView };
