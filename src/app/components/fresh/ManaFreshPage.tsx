import { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Search, Leaf, Truck, Package, Plus, Minus, Sparkles, Clock } from "lucide-react";
import { toast } from "sonner";
import { freshVendorService } from "../../../services/freshVendorService";
import { apiClient } from "../../../services/common/apiClient";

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
}

interface SubscriptionTemplate {
  id: number;
  templateCode: string;
  title: string;
  description?: string;
  price: number;
  frequency: string;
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

export function ManaFreshPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [templates, setTemplates] = useState<SubscriptionTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, { item: CatalogItem; quantity: number }>>({});
  const [address, setAddress] = useState("Tower A - 402");
  const [slot, setSlot] = useState("06:00_08:00");
  const [checkingOut, setCheckingOut] = useState(false);
  const [serviceability, setServiceability] = useState<{
    isServiceable: boolean;
    cityName?: string;
    zoneName?: string;
    minOrderAmount?: number;
    freeDeliveryAbove?: number;
    estimatedDeliveryMinutes?: number;
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catalogRes, tplRes, svcRes] = await Promise.all([
        freshVendorService.getStorefrontCatalog(undefined, category, search),
        apiClient.get<SubscriptionTemplate[]>("/v1/daily-basket/templates").catch(() => []),
        freshVendorService.resolveServiceability().catch(() => null),
      ]);
      setItems(Array.isArray(catalogRes) ? catalogRes : []);
      setTemplates(Array.isArray(tplRes) ? tplRes : []);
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

  useEffect(() => {
    loadData();
  }, [category]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
  }, [items, search]);

  const cartList = Object.values(cart);
  const cartTotal = cartList.reduce((acc, c) => acc + c.item.price * c.quantity, 0);

  const updateCart = (item: CatalogItem, delta: number) => {
    setCart((prev) => {
      const current = prev[item.sku]?.quantity || 0;
      const next = current + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[item.sku];
        return copy;
      }
      return { ...prev, [item.sku]: { item, quantity: next } };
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

  const handleCheckout = async () => {
    if (cartList.length === 0) return;
    setCheckingOut(true);
    try {
      const res = await freshVendorService.checkoutStorefront({
        items: cartList.map((c) => ({
          vendorProductId: c.item.id,
          skuId: c.item.sku,
          quantity: c.quantity,
        })),
        deliveryAddress: address,
        deliverySlot: slot,
        paymentMethod: "WALLET",
      });
      setCart({});
      toast.success(`Order ${res.orderNumber} placed! Handover OTP: ${res.handoverOtp}`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Checkout failed — item may just have sold out.");
    } finally {
      setCheckingOut(false);
    }
  };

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
              ? `Serving ${serviceability.cityName} • ${serviceability.zoneName} • Est. ${serviceability.estimatedDeliveryMinutes ?? 45} mins • Free delivery above ₹${serviceability.freeDeliveryAbove ?? 499}`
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

      {/* Fixed Subscription Templates */}
      {templates.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" /> Curated Subscription Baskets
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((tpl) => (
              <div key={tpl.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4">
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
              const qty = cart[item.sku]?.quantity || 0;
              return (
                <div key={item.sku} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-gray-900">{item.name}</h3>
                        <p className="text-xs text-gray-500">
                          {item.packSize} • {item.pricingMode || "PER_KG"}
                        </p>
                      </div>
                      <span className="text-base font-extrabold text-emerald-700">₹{item.price}</span>
                    </div>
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
                    <span className={`text-xs font-medium ${item.inStock ? "text-emerald-600" : "text-red-500"}`}>
                      {item.inStock ? `${item.availableStock} available` : "Sold out"}
                    </span>
                    {qty === 0 ? (
                      <button
                        disabled={!item.inStock}
                        onClick={() => updateCart(item, 1)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs font-semibold rounded-lg"
                      >
                        Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateCart(item, -1)} className="p-1 rounded border border-gray-200">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm font-bold">{qty}</span>
                        <button onClick={() => updateCart(item, 1)} className="p-1 rounded border border-gray-200">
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
            <div className="space-y-2.5">
              {cartList.map(({ item, quantity }) => (
                <div key={item.sku} className="flex items-center justify-between text-sm">
                  <span>
                    {item.name} × {quantity}
                  </span>
                  <span className="font-semibold">₹{(item.price * quantity).toFixed(2)}</span>
                </div>
              ))}
              <div className="border-t pt-3 space-y-2">
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Tower & Flat"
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
                <div className="flex items-center justify-between font-bold text-gray-900 pt-1">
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
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
