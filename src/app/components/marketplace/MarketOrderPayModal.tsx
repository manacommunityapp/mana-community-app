import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, AlertTriangle, X } from "lucide-react";
import { useAuth } from "../../../contexts/AuthContext";
import { orderService, type OrderResponse } from "../../../services/marketplace/listingService";
import { unifiedPaymentService, type PaymentOrder } from "../../../services/payments/unifiedPaymentService";
import { ManaPayCheckoutModal } from "../payments/unified/ManaPayCheckoutModal";
import type { CreateManaPaymentIntentRequest } from "../../../types/manaPay";

interface Props {
  order: OrderResponse;
  onClose: () => void;
  /** The server confirmed the payment; `order` is the refreshed order. */
  onPaid: (order: OrderResponse) => void;
}

/**
 * Pays one marketplace order from the buyer's Mana Wallet. The amount is the server's own total for
 * the order, the payment is recorded against it as a MARKET_LISTING_ORDER, and the order only counts
 * as paid once the server has confirmed it.
 */
export function MarketOrderPayModal({ order, onClose, onPaid }: Props) {
  const { user } = useAuth();
  const [payment, setPayment] = useState<PaymentOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    unifiedPaymentService
      .createOrder({
        communityId: user?.communityId as number | undefined,
        gateway: "MANA_PAY",
        referenceType: "MARKET_LISTING_ORDER",
        referenceId: order.id,
        amount: order.totalAmount,
        description: `Marketplace order ${order.orderNumber}`,
      })
      .then(setPayment)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not start the payment."));
  }, [order, user?.communityId]);

  const intent = useMemo<CreateManaPaymentIntentRequest | null>(() => {
    if (!payment) return null;
    return {
      domain: "MARKETPLACE_ORDER",
      orderReferenceId: order.orderNumber,
      title: `Marketplace order ${order.orderNumber}`,
      totalAmount: payment.grossAmount,
      payer: { name: user?.name ?? "Resident" },
      items: order.items.map((i) => ({
        title: `${i.listingTitle} ×${i.quantity}`,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        amount: i.unitPrice * i.quantity,
      })),
    };
  }, [payment, order, user?.name]);

  const handlePaid = async () => {
    try {
      const verified = await unifiedPaymentService.verifyPayment(payment!.id);
      if (verified.status !== "SUCCESS") {
        setError(`The payment is ${verified.status.toLowerCase()}. If money left your wallet it will be returned.`);
        setPayment(null);
        return;
      }
      onPaid(await orderService.getById(order.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't confirm the payment. Check Orders in a moment.");
      setPayment(null);
    }
  };

  if (payment && intent) {
    return (
      <ManaPayCheckoutModal
        isOpen
        onClose={onClose}
        paymentOrderId={payment.id}
        order={intent}
        onPaymentSuccess={handlePaid}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-[#1E1E36] rounded-3xl p-6 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-4">
        {error ? (
          <>
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">Payment didn't go through</p>
            <p className="text-xs text-slate-500">{error}</p>
            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-100 dark:bg-[#262644] text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          </>
        ) : (
          <>
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-xs text-slate-500">Preparing your payment…</p>
          </>
        )}
      </div>
    </div>
  );
}
