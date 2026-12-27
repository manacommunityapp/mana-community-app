import { useState } from "react";
import { eventNotificationService, type ScheduledNotificationResponse } from "../../../services/events/eventNotificationService";
import type { BankPaymentConfig, DonationSchemeConfig, SponsorPackageConfig } from "./EventsSponsors";

/** What to tell the organiser. The server sends in the background, so an accepted request is not yet a sent message. */
export function queuedMessage({ recipients }: Pick<ScheduledNotificationResponse, "recipients">, sendNow: boolean): string {
  if (recipients === 0) {
    return sendNow
      ? "Nobody has registered for this event yet, so nothing will be sent."
      : "Scheduled. Nobody has registered yet, so it goes to whoever has by then.";
  }
  return sendNow
    ? `Sending to ${recipients} registered. The notification history shows when it has gone out.`
    : `Scheduled for the ${recipients} registered so far, and anyone who registers before then.`;
}

/** Emails everyone registered for an event and returns how many that is. Throws when it cannot. */
export async function emailRegistrants(eventId: number, subject: string, message: string): Promise<number> {
  const { recipients } = await eventNotificationService.sendNow(eventId, {
    eventId,
    type: "custom",
    channels: ["email"],
    sendToAll: true,
    // The server reads the subject from the first line, so it must stay on one line.
    customMessage: `Subject: ${subject.replace(/\s+/g, " ").trim()}\n\n${message}`,
  });
  if (recipients === 0) throw new Error("Nobody has registered for this event yet, so there is no one to email.");
  return recipients;
}

export function useEventEmail(eventId?: number | null) {
  const [sending, setSending] = useState(false);
  const [queuedFor, setQueuedFor] = useState<number | null>(null);
  const [error, setError] = useState("");

  const send = async (subject: string, message: string) => {
    if (!eventId) return;
    setSending(true);
    setError("");
    try {
      setQueuedFor(await emailRegistrants(eventId, subject, message));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "The email was not sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return { sending, queuedFor, error, send };
}

/** The appeal text. Leaves out whatever the society has not set up, so no blank or sample bank details are sent. */
export function appealMessage({ eventName, packages, donationSchemes, bankConfig }: {
  eventName?: string;
  packages: SponsorPackageConfig[];
  donationSchemes: DonationSchemeConfig[];
  bankConfig: BankPaymentConfig;
}): string {
  const lines = (title: string, rows: string[]) => (rows.length > 0 ? `${title}:\n${rows.join("\n")}` : "");
  const bank = [
    ["Account Name", bankConfig.accountName],
    ["Bank", bankConfig.bankName],
    ["Account No", bankConfig.accountNumber],
    ["IFSC", bankConfig.ifscCode],
    ["UPI ID", bankConfig.upiId],
  ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);

  return [
    "Dear Member / Partner,",
    `We cordially invite you to become an official Sponsor or Donor for ${eventName || "our upcoming event"}.`,
    lines("Sponsorship Packages Available", packages.map(p =>
      `- ${p.name} Sponsor: ${p.price}${p.perks.length > 0 ? ` (${p.perks.join(", ")})` : ""}`)),
    lines("Donation Schemes", donationSchemes.map(d => `- ${d.title}: ${d.amount}`)),
    lines("Bank Account Details", bank),
    lines("Payment Contact Persons", bankConfig.contacts.map(c =>
      `- ${c.name} (${c.role})${c.flatNo ? `: ${c.flatNo}` : ""} — Ph: ${c.phone}`)),
    "Thank you for your generous support!",
    "Best regards,\nMana Community Event Committee",
  ].filter(Boolean).join("\n\n");
}
