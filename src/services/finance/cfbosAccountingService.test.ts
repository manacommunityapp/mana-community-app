import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

import { apiClient } from "../common/apiClient";
import { cfbosAccountingService } from "./cfbosAccountingService";

describe("cfbosAccountingService central reconciliation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("loads central accounting reconciliation report and triggers idempotent reconcile", async () => {
    await cfbosAccountingService.getReconciliationReport();
    expect(apiClient.get).toHaveBeenCalledWith("/cfbos/v1/accounting/reconciliation-report");

    await cfbosAccountingService.reconcileCentralAccounting();
    expect(apiClient.post).toHaveBeenCalledWith("/cfbos/v1/accounting/reconcile");
  });
});
