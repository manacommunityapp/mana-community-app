import { useEffect, useMemo, useState } from "react";
import {
  ShoppingCart,
  Search,
  Leaf,
  Truck,
  Package,
  Plus,
  Minus,
  Sparkles,
  Clock,
  RefreshCw,
  CalendarClock,
  PauseCircle,
  PlayCircle,
  XCircle,
  AlertTriangle,
  Wallet,
  CreditCard,
  Banknote,
} from "lucide-react";
import { toast } from "sonner";
import { freshVendorService } from "../../../services/freshVendorService";
import { apiClient } from "../../../services/common/apiClient";
import { commercePaymentService } from "../../../services/commerce/commercePaymentService";
import type { RazorpayCheckoutOptions, RazorpaySuccessPayload } from "../../../types/payment";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window !== "undefined" && (window as any).Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = RAZORPAY_SCRIPT_URL;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

interface CatalogVariant {
  variantId: number;
  variantName: string;
  sku: string;
  packSize: string;
  unitOfMeasure?: string;
  price: number;
  mrp?: number;
  availableStock: number;
  inStock: boolean;
}

interface CatalogItem {
  id: number;
  name: string;
  sku: string;
  packSize: string;
  price: number;
  imageUrl?: string;
  freshCategory?: string;
  pricingMode?: string;
  shelfLifeHours?: number;
  cutType?: string;
  gradeType?: string;
  cutStyle?: string;
  availableStock?: number;
  inStock: boolean;
  variants?: CatalogVariant[];
}

interface SubscriptionTemplate {
  id: number;
  templateCode: string;
  title: string;
  description?: string;
  price: number;
  frequency: string;
}

interface FreshOrderSummary {
  orderId: number;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: string;
  deliverySlot: string;
  subtotalAmount: number;
  deliveryFee: number;
  totalAmount: number;
  handoverOtp?: string;
  createdAt?: string;
  items: {
    sku: string;
    title: string;
    packSize?: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
}

interface FreshSubscriptionDto {
  id: number;
  status: string;
  startDate?: string;
  deliveryDaysMask: number;
  deliverySlot: string;
  deliveryAddress: string;
  dailyTotalAmount: number;
  items: {
    id: number;
    vendorProductId: number;
    productName?: string;
    quantity: number;
    unitOfMeasure: string;
    unitPrice: number;
  }[];
}

interface SubstitutionOffer {
  offerRef: string;
  originalName: string;
  substituteName: string;
  priceAdjustment?: number;
  notificationMessage: string;
  status: string;
}

const CATEGORIES = [
  "ALL",
  "VEGETABLES",
  "FRUITS",
  "CUT_VEGETABLES",
  "FRESH_BATTERS",
  "CHICKEN",
  "MUTTON",
  "SEAFOOD",
  "DAIRY",
];

const WEEKDAYS = [
  { bit: 1, label: "Mon" },
  { bit: 2, label: "Tue" },
  { bit: 4, label: "Wed" },
  { bit: 8, label: "Thu" },
  { bit: 16, label: "Fri" },
  { bit: 32, label: "Sat" },
  { bit: 64, label: "Sun" },
];

export function ManaFreshPage() {
  const [activeTab, setActiveTab] = useState<"STOREFRONT" | "ORDERS" | "SUBSCRIPTIONS">("STOREFRONT");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [selectedVariantSku, setSelectedVariantSku] = useState<Record<number, string>>({});
  const [templates, setTemplates] = useState<SubscriptionTemplate[]>([]);
  const [myOrders, setMyOrders] = useState<FreshOrderSummary[]>([]);
  const [mySubscriptions, setMySubscriptions] = useState<FreshSubscriptionDto[]>([]);
  const [pendingSubs, setPendingSubs] = useState<SubstitutionOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<
    Record<string, { itemId: number; name: string; sku: string; packSize: string; price: number; quantity: number }>
  >({});
  const [address, setAddress] = useState("");
  const [slot, setSlot] = useState("06:00_08:00");
  const [paymentMethod, setPaymentMethod] = useState<"WALLET" | "COD" | "RAZORPAY">("WALLET");
  const [checkingOut, setCheckingOut] = useState(false);

  // Recurring subscription builder state
  const [subDaysMask, setSubDaysMask] = useState<number>(21); // Mon/Wed/Fri
  const [subCreating, setSubCreating] = useState(false);

  const [serviceability, setServiceability] = useState<{
    isServiceable: boolean;
    cityName?: string;
    zoneName?: string;
    minOrderAmount?: number;
    deliveryFee?: number;
    freeDeliveryAbove?: number;
    estimatedDeliveryMinutes?: number;
    allowedPaymentMethods?: string[];
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catalogRes, tplRes, svcRes, subOffersRes] = await Promise.all([
        freshVendorService.getStorefrontCatalog(undefined, category, search),
        apiClient.get<SubscriptionTemplate[]>("/v1/daily-basket/templates").catch(() => []),
        freshVendorService.resolveServiceability().catch(() => null),
        freshVendorService.getMyPendingSubstitutions().catch(() => []),
      ]);
      const catalogList = Array.isArray(catalogRes) ? catalogRes : [];
      setItems(catalogList);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
      setPendingSubs(Array.isArray(subOffersRes) ? subOffersRes : []);
      if (svcRes) {
        setServiceability({
          ...svcRes,
          isServiceable: svcRes.serviceable,
        });
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const loadOrdersAndSubscriptions = async () => {
    try {
      const [ordersRes, subsRes] = await Promise.all([
        freshVendorService.getMyStorefrontOrders().catch(() => []),
        freshVendorService.getMyFreshSubscriptions().catch(() => []),
      ]);
      setMyOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setMySubscriptions(Array.isArray(subsRes) ? subsRes : []);
    } catch {
      // handled per call
    }
  };

  useEffect(() => {
    loadData();
  }, [category]);

  useEffect(() => {
    if (activeTab !== "STOREFRONT") {
      loadOrdersAndSubscriptions();
    }
  }, [activeTab]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        (i.variants || []).some((v) => v.sku.toLowerCase().includes(q))
    );
  }, [items, search]);

