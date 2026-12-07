import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({ authenticatedFetch: vi.fn() }));

import { authenticatedFetch } from "../common/apiClient";
import { bankStatementService } from "./bankStatementService";

const file = new File(["a,b\n1,2\n"], "statement.csv", { type: "text/csv" });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("bankStatementService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("previews a file and sends only the columns that were chosen", async () => {
    vi.mocked(authenticatedFetch).mockResolvedValueOnce(json({ headers: ["Date"], sample: [] }));
    expect((await bankStatementService.preview(file)).headers).toEqual(["Date"]);
    expect(vi.mocked(authenticatedFetch).mock.calls[0][0]).toBe("/api/finance/treasury/reconciliation/csv/preview");

    vi.mocked(authenticatedFetch).mockResolvedValueOnce(json({ totalParsed: 3, autoMatchedCount: 1, unmatchedCount: 2, totalCreditAmount: 10, totalDebitAmount: 5, parsingNotes: [] }));
    await bankStatementService.import(file, { dateColumn: "Txn Date", creditColumn: "Deposit", debitColumn: "", referenceColumn: undefined });
    const [url, init] = vi.mocked(authenticatedFetch).mock.calls[1];
    expect(url).toBe("/api/finance/treasury/reconciliation/csv/upload");
    const sent = (init as RequestInit).body as FormData;
    expect(sent.get("dateColumn")).toBe("Txn Date");
    expect(sent.get("creditColumn")).toBe("Deposit");
    expect(sent.has("debitColumn")).toBe(false);
    expect(sent.has("referenceColumn")).toBe(false);
  });

  it("returns no saved columns when none were saved, and explains a failed import", async () => {
    vi.mocked(authenticatedFetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await bankStatementService.savedMapping()).toBeNull();
    vi.mocked(authenticatedFetch).mockResolvedValueOnce(json({ message: "The file has no column called \"X\"." }, 400));
    await expect(bankStatementService.import(file, { dateColumn: "X" })).rejects.toThrow("no column called");
  });

  it("sends a standard bank file to the existing upload", async () => {
    vi.mocked(authenticatedFetch).mockResolvedValueOnce(json({ totalParsed: 2, autoMatchedCount: 0, unmatchedCount: 2, totalCreditAmount: 5, totalDebitAmount: 1, parsingNotes: [] }));
    const done = await bankStatementService.importStandard(new File(["<x/>"], "s.xml", { type: "text/xml" }));
    expect(done.totalParsed).toBe(2);
    expect(vi.mocked(authenticatedFetch).mock.calls[0][0]).toBe("/api/finance/treasury/reconciliation/upload");
  });
});
