// MaintenanceDues.tsx - Resident Maintenance Bill, Advance Wallet & Pay Now Flow
import React, { useState, useEffect } from "react";
import { Link } from "react-router";
import {
  CreditCard, Wallet, CheckCircle2, Clock, AlertTriangle, RefreshCw,
  Download, ChevronRight, ShieldCheck, ArrowDownRight, Layers, FileText, X, Zap
} from "lucide-react";
import { communityFinanceService } from "../../../services/finance/communityFinanceService";
import type { MaintenanceBill, CommunityReceipt, PaymentMode, AdvanceWallet } from "../../../services/finance/communityFinanceService";
import { maintenanceDuesService } from "../../../services/finance/maintenanceDuesService";
import type { MaintenanceDue } from "../../../services/finance/maintenanceDuesService";
import { personalFinanceService } from "../../../services/finance/personalFinanceService";
import { ManaPayCheckoutModal } from "../payments/unified/ManaPayCheckoutModal";
import { manaPayService } from "../../../services/payments/manaPayService";
import { unifiedPaymentService } from "../../../services/payments/unifiedPaymentService";
import { showError } from "../../../utils/ToastUtils";
import { OfflinePaymentForm } from "./OfflinePaymentForm";
import type { CreateManaPaymentIntentRequest, ManaPaymentRecord } from "../../../types/manaPay";

import { useAuth } from "../../../contexts/AuthContext";

/**
 * Projects a maintenance due (dues API) onto the richer MaintenanceBill shape the UI
 * renders, preserving any fields already known from the community-finance invoice.
 */
function mergeDueIntoBill(
  due: MaintenanceDue,
  base: MaintenanceBill | null,
  flatNumber: string,
  tower: string
): MaintenanceBill {
  const now = new Date();
  const paid = due.paidAmount ?? 0;
  return {
    id: String(due.id),
    billNumber: base?.billNumber ?? `MD-${due.id}`,
    flatNumber: due.unitNumber ?? base?.flatNumber ?? flatNumber,
    tower: base?.tower ?? tower,
    month: base?.month ?? now.getMonth() + 1,
    year: base?.year ?? now.getFullYear(),
    charges: base?.charges ?? [{ item: "Monthly Maintenance", amount: due.amount }],
    subtotal: base?.subtotal ?? due.amount,
    penaltyAmount: base?.penaltyAmount ?? 0,
    discountAmount: base?.discountAmount ?? 0,
    totalAmount: due.amount,
    paidAmount: paid,
    dueAmount: due.amount - paid,
    dueDate: due.dueDate,
    status: due.status,
    generatedAt: base?.generatedAt ?? now.toISOString(),
    paidAt: due.paidDate ?? base?.paidAt,
    receiptNumber: base?.receiptNumber,
    pdfUrl: base?.pdfUrl,
  };
}

