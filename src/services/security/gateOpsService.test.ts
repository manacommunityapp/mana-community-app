import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

import { apiClient } from "../common/apiClient";
import { gateOpsService } from "./gateOpsService";

describe("gateOpsService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("asks for, approves and cancels material passes", async () => {
    await gateOpsService.materialPasses();
    expect(apiClient.get).toHaveBeenCalledWith("/gate/material-passes");
    await gateOpsService.requestMaterialPass({ direction: "OUT", description: "Sofa", expectedDate: "2026-12-07" });
    expect(apiClient.post).toHaveBeenCalledWith("/gate/material-passes", { direction: "OUT", description: "Sofa", expectedDate: "2026-12-07" });
    await gateOpsService.decideMaterialPass(4, false, "not today");
    expect(apiClient.put).toHaveBeenCalledWith("/gate/material-passes/4/decision", { approved: false, note: "not today" });
    await gateOpsService.cancelMaterialPass(4);
    expect(apiClient.put).toHaveBeenCalledWith("/gate/material-passes/4/cancel", {});
  });

  it("logs utility vehicles and reads the log for a range", async () => {
    await gateOpsService.vehicleLog("2026-12-01", "2026-12-07");
    expect(apiClient.get).toHaveBeenCalledWith("/gate/utility-vehicles?from=2026-12-01&to=2026-12-07");
    await gateOpsService.logVehicleEntry({ vehicleType: "GARBAGE", vehicleNumber: "KA01AB1234" });
    expect(apiClient.post).toHaveBeenCalledWith("/gate/utility-vehicles", { vehicleType: "GARBAGE", vehicleNumber: "KA01AB1234" });
    await gateOpsService.logVehicleExit(9);
    expect(apiClient.put).toHaveBeenCalledWith("/gate/utility-vehicles/9/exit", {});
  });

  it("sets up patrol checkpoints and renews a tag", async () => {
    await gateOpsService.addCheckpoint("Lobby", "");
    expect(apiClient.post).toHaveBeenCalledWith("/safety/patrol/checkpoint-setup", { name: "Lobby", location: undefined });
    await gateOpsService.setCheckpointActive(2, false);
    expect(apiClient.put).toHaveBeenCalledWith("/safety/patrol/checkpoint-setup/2", { active: false });
    await gateOpsService.renewCheckpointTag(2);
    expect(apiClient.post).toHaveBeenCalledWith("/safety/patrol/checkpoint-setup/2/new-tag", {});
  });
});
