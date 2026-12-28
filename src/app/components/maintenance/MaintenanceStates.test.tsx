import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LoadProblem, NothingRecorded } from "./MaintenanceStates";

describe("LoadProblem", () => {
  it("says what went wrong and offers another try", () => {
    const html = renderToStaticMarkup(<LoadProblem error={new Error("The server is not answering")} onRetry={vi.fn()} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain("These records could not be loaded");
    expect(html).toContain("The server is not answering");
    expect(html).toContain("Try again");
    expect(html).not.toContain("out of date");
  });

  it("warns that figures still on screen may be out of date", () => {
    const html = renderToStaticMarkup(<LoadProblem error={null} onRetry={vi.fn()} showingOlder />);
    expect(html).toContain("may be out of date");
    expect(html).toContain("Check your connection");
  });
});

describe("NothingRecorded", () => {
  it("is not shown as a problem", () => {
    const html = renderToStaticMarkup(<NothingRecorded title="No generators registered yet" />);
    expect(html).toContain("No generators registered yet");
    expect(html).not.toContain("alert");
  });
});
