import { apiClient } from "../common/apiClient";
import { crashSafeQueue, type GuardWalEntry, type DrainSummary } from "./crashSafeQueue";

export type SyncEntityType =
  | "VISITOR_PASS"
  | "EXPRESS_DELIVERY"
  | "PARKING_ENTRY"
  | "SOS_TRIGGER"
  | "HELPDESK_TICKET"
  | "EV_SESSION"
  | "GENERAL";

export type SyncOperation = "CREATE" | "UPDATE" | "DELETE";
export type SyncStatus = "APPLIED" | "CONFLICT_SERVER_WINS" | "REJECTED";

export interface ClientMutationItem {
  clientMutationId: string;
  entityType: SyncEntityType;
  entityId?: number;
  operation: SyncOperation;
  payloadJson: string;
  clientTimestamp: string;
  retryCount?: number;
}

export interface PushSyncBatchRequest {
  userId: number;
  deviceId: string;
  communityId: number;
  clientAppVersion?: string;
  lastKnownChangeId?: number;
  mutations: ClientMutationItem[];
}

export interface MutationSyncAck {
  clientMutationId: string;
  serverChangeId?: number;
  entityId?: number;
  status: SyncStatus;
  message?: string;
}

export interface PushSyncBatchResult {
  deviceId: string;
  totalProcessed: number;
  appliedCount: number;
  conflictCount: number;
  newCheckpointChangeId: number;
  acks: MutationSyncAck[];
}

export interface PullSyncRequest {
  userId: number;
  deviceId: string;
  communityId: number;
  sinceChangeId: number;
}

export interface SyncChangeItemDto {
  changeId: number;
  entityType: SyncEntityType;
  entityId?: number;
  operation: SyncOperation;
  payloadJson: string;
  serverTimestamp: string;
  version: number;
}

export interface PullSyncResponse {
  latestChangeId: number;
  hasMore: boolean;
  changes: SyncChangeItemDto[];
}

const QUEUE_STORAGE_PREFIX = "mana_offline_sync_queue";
const CHECKPOINT_PREFIX = "mana_sync_checkpoint_id";

export interface SyncStorageScope {
  userId?: number;
  communityId?: number;
  deviceId?: string;
}

function resolveDefaultScope(): SyncStorageScope {
  try {
    const rawUser = localStorage.getItem("mana_user");
    const deviceId = localStorage.getItem("mana_guard_device_id") || undefined;
    if (!rawUser) return { deviceId };
    const parsed = JSON.parse(rawUser) as { id?: number; communityId?: number };
    return {
      userId: typeof parsed.id === "number" ? parsed.id : undefined,
      communityId: typeof parsed.communityId === "number" ? parsed.communityId : undefined,
      deviceId,
    };
  } catch {
    return {};
  }
}

function buildScopeSuffix(scope?: SyncStorageScope): string {
  const effective = scope ?? resolveDefaultScope();
  const c = effective.communityId && effective.communityId > 0 ? effective.communityId : 0;
  const u = effective.userId && effective.userId > 0 ? effective.userId : 0;
  const d = effective.deviceId ? effective.deviceId.replace(/[^a-zA-Z0-9_-]/g, "_") : "default";
  return `${c}_${u}_${d}`;
}

function getQueueStorageKey(scope?: SyncStorageScope): string {
  return `${QUEUE_STORAGE_PREFIX}:${buildScopeSuffix(scope)}`;
}

function getCheckpointStorageKey(scope?: SyncStorageScope): string {
  return `${CHECKPOINT_PREFIX}:${buildScopeSuffix(scope)}`;
}

