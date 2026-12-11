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

  it("looks up a group, confirms visitors at the tower and runs the amenity desk", async () => {
    await gateOpsService.lookupGroup(" ab12 ");
    expect(apiClient.get).toHaveBeenCalledWith("/visitors/group-invites/gate/ab12");
    await gateOpsService.admitGroupGuest(7, 70);
    expect(apiClient.put).toHaveBeenCalledWith("/visitors/group-invites/7/guests/70/check-in", {});
    await gateOpsService.awaitingTower(" A- ");
    expect(apiClient.get).toHaveBeenCalledWith("/visitor-passes/awaiting-tower?flatPrefix=A-");
    await gateOpsService.confirmAtTower(3);
    expect(apiClient.put).toHaveBeenCalledWith("/visitor-passes/3/tower-arrival", {});
    await gateOpsService.amenityToday();
    expect(apiClient.get).toHaveBeenCalledWith("/resource-booking/bookings/gate/today");
    await gateOpsService.amenityCheckIn("BK-1");
    expect(apiClient.put).toHaveBeenCalledWith("/resource-booking/bookings/gate/BK-1/check-in", {});
    await gateOpsService.amenityCheckOut("BK-1");
    expect(apiClient.put).toHaveBeenCalledWith("/resource-booking/bookings/gate/BK-1/check-out", {});
  });

  it("reads and sets the attendance zone", async () => {
    await gateOpsService.attendanceZone();
    expect(apiClient.get).toHaveBeenCalledWith("/v1/hr/attendance/zone");
    await gateOpsService.setAttendanceZone({ latitude: 12.97, longitude: 77.59, radiusMeters: 200 });
    expect(apiClient.put).toHaveBeenCalledWith("/v1/hr/attendance/zone", { latitude: 12.97, longitude: 77.59, radiusMeters: 200 });
  });

  it("reads and sets the parking limit per flat", async () => {
    await gateOpsService.parkingLimit();
    expect(apiClient.get).toHaveBeenCalledWith("/parking/limit");
    await gateOpsService.setParkingLimit(2);
    expect(apiClient.put).toHaveBeenCalledWith("/parking/limit", { perFlat: 2 });
    await gateOpsService.setParkingLimit(null);
    expect(apiClient.put).toHaveBeenLastCalledWith("/parking/limit", { perFlat: null });
  });
});
