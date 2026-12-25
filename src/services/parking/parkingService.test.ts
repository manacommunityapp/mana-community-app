import { beforeEach, describe, expect, it, vi } from "vitest";
import * as ev from "./parkingEvService";
import { evChargingService } from "./evChargingService";
import { parkingService } from "./parkingService";
import { storeUser } from "../common/apiClient";

const stored = new Map<string, string>();
const storage = {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => void stored.set(key, value),
  removeItem: (key: string) => void stored.delete(key),
  key: () => null,
  length: 0,
};
vi.stubGlobal("localStorage", storage);
vi.stubGlobal("sessionStorage", storage);
vi.stubGlobal("document", { cookie: "XSRF-TOKEN=test" });
vi.stubGlobal("window", { location: { pathname: "/" }, addEventListener: vi.fn(), removeEventListener: vi.fn() });

const fetchMock = vi.fn();
const answer = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const slot = { slotNumber: "B1-P20" };
const vehicle = { numberPlate: "KA-05-EV-9999" };
const dates = { startDate: "2027-01-10", endDate: "2027-01-12" };
const swap = { targetSpotNumber: "P2", targetLevel: "B1", targetOwnerFlat: "A-204", reason: "Closer" };

const REQUESTS: Record<string, () => Promise<unknown>> = {
  "list slots": () => parkingService.getSlots(),
  "list available slots": () => parkingService.getAvailableSlots(),
  "create a slot": () => parkingService.createSlot(slot),
  "update a slot": () => parkingService.updateSlot(7, slot),
  "assign a slot": () => parkingService.assignSlot(7, 3),
  "release a slot": () => parkingService.releaseSlot(7),
  "delete a slot": () => parkingService.deleteSlot(7),
  "list vehicles": () => parkingService.getVehicles(),
  "list my vehicles": () => parkingService.getMyVehicles(),
  "register a vehicle": () => parkingService.registerVehicle(vehicle),
  "update a vehicle": () => parkingService.updateVehicle(5, vehicle),
  "delete a vehicle": () => parkingService.deleteVehicle(5),
  "list marketplace spots": () => parkingService.getMarketplaceListings(),
  "offer a spot": () =>
    parkingService.createMarketplaceListing({ spotNumber: "P1", level: "B1", pricingType: "DAILY_RATE", rateINR: 100, ...dates }),
  "list my spot bookings": () => parkingService.getMyMarketplaceBookings(),
  "book a spot": () => parkingService.bookMarketplaceSlot({ listingId: "1", vehicleNumber: "KA-1", ...dates }),
  "list swaps": () => parkingService.getSwapRequests(),
  "propose a swap": () => parkingService.createSwapRequest(swap),
  "list the waitlist": () => parkingService.getWaitlist(),
  "join the waitlist": () => parkingService.joinWaitlist("B1"),
  "list resident violations": () => parkingService.getViolations(),
  "report a resident violation": () =>
    parkingService.reportViolation({ spotNumber: "P1", level: "B1", offendingVehicleNumber: "KA-1", violationType: "WRONG_SLOT", remarks: "" }),
  "allocate a visitor bay": () =>
    ev.allocateVisitor({ vehicleNumber: "KA-1", vehicleType: "SUV", visitorName: "Asha", hostFlat: "B-2" }),
  "release a visitor bay": () => ev.releaseParking("KA-1"),
  "read the bay status": () => ev.getParkingStatus(),
  "list bays": () => ev.getBays(),
  "reserve a charger": () => ev.reserveCharger({ vehicleNumber: "KA-1" }),
  "end a charging session": () => ev.endSession(12),
  "stop overdue charging": () => ev.runAutoCutoff(),
  "list chargers": () => ev.getChargers(),
  "report a gate violation": () => ev.reportViolation({ vehicleNumber: "KA-1", violationType: "FIRE_LANE" }),
  "check a vehicle": () => ev.checkVehicle("KA-1"),
  "list gate violations": () => ev.getViolations(),
  "list hub chargers": () => evChargingService.getChargers(),
  "list my charging sessions": () => evChargingService.getMySessions(),
  "read a charger": () => evChargingService.getLiveTelemetry(3),
  "start charging": () => evChargingService.startSession({ chargerId: 3 }),
  "stop charging": () => evChargingService.stopSession(12, { finalMeterReading: 130 }),
  "reserve a hub charger": () =>
    evChargingService.bookStation({ chargerId: 3, vehicleNumber: "KA-1", date: "2027-01-10", startTime: "18:00", durationHours: 1 }),
};

describe("parking requests", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    storeUser({ userId: "3", communityId: 1, roles: ["ADMIN"] });
  });

  for (const [name, send] of Object.entries(REQUESTS)) {
    it.each([400, 403, 404])(`refused with %i: ${name} fails with the server's reason`, async (status: number) => {
      fetchMock.mockResolvedValueOnce(answer(status, { status, message: `Refused: ${name}.` }));
      await expect(send()).rejects.toMatchObject({ message: `Refused: ${name}.`, status });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  }

  it("fails with 501 for a feature the server has not got", async () => {
    fetchMock.mockResolvedValueOnce(answer(501, { status: 501, message: "Parking swap storage is not configured" }));
    await expect(parkingService.getSwapRequests()).rejects.toMatchObject({ status: 501 });
  });

  it("returns the server's records as they are", async () => {
    const records = [{ id: 9, numberPlate: "KA-05-EV-9999", status: "ACTIVE" }];
    fetchMock.mockResolvedValueOnce(answer(200, records));
    expect(await parkingService.getVehicles()).toEqual(records);
  });

  it("names no society unless asked to, so the server uses the signed-in person's own", async () => {
    fetchMock.mockImplementation(async () => answer(200, []));
    await ev.checkVehicle("KA-1");
    await ev.getParkingStatus();
    await ev.getBays();
    await ev.getChargers();
    await ev.getViolations();
    await ev.releaseParking("KA-1");
    for (const [url, init] of fetchMock.mock.calls) {
      expect(url).not.toContain("communityId");
      expect(String(init.body ?? "")).not.toContain("communityId");
    }
    await ev.checkVehicle("KA-1", 42);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/parking-ev/violation/check?communityId=42&vehicleNumber=KA-1");
  });
});
