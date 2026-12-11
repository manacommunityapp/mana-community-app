import { describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { billingRulesService } from "./billingRulesService";

vi.mock("../common/apiClient", () => ({ apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

describe("billingRulesService", () => {
  it("marks a maintenance advance for the chosen resident", async () => {
    await billingRulesService.keepForMaintenance(42, 600);

    expect(apiClient.post).toHaveBeenCalledWith("/finance/advances/42/mark", { maintenanceAmount: 600 });
  });

  it("checks a credit file before uploading it", async () => {
    await billingRulesService.previewCredits("A-101,5,x");

    expect(apiClient.post).toHaveBeenCalledWith("/finance/bulk-credits/preview", { csv: "A-101,5,x" });
  });
});
