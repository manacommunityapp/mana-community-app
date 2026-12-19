import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { orderService, couponService, type OrderRequest, type OrderResponse, type CouponItem } from "../services/marketplace/listingService";
import { showSuccess, showError } from "../utils/ToastUtils";
import { USE_MOCK_DATA, MOCK_ORDERS, MOCK_COUPONS } from "../app/components/marketplace/mockData";
import { safeStorage, STORAGE_KEYS } from "../utils/storage";

export interface CartItem {
  id: string | number; // listing or product ID
  title: string;
  price: number;
  priceUnit?: string;
  category?: string;
  imageUrl?: string;
  sellerId?: number;
  sellerName?: string;
  quantity: number;
  /** Units the seller has; a cart line can never go above it. */
  maxQuantity?: number;
  type?: "PRODUCT" | "FOOD" | "RENTAL" | "SERVICE";
}

export type DeliveryMethod = "FLAT_PICKUP" | "CLUBHOUSE" | "GATE_SECURITY" | "DOORSTEP_DELIVERY";
export type PaymentMode = "UPI_QR" | "CARD_NETBANKING" | "COMMUNITY_WALLET" | "CASH_ON_HANDOVER";

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  removeItem: (id: string | number) => void;
  updateQuantity: (id: string | number, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  appliedCoupon: CouponItem | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  totalAmount: number;
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  deliveryNotes: string;
  setDeliveryNotes: (notes: string) => void;
  deliveryAddress: string;
  setDeliveryAddress: (address: string) => void;
  paymentMode: PaymentMode;
  setPaymentMode: (mode: PaymentMode) => void;
  isPaymentModalOpen: boolean;
  setIsPaymentModalOpen: (open: boolean) => void;
  isCheckingOut: boolean;
  checkout: () => Promise<CheckoutResult | null>;
}

/** One order is created per seller, so a cart can partly succeed. */
export interface CheckoutResult {
  orders: OrderResponse[];
  /** Sellers whose order could not be placed; their items stay in the cart. */
  failedSellers: string[];
}

/** What the server accepts for each delivery choice (`MarketOrder.DeliveryMode`). */
const DELIVERY_MODE: Record<DeliveryMethod, NonNullable<OrderRequest["deliveryMode"]>> = {
  FLAT_PICKUP: "CLUBHOUSE_PICKUP",
  CLUBHOUSE: "CLUBHOUSE_PICKUP",
  GATE_SECURITY: "GATE_HANDOVER",
  DOORSTEP_DELIVERY: "DOORSTEP",
};

/**
 * What the server accepts for each payment choice. Cash is settled in person; Mana Wallet orders wait
 * as PENDING until paid online. UPI and card have no marketplace flow yet, so they map to nothing.
 */
const PAYMENT_METHOD: Partial<Record<PaymentMode, NonNullable<OrderRequest["paymentMethod"]>>> = {
  CASH_ON_HANDOVER: "CASH_ON_HANDOVER",
  COMMUNITY_WALLET: "WALLET",
};