export const offlineSyncService = {
  getPendingQueue(scope?: SyncStorageScope): ClientMutationItem[] {
    try {
      const data = localStorage.getItem(getQueueStorageKey(scope));
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  enqueueMutation(
    mutation: Omit<ClientMutationItem, "clientMutationId" | "clientTimestamp">,
    scope?: SyncStorageScope
  ): ClientMutationItem {
    const item: ClientMutationItem = {
      ...mutation,
      clientMutationId: "mut_" + Math.random().toString(36).substring(2, 11) + "_" + Date.now(),
      clientTimestamp: new Date().toISOString(),
      retryCount: 0,
    };

    const queue = this.getPendingQueue(scope);
    queue.push(item);
    localStorage.setItem(getQueueStorageKey(scope), JSON.stringify(queue));
    return item;
  },

  clearQueue(scope?: SyncStorageScope): void {
    localStorage.removeItem(getQueueStorageKey(scope));
  },

  removeQueueItem(mutationId: string, scope?: SyncStorageScope): void {
    const queue = this.getPendingQueue(scope).filter((item) => item.clientMutationId !== mutationId);
    localStorage.setItem(getQueueStorageKey(scope), JSON.stringify(queue));
  },

  getLastCheckpoint(scope?: SyncStorageScope): number {
    const val = localStorage.getItem(getCheckpointStorageKey(scope));
    return val ? parseInt(val, 10) : 0;
  },

  setLastCheckpoint(id: number, scope?: SyncStorageScope): void {
    localStorage.setItem(getCheckpointStorageKey(scope), id.toString());
  },

  async pushBatch(userId: number, communityId: number, deviceId: string): Promise<PushSyncBatchResult | null> {
    const scope: SyncStorageScope = { userId, communityId, deviceId };
    const queue = this.getPendingQueue(scope);
    if (queue.length === 0) return null;

    const payload: PushSyncBatchRequest = {
      userId,
      deviceId,
      communityId,
      clientAppVersion: "2.4.0-mobile",
      lastKnownChangeId: this.getLastCheckpoint(scope),
      mutations: queue,
    };

    const result = await apiClient.post<PushSyncBatchResult>("/v1/sync/push", payload);

    if (result && result.acks) {
      const successfulIds = new Set(
        result.acks.filter((a) => a.status === "APPLIED").map((a) => a.clientMutationId)
      );

      const remaining = queue.filter((item) => !successfulIds.has(item.clientMutationId));
      localStorage.setItem(getQueueStorageKey(scope), JSON.stringify(remaining));

      if (result.newCheckpointChangeId) {
        this.setLastCheckpoint(result.newCheckpointChangeId, scope);
      }
    }

    return result;
  },

  async pullDelta(userId: number, communityId: number, deviceId: string): Promise<PullSyncResponse> {
    const scope: SyncStorageScope = { userId, communityId, deviceId };
    const req: PullSyncRequest = {
      userId,
      deviceId,
      communityId,
      sinceChangeId: this.getLastCheckpoint(scope),
    };

    const res = await apiClient.post<PullSyncResponse>("/v1/sync/pull", req);
    if (res && res.latestChangeId) {
      this.setLastCheckpoint(res.latestChangeId, scope);
    }
    return res;
  },

  /**
   * Crash-Safe WAL Enqueue (IndexedDB autoIncrement `seqId` in browser).
   */
  async enqueueDurableMutation(
    mutation: Omit<ClientMutationItem, "clientMutationId" | "clientTimestamp">
  ): Promise<GuardWalEntry> {
    return crashSafeQueue.enqueue(mutation);
  },

  /**
   * Drains the IndexedDB WAL strictly in FIFO `seqId ASC` order under a Web Lock.
   */
  async pushDurableFifo(
    userId: number,
    communityId: number,
    deviceId: string
  ): Promise<DrainSummary> {
    const scope: SyncStorageScope = { userId, communityId, deviceId };
    return crashSafeQueue.drainFifo(async (entry) => {
      const payload: PushSyncBatchRequest = {
        userId,
        deviceId,
        communityId,
        clientAppVersion: "2.4.0-web-kiosk",
        lastKnownChangeId: this.getLastCheckpoint(scope),
        mutations: [
          {
            clientMutationId: entry.clientMutationId,
            entityType: entry.entityType,
            entityId: entry.entityId,
            operation: entry.operation,
            payloadJson: entry.payloadJson,
            clientTimestamp: entry.clientTimestamp,
            retryCount: entry.retryCount,
          },
        ],
      };

      try {
        const res = await apiClient.post<PushSyncBatchResult>("/v1/sync/push", payload);
        if (res?.newCheckpointChangeId) {
          this.setLastCheckpoint(res.newCheckpointChangeId, scope);
        }
        const ack = res?.acks?.[0];
        if (!ack || ack.status === "APPLIED") {
          return { outcome: "APPLIED" };
        }
        return {
          outcome: "CONFLICT",
          errorMessage: ack.message ?? `Conflict status: ${ack.status}`,
        };
      } catch (err: unknown) {
        const httpStatus = (err as { response?: { status?: number } })?.response?.status;
        if (httpStatus === 409 || httpStatus === 400 || httpStatus === 404 || httpStatus === 422) {
          return {
            outcome: "CONFLICT",
            errorMessage: err instanceof Error ? err.message : `Rejected by server (HTTP ${httpStatus})`,
          };
        }
        return {
          outcome: "RETRYABLE_ERROR",
          errorMessage: err instanceof Error ? err.message : "Network or server error",
        };
      }
    });
  },
};
