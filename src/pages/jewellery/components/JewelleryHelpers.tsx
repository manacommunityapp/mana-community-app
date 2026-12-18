import React, { useEffect, useState } from "react";
import {
  Camera,
  Check,
  ExternalLink,
  GitCompare,
  Heart,
  MessageCircle,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import {
  jewelleryService,
  type FitProfile,
  type JewelleryCategory,
  type JewelleryEnquiry,
  type JewelleryMaterial,
  type JewelleryProduct,
  type JewellerySort,
  type JewelleryStyle,
} from "../../../services/jewellery/jewelleryService";
import { showError, showSuccess } from "../../../utils/ToastUtils";

export const FALLBACK_JEWELLERY_IMAGE =
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80";

/** Standardized vendor taxonomy options (customer catalogue filters come dynamically from /api/jewellery/filters). */
export const JEWELLERY_CATEGORY_OPTIONS: { id: JewelleryCategory; name: string }[] = [
  { id: "NECKLACE", name: "Necklaces" },
  { id: "EARRINGS", name: "Earrings" },
  { id: "BANGLE", name: "Bangles" },
  { id: "RING", name: "Rings" },
  { id: "BRACELET", name: "Bracelets" },
  { id: "CHAIN", name: "Chains" },
  { id: "PENDANT", name: "Pendants" },
  { id: "LOCKET", name: "Lockets" },
  { id: "MAANG_TIKKA", name: "Maang Tikas" },
  { id: "HIP_BELT", name: "Hip Belts" },
  { id: "ANKLET", name: "Anklets" },
  { id: "NOSE_RING", name: "Nose Rings" },
  { id: "OTHER", name: "Other" },
];

export const JEWELLERY_MATERIAL_OPTIONS: { id: JewelleryMaterial; name: string }[] = [
  { id: "GOLD", name: "Gold" },
  { id: "SILVER", name: "Silver" },
  { id: "DIAMOND", name: "Diamond" },
  { id: "PLATINUM", name: "Platinum" },
  { id: "PANCHALOHA", name: "Panchaloha" },
  { id: "GOLD_PLATED", name: "Gold Plated" },
  { id: "GERMAN_SILVER", name: "German Silver" },
  { id: "GEMSTONE", name: "Gemstone" },
  { id: "IMITATION", name: "Imitation Jewellery" },
  { id: "ARTIFICIAL", name: "Fashion / Artificial" },
];

export const JEWELLERY_STYLE_OPTIONS: { id: JewelleryStyle; name: string }[] = [
  { id: "ANTIQUE", name: "Antique" },
  { id: "NAKSHI", name: "Nakshi" },
  { id: "TEMPLE", name: "Temple" },
  { id: "VICTORIAN", name: "Victorian" },
  { id: "FULL_STONE", name: "Full Stone" },
  { id: "KUNDAN_POLKI", name: "Kundan & Polki" },
  { id: "BRIDAL", name: "Bridal" },
  { id: "DAILY_WEAR", name: "Daily Wear" },
  { id: "MINIMALIST", name: "Minimalist" },
];

export function getCategoryLabel(id?: string): string {
  if (!id) return "";
  return JEWELLERY_CATEGORY_OPTIONS.find((c) => c.id === id)?.name ?? id.replace(/_/g, " ");
}

export function getMaterialLabel(id?: string): string {
  if (!id) return "";
  return JEWELLERY_MATERIAL_OPTIONS.find((m) => m.id === id)?.name ?? id.replace(/_/g, " ");
}

export function getStyleLabel(id?: string): string {
  if (!id) return "";
  return JEWELLERY_STYLE_OPTIONS.find((s) => s.id === id)?.name ?? id.replace(/_/g, " ");
}

export const PURITIES = [
  { key: "ALL", label: "Any Purity" },
  { key: "22K", label: "22K (916)" },
  { key: "18K", label: "18K (750)" },
  { key: "14K", label: "14K" },
  { key: "925", label: "925 Silver" },
  { key: "VVS1", label: "VVS1 Diamond" },
];

export const OCCASIONS = [
  { key: "ALL", label: "All Occasions" },
  { key: "WEDDING", label: "Wedding & Bridal" },
  { key: "FESTIVE", label: "Festive" },
  { key: "DAILY", label: "Daily Wear" },
  { key: "TEMPLE", label: "Temple Heritage" },
  { key: "GIFTING", label: "Gifting" },
];

export const PRICE_RANGES = [
  { key: "0", label: "Any Budget", value: 0 },
  { key: "5000", label: "Under ₹5,000", value: 5000 },
  { key: "50000", label: "Under ₹50,000", value: 50000 },
  { key: "150000", label: "Under ₹1,50,000", value: 150000 },
  { key: "300000", label: "Under ₹3,00,000", value: 300000 },
];

export const SORT_OPTIONS: { key: JewellerySort; label: string }[] = [
  { key: "newest", label: "Newest Designs" },
  { key: "price_asc", label: "Price: Low to High" },
  { key: "price_desc", label: "Price: High to Low" },
];

export interface FestiveCollection {
  title: string;
  subtitle: string;
  accent: string;
  tag: string;
  category?: "ALL" | JewelleryCategory;
  material?: "ALL" | JewelleryMaterial;
  occasion?: string;
  search?: string;
  maxPrice?: number;
}

export const FESTIVE_COLLECTIONS: FestiveCollection[] = [
  {
    title: "Bridal Sets",
    subtitle: "Traditional temple & polki heirloom sets",
    accent: "from-[#1E1B4B] via-[#312E81] to-[#4C1D95]",
    tag: "WEDDING",
    category: "NECKLACE",
  },
  {
    title: "Diwali Special",
    subtitle: "Pure gold coins & festive adornments",
    accent: "from-[#0F4C3A] to-[#008767]",
    tag: "GOLD",
    material: "GOLD",
  },
  {
    title: "Akshaya Tritiya",
    subtitle: "Auspicious gold & certified diamond sets",
    accent: "from-[#312E81] to-[#4F46E5]",
    tag: "FESTIVE",
    material: "DIAMOND",
  },
  {
    title: "Under ₹5,000",
    subtitle: "Affordable everyday 925 silver & daily wear",
    accent: "from-[#1E293B] to-[#334155]",
    tag: "BUDGET",
    maxPrice: 5000,
  },
];

export const FACE_SHAPES: {
  key: FitProfile["faceShape"];
  label: string;
  desc: string;
  tip: string;
}[] = [
  {
    key: "oval",
    label: "Oval",
    desc: "Balanced forehead & softly rounded jawline",
    tip: 'Best with: 10–60mm drops, studs, hoops & 14–28" necklaces',
  },
  {
    key: "round",
    label: "Round",
    desc: "Full cheeks with equal face width & length",
    tip: 'Best with: Elongated drops (30–70mm) & longer 18–30" necklaces',
  },
  {
    key: "square",
    label: "Square",
    desc: "Strong jawline with broad forehead",
    tip: 'Best with: Medium curves/hoops (15–40mm) & 16–24" necklaces',
  },
  {
    key: "heart",
    label: "Heart",
    desc: "Wider forehead tapering to a pointed chin",
    tip: 'Best with: Chandelier/teardrop earrings (20–50mm) & 14–20" chokers',
  },
  {
    key: "oblong",
    label: "Oblong",
    desc: "Longer face shape with sleek cheekbones",
    tip: 'Best with: Clustered studs/short drops (5–30mm) & 14–18" necklaces',
  },
];

export function formatProductPrice(product: JewelleryProduct): {
  primary: string;
  disclaimer?: string;
} {
  if (product.priceType === "ENQUIRY" || product.totalPrice <= 0) {
    return {
      primary: "Price on Enquiry",
      disclaimer: "Price depends on weight, daily metal rate, making charges & stone selection.",
    };
  }
  if (product.priceType === "ESTIMATED") {
    return {
      primary: `Est. ₹${product.totalPrice.toLocaleString("en-IN")}`,
      disclaimer: "Indicative estimate — confirm final price with the jeweller based on live metal rate.",
    };
  }
  return {
    primary: `₹${product.totalPrice.toLocaleString("en-IN")}`,
  };
}

export function computePriceBreakdown(product: JewelleryProduct): { label: string; value: number }[] {
  const rows: { label: string; value: number }[] = [];
  const goldCost =
    product.netWeightG != null && product.goldRatePerGram != null
      ? Math.round(product.netWeightG * product.goldRatePerGram)
      : 0;

  if (goldCost > 0) {
    rows.push({
      label: `Gold Rate (${product.netWeightG}g @ ₹${product.goldRatePerGram?.toLocaleString("en-IN")}/g)`,
      value: goldCost,
    });
  }
  if (product.makingCharges != null && product.makingCharges > 0) {
    rows.push({ label: "Making Charges", value: Math.round(product.makingCharges) });
  }
  if (product.stoneCost != null && product.stoneCost > 0) {
    rows.push({ label: "Stone / Diamond Cost", value: Math.round(product.stoneCost) });
  }
  const preTaxSubtotal = goldCost + (product.makingCharges ?? 0) + (product.stoneCost ?? 0);
  if (product.gstPercent != null && product.gstPercent > 0 && product.totalPrice > 0) {
    const gstValue =
      preTaxSubtotal > 0
        ? Math.round(preTaxSubtotal * (product.gstPercent / 100))
        : Math.round(product.totalPrice - product.totalPrice / (1 + product.gstPercent / 100));
    rows.push({ label: `GST (${product.gstPercent}%)`, value: gstValue });
  }
  return rows;
}

export function buildWhatsAppUrl(phoneNumber?: string, shopName?: string): string | null {
  if (!phoneNumber) return null;
  const digits = phoneNumber.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const msg = encodeURIComponent(
    `Hello ${shopName || "Jeweller"}, I saw your collection on Mana Jewellery Hub and would like to enquire.`
  );
  return `https://wa.me/${normalized}?text=${msg}`;
}

export function buildProductWhatsAppUrl(
  phoneNumber: string | undefined,
  product: Pick<JewelleryProduct, "id" | "name" | "sku" | "vendorName">,
  enquiryRef?: string,
  customMessage?: string
): string | null {
  if (!phoneNumber) return null;
  const digits = phoneNumber.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const productUrl =
    typeof window !== "undefined" ? `${window.location.origin}/jewellery/${product.id}` : "";
  const lines = [
    `Hello ${product.vendorName || "Jeweller"}, I am interested in this jewellery design on Mana Jewellery Hub:`,
    ``,
    `Product: ${product.name}`,
    `SKU: ${product.sku || `JH-${product.id}`}`,
    enquiryRef ? `Enquiry Ref: ${enquiryRef}` : null,
    productUrl ? `Link: ${productUrl}` : null,
    customMessage?.trim() ? `Message: ${customMessage.trim()}` : null,
    ``,
    `Please share the latest price and availability.`,
  ].filter((l) => l !== null);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function ProductCard({
  product,
  onSelect,
  onTryOn,
  onToggleWishlist,
  onOpenVendor,
  onEnquire,
  onToggleCompare,
  isCompared,
}: {
  product: JewelleryProduct;
  onSelect: (p: JewelleryProduct) => void;
  onTryOn: (p: JewelleryProduct) => void;
  onToggleWishlist: (p: JewelleryProduct) => void;
  onOpenVendor?: (vendorId: string) => void;
  onEnquire?: (p: JewelleryProduct) => void;
  onToggleCompare?: (p: JewelleryProduct) => void;
  isCompared?: boolean;
}) {
  const priceDisplay = formatProductPrice(product);

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-[#EBEFF2] shadow-2xs hover:shadow-md hover:border-[#DFE4E8] transition-all flex flex-col group min-w-0">
      <div
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] bg-[#F0F4FF] overflow-hidden cursor-pointer"
      >
        <img
          src={product.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
        />
        {product.huid && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-md text-[10px] font-mono font-semibold text-[#0D0D2B] shadow-xs border border-[#EBEFF2]">
            HUID: {product.huid}
          </span>
        )}
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]/60 text-[10px] font-bold">
          {product.purity || getMaterialLabel(product.material)}
        </span>

        {product.tryOnAssetUrl && (
          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#1E1B4B]/90 text-[#00D09C] text-[10px] font-bold flex items-center gap-1 shadow-xs">
            <Sparkles className="w-3 h-3" />
            Try-On Ready
          </span>
        )}

        {product.madeToOrder && (
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10px] font-bold">
            Made to Order
          </span>
        )}

        {product.status === "OUT_OF_STOCK" && (
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
            Out of Stock
          </span>
        )}
      </div>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between min-w-0">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenVendor?.(product.vendorId)}
              className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5] hover:text-[#4338CA] text-left cursor-pointer truncate min-w-0"
            >
              {product.vendorName || "Verified Jeweller"}
            </button>
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(product)}
                title={isCompared ? "Remove from compare" : "Compare design"}
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                  isCompared
                    ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                    : "border-[#EBEFF2] text-[#7C7E8C] hover:border-[#4F46E5]/40 hover:text-[#4F46E5]"
                }`}
              >
                {isCompared ? <Check className="w-2.5 h-2.5" /> : <GitCompare className="w-2.5 h-2.5" />}
                Compare
              </button>
            )}
          </div>
          <h3
            onClick={() => onSelect(product)}
            className="font-bold text-[#0D0D2B] text-sm leading-snug line-clamp-1 mt-1 cursor-pointer hover:text-[#4F46E5] tracking-tight"
          >
            {product.name}
          </h3>
          <p className="text-xs text-[#7C7E8C] mt-1 line-clamp-2 leading-relaxed">
            {product.description ||
              [getMaterialLabel(product.material), getCategoryLabel(product.category), product.style ? getStyleLabel(product.style) : ""]
                .filter(Boolean)
                .join(" · ")}
          </p>
        </div>

        <div className="mt-3.5 pt-3 border-t border-[#EBEFF2] flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <span className="text-[10px] font-medium text-[#7C7E8C] block leading-none mb-0.5">
              {product.priceType === "ESTIMATED" ? "Indicative" : "Price"}
            </span>
            <p className="text-sm sm:text-[15px] font-extrabold text-[#0D0D2B] tracking-tight truncate">
              {priceDisplay.primary}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              aria-label={product.isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              data-testid={`wishlist-btn-${product.id}`}
              className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                product.isWishlisted
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-[#EBEFF2] text-[#7C7E8C] hover:text-rose-500 hover:bg-rose-50/50"
              }`}
            >
              <Heart className={`w-4 h-4 ${product.isWishlisted ? "fill-rose-500" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => onTryOn(product)}
              className="px-2.5 py-1.5 rounded-xl bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] font-bold text-xs hover:bg-[#D1F5EB] transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-[#008767]" />
              Try On
            </button>
            {onEnquire ? (
              <button
                type="button"
                onClick={() => onEnquire(product)}
                className="p-1.5 rounded-xl bg-[#4F46E5] text-white hover:bg-[#4338CA] cursor-pointer transition-colors"
                title="Enquire / WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="p-1.5 rounded-xl text-[#7C7E8C] hover:text-[#0D0D2B] hover:bg-[#F0F4FF] cursor-pointer"
                title="View Details"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductDetailModal({
  product,
  vendorPhone,
  similarProducts = [],
  onClose,
  onTryOn,
  onToggleWishlist,
  onAddToBag,
  onOpenVendor,
  onSelectSimilar,
  onEnquiryCreated,
}: {
  product: JewelleryProduct;
  vendorPhone?: string;
  similarProducts?: JewelleryProduct[];
  onClose: () => void;
  onTryOn: (p: JewelleryProduct) => void;
  onToggleWishlist: (p: JewelleryProduct) => void;
  onAddToBag: (p: JewelleryProduct) => void;
  onOpenVendor: (vendorId: string) => void;
  onSelectSimilar?: (p: JewelleryProduct) => void;
  onEnquiryCreated?: (enquiry: JewelleryEnquiry) => void;
}) {
  const images = product.imageUrls.length > 0 ? product.imageUrls : [FALLBACK_JEWELLERY_IMAGE];
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const [showEnquiryBox, setShowEnquiryBox] = useState(false);
  const [enquiryMsg, setEnquiryMsg] = useState(
    `Hi, please share the latest price and availability for ${product.name}.`
  );
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [savedEnquiry, setSavedEnquiry] = useState<JewelleryEnquiry | null>(null);

  useEffect(() => {
    setSelectedImageIdx(0);
    setZoomed(false);
    setShowEnquiryBox(false);
    setSavedEnquiry(null);
    setEnquiryMsg(`Hi, please share the latest price and availability for ${product.name}.`);
  }, [product.id, product.name]);

  const breakdown = computePriceBreakdown(product);
  const priceDisplay = formatProductPrice(product);
  const resolvedPhone = savedEnquiry?.vendorPhone || vendorPhone;
  const whatsappUrl = buildProductWhatsAppUrl(
    resolvedPhone,
    product,
    savedEnquiry?.enquiryRef,
    enquiryMsg
  );

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEnquiry(true);
    try {
      const created = await jewelleryService.createEnquiry({
        productId: product.id,
        message: enquiryMsg.trim(),
        preferredChannel: "WHATSAPP",
      });
      setSavedEnquiry(created);
      onEnquiryCreated?.(created);
      showSuccess(`Enquiry saved (${created.enquiryRef}). You can now message the jeweller on WhatsApp.`);
    } catch (err: any) {
      showError(err?.message || "Could not submit enquiry.");
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#4F46E5] uppercase tracking-wider">
              {product.purity || product.material}
            </span>
            {product.occasion && (
              <span className="px-2 py-0.5 rounded-md bg-[#F0F4FF] text-[#4338CA] text-[10px] font-bold">
                {product.occasion}
              </span>
            )}
            {product.status === "OUT_OF_STOCK" && (
              <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                Out of Stock
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-testid="wishlist-toggle"
              aria-label="Toggle wishlist"
              onClick={() => onToggleWishlist(product)}
              className={`p-1.5 rounded-xl border cursor-pointer ${
                product.isWishlisted
                  ? "border-rose-200 bg-rose-50 text-rose-600"
                  : "border-[#EBEFF2] text-[#7C7E8C] hover:text-rose-500"
              }`}
            >
              <Heart className={`w-4 h-4 ${product.isWishlisted ? "fill-rose-500" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#7C7E8C] hover:text-[#0D0D2B] hover:bg-[#F9FAFC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Multi-Image Gallery with Zoom */}
        <div className="space-y-2.5">
          <div
            onClick={() => setZoomed((z) => !z)}
            className="relative aspect-[4/3] max-h-[340px] w-full rounded-2xl bg-[#F0F4FF] overflow-hidden cursor-zoom-in border border-[#EBEFF2]"
          >
            <img
              src={images[selectedImageIdx] || FALLBACK_JEWELLERY_IMAGE}
              alt={`${product.name} view ${selectedImageIdx + 1}`}
              className={`w-full h-full object-cover transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : ""
              }`}
            />
            <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#1E1B4B]/80 text-white text-[10px] font-semibold flex items-center gap-1">
              <ZoomIn className="w-3 h-3" /> {zoomed ? "Reset Zoom" : "Click to Zoom"}
            </span>
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === selectedImageIdx ? "border-[#4F46E5]" : "border-[#EBEFF2] opacity-75 hover:opacity-100"
                  }`}
                >
                  <img src={url} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#0D0D2B] tracking-tight">{product.name}</h3>
          <p className="text-xs text-[#7C7E8C] mt-1.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVendor(product.vendorId);
              }}
              className="font-bold text-[#4F46E5] hover:underline cursor-pointer"
            >
              By {product.vendorName}
            </button>
            {product.huid && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] font-mono font-semibold text-[11px]">
                <ShieldCheck className="w-3 h-3" />
                HUID: {product.huid}
              </span>
            )}
            {product.netWeightG != null && <span className="font-medium text-[#44475B]">· {product.netWeightG}g</span>}
            {product.sku && <span className="text-[#7C7E8C] font-mono">· SKU: {product.sku}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] text-[10px] font-bold">
              {getMaterialLabel(product.material)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F9FAFC] border border-[#EBEFF2] text-[#44475B] text-[10px] font-semibold">
              {getCategoryLabel(product.category)}
            </span>
            {product.style && (
              <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10px] font-semibold">
                {getStyleLabel(product.style)}
              </span>
            )}
            {product.madeToOrder && (
              <span className="px-2 py-0.5 rounded-full bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] text-[10px] font-bold">
                Made to Order · Enquire for Custom Sizing
              </span>
            )}
          </div>
          {product.description && (
            <p className="text-xs sm:text-sm text-[#44475B] mt-2 leading-relaxed">{product.description}</p>
          )}
        </div>

        {/* Transparent Pricing Breakdown */}
        <div className="p-4 rounded-2xl bg-[#F9FAFC] border border-[#EBEFF2] space-y-2 text-xs">
          <p className="font-bold text-[#0D0D2B]">Price Breakdown</p>
          {breakdown.length > 0 ? (
            breakdown.map((row) => (
              <div key={row.label} className="flex justify-between text-[#44475B]">
                <span>{row.label}</span>
                <span className="font-semibold">₹{row.value.toLocaleString("en-IN")}</span>
              </div>
            ))
          ) : (
            <p className="text-[#7C7E8C]">
              {product.priceType === "ENQUIRY"
                ? "Custom / daily-rate pricing — enquire directly with the jeweller."
                : "All-inclusive price quoted by verified jeweller."}
            </p>
          )}
          <div className="pt-2.5 border-t border-[#EBEFF2] flex justify-between font-extrabold text-[#0D0D2B] text-sm">
            <span>{product.priceType === "ESTIMATED" ? "Estimated Total" : "Total Amount"}</span>
            <span>{priceDisplay.primary}</span>
          </div>
          {priceDisplay.disclaimer && (
            <p className="text-[11px] font-medium text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1.5 rounded-lg">
              {priceDisplay.disclaimer}
            </p>
          )}
        </div>

        {/* Persisted Enquiry + WhatsApp Flow */}
        {showEnquiryBox && (
          <form
            onSubmit={handleSubmitEnquiry}
            className="p-4 rounded-2xl bg-[#E6FAF5] border border-[#A7F3D0] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#008767] uppercase tracking-wider">
                Enquire with {product.vendorName}
              </h4>
              {savedEnquiry && (
                <span className="text-[11px] font-mono font-bold text-[#008767]">
                  Saved · Ref: {savedEnquiry.enquiryRef}
                </span>
              )}
            </div>
            <textarea
              rows={2}
              value={enquiryMsg}
              onChange={(e) => setEnquiryMsg(e.target.value)}
              placeholder="Ask about price, customisation, hallmark certificate, or viewing..."
              className="w-full p-2.5 rounded-xl border border-[#A7F3D0] bg-white text-xs text-[#0D0D2B] focus:outline-none focus:ring-2 focus:ring-[#00D09C]/30"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={submittingEnquiry}
                className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingEnquiry ? "Saving..." : savedEnquiry ? "Enquiry Saved" : "Save Enquiry"}
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-[#008767] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#006F54]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Continue on WhatsApp
                </a>
              )}
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setShowEnquiryBox((prev) => !prev)}
            className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-[#4F46E5] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#4338CA] cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            Enquire / WhatsApp
          </button>
          <button
            type="button"
            onClick={() => {
              onTryOn(product);
              onClose();
            }}
            className="flex-1 min-w-[130px] py-2.5 px-4 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#00BA8B] cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Try On Virtually
          </button>
          <button
            type="button"
            disabled={product.status === "OUT_OF_STOCK"}
            onClick={() => {
              onAddToBag(product);
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl border border-[#DFE4E8] bg-white text-[#44475B] font-bold text-xs hover:bg-[#F9FAFC] disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Add to Cart
          </button>
        </div>

        {/* Similar Jewellery */}
        {similarProducts.length > 0 && (
          <div className="pt-3 border-t border-[#EBEFF2] space-y-2.5">
            <h4 className="text-xs font-bold text-[#0D0D2B] uppercase tracking-wider">
              Similar Designs
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {similarProducts.slice(0, 3).map((sim) => (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => onSelectSimilar?.(sim)}
                  className="text-left p-2 rounded-xl border border-[#EBEFF2] hover:border-[#4F46E5]/50 cursor-pointer bg-[#F9FAFC]"
                >
                  <img
                    src={sim.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                    alt={sim.name}
                    className="w-full h-24 object-cover rounded-lg mb-1.5"
                  />
                  <p className="text-[11px] font-bold text-[#0D0D2B] truncate">{sim.name}</p>
                  <p className="text-[11px] font-extrabold text-[#4F46E5]">
                    {formatProductPrice(sim).primary}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
