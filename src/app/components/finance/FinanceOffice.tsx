import { useCallback, useEffect, useState } from "react";
import { officeService, type BillingSettings, type CodSummary, type LateFee, type OfflinePaymentClaim } from "../../../services/finance/officeService";
import { FixedDeposits, PettyCash } from "./FinanceBooks";
import { BulkUpload, CashCountView, ContraTransfer, DuesByHeadView, OpenBillsView } from "./LedgerTools";
import { BankStatementImport, StandardStatementImport } from "./BankStatementImport";
import { Advances, BulkCredits, Discounts, GstRates } from "./BillingRules";
import { LocalOffersAdmin } from "./LocalOffersAdmin";
import { AccountPosting, Unreconciled } from "./AccountPosting";
import { BudgetVsActual, EmailReports } from "./FinanceReports";
import { LedgerComparison } from "./LedgerComparison";
import { BillingPlans, ChequeRegister, CreditNoteReport, Defaulters, FlatStatementView, PositionReport, SocietyDeposits } from "./FinanceAutomation";

type Tab = "queue" | "settings" | "late" | "plans" | "refundable" | "position" | "defaulters" | "cheques" | "statement" | "credits" | "deposits" | "cash" | "contra" | "bulk" | "heads" | "count" | "cod" | "bills" | "bank" | "gst" | "discounts" | "advances" | "bulkcredits" | "offers" | "posting" | "unreconciled" | "budget" | "emails" | "ledgers";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const iso = (date: Date) => date.toISOString().slice(0, 10);

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function FinanceOffice() {
  const [tab, setTab] = useState<Tab>("queue");
  const tabs: { id: Tab; name: string }[] = [
    { id: "queue", name: "Offline payments" },
    { id: "settings", name: "Billing settings" },
    { id: "late", name: "Late fees" },
    { id: "plans", name: "Monthly billing" },
    { id: "refundable", name: "Flat deposits" },
    { id: "position", name: "Dues & deposits" },
    { id: "defaulters", name: "Defaulters" },
    { id: "cheques", name: "Cheques" },
    { id: "statement", name: "Flat statement" },
    { id: "credits", name: "Credit notes" },
    { id: "heads", name: "Dues by head" },
    { id: "contra", name: "Cash & bank transfers" },
    { id: "bulk", name: "Bulk upload" },
    { id: "count", name: "Cash count" },
    { id: "cod", name: "COD cash" },
    { id: "bills", name: "Unpaid bills" },
    { id: "bank", name: "Bank statement" },
    { id: "gst", name: "GST rates" },
    { id: "discounts", name: "Discounts" },
    { id: "advances", name: "Advances" },
    { id: "bulkcredits", name: "Bulk credits" },
    { id: "offers", name: "Local offers" },
    { id: "deposits", name: "Fixed deposits" },
    { id: "cash", name: "Petty cash" },
    { id: "posting", name: "Post to accounts" },
    { id: "unreconciled", name: "Unreconciled" },
    { id: "budget", name: "Budget vs actual" },
    { id: "emails", name: "Email reports" },
    { id: "ledgers", name: "Old vs new ledger" },
  ];
  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-bold text-slate-900">Finance office</h1>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? button : quiet} onClick={() => setTab(t.id)}>
            {t.name}
          </button>
        ))}
      </div>
      {tab === "queue" && <OfflineQueue />}
      {tab === "settings" && <SettingsPanel />}
      {tab === "late" && <LateFees />}
      {tab === "plans" && <BillingPlans />}
      {tab === "refundable" && <SocietyDeposits />}
      {tab === "position" && <PositionReport />}
      {tab === "defaulters" && <Defaulters />}
      {tab === "cheques" && <ChequeRegister />}
      {tab === "statement" && <FlatStatementView />}
      {tab === "credits" && <CreditNoteReport />}
      {tab === "heads" && <DuesByHeadView />}
      {tab === "contra" && <ContraTransfer />}
      {tab === "bulk" && <BulkUpload />}
      {tab === "count" && <CashCountView />}
      {tab === "cod" && <CodCashRegister />}
      {tab === "bills" && <OpenBillsView />}
      {tab === "gst" && <GstRates />}
      {tab === "discounts" && <Discounts />}
      {tab === "advances" && <Advances />}
      {tab === "bulkcredits" && <BulkCredits />}
      {tab === "offers" && <LocalOffersAdmin />}
      {tab === "bank" && (
        <div className="space-y-4">
          <BankStatementImport />
          <StandardStatementImport />
        </div>
      )}
      {tab === "deposits" && <FixedDeposits />}
      {tab === "cash" && <PettyCash />}
      {tab === "posting" && <AccountPosting />}
      {tab === "unreconciled" && <Unreconciled />}
      {tab === "budget" && <BudgetVsActual />}
      {tab === "emails" && <EmailReports />}
      {tab === "ledgers" && <LedgerComparison />}
    </div>
  );
}

