import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Badge, Button, Card, CardTitle, DataTable, DateField, EmptyState, Modal, NotificationBanner, ProfileSummary, cn } from "./index";

describe("@manacommunityapp/ui-kit", () => {
  it("joins class names and skips falsy values", () => {
    expect(cn("a", false, ["b", null, "c"], undefined)).toBe("a b c");
  });

  it("renders a loading button as disabled and busy", () => {
    const html = renderToStaticMarkup(<Button loading>Save</Button>);
    expect(html).toContain("disabled");
    expect(html).toContain('aria-busy="true"');
  });

  it("renders a dialog that can take the focus, between two stops that keep it inside", () => {
    const html = renderToStaticMarkup(<Modal open onClose={() => {}} title="New role">Name</Modal>);
    expect(html).toMatch(/<div tabindex="0"><\/div><div tabindex="-1" role="dialog" aria-modal="true".*<div tabindex="0"><\/div><\/div>$/s);
    expect(renderToStaticMarkup(<Modal open={false} onClose={() => {}} title="New role">Name</Modal>)).toBe("");
  });

  it("renders card, badge and table markup", () => {
    const html = renderToStaticMarkup(
      <Card>
        <CardTitle>Orders</CardTitle>
        <Badge variant="primary">New</Badge>
        <DataTable
          columns={[
            { key: "id", header: "Order" },
            { key: "total", header: "Total", cell: (row) => row.total.toFixed(2) },
          ]}
          rows={[{ id: "ORD-1", total: 250 }]}
        />
      </Card>,
    );
    expect(html).toContain("Orders");
    expect(html).toContain("ORD-1");
    expect(html).toContain("250.00");
  });

  it("renders table empty state when there are no rows", () => {
    const html = renderToStaticMarkup(
      <DataTable columns={[{ key: "id", header: "ID" }]} rows={[]} emptyState="Nothing here" />,
    );
    expect(html).toContain("Nothing here");
  });

  it("renders empty state title and description", () => {
    const html = renderToStaticMarkup(<EmptyState title="No orders yet" description="Orders will appear here." />);
    expect(html).toContain("No orders yet");
    expect(html).toContain("Orders will appear here.");
  });
  it("associates native date controls with their label and validation", () => {
    const html = renderToStaticMarkup(
      <DateField id="booking-date" label="Booking date" required min="2026-01-01" error="Select a date" />,
    );
    expect(html).toContain('for="booking-date"');
    expect(html).toContain('id="booking-date"');
    expect(html).toContain('type="date"');
    expect(html).toContain('min="2026-01-01"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="booking-date-message"');
    expect(html).toContain('id="booking-date-message"');
  });

  it("announces errors and success notifications with appropriate roles", () => {
    expect(renderToStaticMarkup(<NotificationBanner variant="error">Try again</NotificationBanner>)).toContain('role="alert"');
    const success = renderToStaticMarkup(<NotificationBanner variant="success" onDismiss={() => {}}>Saved</NotificationBanner>);
    expect(success).toContain('role="status"');
    expect(success).toContain('aria-label="Dismiss notification"');
  });

  it("renders profile initials and text without an external avatar", () => {
    const html = renderToStaticMarkup(<ProfileSummary name="Mana Resident" secondary="Community member" />);
    expect(html).toContain("MR");
    expect(html).toContain("Mana Resident");
    expect(html).toContain("Community member");
    expect(html).not.toContain("<img");
  });
});