export function MaintenanceDues() {
  const { user } = useAuth();
  const userFlat = user?.flatNumber || user?.flatNo || "302";
  const userTower = user?.tower || user?.block || "A";
  const communityId = user?.communityId;

  const [bill, setBill] = useState<MaintenanceBill | null>(null);
  const [wallet, setWallet] = useState<AdvanceWallet | null>(null);
  const [history, setHistory] = useState<MaintenanceBill[]>([]);
  const [statementFromDate, setStatementFromDate] = useState("");
  const [statementToDate, setStatementToDate] = useState("");
  const [statementStatus, setStatementStatus] = useState("");
  const [isDownloadingStatement, setIsDownloadingStatement] = useState(false);
  const [isLoadingBill, setIsLoadingBill] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  // Blank pays the whole balance; a smaller figure pays part of it.
  const [partAmount, setPartAmount] = useState("");
  const [manaPayOrderId, setManaPayOrderId] = useState<number | undefined>(undefined);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<CommunityReceipt | null>(null);
  const [recordedInMyMoney, setRecordedInMyMoney] = useState(false);

  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [useAdvanceWallet, setUseAdvanceWallet] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Load authoritative community-finance invoice + per-resident dues ledger.
  useEffect(() => {
    let cancelled = false;
    setIsLoadingBill(true);
    setLoadError(null);

    (async () => {
      const [financeBillRes, financeHistoryRes, financeWalletRes, duesRes] = await Promise.allSettled([
        communityId !== undefined
          ? communityFinanceService.getMyBill(communityId, userFlat)
          : Promise.resolve(null),
        communityId !== undefined
          ? communityFinanceService.getMyBillHistory(communityId, userFlat)
          : Promise.resolve([] as MaintenanceBill[]),
        communityId !== undefined
          ? communityFinanceService.getAdvanceWallet(communityId, userFlat)
          : Promise.resolve(null),
        maintenanceDuesService.getMyDues(),
      ]);

      if (cancelled) return;

      const apiBill = financeBillRes.status === "fulfilled" ? financeBillRes.value : null;
      const apiHistory = financeHistoryRes.status === "fulfilled" ? financeHistoryRes.value : [];
      const apiWallet = financeWalletRes.status === "fulfilled" ? financeWalletRes.value : null;

      let nextBill: MaintenanceBill | null = apiBill ?? null;
      let nextHistory: MaintenanceBill[] = apiHistory;

      if (duesRes.status === "fulfilled" && duesRes.value.content.length > 0) {
        const dues = duesRes.value.content;
        const current = dues.find((d) => d.status !== "PAID") ?? dues[0];
        nextBill = mergeDueIntoBill(current, nextBill, userFlat, userTower);
        nextHistory = dues.map((d) =>
          mergeDueIntoBill(d, apiHistory.find((h) => h.id === String(d.id)) ?? null, userFlat, userTower)
        );
      }

      const financeFailed = communityId !== undefined && financeBillRes.status === "rejected";
      const duesFailed = duesRes.status === "rejected";
      if (!nextBill && (duesFailed || financeFailed)) {
        setLoadError("Unable to load your maintenance dues right now. Please try again.");
      }

      setBill(nextBill);
      setHistory(nextHistory);
      setWallet(apiWallet);
      setIsLoadingBill(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [communityId, userFlat, userTower, reloadKey]);

  const payAmount = !bill ? 0 : partAmount.trim() ? Number(partAmount) : bill.dueAmount;
  const payAmountValid = payAmount > 0 && payAmount <= (bill?.dueAmount ?? 0);
  const otherUnpaid = history.filter((h) => h.id !== bill?.id).reduce((sum, h) => sum + Math.max(0, h.dueAmount ?? 0), 0);

  const handlePay = async () => {
    if (!bill) return;
    setIsProcessing(true);
    try {
      await maintenanceDuesService.recordPayment(Number(bill.id), {
        amount: bill.dueAmount,
        paymentMode,
      });
      setBill(prev => (prev ? { ...prev, status: "PAID", paidAmount: prev.totalAmount, dueAmount: 0 } : prev));
      setPaymentSuccess(true);
      setShowPayModal(false);
    } catch {
      // Fall back to the community-finance billing endpoint.
      if (communityId === undefined) {
        showError("Unable to complete payment right now. Please try again.");
        return;
      }
      try {
        const res = await communityFinanceService.recordPayment(bill.id, bill.dueAmount, paymentMode, communityId);
        setBill({ ...res.bill });
        setSelectedReceipt(res.receipt);
        setPaymentSuccess(true);
        setShowPayModal(false);
        setShowReceiptModal(true);
      } catch (fallbackErr: unknown) {
        const msg = fallbackErr instanceof Error ? fallbackErr.message : "Payment failed. Please try again.";
        showError(msg);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenReceipt = async (receiptNum?: string) => {
    if (!receiptNum) return;
    try {
      const r = await communityFinanceService.getReceipt(receiptNum);
      setSelectedReceipt(r);
      setShowReceiptModal(true);
    } catch {
      /* receipt unavailable — leave the modal closed */
    }
  };

  const handleDownloadStatement = async () => {
    if (statementFromDate && statementToDate && statementFromDate > statementToDate) {
      showError("Start date must be on or before end date.");
      return;
    }
    setIsDownloadingStatement(true);
    try {
      const blob = await maintenanceDuesService.downloadMyStatement({
        fromDate: statementFromDate || undefined,
        toDate: statementToDate || undefined,
        status: statementStatus || undefined,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "maintenance-statement.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      showError(error instanceof Error ? error.message : "Statement download failed.");
    } finally {
      setIsDownloadingStatement(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#1E1E36] p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            Resident Financial Portal
          </span>
          <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">
            My Maintenance Dues & Invoices
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Unit: <strong>Flat {userFlat} · Tower {userTower}</strong> · Account Ref: <span className="font-mono">BA-{user?.userId ? String(user.userId).slice(0, 8) : "0001"}{userFlat}</span>
          </p>
        </div>

        {/* Advance Wallet & Autopay Box */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/finance/bills"
            className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20 flex items-center gap-3 hover:border-amber-400 transition-all"
          >
            <div className="p-2 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/60"><Zap className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                Autopay Mandates
              </div>
              <div className="text-xs font-black text-amber-950 dark:text-white">Manage Schedules (Local Preview)</div>
            </div>
          </Link>

          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/40 bg-purple-50/50 dark:bg-purple-950/20 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-900/60"><Wallet className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] font-bold text-purple-700 dark:text-purple-300">Advance Wallet Balance</div>
              <div className="text-lg font-black text-purple-900 dark:text-white">{wallet ? `₹${wallet.balanceAmount.toLocaleString("en-IN")}` : "—"}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Current Active Bill Card / Error / Empty State ──────────────────────── */}
      {!bill ? (
        <div className="bg-white dark:bg-[#1E1E36] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xs">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 ${loadError ? "bg-red-50 text-red-500 dark:bg-red-950/40" : "bg-slate-50 dark:bg-slate-900/60 text-slate-400"}`}>
            {loadError ? <AlertTriangle className="w-7 h-7" /> : <FileText className="w-7 h-7" />}
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {isLoadingBill
              ? "Loading your maintenance bill…"
              : loadError
                ? "Could not load maintenance dues"
                : "No maintenance bill available"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
            {isLoadingBill
              ? "Fetching the current invoice for your unit."
              : loadError
                ? loadError
                : communityId === undefined
                  ? "Your account is not linked to a community yet, so no invoice can be loaded."
                  : `No current invoice was found for Flat ${userFlat} · Tower ${userTower}.`}
          </p>
          {loadError && !isLoadingBill && (
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          )}
        </div>
      ) : bill.status === "PAID" || bill.dueAmount === 0 ? (
        <div className="bg-white dark:bg-[#1E1E36] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xs">
          <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">All Maintenance Dues Paid!</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
            There are no outstanding dues for Flat {userFlat} · Tower {userTower}. You can review your past payment history and download receipts below.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#1E1E36] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-slate-900 dark:text-white">{bill.billNumber}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                  (bill.status as string) === "PAID" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" :
                  bill.status === "OVERDUE" ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" :
                  "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                }`}>
                  {bill.status}
                </span>
              </div>
              {otherUnpaid > 0 && (
                <p className="text-xs font-bold text-rose-600 mt-1">Also unpaid on other bills: ₹{otherUnpaid.toLocaleString("en-IN")}</p>
              )}
              <p className="text-xs text-slate-500 mt-1">
                Billing Period: <strong>{bill.month}/{bill.year}</strong> · Due Date: <strong>{new Date(bill.dueDate).toLocaleDateString()}</strong>
              </p>
            </div>

            <div className="flex items-center gap-3">
              {(bill.status as string) !== "PAID" ? (
                <>
                <label className="text-[11px] text-slate-500">
                  Amount to pay
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    max={bill.dueAmount}
                    placeholder={String(bill.dueAmount)}
                    value={partAmount}
                    onChange={(event) => setPartAmount(event.target.value)}
                    className="mt-1 block w-28 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </label>
                <button
                  disabled={!payAmountValid}
                  onClick={async () => {
                    try {
                      const order = await unifiedPaymentService.createOrder({
                        communityId: (user as any)?.communityId,
                        gateway: "MANA_PAY",
                        referenceType: "MAINTENANCE_BILL",
                        referenceId: Number(bill.id) || 1,
                        amount: payAmount,
                      });
                      setManaPayOrderId(order.id);
                      setShowPayModal(true);
                    } catch (err: any) {
                      showError(err?.message || 'Could not initiate payment. Please try again.');
                    }
                  }}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
                >
                  <CreditCard className="w-4 h-4" />
                  Pay Now (₹{(payAmountValid ? payAmount : bill.dueAmount).toLocaleString("en-IN")})
                </button>
                {Number(bill.id) > 0 && <OfflinePaymentForm invoiceId={Number(bill.id)} dueAmount={bill.dueAmount} />}
                </>
              ) : (
                <button
                  onClick={() => handleOpenReceipt(bill.receiptNumber)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> Download Receipt
                </button>
              )}
            </div>
          </div>

          {/* Itemized Charges Breakdown Table */}
          <div className="mt-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Itemized Charge Breakdown</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
              {bill.charges.map((c, i) => (
                <div key={i} className="p-3 flex items-center justify-between text-xs bg-slate-50/50 dark:bg-slate-900/30">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{c.item}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">₹{c.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 rounded-xl flex items-center justify-between">
              <span className="text-xs font-black text-slate-700 dark:text-slate-300">Total Bill Amount</span>
              <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">₹{bill.totalAmount.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Bill History ─────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-[#1E1E36] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col gap-4 mb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Previous Invoices & Receipts</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Filter your invoices and export a CSV statement.</p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] text-slate-500">From
              <input type="date" value={statementFromDate} onChange={(event) => setStatementFromDate(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            </label>
            <label className="text-[11px] text-slate-500">To
              <input type="date" value={statementToDate} onChange={(event) => setStatementToDate(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
            </label>
            <label className="text-[11px] text-slate-500">Status
              <select value={statementStatus} onChange={(event) => setStatementStatus(event.target.value)} className="mt-1 block rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                <option value="">All</option><option value="PAID">Paid</option><option value="UNPAID">Unpaid</option><option value="OVERDUE">Overdue</option><option value="PARTIAL">Partially paid</option>
              </select>
            </label>
            <button type="button" onClick={handleDownloadStatement} disabled={isDownloadingStatement} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
              <Download className="h-3.5 w-3.5" />{isDownloadingStatement ? "Preparing…" : "Download CSV"}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="pb-3">Invoice No</th>
                <th className="pb-3">Period</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Payment Date</th>
                <th className="pb-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.map(h => (
                <tr key={h.id}>
                  <td className="py-3 font-mono font-bold text-indigo-600">{h.billNumber}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">{h.month}/{h.year}</td>
                  <td className="py-3 font-bold text-slate-900 dark:text-white">₹{h.totalAmount.toLocaleString("en-IN")}</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {h.status}
                    </span>
                  </td>
                  <td className="py-3 text-slate-500">{h.paidAt ? new Date(h.paidAt).toLocaleDateString() : "-"}</td>
                  <td className="py-3 text-right">
                    {h.receiptNumber && (
                      <button
                        onClick={() => handleOpenReceipt(h.receiptNumber)}
                        className="text-xs text-indigo-600 font-bold hover:underline"
                      >
                        {h.receiptNumber}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Mana Pay Unified Checkout Modal ─────────────────────────────────── */}
      {showPayModal && bill && (
        <ManaPayCheckoutModal
          isOpen={showPayModal}
          onClose={() => setShowPayModal(false)}
          paymentOrderId={manaPayOrderId}
          residentWalletBalance={wallet?.balanceAmount ?? 0}
          order={{
            idempotencyKey: manaPayService.generateIdempotencyKey(
              "MAINTENANCE_BILL",
              bill.billNumber,
              payAmount
            ),
            domain: "MAINTENANCE_BILL",
            orderReferenceId: bill.billNumber,
            title: `Maintenance Dues - ${bill.month}/${bill.year}`,
            description: `Monthly maintenance invoice #${bill.billNumber} for Flat ${bill.flatNumber} (${bill.tower})`,
            totalAmount: payAmount,
            payer: {
              name: user?.fullName ?? "Resident",
              unit: `Flat ${bill.flatNumber}`,
              tower: bill.tower,
            },
            items: bill.charges.map((c) => ({
              title: c.item,
              amount: c.amount,
            })),
          }}
          onPaymentSuccess={(_record: ManaPaymentRecord) => {
            if (communityId === undefined) return;
            communityFinanceService
              .recordPayment(bill.id, payAmount, "UPI", communityId)
              .then((res) => {
                setBill({ ...res.bill });
                setSelectedReceipt(res.receipt);
                setPaymentSuccess(true);
                setShowReceiptModal(true);
              })
              .catch(() => { /* payment recorded upstream; receipt unavailable */ })
              .finally(() => {
                // The server's balance is the truth, particularly after a part payment.
                setPartAmount("");
                setReloadKey((k) => k + 1);
              });
          }}
        />
      )}

      {/* ── Official Receipt Modal ───────────────────────────────────────────── */}
      {showReceiptModal && selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Official Community Receipt</h3>
              </div>
              <button onClick={() => setShowReceiptModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 space-y-2 text-xs">
              <div className="flex justify-between font-mono font-bold text-indigo-600">
                <span>Receipt: {selectedReceipt.receiptNumber}</span>
                <span>Date: {new Date(selectedReceipt.receiptDate).toLocaleDateString()}</span>
              </div>
              <div className="text-slate-500">Unit: Flat {selectedReceipt.flatNumber} ({selectedReceipt.tower})</div>
              <div className="text-slate-500">Tx Reference: <span className="font-mono">{selectedReceipt.transactionRef}</span></div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {selectedReceipt.allocations.map((a, i) => (
                <div key={i} className="py-2 flex justify-between text-slate-700 dark:text-slate-300">
                  <span>{a.item}</span>
                  <span className="font-mono font-bold">₹{a.amount.toLocaleString("en-IN")}</span>
                </div>
              ))}
              <div className="pt-3 flex justify-between font-black text-sm text-slate-900 dark:text-white">
                <span>Total Paid</span>
                <span className="text-emerald-600">₹{selectedReceipt.amountPaid.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Isolation Boundary: Opt-in to record in Personal Finance */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-indigo-600" />
                    Record in My Money (Personal Finance)?
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                    Community finance maintains this official society receipt. To record it as a personal expense in your private ledger, opt-in below.
                  </p>
                </div>
                {recordedInMyMoney ? (
                  <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Recorded
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      const accounts = personalFinanceService.getAccounts();
                      const accId = accounts.length > 0 ? accounts[0].id : "acc-1";
                      personalFinanceService.createTransaction({
                        type: "EXPENSE",
                        amount: selectedReceipt.amountPaid,
                        accountId: accId,
                        categoryId: "cat-1",
                        description: `Society Maintenance: ${selectedReceipt.receiptNumber}`,
                        notes: `Paid for Flat ${selectedReceipt.flatNumber} (${selectedReceipt.tower}) - Tx: ${selectedReceipt.transactionRef}`,
                      });
                      setRecordedInMyMoney(true);
                    }}
                    className="shrink-0 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition"
                  >
                    + Record in My Money
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setRecordedInMyMoney(false);
                }}
                className="px-5 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
