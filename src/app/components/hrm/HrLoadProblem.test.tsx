import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HrLoadProblem } from "./HrLoadProblem";

const refused = Object.assign(new Error("Manager access required"), { status: 403 });

describe("HrLoadProblem", () => {
  it("says who can see the page when the server refuses", () => {
    const html = renderToStaticMarkup(<HrLoadProblem error={refused} allowed="employees" onRetry={vi.fn()} />);
    expect(html).toContain("have access to this");
    expect(html).toContain("Only employees of this organisation can see it");
    expect(html).not.toContain("<button");
  });

  it("offers another try for any other problem", () => {
    const html = renderToStaticMarkup(<HrLoadProblem error={new Error("The server is not answering")} onRetry={vi.fn()} />);
    expect(html).not.toContain("have access to this");
    expect(html).toContain("The server is not answering");
    expect(html).toContain("<button");
  });
});
