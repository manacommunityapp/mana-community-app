import type { Advances, CashBook, CashFlow, Collections, DayBook, Figures } from "../../../services/finance/statementsService";

export interface Table {
  columns: string[];
  rows: (string | number)[][];
  /** Figures shown above the table. */
  totals: [string, number][];
  warning?: string;
}

const LABELS: Record<string, string> = {
  totalIncome: "Total income", totalExpenditure: "Total expenditure", netSurplusDeficit: "Surplus or deficit",
  maintenanceCollections: "Maintenance collections", amenityBookings: "Amenity bookings", interestEarned: "Interest earned",
  otherIncome: "Other income", securityExpenses: "Security", housekeepingExpenses: "Housekeeping",
  electricityPowerExpenses: "Electricity and power", repairsMaintenanceExpenses: "Repairs and maintenance",
  administrativeExpenses: "Administration", totalAssets: "Total assets", operatingBankAccounts: "Bank and cash",
  sinkingFundFixedDeposits: "Fixed deposits", memberMaintenanceReceivables: "Due from members",
  securityDepositsWithUtilities: "Deposits with utilities", totalLiabilitiesAndReserves: "Total liabilities and reserves",
  sinkingFundReserve: "Sinking fund reserve", buildingRepairReserve: "Repair reserve", generalReserveSurplus: "General reserve",
  vendorPayables: "Owed to vendors", memberAdvanceCollections: "Member advances", outwardTaxableSupplies: "Taxable supplies",
  cgstCollected: "CGST collected", sgstCollected: "SGST collected", totalGstCollected: "Total GST collected",
  inwardEligibleItc: "Input tax credit", cgstItc: "CGST credit", sgstItc: "SGST credit", netGstPayable: "Net GST payable",
  tdsDeductedTotal: "TDS deducted",
};

/** A statement the server sends as named figures. */
export function figureTable(figures: Figures): Table {
  const rows = Object.entries(LABELS)
    .filter(([key]) => typeof figures[key] === "number")
    .map(([key, label]) => [label, figures[key] as number]);
  const assets = figures.totalAssets;
  const claims = figures.totalLiabilitiesAndReserves;
  const warning =
    typeof assets === "number" && typeof claims === "number" && Math.abs(assets - claims) > 0.5
      ? "This balance sheet does not balance: assets and liabilities with reserves differ. Check the ledger before relying on it."
      : undefined;
  return { columns: ["Head", "Amount"], rows, totals: [], warning };
}

export function dayBookTable(book: DayBook): Table {
  return {
    columns: ["Date", "Voucher", "Account", "Description", "Debit", "Credit"],
    rows: book.entries.map((e) => [e.date, e.voucherNumber ?? "", [e.accountCode, e.accountName].filter(Boolean).join(" "), e.description ?? "", e.debit, e.credit]),
    totals: [["Total debit", book.totalDebit], ["Total credit", book.totalCredit]],
    warning: Math.abs(book.totalDebit - book.totalCredit) > 0.5 ? "Debits and credits differ for this period." : undefined,
  };
}

export function cashBookTable(book: CashBook): Table {
  return {
    columns: ["Date", "Voucher", "Account", "Description", "Receipt", "Payment", "Balance"],
    rows: book.entries.map((e) => [e.date, e.voucherNumber ?? "", e.accountName ?? "", e.description ?? "", e.receipt, e.payment, e.runningBalance]),
    totals: [["Receipts", book.totalReceipts], ["Payments", book.totalPayments], ["Movement in period", book.closingBalance]],
  };
}

/** Money in is positive and money out negative; each group ends with its own total. */
export function cashFlowTable(report: CashFlow): Table {
  return {
    columns: ["Group", "Account", "Money in or out"],
    rows: report.sections.flatMap((section) => [
      ...section.lines.map((line) => [section.name, line.account, line.amount]),
      [section.name, "Total", section.total],
    ]),
    totals: [["Cash and bank at the start", report.opening], ["Change", report.netChange], ["At the end", report.closing]],
  };
}

export function collectionsTable(report: Collections): Table {
  return {
    columns: ["Date", "Flat", "Resident", "Invoice", "Received by", "Amount"],
    rows: report.receipts.map((r) => [r.date, r.flatNumber ?? "", r.residentName ?? "", r.invoiceNumber ?? "", r.method, r.amount]),
    totals: [["Collected", report.total]],
  };
}

export function advancesTable(report: Advances): Table {
  return {
    columns: ["Flat", "Resident", "Advance held"],
    rows: report.accounts.map((a) => [a.flatNumber ?? "", a.residentName ?? "", a.balance]),
    totals: [["Total advances", report.total]],
  };
}

export function toCsv(table: Table): string {
  const quote = (value: string | number) => {
    const text = String(value);
    // A leading =, +, - or @ would be run as a formula by spreadsheet programs.
    const safe = typeof value === "string" && /^[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [table.columns, ...table.rows].map((row) => row.map(quote).join(",")).join("\r\n");
}
