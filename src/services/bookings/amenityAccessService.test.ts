import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

import { apiClient } from "../common/apiClient";
import { amenityAccessService } from "./amenityAccessService";

describe("amenityAccessService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("blocks and lifts residents", async () => {
    await amenityAccessService.block({ residentId: 4, wholeFlat: true, reason: "Damaged the net", until: "2027-01-01" });
    expect(apiClient.post).toHaveBeenCalledWith("/amenity-access/blocks", { residentId: 4, wholeFlat: true, reason: "Damaged the net", until: "2027-01-01" });
    await amenityAccessService.lift(9);
    expect(apiClient.put).toHaveBeenCalledWith("/amenity-access/blocks/9/lift", {});
    await amenityAccessService.blocks();
    expect(apiClient.get).toHaveBeenCalledWith("/amenity-access/blocks");
  });

  it("invites neighbours and answers invitations", async () => {
    await amenityAccessService.invite(77, [2, 3]);
    expect(apiClient.post).toHaveBeenCalledWith("/amenity-access/invites", { bookingId: 77, residentIds: [2, 3] });
    await amenityAccessService.mine();
    expect(apiClient.get).toHaveBeenCalledWith("/amenity-access/invites/mine");
    await amenityAccessService.respond(5, false);
    expect(apiClient.put).toHaveBeenCalledWith("/amenity-access/invites/5/respond", { accept: false });
    await amenityAccessService.forBooking(77);
    expect(apiClient.get).toHaveBeenCalledWith("/amenity-access/invites/booking/77");
  });
});
