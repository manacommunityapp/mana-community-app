import { describe, expect, it, vi } from "vitest";
import { apiClient } from "../common/apiClient";
import { eventService } from "./eventService";

describe("cultural registration check-in and cancel", () => {
  it("go through the shared API client, which adds the security headers", async () => {
    const patch = vi.spyOn(apiClient, "patch").mockResolvedValue(undefined as never);
    const post = vi.spyOn(apiClient, "post").mockResolvedValue(undefined as never);

    await eventService.checkInCulturalRegistration(7);
    await eventService.cancelCulturalRegistration(7, "Cancelled by admin");

    expect(patch).toHaveBeenCalledWith("/events/cultural/registrations/7/checkin");
    expect(post).toHaveBeenCalledWith("/events/cultural/registrations/7/cancel", { reason: "Cancelled by admin" });
    patch.mockRestore();
    post.mockRestore();
  });
});
