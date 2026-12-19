import { useState, useEffect } from "react";
import { useLocation } from "react-router";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  Package, ShoppingBag, Truck, CheckCircle, XCircle, Clock,
  Loader2, ChevronLeft, ChevronRight, ArrowRightLeft, ShieldCheck,
  QrCode, KeyRound, Check, X, Shield, MapPin, CreditCard, Banknote
} from "lucide-react";
import { orderService, isAwaitingOnlinePayment, type OrderResponse } from "../../../services/marketplace/listingService";
import { MarketOrderPayModal } from "./MarketOrderPayModal";
import { useAuth } from "../../../contexts/AuthContext";
import { CREATE_LISTING } from "../../../constants/permissions";
import { USE_MOCK_DATA, MOCK_ORDERS, paginate } from "./mockData";
import { showSuccess, showError } from "../../../utils/ToastUtils";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const statusConfig: Record<string, { icon: typeof Clock; color: string; bg: string }> = {
  PENDING: { icon: Clock, color: "text-amber-600", bg: "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800" },
  CONFIRMED: { icon: Package, color: "text-blue-600", bg: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800" },
  PROCESSING: { icon: Package, color: "text-blue-600", bg: "bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800" },
  SHIPPED: { icon: Truck, color: "text-violet-600", bg: "bg-violet-50 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-800" },
  DELIVERED: { icon: Truck, color: "text-violet-600", bg: "bg-violet-50 border-violet-200 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-800" },
  COMPLETED: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800" },
  CANCELLED: { icon: XCircle, color: "text-rose-600", bg: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800" },
  REFUNDED: { icon: XCircle, color: "text-rose-600", bg: "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800" },
};

/** How far along the four-step tracker an order is (0 = placed … 3 = delivered). */
const STEP_OF: Record<string, number> = {
  PENDING: 0, CONFIRMED: 1, PROCESSING: 1, SHIPPED: 2, DELIVERED: 3, COMPLETED: 3,
};
const CLOSED = ["DELIVERED", "COMPLETED", "CANCELLED", "REFUNDED"];

export function OrdersPage() {
  const { hasPermission } = useAuth();
  const isSeller = hasPermission(CREATE_LISTING);
  const [tab, setTab] = useState<"buying" | "selling">("buying");
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // OTP Verification Modal
  const [verifyingOrder, setVerifyingOrder] = useState<OrderResponse | null>(null);
  const [inputOtp, setInputOtp] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Online payment, and the handover PINs buyers have asked for this session
  const [payingOrder, setPayingOrder] = useState<OrderResponse | null>(null);
  const [pins, setPins] = useState<Record<number, string>>({});
  const location = useLocation();
  const payOrderId = (location.state as { payOrderId?: number } | null)?.payOrderId;

  useEffect(() => {
    setLoading(true);
    if (USE_MOCK_DATA) {
      const filtered = tab === "buying"
        ? MOCK_ORDERS.filter((o) => o.buyer.fullName === "Demo User" || o.buyer.fullName === "Demo Resident")
        : MOCK_ORDERS.filter((o) => o.seller.fullName === "Demo User" || o.seller.fullName === "Demo Resident" || o.seller.id === 100);
      const data = paginate(filtered, page, 10);
      setOrders(data.content);
      setTotalPages(data.totalPages);
      setLoading(false);
    } else {
      const fetch = tab === "buying" ? orderService.getMyOrders(page) : orderService.getSellerOrders(page);
      fetch
        .then((data) => {
          setOrders(data.content);
          setTotalPages(data.totalPages);
        })
        .catch(() => { setOrders([]); setTotalPages(0); })
        .finally(() => setLoading(false));
    }
  }, [tab, page]);

  // Arriving from checkout with a wallet order: open its payment once the orders are on screen.
  useEffect(() => {
    if (!payOrderId || payingOrder) return;
    const target = orders.find((o) => o.id === payOrderId);
    if (target && isAwaitingOnlinePayment(target)) {
      setPayingOrder(target);
      window.history.replaceState({}, "");
    }
  }, [payOrderId, orders, payingOrder]);

  const replaceOrder = (updated: OrderResponse) =>
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));

  const showMyPin = async (orderId: number) => {
    try {
      const { otpPin } = await orderService.issueHandoverPin(orderId);
      setPins((prev) => ({ ...prev, [orderId]: otpPin }));
    } catch {
      showError("Couldn't get your handover PIN.");
    }
  };

  const handleStatusUpdate = async (orderId: number, status: string) => {
    try {
      if (USE_MOCK_DATA) {
        setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status } : o));
      } else {
        const updated = await orderService.updateStatus(orderId, status);
        setOrders((prev) => prev.map((o) => o.id === orderId ? updated : o));
      }
      showSuccess(`Order status updated to ${status}`);
    } catch (e) {
      showError(e instanceof Error && e.message ? e.message : "Failed to update status.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingOrder) return;
    setVerifying(true);
    try {
      if (USE_MOCK_DATA) {
        if (verifyingOrder.pickupOtp && inputOtp !== verifyingOrder.pickupOtp) {
          showError("Invalid Pickup OTP entered. Please check with resident.");
          setVerifying(false);
          return;
        }
        setOrders((prev) =>
          prev.map((o) => (o.id === verifyingOrder.id ? { ...o, status: "COMPLETED", paymentStatus: "PAID" } : o))
        );
      } else {
        // The server marks the order DELIVERED; completing it (which pays out) is the seller's next step.
        replaceOrder(await orderService.verifyOtp(verifyingOrder.id, inputOtp));
      }
      showSuccess("PIN verified. Handover recorded; complete the order to finish.");
      setVerifyingOrder(null);
      setInputOtp("");
    } catch (e) {
      showError(e instanceof Error && e.message ? e.message : "Failed to verify PIN.");
    } finally {
      setVerifying(false);
    }
  };

  const handleCancel = async (orderId: number) => {
    if (!confirm("Cancel this order?")) return;
    try {
      if (USE_MOCK_DATA) {
        setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: "CANCELLED" } : o));
      } else {
        await orderService.cancel(orderId);
        setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: "CANCELLED" } : o));
      }
      showSuccess("Order cancelled");
    } catch (e) {
      showError(e instanceof Error && e.message ? e.message : "Failed to cancel order.");
    }
  };

  return (
    <div className="space-y-4 text-slate-900 dark:text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-indigo-600" /> Orders History
        </h2>
        {isSeller && (
          <div className="flex bg-slate-100 dark:bg-[#262644] rounded-xl p-1 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => { setTab("buying"); setPage(0); }}
              className={cn("px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer", tab === "buying" ? "bg-white dark:bg-[#1E1E36] text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500")}
            >
              My Purchases
            </button>
            <button
              onClick={() => { setTab("selling"); setPage(0); }}
              className={cn("px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer", tab === "selling" ? "bg-white dark:bg-[#1E1E36] text-indigo-600 dark:text-indigo-400 shadow-sm" : "text-slate-500")}
            >
              Sales Orders
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 text-center p-6">
          <Package className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-slate-700 dark:text-slate-300 font-bold text-sm">No orders found</p>
          <p className="text-slate-400 text-xs mt-1">Orders placed or received will appear here with live tracking.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusInfo = statusConfig[order.status] || statusConfig.PENDING;
            const StatusIcon = statusInfo.icon;
            const firstItem = order.items?.[0];
            const online = order.paymentMode !== "CASH_ON_HANDOVER";
            const awaitingPayment = !USE_MOCK_DATA && isAwaitingOnlinePayment(order);
            // The handover PIN exists from the start, but an unpaid online order is not handed over yet.
            const handoverOpen = !CLOSED.includes(order.status) && !(online && order.paymentStatus !== "PAID");
            const myPin = pins[order.id] ?? order.pickupOtp;
            const step = STEP_OF[order.status] ?? 0;
            const canCancel = ["PENDING", "CONFIRMED"].includes(order.status) && !(online && order.paymentStatus === "PAID");

            return (
              <div key={order.id} className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-xs font-black text-slate-900 dark:text-white">Order #{order.orderNumber || order.id}</span>
                    <span className="text-[10px] text-slate-400 ml-2">Placed {timeAgo(order.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {order.paymentStatus === "PAID" ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                        Paid ({order.paymentMode || "UPI"})
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                        Payment Pending
                      </span>
                    )}
                    <div className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold w-fit", statusInfo.bg, statusInfo.color)}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {order.status}
                    </div>
                  </div>
                </div>

                {/* Timeline Step-by-Step Step Tracker */}
                <div className="py-2">
                  <div className="grid grid-cols-4 gap-2 text-center relative">
                    <div className={cn("flex flex-col items-center space-y-1 z-10", order.status !== "CANCELLED" && order.status !== "REFUNDED" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-300")}>
                      <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border-2 border-indigo-600 flex items-center justify-center font-bold text-[10px]">1</div>
                      <span className="text-[10px] font-bold">Placed</span>
                    </div>
                    <div className={cn("flex flex-col items-center space-y-1 z-10", step >= 1 && !["CANCELLED", "REFUNDED"].includes(order.status) ? "text-indigo-600 dark:text-indigo-400" : "text-slate-300")}>
                      <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border-2 border-indigo-600 flex items-center justify-center font-bold text-[10px]">2</div>
                      <span className="text-[10px] font-bold">Confirmed</span>
                    </div>
                    <div className={cn("flex flex-col items-center space-y-1 z-10", step >= 2 && !["CANCELLED", "REFUNDED"].includes(order.status) ? "text-indigo-600 dark:text-indigo-400" : "text-slate-300")}>
                      <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border-2 border-indigo-600 flex items-center justify-center font-bold text-[10px]">3</div>
                      <span className="text-[10px] font-bold">On the way</span>
                    </div>
                    <div className={cn("flex flex-col items-center space-y-1 z-10", step >= 3 && order.status !== "CANCELLED" ? "text-emerald-600" : "text-slate-300")}>
                      <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border-2 border-emerald-600 flex items-center justify-center font-bold text-[10px]">4</div>
                      <span className="text-[10px] font-bold">Delivered</span>
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-50 dark:bg-[#262644] p-3.5 rounded-2xl gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{firstItem?.listingTitle || "Marketplace Product"}</h4>
                    <p className="text-[10px] text-slate-400">Qty: {firstItem?.quantity || 1} • {order.deliveryAddress}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">{formatPrice(order.totalAmount)}</p>
                    {(order.discountAmount ?? 0) > 0 && (
                      <p className="text-[10px] text-emerald-600">
                        Saved {formatPrice(order.discountAmount ?? 0)}{order.couponCode ? ` with ${order.couponCode}` : ""}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400">{tab === "buying" ? `Seller: ${order.seller?.fullName || "Neighbor"}` : `Buyer: ${order.buyer?.fullName || "Neighbor"}`}</p>
                  </div>
                </div>

                {/* Online payment still due */}
                {awaitingPayment && (
                  <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                    <p className="text-xs text-amber-800 dark:text-amber-300">
                      {tab === "buying"
                        ? `Pay ${formatPrice(order.totalAmount)} from your Mana Wallet so the seller can start on this order.`
                        : "Waiting for the buyer to pay before you can start."}
                      {order.paymentStatus === "FAILED" && " The last payment attempt failed."}
                    </p>
                    {tab === "buying" && (
                      <button onClick={() => setPayingOrder(order)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0">
                        Pay now
                      </button>
                    )}
                  </div>
                )}

                {/* Handover PIN: the buyer reads it out, the seller types it in */}
                {handoverOpen && (
                  <div className="bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 p-3.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-indigo-900 dark:text-indigo-200">Handover PIN</div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {tab === "buying"
                            ? "Give this 4-digit PIN to the seller when you collect your order. Asking again gives a new PIN and the old one stops working."
                            : "Ask the buyer for their 4-digit PIN and enter it when you hand the order over."}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {tab === "buying" ? (
                        myPin ? (
                          <div className="px-3.5 py-1.5 bg-white dark:bg-[#1E1E36] rounded-xl border border-indigo-200 dark:border-indigo-800 font-mono text-sm font-black tracking-widest text-indigo-600 dark:text-indigo-400">
                            {myPin}
                          </div>
                        ) : (
                          <button onClick={() => showMyPin(order.id)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer">
                            Show my PIN
                          </button>
                        )
                      ) : (
                        <button onClick={() => setVerifyingOrder(order)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer">
                          Enter buyer's PIN
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Order controls */}
                {!["COMPLETED", "CANCELLED", "REFUNDED"].includes(order.status) && (tab === "selling" || canCancel) && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {tab === "selling" && !awaitingPayment && order.status === "PENDING" && (
                      <button onClick={() => handleStatusUpdate(order.id, "CONFIRMED")} className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer">
                        Confirm Order
                      </button>
                    )}
                    {tab === "selling" && !awaitingPayment && ["CONFIRMED", "PROCESSING"].includes(order.status) && (
                      <button onClick={() => handleStatusUpdate(order.id, "SHIPPED")} className="px-3 py-1.5 bg-violet-600 text-white text-xs font-bold rounded-xl cursor-pointer">
                        Mark Ready / Dispatched
                      </button>
                    )}
                    {tab === "selling" && order.status === "DELIVERED" && (
                      <button onClick={() => handleStatusUpdate(order.id, "COMPLETED")} className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl cursor-pointer">
                        Complete Order
                      </button>
                    )}
                    {canCancel && (
                      <button onClick={() => handleCancel(order.id)} className="px-3 py-1.5 bg-rose-50 text-rose-600 text-xs font-bold rounded-xl cursor-pointer">
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {payingOrder && (
        <MarketOrderPayModal
          order={payingOrder}
          onClose={() => setPayingOrder(null)}
          onPaid={(updated) => { replaceOrder(updated); setPayingOrder(null); showSuccess("Payment received. The seller can start on your order."); }}
        />
      )}

      {/* ── Verify Handover PIN Modal ── */}
      {verifyingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl p-6 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Verify Handover PIN
              </h3>
              <button onClick={() => setVerifyingOrder(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <p className="text-xs text-slate-400">Ask the buyer for the 4-digit PIN shown on their order.</p>
              <input
                type="text"
                maxLength={4}
                required
                value={inputOtp}
                onChange={(e) => setInputOtp(e.target.value)}
                placeholder="4-digit PIN"
                className="w-full text-center tracking-widest font-mono text-lg font-black px-4 py-2.5 bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-600 text-slate-900 dark:text-white"
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVerifyingOrder(null)}
                  className="flex-1 py-2 text-xs font-bold text-slate-400 hover:bg-slate-100 dark:hover:bg-[#262644] rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying || inputOtp.length < 4}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl"
                >
                  {verifying ? "Verifying..." : "Confirm Handover"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
