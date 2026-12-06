import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import { apiClient } from "../common/apiClient";
import { petHealthService, propertyListingService, rolePresetService, surveyService } from "./modulesService";

describe("modulesService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("records and reads pet vaccinations and the office overview", async () => {
    await petHealthService.add(4, { vaccineName: "Rabies", givenOn: "2026-12-01", nextDueOn: "2027-12-01" });
    expect(apiClient.post).toHaveBeenCalledWith("/pets/4/vaccinations", { vaccineName: "Rabies", givenOn: "2026-12-01", nextDueOn: "2027-12-01" });
    await petHealthService.history(4);
    expect(apiClient.get).toHaveBeenCalledWith("/pets/4/vaccinations");
    await petHealthService.remove(4, 9);
    expect(apiClient.delete).toHaveBeenCalledWith("/pets/4/vaccinations/9");
    await petHealthService.overview();
    expect(apiClient.get).toHaveBeenCalledWith("/pets/vaccination-overview");
  });

  it("creates, answers, closes and reads surveys", async () => {
    await surveyService.create({ title: "Lifts", anonymous: true, questions: [{ prompt: "Which?", type: "SINGLE", options: ["A", "B"], required: true }] });
    expect(apiClient.post).toHaveBeenCalledWith("/surveys", expect.objectContaining({ title: "Lifts", anonymous: true }));
    await surveyService.respond(3, { 10: ["A"], 11: ["5"] });
    expect(apiClient.post).toHaveBeenCalledWith("/surveys/3/responses", { responses: { 10: ["A"], 11: ["5"] } });
    await surveyService.close(3);
    expect(apiClient.put).toHaveBeenCalledWith("/surveys/3/close", {});
    await surveyService.results(3);
    expect(apiClient.get).toHaveBeenCalledWith("/surveys/3/results");
  });

  it("searches listings with only the filters that are set", async () => {
    await propertyListingService.search({});
    expect(apiClient.get).toHaveBeenCalledWith("/property-listings");
    await propertyListingService.search({ kind: "RENT", maxPrice: "30000", minBedrooms: "", q: "balcony" });
    expect(apiClient.get).toHaveBeenCalledWith("/property-listings?kind=RENT&maxPrice=30000&q=balcony");
    await propertyListingService.close(8);
    expect(apiClient.put).toHaveBeenCalledWith("/property-listings/8/close", {});
  });

  it("lists and installs the ready-made roles", async () => {
    await rolePresetService.list();
    expect(apiClient.get).toHaveBeenCalledWith("/roles/presets");
    await rolePresetService.install("AUDITOR");
    expect(apiClient.post).toHaveBeenCalledWith("/roles/presets/AUDITOR/install", {});
  });
});
