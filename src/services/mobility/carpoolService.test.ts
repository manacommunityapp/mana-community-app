import { describe, expect, it, vi, beforeEach } from "vitest";
import { apiClient } from "../common/apiClient";
import { carpoolService } from "./carpoolService";

describe("carpoolService alignment onto /mobility/carpool/offers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("maps Page<MobilityCarpoolOfferDto> from /mobility/carpool/offers into CarpoolRide[]", async () => {
    const getSpy = vi.spyOn(apiClient, "get").mockResolvedValue({
      content: [
        {
          id: 42,
          driverUserId: 7,
          driverName: "Kiran Rao",
          origin: "Gate 1",
          destination: "Manyata Tech Park",
          departureTime: "2026-12-09T03:00:00Z",
          totalSeats: 3,
          availableSeats: 2,
          pricePerSeat: 75,
          vehicleModel: "Honda City",
          vehicleNumber: "KA-01-AB-1234",
          status: "OPEN",
        },
      ],
    });

    const rides = await carpoolService.listRides({ destination: "Manyata" });

    expect(getSpy).toHaveBeenCalledWith("/mobility/carpool/offers", {
      params: { destination: "Manyata" },
    });
    expect(rides).toHaveLength(1);
    expect(rides[0]).toMatchObject({
      id: 42,
      driverId: 7,
      driverName: "Kiran Rao",
      costPerSeat: 75,
      vehiclePlate: "KA-01-AB-1234",
      availableSeats: 2,
    });
  });

  it("posts offer creation, seat join, and leave to live mobility endpoints", async () => {
    const postSpy = vi.spyOn(apiClient, "post").mockResolvedValue({
      id: 99,
      origin: "Mana",
      destination: "Whitefield",
      departureTime: "2026-12-09T09:00:00Z",
      totalSeats: 3,
      availableSeats: 3,
      pricePerSeat: 90,
      vehicleModel: "i20",
      vehicleNumber: "KA-05-XY-9999",
      status: "OPEN",
    });

    const created = await carpoolService.createRide({
      origin: "Mana",
      destination: "Whitefield",
      departureDate: "2026-12-09",
      departureTime: "09:00 AM",
      totalSeats: 3,
      costPerSeat: 90,
      vehicleModel: "i20",
      vehiclePlate: "KA-05-XY-9999",
    });

    expect(postSpy).toHaveBeenNthCalledWith(
      1,
      "/mobility/carpool/offers",
      expect.objectContaining({
        origin: "Mana",
        destination: "Whitefield",
        totalSeats: 3,
        pricePerSeat: 90,
        vehicleNumber: "KA-05-XY-9999",
      })
    );
    expect(created.id).toBe(99);

    await carpoolService.bookSeat(99, { seats: 2 });
    expect(postSpy).toHaveBeenNthCalledWith(2, "/mobility/carpool/offers/99/join", { seats: 2 });

    const res = await carpoolService.cancelBooking(99, 1);
    expect(postSpy).toHaveBeenNthCalledWith(3, "/mobility/journeys/offers/99/leave", {});
    expect(res).toEqual({ success: true });
  });
});