  const getActiveVariant = (item: CatalogItem): CatalogVariant => {
    const chosenSku = selectedVariantSku[item.id];
    const list = item.variants && item.variants.length > 0
      ? item.variants
      : [
          {
            variantId: item.id,
            variantName: item.packSize,
            sku: item.sku,
            packSize: item.packSize,
            price: item.price,
            availableStock: item.availableStock ?? 0,
            inStock: item.inStock,
          },
        ];
    return list.find((v) => v.sku === chosenSku) || list[0];
  };

  const cartList = Object.values(cart);
  const cartSubtotal = cartList.reduce((acc, c) => acc + c.price * c.quantity, 0);
  const effectiveDeliveryFee = useMemo(() => {
    if (!serviceability?.isServiceable || !serviceability.deliveryFee) return 0;
    if (serviceability.freeDeliveryAbove && cartSubtotal >= serviceability.freeDeliveryAbove) return 0;
    return Number(serviceability.deliveryFee) || 0;
  }, [serviceability, cartSubtotal]);
  const cartTotal = cartSubtotal + (cartList.length > 0 ? effectiveDeliveryFee : 0);

  const updateCart = (item: CatalogItem, variant: CatalogVariant, delta: number) => {
    setCart((prev) => {
      const current = prev[variant.sku]?.quantity || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[variant.sku];
        return copy;
      }
      return {
        ...prev,
        [variant.sku]: {
          itemId: item.id,
          name: item.name,
          sku: variant.sku,
          packSize: variant.packSize,
          price: Number(variant.price),
          quantity: next,
        },
      };
    });
  };

  const handleSubscribeTemplate = async (templateCode: string) => {
    try {
      await apiClient.post(`/v1/daily-basket/templates/${templateCode}/subscribe`, {});
      toast.success("Subscribed to curated basket plan!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to subscribe to template");
    }
  };

  const handleRespondSubstitution = async (offerRef: string, decision: "ACCEPT" | "CANCEL_ITEM" | "FULL_REFUND") => {
    try {
      await freshVendorService.respondToSubstitutionOffer(offerRef, decision);
      toast.success("Substitution preference recorded.");
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update substitution");
    }
  };

  const openRazorpayForOrder = async (orderNumber: string) => {
    try {
      const scriptOk = await loadRazorpayCheckoutScript();
      if (!scriptOk || !(window as any).Razorpay) {
        toast.error("Unable to load Razorpay checkout script. You can retry payment from My Fresh Orders.");
        return;
      }
      const initData = await commercePaymentService.initiatePayment(orderNumber);
      const options: RazorpayCheckoutOptions = {
        key: initData.keyId,
        amount: Math.round(initData.amount * 100),
        currency: initData.currency,
        name: "Mana Fresh",
        description: initData.description || `Fresh Order ${orderNumber}`,
        order_id: initData.razorpayOrderId,
        theme: { color: "#059669" },
        handler: async (payload: RazorpaySuccessPayload) => {
          try {
            await commercePaymentService.verifyPayment(orderNumber, {
              razorpayOrderId: payload.razorpay_order_id,
              razorpayPaymentId: payload.razorpay_payment_id,
              razorpaySignature: payload.razorpay_signature,
            });
            toast.success(`Payment verified! Order ${orderNumber} is confirmed.`);
            await loadOrdersAndSubscriptions();
            await loadData();
          } catch (err: any) {
            toast.error(err?.message || "Payment signature verification failed.");
          }
        },
        modal: {
          ondismiss: () => {
            toast.info(`Payment dismissed for ${orderNumber}. Complete it anytime under My Fresh Orders.`);
          },
        },
      };
      new (window as any).Razorpay(options).open();
    } catch (err: any) {
      toast.error(
        err?.message ||
          `Gateway unavailable for ${orderNumber}. Order is reserved as PENDING until Razorpay keys are configured.`
      );
    }
  };

  const handleCheckout = async () => {
    if (cartList.length === 0) return;
    if (!address.trim()) {
      toast.error("Please enter your delivery tower & flat address.");
      return;
    }
    if (serviceability?.minOrderAmount && cartSubtotal < serviceability.minOrderAmount) {
      toast.error(`Minimum order amount is ₹${serviceability.minOrderAmount}`);
      return;
    }
    setCheckingOut(true);
    try {
      const res = await freshVendorService.checkoutStorefront({
        items: cartList.map((c) => ({
          vendorProductId: c.itemId,
          skuId: c.sku,
          quantity: c.quantity,
        })),
        deliveryAddress: address.trim(),
        deliverySlot: slot,
        paymentMethod,
      });
      setCart({});
      if (res.paymentRequired) {
        toast.info(`Order ${res.orderNumber} reserved — opening Razorpay checkout...`);
        await openRazorpayForOrder(res.orderNumber);
      } else {
        toast.success(
          `Order ${res.orderNumber} (${res.paymentStatus}) placed! Handover OTP: ${res.handoverOtp}`
        );
      }
      await loadData();
      setActiveTab("ORDERS");
    } catch (err: any) {
      toast.error(err?.message || "Checkout failed — item may just have sold out.");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCreateSubscriptionFromCart = async () => {
    if (cartList.length === 0) {
      toast.error("Add items to your cart first to convert them into a recurring Fresh subscription.");
      return;
    }
    if (!address.trim()) {
      toast.error("Please enter your delivery address before creating a subscription.");
      return;
    }
    if (subDaysMask <= 0) {
      toast.error("Select at least one delivery weekday.");
      return;
    }
    setSubCreating(true);
    try {
      await freshVendorService.createFreshSubscription({
        deliveryDaysMask: subDaysMask,
        deliverySlot: slot,
        deliveryAddress: address.trim(),
        items: cartList.map((c) => ({
          vendorProductId: c.itemId,
          skuId: c.sku,
          quantity: c.quantity,
        })),
      });
      toast.success("Recurring Mana Fresh subscription created!");
      setCart({});
      setActiveTab("SUBSCRIPTIONS");
      await loadOrdersAndSubscriptions();
    } catch (err: any) {
      toast.error(err?.message || "Could not create Fresh subscription");
    } finally {
      setSubCreating(false);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    try {
      await freshVendorService.cancelStorefrontOrder(orderId, "Cancelled by resident from Mana Fresh");
      toast.success("Order cancelled and stock released.");
      await loadOrdersAndSubscriptions();
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Could not cancel order");
    }
  };

  const toggleSubDayBit = (bit: number) => {
    setSubDaysMask((prev) => (prev & bit ? prev & ~bit : prev | bit));
  };

  const formatDaysMask = (mask: number) =>
    WEEKDAYS.filter((d) => (mask & d.bit) !== 0)
      .map((d) => d.label)
      .join(", ") || "Custom";

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-1">
            <Leaf className="w-4 h-4" />
            MANA Fresh Hyperlocal Storefront
          </div>
          <h1 className="text-2xl font-bold">Farm-Fresh Produce, Cuts, Meat & Batters</h1>
          <p className="text-sm text-emerald-50 mt-1">
            {serviceability?.isServiceable
              ? `Serving ${serviceability.cityName} • ${serviceability.zoneName} • Est. ${
                  serviceability.estimatedDeliveryMinutes ?? 45
                } mins • Free delivery above ₹${serviceability.freeDeliveryAbove ?? 499}`
              : "Unified community catalog fulfilled from nearest MANA dark store & partner hubs"}
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white/10 px-4 py-3 rounded-xl">
          <ShoppingCart className="w-5 h-5" />
          <div className="text-sm">
            <div className="font-bold">{cartList.reduce((a, b) => a + b.quantity, 0)} items</div>
            <div className="text-xs text-emerald-100">₹{cartTotal.toFixed(0)}</div>
          </div>
        </div>
      </div>

      {/* Pending Substitutions Alert */}
      {pendingSubs.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 text-sm font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            Pending Substitution Requests ({pendingSubs.length})
          </div>
          {pendingSubs.map((offer) => (
            <div
              key={offer.offerRef}
              className="bg-white border border-amber-100 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="text-xs text-gray-700">
                <span className="font-mono font-bold text-amber-700 mr-2">{offer.offerRef}</span>
                {offer.notificationMessage}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleRespondSubstitution(offer.offerRef, "ACCEPT")}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                >
                  Accept Substitute
                </button>
                <button
                  onClick={() => handleRespondSubstitution(offer.offerRef, "CANCEL_ITEM")}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold"
                >
                  Cancel Item
                </button>
                <button
                  onClick={() => handleRespondSubstitution(offer.offerRef, "FULL_REFUND")}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold"
                >
                  Full Refund
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
        {(
          [
            { id: "STOREFRONT", label: "Fresh Storefront" },
            { id: "ORDERS", label: `My Fresh Orders (${myOrders.length})` },
            { id: "SUBSCRIPTIONS", label: `Subscriptions (${mySubscriptions.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === tab.id
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "STOREFRONT" && (
        <>
          {/* Search & Categories */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    category === c
                      ? "bg-emerald-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {c.replace("_", " ")}
                </button>
              ))}
            </div>
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tomatoes, batter, chicken..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Unified Catalog + Cart Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {loading ? (
                <div className="col-span-2 text-center py-12 text-sm text-gray-500">Loading catalog...</div>
              ) : filteredItems.length === 0 ? (
                <div className="col-span-2 bg-white border border-gray-200 rounded-xl p-8 text-center text-sm text-gray-500">
                  No active items found in this category for your community yet.
                </div>
              ) : (
                filteredItems.map((item) => {
                  const activeVar = getActiveVariant(item);
                  const qty = cart[activeVar.sku]?.quantity || 0;
                  const variants = item.variants && item.variants.length > 0 ? item.variants : [activeVar];

                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-gray-900">{item.name}</h3>
                            <p className="text-xs text-gray-500">
                              {activeVar.packSize} • {item.pricingMode || "PER_KG"}
                            </p>
                          </div>
                          <span className="text-base font-extrabold text-emerald-700">₹{activeVar.price}</span>
                        </div>

                        {variants.length > 1 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {variants.map((v) => (
                              <button
                                key={v.sku}
                                onClick={() => setSelectedVariantSku((prev) => ({ ...prev, [item.id]: v.sku }))}
                                className={`text-[11px] px-2 py-0.5 rounded-md border font-semibold ${
                                  activeVar.sku === v.sku
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-gray-50 text-gray-700 border-gray-200"
                                }`}
                              >
                                {v.packSize} · ₹{v.price}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {item.freshCategory && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                              {item.freshCategory}
                            </span>
                          )}
                          {item.gradeType && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                              Grade {item.gradeType}
                            </span>
                          )}
                          {item.cutType && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
                              {item.cutType}
                            </span>
                          )}
                          {item.shelfLifeHours && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-600 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {item.shelfLifeHours}h shelf life
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className={`text-xs font-medium ${activeVar.inStock ? "text-emerald-600" : "text-red-500"}`}>
                          {activeVar.inStock ? `${activeVar.availableStock} available` : "Sold out"}
                        </span>
                        {qty === 0 ? (
                          <button
                            disabled={!activeVar.inStock}
                            onClick={() => updateCart(item, activeVar, 1)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs font-semibold rounded-lg"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateCart(item, activeVar, -1)}
                              className="p-1 rounded border border-gray-200"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-bold">{qty}</span>
                            <button
                              onClick={() => updateCart(item, activeVar, 1)}
                              className="p-1 rounded border border-gray-200"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Cart & Checkout */}
            <div className="bg-white border border-gray-200 rounded-xl p-5 h-fit space-y-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-emerald-600" /> Order Cart
              </h2>
              {cartList.length === 0 ? (
                <p className="text-xs text-gray-500">Add fresh produce, meat, or batters to place an order.</p>
              ) : (
                <div className="space-y-3">
                  {cartList.map((c) => (
                    <div key={c.sku} className="flex items-center justify-between text-sm">
                      <span>
                        {c.name} ({c.packSize}) × {c.quantity}
                      </span>
                      <span className="font-semibold">₹{(c.price * c.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="border-t pt-3 space-y-2.5">
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter Tower & Flat (e.g. Tower A - 402)"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                    <select
                      value={slot}
                      onChange={(e) => setSlot(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    >
                      <option value="06:00_08:00">Morning 06:00 – 08:00 AM</option>
                      <option value="08:00_10:00">Morning 08:00 – 10:00 AM</option>
                      <option value="18:00_20:00">Evening 06:00 – 08:00 PM</option>
                    </select>

                    {/* Payment Method Selector */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">Payment Method</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: "WALLET", label: "Wallet", icon: Wallet },
                          { id: "COD", label: "Cash/COD", icon: Banknote },
                          { id: "RAZORPAY", label: "UPI/Card", icon: CreditCard },
                        ].map((pm) => {
                          const Icon = pm.icon;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setPaymentMethod(pm.id as any)}
                              className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-[11px] font-semibold ${
                                paymentMethod === pm.id
                                  ? "bg-emerald-50 border-emerald-600 text-emerald-700"
                                  : "bg-white border-gray-200 text-gray-600"
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" /> {pm.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="text-xs text-gray-500 space-y-1 pt-1">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>₹{cartSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Delivery Fee</span>
                        <span>{effectiveDeliveryFee === 0 ? "FREE" : `₹${effectiveDeliveryFee.toFixed(2)}`}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-bold text-gray-900 pt-1 border-t">
                      <span>Total</span>
                      <span>₹{cartTotal.toFixed(2)}</span>
                    </div>

                    <button
                      onClick={handleCheckout}
                      disabled={checkingOut}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Truck className="w-4 h-4" />
                      {checkingOut ? "Routing Order..." : "Checkout Now"}
                    </button>

                    {/* Quick Convert Cart to Recurring Subscription */}
                    <div className="pt-2 border-t border-gray-100 space-y-2">
                      <div className="text-[11px] font-semibold text-gray-600 flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5 text-emerald-600" /> Or schedule as recurring Fresh delivery
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {WEEKDAYS.map((d) => (
                          <button
                            key={d.bit}
                            type="button"
                            onClick={() => toggleSubDayBit(d.bit)}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              subDaysMask & d.bit
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-gray-50 text-gray-600 border-gray-200"
                            }`}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleCreateSubscriptionFromCart}
                        disabled={subCreating}
                        className="w-full py-2 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-semibold rounded-xl text-xs transition"
                      >
                        {subCreating ? "Creating Subscription..." : "Save Cart as Recurring Subscription"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === "ORDERS" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">My Mana Fresh Orders</h2>
            <button
              onClick={loadOrdersAndSubscriptions}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          {myOrders.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-sm text-gray-500">
              No Mana Fresh storefront orders yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myOrders.map((o) => (
                <div key={o.orderId} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-mono text-xs font-bold text-emerald-700">{o.orderNumber}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {o.deliveryAddress} • {o.deliverySlot}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                        {o.status}
                      </span>
                      <div className="text-[11px] text-gray-500 mt-1">
                        {o.paymentMethod} • {o.paymentStatus}
                      </div>
                    </div>
                  </div>
                  <div className="divide-y divide-gray-100 text-xs">
                    {o.items?.map((it, idx) => (
                      <div key={idx} className="py-1.5 flex justify-between">
                        <span>
                          {it.title} ({it.packSize || it.sku}) × {it.quantity}
                        </span>
                        <span className="font-semibold">₹{Number(it.totalPrice).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                    <div>
                      <span className="font-bold text-gray-900">Total: ₹{Number(o.totalAmount).toFixed(2)}</span>
                      {o.handoverOtp && (
                        <span className="ml-3 font-mono bg-amber-50 text-amber-800 px-2 py-0.5 rounded">
                          OTP: {o.handoverOtp}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {o.status === "PENDING" && o.paymentStatus === "PENDING" && o.paymentMethod !== "COD" && (
                        <button
                          onClick={() => openRazorpayForOrder(o.orderNumber)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
                        >
                          Complete Payment
                        </button>
                      )}
                      {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                        <button
                          onClick={() => handleCancelOrder(o.orderId)}
                          className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-semibold"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "SUBSCRIPTIONS" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-base font-bold text-gray-900">My Recurring Fresh Subscriptions</h2>
            {mySubscriptions.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-500">
                No active Fresh subscriptions yet. Build a cart on the Storefront tab and click "Save Cart as Recurring Subscription".
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mySubscriptions.map((sub) => (
                  <div key={sub.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-sm font-bold text-gray-900">
                          Subscription #{sub.id} • {formatDaysMask(sub.deliveryDaysMask)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {sub.deliveryAddress} • {sub.deliverySlot}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                        {sub.status}
                      </span>
                    </div>
                    <div className="text-xs space-y-1">
                      {sub.items?.map((it) => (
                        <div key={it.id} className="flex justify-between">
                          <span>
                            {it.productName || `Product #${it.vendorProductId}`} × {it.quantity} {it.unitOfMeasure}
                          </span>
                          <span className="font-semibold">₹{Number(it.unitPrice).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                      <span className="font-bold text-emerald-700">
                        ₹{Number(sub.dailyTotalAmount || 0).toFixed(2)} / delivery
                      </span>
                      <div className="flex items-center gap-2">
                        {sub.status === "ACTIVE" && (
                          <button
                            onClick={async () => {
                              await freshVendorService.pauseFreshSubscription(sub.id);
                              toast.success("Subscription paused");
                              await loadOrdersAndSubscriptions();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 rounded-lg font-semibold"
                          >
                            <PauseCircle className="w-3.5 h-3.5" /> Pause
                          </button>
                        )}
                        {sub.status === "PAUSED" && (
                          <button
                            onClick={async () => {
                              await freshVendorService.resumeFreshSubscription(sub.id);
                              toast.success("Subscription resumed");
                              await loadOrdersAndSubscriptions();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-semibold"
                          >
                            <PlayCircle className="w-3.5 h-3.5" /> Resume
                          </button>
                        )}
                        {sub.status !== "CANCELLED" && (
                          <button
                            onClick={async () => {
                              await freshVendorService.cancelFreshSubscription(sub.id);
                              toast.success("Subscription cancelled");
                              await loadOrdersAndSubscriptions();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {templates.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" /> Curated Daily Basket Templates
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-gray-900">{tpl.title}</div>
                      <p className="text-xs text-gray-500 mt-0.5">{tpl.description}</p>
                      <div className="text-xs font-semibold text-emerald-700 mt-1">
                        ₹{tpl.price} / {tpl.frequency}
                      </div>
                    </div>
                    <button
                      onClick={() => handleSubscribeTemplate(tpl.templateCode)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shrink-0"
                    >
                      Subscribe
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
