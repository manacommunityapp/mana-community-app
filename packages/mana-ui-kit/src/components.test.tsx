import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Badge, Button, Card, CardTitle, DataTable, EmptyState, cn } from "./index";

describe("@manacommunityapp/ui-kit", () => {
  it("joins class names and skips falsy values", () => {
    expect(cn("a", false, ["b", null, "c"], undefined)).toBe("a b c");
  });

  it("renders a loading button as disabled and busy", () => {
    const html = renderToStaticMarkup(<Button loading>Save</Button>);
    expect(html).toContain("disabled");
    expect(html).toContain('aria-busy="true"');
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
});