function OfflineQueue() {
  const [status, setStatus] = useState<"PENDING" | "ALL">("PENDING");
  const [claims, setClaims] = useState<OfflinePaymentClaim[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => officeService.claims(status === "PENDING" ? "PENDING" : undefined).then(setClaims).catch((e) => setMessage(reason(e, "Could not load payments."))),
    [status],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (claim: OfflinePaymentClaim, approved: boolean) => {
    setBusy(true);
    try {
      await officeService.decideClaim(claim.id, approved, notes[claim.id]);
      setMessage(approved ? "Payment verified and booked." : "Payment rejected.");
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold">Payments residents say they made outside the app</h2>
        <select aria-label="Show" className={field} value={status} onChange={(e) => setStatus(e.target.value as "PENDING" | "ALL")}>
          <option value="PENDING">Waiting to be checked</option>
          <option value="ALL">All</option>
        </select>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {claims.length === 0 && <p className="text-sm text-slate-500">Nothing here.</p>}
      {claims.map((c) => (
        <div key={c.id} className="border-t border-slate-100 pt-3 text-sm space-y-1">
          <p className="font-semibold">
            {rupees(c.amount)} · {c.mode.toLowerCase()} · {c.residentName}{c.flatNumber ? ` (${c.flatNumber})` : ""}
            <span className="font-normal text-slate-500"> · paid {c.paidOn} · {c.status.toLowerCase()}</span>
          </p>
          <p className="text-slate-500">
            Invoice #{c.invoiceId}{c.referenceNo ? ` · ref ${c.referenceNo}` : ""}{c.note ? ` · ${c.note}` : ""}
          </p>
          {c.proofUrl && <a href={c.proofUrl} target="_blank" rel="noreferrer" className="text-indigo-600 underline">View proof</a>}
          {c.decisionNote && <p className="text-slate-500">Note: {c.decisionNote}</p>}
          {c.status === "PENDING" && (
            <div className="flex flex-wrap gap-2 pt-1">
              <input aria-label="Note" className={`${field} flex-1 min-w-48`} placeholder="Note (needed to reject)" value={notes[c.id] ?? ""}
                onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} />
              <button type="button" className={button} disabled={busy} onClick={() => decide(c, true)}>Verify and book</button>
              <button type="button" className={quiet} disabled={busy || !(notes[c.id] ?? "").trim()} onClick={() => decide(c, false)}>Reject</button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

const blankSettings: BillingSettings = {
  vacantFlatsPayerEmail: "", societyName: "", address: "", gstin: "", gstRegistered: null, annualTurnover: null, gstTurnoverThreshold: 2000000,
  footerText: "", upiId: "", showUpiQr: false, autoUseAdvance: false,
  lateFeeType: "NONE", lateFeeValue: 0, lateFeeGraceDays: 0, lateFeeCap: null, lateFeeDueDays: 15,
};

function SettingsPanel() {
  const [form, setForm] = useState<BillingSettings>(blankSettings);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    officeService.settings().then((s) => setForm({ ...blankSettings, ...s })).catch((e) => setMessage(reason(e, "Could not load settings.")));
  }, []);

  const text = (key: "societyName" | "address" | "gstin" | "footerText" | "upiId" | "vacantFlatsPayerEmail", label: string, wide = false) => (
    <label className={`block text-xs font-semibold text-slate-600 ${wide ? "w-full" : ""}`}>
      {label}
      <input className={`${field} mt-1 w-full`} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  const save = async () => {
    setBusy(true);
    try {
      setForm({ ...blankSettings, ...(await officeService.saveSettings(form)) });
      setMessage("Saved.");
    } catch (e) {
      setMessage(reason(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const applyAdvances = async () => {
    setBusy(true);
    try {
      const done = await officeService.applyAdvances();
      setMessage(`Set ${rupees(done.applied)} of advances against ${done.invoices} invoice${done.invoices === 1 ? "" : "s"} for ${done.residents} resident${done.residents === 1 ? "" : "s"}.`);
    } catch (e) {
      setMessage(reason(e, "Could not apply advances."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      <section className={card}>
        <h2 className="text-sm font-bold">Invoice letterhead and payment QR</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {text("societyName", "Society name on invoices")}
          {text("gstin", "GSTIN")}
          <label className="block text-xs font-semibold text-slate-600">
            GST registration status
            <select
              className={`${field} mt-1 w-full`}
              value={form.gstRegistered === null ? "" : String(form.gstRegistered)}
              onChange={(e) => setForm({
                ...form,
                gstRegistered: e.target.value === "" ? null : e.target.value === "true",
              })}
            >
              <option value="">Auto (from GSTIN or turnover above threshold)</option>
              <option value="true">Registered for GST</option>
              <option value="false">Not registered</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-600">
              Annual turnover (₹)
              <input
                type="number"
                min={0}
                step="1000"
                placeholder="e.g. 1500000"
                className={`${field} mt-1 w-full`}
                value={form.annualTurnover ?? ""}
                onChange={(e) => setForm({
                  ...form,
                  annualTurnover: e.target.value === "" ? null : Number(e.target.value),
                })}
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              GST turnover threshold (₹)
              <input
                type="number"
                min={1}
                step="1000"
                placeholder="2000000"
                className={`${field} mt-1 w-full`}
                value={form.gstTurnoverThreshold ?? ""}
                onChange={(e) => setForm({
                  ...form,
                  gstTurnoverThreshold: e.target.value === "" ? null : Number(e.target.value),
                })}
              />
            </label>
          </div>
          {text("address", "Address", true)}
          {text("footerText", "Footer line", true)}
          {text("upiId", "Society UPI ID (name@bank)")}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.showUpiQr} onChange={(e) => setForm({ ...form, showUpiQr: e.target.checked })} />
          Print a UPI payment QR for the amount due on each invoice
        </label>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Flats with no owner</h2>
        <p className="text-xs text-slate-500">
          When a bill run includes vacant flats, a flat with no owner on record is billed to this account, such as the
          builder's. Left empty, those flats are listed as not billed.
        </p>
        {text("vacantFlatsPayerEmail", "Email of the account to bill")}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Late fee</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-slate-600">
            Charge
            <select className={`${field} mt-1 block`} value={form.lateFeeType} onChange={(e) => setForm({ ...form, lateFeeType: e.target.value as BillingSettings["lateFeeType"] })}>
              <option value="NONE">No late fee</option>
              <option value="FIXED">A fixed amount</option>
              <option value="PERCENT">A percentage of what is owed</option>
            </select>
          </label>
          {form.lateFeeType !== "NONE" && (
            <>
              <label className="text-xs font-semibold text-slate-600">
                {form.lateFeeType === "FIXED" ? "Amount (₹)" : "Percent"}
                <input type="number" min={0} className={`${field} mt-1 block w-28`} value={form.lateFeeValue}
                  onChange={(e) => setForm({ ...form, lateFeeValue: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Grace days
                <input type="number" min={0} className={`${field} mt-1 block w-24`} value={form.lateFeeGraceDays}
                  onChange={(e) => setForm({ ...form, lateFeeGraceDays: Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Cap (₹, optional)
                <input type="number" min={0} className={`${field} mt-1 block w-28`} value={form.lateFeeCap ?? ""}
                  onChange={(e) => setForm({ ...form, lateFeeCap: e.target.value === "" ? null : Number(e.target.value) })} />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Days to pay the fee
                <input type="number" min={1} max={90} className={`${field} mt-1 block w-24`} value={form.lateFeeDueDays}
                  onChange={(e) => setForm({ ...form, lateFeeDueDays: Number(e.target.value) })} />
              </label>
            </>
          )}
        </div>
        <p className="text-xs text-slate-500">A late fee is raised once for each invoice still unpaid after its due date plus the grace days, as an invoice of its own. No GST is added.</p>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Advances</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.autoUseAdvance} onChange={(e) => setForm({ ...form, autoUseAdvance: e.target.checked })} />
          Set a resident's advance (wallet balance) against their unpaid invoices every day, oldest first
        </label>
        <button type="button" className={quiet} disabled={busy} onClick={applyAdvances}>Set advances against invoices now</button>
      </section>

      <button type="button" className={button} disabled={busy} onClick={save}>Save settings</button>
    </div>
  );
}

function LateFees() {
  const today = new Date();
  const [from, setFrom] = useState(iso(new Date(today.getTime() - 90 * 86400000)));
  const [to, setTo] = useState(iso(today));
  const [fees, setFees] = useState<LateFee[]>([]);
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => officeService.lateFees(from, to).then(setFees).catch((e) => setMessage(reason(e, "Could not load late fees."))),
    [from, to],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <div className="flex flex-wrap items-end gap-2">
        <h2 className="text-sm font-bold mr-auto">Late fees raised</h2>
        <input aria-label="From" type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input aria-label="To" type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} />
        <button type="button" className={quiet} disabled={busy}
          onClick={() => run(async () => { const r = await officeService.assessLateFees(); setMessage(`${r.raised} late fee${r.raised === 1 ? "" : "s"} raised.`); }, "")}>
          Raise today's late fees now
        </button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {fees.length === 0 && <p className="text-sm text-slate-500">No late fees in this period.</p>}
      {fees.map((f) => (
        <div key={f.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm">
          <span className="mr-auto">
            <strong>{rupees(f.amount)}</strong> on invoice #{f.sourceInvoiceId} · {f.assessedOn} · {f.status.toLowerCase()}
            {f.waiveReason ? ` (${f.waiveReason})` : ""}
          </span>
          {f.status === "ASSESSED" && (
            <>
              <input aria-label="Reason" className={field} placeholder="Reason to waive" value={reasons[f.id] ?? ""}
                onChange={(e) => setReasons({ ...reasons, [f.id]: e.target.value })} />
              <button type="button" className={quiet} disabled={busy || !(reasons[f.id] ?? "").trim()}
                onClick={() => run(() => officeService.waiveLateFee(f.id, reasons[f.id]), "Late fee waived.")}>
                Waive
              </button>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

function CodCashRegister() {
  const [summary, setSummary] = useState<CodSummary | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [handedIn, setHandedIn] = useState("");
  const [depositRef, setDepositRef] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await officeService.codSummary();
      setSummary(data);
    } catch (e) {
      setMessage(reason(e, "Could not load COD cash register."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const selectedRecords = (summary?.records ?? []).filter((r) => selected.includes(r.id));
  const riderSelectedIds = selectedRecords.filter((r) => r.status === "COLLECTED_BY_RIDER").map((r) => r.id);
  const bankSelectedIds = selectedRecords
    .filter((r) => r.status === "REMITTED_TO_HUB" || r.status === "VERIFIED_SHORT")
    .map((r) => r.id);

  const handleRemit = async () => {
    const cash = Number(handedIn);
    if (!riderSelectedIds.length || Number.isNaN(cash) || cash < 0) return;
    setBusy(true);
    try {
      const res = await officeService.remitCodBatch(riderSelectedIds, cash, notes || undefined);
      setMessage(
        `Hand-in ${res.batchRef}: handed in ${rupees(res.remittedTotal)} vs expected ${rupees(res.expectedTotal)}` +
          (res.varianceAmount !== 0 ? ` (variance ${rupees(res.varianceAmount)})` : ""),
      );
      setSelected([]);
      setHandedIn("");
      setNotes("");
      await load();
    } catch (e) {
      setMessage(reason(e, "Could not record rider COD hand-in."));
    } finally {
      setBusy(false);
    }
  };

  const handleDeposit = async () => {
    if (!bankSelectedIds.length) return;
    setBusy(true);
    try {
      const res = await officeService.depositCodToBank(bankSelectedIds, depositRef || undefined, notes || undefined);
      setMessage(`Deposited ${rupees(res.depositedTotal)} to bank (ref ${res.bankDepositRef}).`);
      setSelected([]);
      setDepositRef("");
      setNotes("");
      await load();
    } catch (e) {
      setMessage(reason(e, "Could not record COD bank deposit."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={card}>
      <h2 className="text-sm font-bold">COD cash collections, rider hand-in &amp; bank deposit</h2>
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-lg bg-amber-50 p-2">
            <div className="text-slate-500">With riders ({summary.pendingWithRidersCount})</div>
            <div className="font-bold">{rupees(summary.pendingWithRiders)}</div>
          </div>
          <div className="rounded-lg bg-blue-50 p-2">
            <div className="text-slate-500">Ready for bank ({summary.readyForBankDepositCount})</div>
            <div className="font-bold">{rupees(summary.readyForBankDeposit)}</div>
          </div>
          <div className="rounded-lg bg-rose-50 p-2">
            <div className="text-slate-500">Shortage variance</div>
            <div className="font-bold">{rupees(summary.totalShortageVariance)}</div>
          </div>
          <div className="rounded-lg bg-emerald-50 p-2">
            <div className="text-slate-500">Deposited to bank</div>
            <div className="font-bold">{rupees(summary.depositedToBankTotal)}</div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
        <input aria-label="Cash handed in" type="number" step="0.01" className={field} placeholder="Cash handed in (₹)"
          value={handedIn} onChange={(e) => setHandedIn(e.target.value)} />
        <input aria-label="Bank deposit ref" className={field} placeholder="Bank slip / deposit ref"
          value={depositRef} onChange={(e) => setDepositRef(e.target.value)} />
        <input aria-label="COD notes" className={field} placeholder="Notes / shortage reason"
          value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button type="button" className={button} disabled={busy || riderSelectedIds.length === 0 || !handedIn} onClick={handleRemit}>
          Verify rider hand-in ({riderSelectedIds.length})
        </button>
        <button type="button" className={quiet} disabled={busy || bankSelectedIds.length === 0} onClick={handleDeposit}>
          Deposit to bank ({bankSelectedIds.length})
        </button>
      </div>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      {(summary?.records ?? []).length === 0 && <p className="text-sm text-slate-500">No COD collections recorded yet.</p>}
      {(summary?.records ?? []).map((r) => (
        <label key={r.id} className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2 text-sm cursor-pointer">
          <input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />
          <span className="mr-auto">
            <strong>{rupees(r.expectedAmount)}</strong> · {r.orderDomain} {r.orderReference ?? `#${r.orderId}`}
            {r.riderName ? ` · Rider: ${r.riderName}` : ""} · {r.status.replaceAll("_", " ").toLowerCase()}
            {r.varianceAmount < 0 ? ` (short ${rupees(Math.abs(r.varianceAmount))})` : ""}
          </span>
        </label>
      ))}
    </section>
  );
}
