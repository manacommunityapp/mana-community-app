import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../common/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

import { apiClient } from "../common/apiClient";
import { officeService } from "./officeService";

describe("officeService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reports an offline payment and lets the office verify or reject it", async () => {
    await officeService.submitClaim({ invoiceId: 4, mode: "CHEQUE", amount: 2000, referenceNo: "000123", paidOn: "2026-12-07" });
    expect(apiClient.post).toHaveBeenCalledWith("/finance/offline-payments", { invoiceId: 4, mode: "CHEQUE", amount: 2000, referenceNo: "000123", paidOn: "2026-12-07" });
    await officeService.claims("PENDING");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/offline-payments?status=PENDING");
    await officeService.claims();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/offline-payments");
    await officeService.decideClaim(9, false, "no such cheque");
    expect(apiClient.put).toHaveBeenCalledWith("/finance/offline-payments/9/decision", { approved: false, note: "no such cheque" });
  });

  it("reads and saves billing settings and works with late fees and advances", async () => {
    await officeService.settings();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/billing-settings");
    await officeService.lateFees("2026-09-01", "2026-12-07");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/billing-settings/late-fees?from=2026-09-01&to=2026-12-07");
    await officeService.waiveLateFee(3, "hospitalised");
    expect(apiClient.put).toHaveBeenCalledWith("/finance/billing-settings/late-fees/3/waive", { reason: "hospitalised" });
    await officeService.assessLateFees();
    expect(apiClient.post).toHaveBeenCalledWith("/finance/billing-settings/late-fees/assess", {});
    await officeService.applyAdvances();
    expect(apiClient.post).toHaveBeenCalledWith("/finance/billing-settings/apply-advances", {});
  });

  it("keeps the fixed deposit register and petty cash book", async () => {
    await officeService.fixedDeposits();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/books/fixed-deposits");
    await officeService.closeFixedDeposit(2, "2027-01-02", 107000);
    expect(apiClient.put).toHaveBeenCalledWith("/finance/books/fixed-deposits/2/close", { closedOn: "2027-01-02", received: 107000 });
    await officeService.pettyCash("2026-12-01", "2026-12-07");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/books/petty-cash?from=2026-12-01&to=2026-12-07");
    await officeService.voidPettyCash(5, "paid twice");
    expect(apiClient.put).toHaveBeenCalledWith("/finance/books/petty-cash/5/void", { reason: "paid twice" });
  });

  it("manages monthly billing plans, the deposit register and the position report", async () => {
    await officeService.billingPlans();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/plans");
    await officeService.addBillingPlan({ name: "Monthly", ratePerSqft: 2.5, billingDay: 5 });
    expect(apiClient.post).toHaveBeenCalledWith("/finance/automation/plans", { name: "Monthly", ratePerSqft: 2.5, billingDay: 5 });
    await officeService.setBillingPlanActive(4, false);
    expect(apiClient.put).toHaveBeenCalledWith("/finance/automation/plans/4/active", { active: false });
    await officeService.runBillingPlan(4);
    expect(apiClient.post).toHaveBeenCalledWith("/finance/automation/plans/4/run", {});
    await officeService.societyDeposits("HELD");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/deposits?status=HELD");
    await officeService.societyDeposits();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/deposits");
    await officeService.refundDeposit(7, { deductions: 500, deductionReason: "tile" });
    expect(apiClient.put).toHaveBeenCalledWith("/finance/automation/deposits/7/refund", { deductions: 500, deductionReason: "tile" });
    await officeService.position();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/position");
  });

  it("reads the defaulters report", async () => {
    await officeService.aging();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/aging?onlyOverdue=true");
    await officeService.aging(false, "2026-12-31");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/aging?onlyOverdue=false&asOn=2026-12-31");
  });

  it("keeps the cheque register: record, deposit, clear and bounce", async () => {
    await officeService.cheques("IN_HAND");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/cheques?status=IN_HAND");
    await officeService.cheques();
    expect(apiClient.get).toHaveBeenLastCalledWith("/finance/cheques");
    await officeService.recordCheque({ flatNo: "A-1", amount: 2500, chequeNumber: "000123" });
    expect(apiClient.post).toHaveBeenCalledWith("/finance/cheques", { flatNo: "A-1", amount: 2500, chequeNumber: "000123" });
    await officeService.depositCheque(3);
    expect(apiClient.put).toHaveBeenCalledWith("/finance/cheques/3/deposit", {});
    await officeService.clearCheque(3);
    expect(apiClient.put).toHaveBeenCalledWith("/finance/cheques/3/clear", {});
    await officeService.bounceCheque(3, "insufficient funds");
    expect(apiClient.put).toHaveBeenCalledWith("/finance/cheques/3/bounce", { remarks: "insufficient funds" });
  });

  it("reads credit notes and one flat's statement", async () => {
    await officeService.creditNotes();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/credit-notes");
    await officeService.flatStatement(" A-1 ", "2026-11-01", "2026-12-01");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/statement?flat=A-1&from=2026-11-01&to=2026-12-01");
  });

  it("moves money between cash and bank, uploads entries in bulk and reads dues by head", async () => {
    await officeService.cashAndBank();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/ledger/cash-and-bank");
    await officeService.contra({ fromCode: "1001", toCode: "1002", amount: 5000 });
    expect(apiClient.post).toHaveBeenCalledWith("/finance/ledger/contra", { fromCode: "1001", toCode: "1002", amount: 5000 });
    await officeService.bulkEntries([{ date: "2026-12-01", debitCode: "1001", creditCode: "4001", amount: 300 }], false);
    expect(apiClient.post).toHaveBeenCalledWith("/finance/ledger/bulk", { rows: [{ date: "2026-12-01", debitCode: "1001", creditCode: "4001", amount: 300 }], commit: false });
    await officeService.duesByHead();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/dues-by-head");
  });

  it("reads collections by head and keeps the cash count", async () => {
    await officeService.collectionsByHead("2026-11-01", "2026-11-30");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/collections-by-head?from=2026-11-01&to=2026-11-30");
    await officeService.cashCounts();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/ledger/cash-count");
    await officeService.recordCashCount(12500, "plumber paid");
    expect(apiClient.post).toHaveBeenCalledWith("/finance/ledger/cash-count", { counted: 12500, note: "plumber paid" });
  });

  it("lists unpaid bills one by one", async () => {
    await officeService.openBills();
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/open-bills");
    await officeService.openBills("2026-11");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/automation/open-bills?month=2026-11");
  });

  it("reads COD cash summary, reconciles rider hand-ins, and records bank deposits", async () => {
    await officeService.codSummary("COLLECTED_BY_RIDER");
    expect(apiClient.get).toHaveBeenCalledWith("/finance/cod/summary?status=COLLECTED_BY_RIDER");
    await officeService.remitCodBatch([1, 2], 450, "Rs 50 short - change pending");
    expect(apiClient.post).toHaveBeenCalledWith("/finance/cod/remit", {
      recordIds: [1, 2],
      cashHandedIn: 450,
      notes: "Rs 50 short - change pending",
    });
    await officeService.depositCodToBank([1, 2], "HDFC-SLIP-99", "Evening deposit");
    expect(apiClient.post).toHaveBeenCalledWith("/finance/cod/deposit-bank", {
      recordIds: [1, 2],
      bankDepositRef: "HDFC-SLIP-99",
      notes: "Evening deposit",
    });
  });
});