/** Marketplace orders only exist for real listings: a numeric listing id and a seller to pay. */
const isOrderable = (item: Pick<CartItem, "id" | "sellerId">) =>
  typeof item.sellerId === "number" && Number.isInteger(Number(item.id)) && String(item.id).trim() !== "";

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = STORAGE_KEYS.MARKETPLACE_CART;

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    return safeStorage.getJSON<CartItem[]>(CART_STORAGE_KEY, []);
  });

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("FLAT_PICKUP");
  // Cash needs no gateway, so it is the safe default.
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("CASH_ON_HANDOVER");
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponItem | null>(null);

  useEffect(() => {
    safeStorage.setJSON(CART_STORAGE_KEY, items);
  }, [items]);

  // Toasts are raised here, from the current cart, and never inside a state updater: updaters can run
  // twice (React StrictMode in development) and would show every message twice.
  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    if (!USE_MOCK_DATA && !isOrderable(item)) {
      showError("This is sample content and can't be ordered yet.");
      return;
    }
    const existing = items.find((i) => String(i.id) === String(item.id));
    const cap = item.maxQuantity ?? existing?.maxQuantity;
    const wanted = (existing?.quantity ?? 0) + qty;
    if (cap !== undefined && wanted > cap) {
      showError(cap <= 0 ? `${item.title} is out of stock.` : `Only ${cap} of ${item.title} available.`);
      return;
    }
    setItems((prev) =>
      prev.some((i) => String(i.id) === String(item.id))
        ? prev.map((i) => (String(i.id) === String(item.id) ? { ...i, maxQuantity: cap, quantity: wanted } : i))
        : [...prev, { ...item, quantity: qty }]
    );
    showSuccess(existing ? `Updated ${item.title} quantity in cart` : `Added ${item.title} to cart`);
  };

  const removeItem = (id: string | number) => {
    setItems((prev) => prev.filter((i) => String(i.id) !== String(id)));
    showSuccess("Item removed from cart");
  };

  const updateQuantity = (id: string | number, qty: number) => {
    if (qty <= 0) {
      removeItem(id);
      return;
    }
    const line = items.find((i) => String(i.id) === String(id));
    if (line?.maxQuantity !== undefined && qty > line.maxQuantity) {
      showError(`Only ${line.maxQuantity} of ${line.title} available.`);
      return;
    }
    setItems((prev) => prev.map((i) => (String(i.id) === String(id) ? { ...i, quantity: qty } : i)));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const totalItems = items.reduce((acc, curr) => acc + curr.quantity, 0);
  const subtotal = items.reduce((acc, curr) => acc + curr.price * curr.quantity, 0);
  // Each seller delivers separately, so the fee is charged once per seller order.
  const sellerCount = new Set(items.map((i) => i.sellerId ?? `name:${i.sellerName ?? ""}`)).size;
  const feePerOrder = deliveryMethod === "DOORSTEP_DELIVERY" ? 30 : deliveryMethod === "GATE_SECURITY" ? 15 : 0;
  const rawDeliveryFee = feePerOrder * sellerCount;
  
  let discountAmount = 0;
  let deliveryFee = rawDeliveryFee;

  if (appliedCoupon) {
    if (appliedCoupon.discountType === "PERCENTAGE") {
      const calculated = (subtotal * appliedCoupon.discountValue) / 100;
      discountAmount = appliedCoupon.maxDiscount ? Math.min(calculated, appliedCoupon.maxDiscount) : calculated;
    } else if (appliedCoupon.discountType === "FIXED") {
      discountAmount = Math.min(subtotal, appliedCoupon.discountValue);
    } else if (appliedCoupon.discountType === "FREE_DELIVERY") {
      deliveryFee = 0;
      discountAmount = rawDeliveryFee;
    }
  }

  const totalAmount = Math.max(0, subtotal - (appliedCoupon?.discountType === "FREE_DELIVERY" ? 0 : discountAmount) + deliveryFee);

  const applyCoupon = async (code: string): Promise<boolean> => {
    const cleanCode = code.trim().toUpperCase();
    if (USE_MOCK_DATA) {
      const found = MOCK_COUPONS.find((c) => c.code === cleanCode);
      if (!found) {
        showError("Invalid coupon code.");
        return false;
      }
      if (subtotal < found.minOrderAmount) {
        showError(`Minimum order amount of ₹${found.minOrderAmount} required for this coupon.`);
        return false;
      }
      setAppliedCoupon(found);
      showSuccess(`Coupon ${found.code} applied successfully!`);
      return true;
    } else {
      try {
        const res = await couponService.validateCoupon(cleanCode, subtotal);
        if (res.valid && res.coupon) {
          setAppliedCoupon(res.coupon);
          showSuccess(`Coupon ${cleanCode} applied!`);
          return true;
        } else {
          showError(res.message || "Invalid coupon code.");
          return false;
        }
      } catch {
        showError("Failed to validate coupon.");
        return false;
      }
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showSuccess("Coupon removed.");
  };

  const checkout = async (): Promise<CheckoutResult | null> => {
    if (items.length === 0) {
      showError("Your cart is empty!");
      return null;
    }

    setIsCheckingOut(true);
    try {
      const deliveryInfo = `${deliveryMethod.replace(/_/g, " ")} | ${deliveryAddress}${deliveryNotes ? ` (${deliveryNotes})` : ""}`;

      if (USE_MOCK_DATA) {
        const firstItem = items[0];
        const randomOtp = ["GATE_SECURITY", "CLUBHOUSE"].includes(deliveryMethod)
          ? String(Math.floor(1000 + Math.random() * 9000))
          : undefined;

        const order: OrderResponse = {
          id: Date.now(),
          orderNumber: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
          buyer: { id: 100, fullName: "Demo Resident" },
          seller: { id: firstItem.sellerId || 101, fullName: firstItem.sellerName || "Neighbor", verified: true },
          status: "PENDING",
          totalAmount,
          notes: deliveryNotes,
          deliveryAddress: deliveryInfo,
          deliveryMethod,
          paymentMode,
          paymentStatus: paymentMode === "CASH_ON_HANDOVER" ? "PENDING" : "PAID",
          pickupOtp: randomOtp,
          items: items.map((i, idx) => ({
            id: idx + 1,
            listingId: typeof i.id === "number" ? i.id : idx + 1,
            listingTitle: i.title,
            quantity: i.quantity,
            unitPrice: i.price,
            imageUrl: i.imageUrl || null,
          })),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        MOCK_ORDERS.unshift(order);
        showSuccess(`Order #${order.orderNumber || order.id} placed successfully!`);
        clearCart();
        return { orders: [order], failedSellers: [] };
      }

      // Sample or stale items (saved in an older cart) have no listing behind them: never order them.
      const orderable = items.filter(isOrderable);
      if (orderable.length !== items.length) {
        setItems(orderable);
        showError("Removed sample items from your cart that can't be ordered. Review it and try again.");
        return null;
      }
      const paymentMethod = PAYMENT_METHOD[paymentMode];
      if (!paymentMethod) {
        showError("That payment option isn't available yet. Choose cash on pickup or Mana Wallet.");
        return null;
      }

      // One order per seller, as the API takes a single seller per order.
      const bySeller = new Map<number, CartItem[]>();
      for (const item of orderable) {
        const sellerId = item.sellerId as number;
        bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), item]);
      }

      const orders: OrderResponse[] = [];
      const failedSellers: string[] = [];
      let couponSent = false;

      for (const [sellerId, sellerItems] of bySeller) {
        const sellerSubtotal = sellerItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
        const request: OrderRequest = {
          sellerId,
          items: sellerItems.map((i) => ({ listingId: Number(i.id), quantity: i.quantity, unitPrice: i.price })),
          totalAmount: sellerSubtotal,
          deliveryFee: feePerOrder,
          // The code is applied to a single order so one coupon is never redeemed once per seller.
          couponCode: appliedCoupon && !couponSent ? appliedCoupon.code : undefined,
          paymentMethod,
          deliveryMode: DELIVERY_MODE[deliveryMethod],
          deliveryAddress: deliveryInfo,
          notes: deliveryNotes || undefined,
        };
        try {
          orders.push(await orderService.create(request));
          couponSent = couponSent || request.couponCode !== undefined;
          // Drop what was ordered right away, so a retry after a partial failure cannot order it twice.
          const orderedIds = new Set(sellerItems.map((i) => String(i.id)));
          setItems((prev) => prev.filter((i) => !orderedIds.has(String(i.id))));
        } catch {
          failedSellers.push(sellerItems[0].sellerName || "a seller");
        }
      }

      if (orders.length > 0) {
        if (couponSent) setAppliedCoupon(null);
        const label = orders.length === 1
          ? `Order #${orders[0].orderNumber || orders[0].id}`
          : `${orders.length} orders`;
        showSuccess(`${label} placed successfully!`);
      }
      if (failedSellers.length > 0) {
        showError(`Couldn't place the order for ${failedSellers.join(", ")}. Those items are still in your cart.`);
      }
      return orders.length > 0 || failedSellers.length > 0 ? { orders, failedSellers } : null;
    } catch {
      showError("Failed to complete order. Please try again.");
      return null;
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        deliveryFee,
        discountAmount,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        totalAmount,
        deliveryMethod,
        setDeliveryMethod,
        deliveryNotes,
        setDeliveryNotes,
        deliveryAddress,
        setDeliveryAddress,
        paymentMode,
        setPaymentMode,
        isPaymentModalOpen,
        setIsPaymentModalOpen,
        isCheckingOut,
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
