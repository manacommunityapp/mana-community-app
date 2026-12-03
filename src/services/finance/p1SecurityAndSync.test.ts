import { describe, it, expect, vi, beforeEach } from "vitest";

const memoryStore = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => (memoryStore.has(key) ? memoryStore.get(key)! : null),
  setItem: (key: string, value: string) => {
    memoryStore.set(key, String(value));
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => {
    memoryStore.clear();
  },
};

vi.stubGlobal("localStorage", mockLocalStorage);

vi.mock("../common/apiClient", () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../chat/stompClient", () => ({
  stompClient: {
    connected: false,
    onConnect: vi.fn(() => () => {}),
  },
}));

vi.mock("../sync/crashSafeQueue", () => ({
  crashSafeQueue: {
    subscribe: vi.fn(() => () => {}),
    rehydrateInFlight: vi.fn(async () => {}),
    getPending: vi.fn(async () => []),
    getConflicts: vi.fn(async () => []),
    enqueue: vi.fn(),
    drainFifo: vi.fn(async () => ({ applied: 0, conflicts: 0, skipped: 0 })),
  },
}));

import { apiClient } from "../common/apiClient";
import { communityFinanceService } from "./communityFinanceService";
import { manaBillsAutopayService } from "./manaBillsAutopayService";
import { offlineSyncService } from "../sync/offlineSyncService";
import { guardSyncOrchestrator } from "../sync/guardSyncOrchestrator";

describe("Priority 1 Finance Error Propagation & Scoped Client Storage", () => {
  beforeEach(() => {
    memoryStore.clear();
    vi.clearAllMocks();
  });

  it("returns null on 404 in getMyBill but rethrows 500/network failures", async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce({ response: { status: 404 } });
    await expect(communityFinanceService.getMyBill(10, "A-302")).resolves.toBeNull();

    vi.mocked(apiClient.get).mockRejectedValueOnce({ response: { status: 500 }, message: "Server down" });
    await expect(communityFinanceService.getMyBill(10, "A-302")).rejects.toMatchObject({
      response: { status: 500 },
    });
  });

  it("marks manaBillsAutopayService as local preview and isolates mandates per community/user", () => {
    expect(manaBillsAutopayService.isLocalSimulation).toBe(true);

    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 101, communityId: 1 }));
    expect(manaBillsAutopayService.getScopedStorageKeys().MANDATES).toBe("mana_mandates_v2:c_1_u_101");
    manaBillsAutopayService.authorizeNewMandate({
      billCategory: "MAINTENANCE",
      linkedBillTitle: "Community A Bill",
      provider: "UPI_AUTOPAY",
      accountRef: "alice@upi",
      bankName: "HDFC",
      maxAmountCap: 8000,
      frequency: "MONTHLY",
      authMethod: "UPI_PIN",
    });

    mockLocalStorage.setItem("mana_user", JSON.stringify({ id: 202, communityId: 2 }));
    expect(manaBillsAutopayService.getScopedStorageKeys().MANDATES).toBe("mana_mandates_v2:c_2_u_202");
    const otherUserMandates = manaBillsAutopayService.getMandates();
    expect(otherUserMandates.some((m) => m.accountRef === "alice@upi")).toBe(false);
  });

  it("isolates offlineSyncService queues and checkpoints across communities, users, and devices", () => {
    const scopeA = { communityId: 11, userId: 1001, deviceId: "gate-kiosk-1" };
    const scopeB = { communityId: 22, userId: 2002, deviceId: "gate-kiosk-2" };

    offlineSyncService.enqueueMutation(
      {
        entityType: "VISITOR_PASS",
        entityId: 501,
        operation: "UPDATE",
        payloadJson: JSON.stringify({ action: "CHECK_IN" }),
      },
      scopeA
    );
    offlineSyncService.setLastCheckpoint(99, scopeA);

    expect(offlineSyncService.getPendingQueue(scopeA)).toHaveLength(1);
    expect(offlineSyncService.getLastCheckpoint(scopeA)).toBe(99);
    expect(offlineSyncService.getPendingQueue(scopeB)).toHaveLength(0);
    expect(offlineSyncService.getLastCheckpoint(scopeB)).toBe(0);
  });

  it("rejects missing or zero user/community identity in guardSyncOrchestrator", async () => {
    const stopInvalid = guardSyncOrchestrator.start(0, 1, "guard-kiosk-1");
    stopInvalid();

    await guardSyncOrchestrator.reconcile(0, 1, "guard-kiosk-1");
    await guardSyncOrchestrator.reconcile(1, 0, "guard-kiosk-1");
    await guardSyncOrchestrator.reconcile(1, 1, "");

    expect(apiClient.post).not.toHaveBeenCalled();
  });
});
