import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { eventNotificationService } from "../../../services/events/eventNotificationService";
import type { EventResponse } from "../../../services/events/eventService";
import { appealMessage, emailRegistrants, queuedMessage } from "./eventEmail";
import { EventMockProvider } from "./EventMockToggle";
import { AgendaNotificationModal } from "./EventsPrograms";
import { DEFAULT_BANK_CONFIG, EMPTY_BANK_CONFIG, SponsorshipAppealEmailModal } from "./EventsSponsors";

const answer = (recipients: number) => ({ recipients, status: "scheduled" }) as any;
const events = [{ id: 7, title: "Diwali Night" }, { id: 8, title: "Sports Day" }] as EventResponse[];

afterEach(() => vi.restoreAllMocks());

describe("emailRegistrants", () => {
  it("sends to everyone registered, with the subject on the first line", async () => {
    const sendNow = vi.spyOn(eventNotificationService, "sendNow").mockResolvedValue(answer(12));
    expect(await emailRegistrants(7, " Agenda\nupdate ", "Hello")).toBe(12);
    expect(sendNow).toHaveBeenCalledWith(7, expect.objectContaining({
      sendToAll: true, channels: ["email"], customMessage: "Subject: Agenda update\n\nHello",
    }));
  });

  it("passes on the server's refusal instead of reporting success", async () => {
    vi.spyOn(eventNotificationService, "sendNow").mockRejectedValue(new Error("Event not found"));
    await expect(emailRegistrants(7, "Hi", "Hello")).rejects.toThrow("Event not found");
  });

  it("is an error when nobody has registered", async () => {
    vi.spyOn(eventNotificationService, "sendNow").mockResolvedValue(answer(0));
    await expect(emailRegistrants(7, "Hi", "Hello")).rejects.toThrow("Nobody has registered");
  });
});

describe("queuedMessage", () => {
  it("never says sent before it is", () => {
    expect(queuedMessage(answer(3), true)).toContain("Sending to 3");
    expect(queuedMessage(answer(3), false)).toContain("Scheduled for the 3");
    expect(queuedMessage(answer(0), true)).toContain("nothing will be sent");
    expect(queuedMessage(answer(0), false)).toContain("whoever has by then");
  });
});

describe("appealMessage", () => {
  it("leaves out what the society has not set up", () => {
    const text = appealMessage({ eventName: "Diwali Night", packages: [], donationSchemes: [], bankConfig: EMPTY_BANK_CONFIG });
    expect(text).toContain("for Diwali Night.");
    expect(text).not.toMatch(/Bank|Account|UPI|Packages|Schemes|Contact/);
  });

  it("includes saved bank details", () => {
    const text = appealMessage({ packages: [], donationSchemes: [], bankConfig: { ...EMPTY_BANK_CONFIG, upiId: "ours@bank" } });
    expect(text).toContain("Bank Account Details:\nUPI ID: ours@bank");
    expect(text).not.toContain("IFSC");
  });
});

describe("email dialogs", () => {
  const appeal = (list: EventResponse[], bankConfig = EMPTY_BANK_CONFIG) => renderToStaticMarkup(
    <EventMockProvider>
      <SponsorshipAppealEmailModal isOpen onClose={vi.fn()} events={list} packages={[]} donationSchemes={[]} bankConfig={bankConfig} />
    </EventMockProvider>,
  );

  it("asks which event when there are several, and offers no audience it cannot reach", () => {
    const html = appeal(events);
    expect(html).toContain('<option value="" selected="">Choose an event</option>');
    expect(html).not.toContain("Mailing Lists");
    expect(html).toContain("No bank or UPI details are saved");
    expect(html).not.toContain(DEFAULT_BANK_CONFIG.accountNumber);
  });

  it("picks the only event", () => {
    expect(appeal([events[0]])).toContain('<option value="7" selected="">Diwali Night</option>');
  });

  it("cannot send an agenda for an event that is not saved yet", () => {
    const html = renderToStaticMarkup(<AgendaNotificationModal isOpen onClose={vi.fn()} eventName="Draft" />);
    expect(html).toContain("Save the event first");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[\s\S]*Send Email Notification/);
  });
});
