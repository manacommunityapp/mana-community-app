import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  Calendar,
  Camera,
  GitCompare,
  Heart,
  History,
  Loader2,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import {
  jewelleryService,
  type FitProfile,
  type JewelleryCatalogFilters,
  type JewelleryCategory,
  type JewelleryEnquiry,
  type JewelleryMaterial,
  type JewelleryProduct,
  type JewellerySort,
  type JewelleryStyle,
  type JewelleryVendor,
  type JewelleryWishlistItem,
  type RecommendationItem,
} from "../../services/jewellery/jewelleryService";
import { safeStorage } from "../../utils/storage";
import { showError, showSuccess } from "../../utils/ToastUtils";
import { AppointmentsTab } from "./components/AppointmentsTab";
import {
  buildWhatsAppUrl,
  FACE_SHAPES,
  FALLBACK_JEWELLERY_IMAGE,
  FESTIVE_COLLECTIONS,
  formatProductPrice,
  OCCASIONS,
  PRICE_RANGES,
  ProductCard,
  ProductDetailModal,
  PURITIES,
  SORT_OPTIONS,
  type FestiveCollection,
} from "./components/JewelleryHelpers";
import { MerchantConsoleTab } from "./components/MerchantConsoleTab";
import { TryOnStudioTab } from "./components/TryOnStudioTab";

type PortalTab =
  | "catalog"
  | "tryon"
  | "vendors"
  | "appointments"
  | "wishlist"
  | "enquiries"
  | "merchant";

const BAG_STORAGE_KEY = "mana_jewellery_bag";
const RECENTLY_VIEWED_KEY = "mana_jewellery_recently_viewed";

function loadStoredProducts(key: string): JewelleryProduct[] {
  try {
    const raw = safeStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function JewelleryPortal() {
  const { isAdmin, isSuperAdmin, isVendor } = useAuth();
  const canAccessMerchant = isVendor || isAdmin || isSuperAdmin;

  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams<{ id?: string; vendorId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const routeState = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.endsWith("/try-on")) {
      return { tab: "tryon" as PortalTab, merchantSubTab: "CATALOGUE" as const };
    }
    if (path.endsWith("/wishlist")) {
      return { tab: "wishlist" as PortalTab, merchantSubTab: "CATALOGUE" as const };
    }
    if (path.endsWith("/vendor/appointments")) {
      return { tab: "merchant" as PortalTab, merchantSubTab: "APPOINTMENTS" as const };
    }
    if (path.endsWith("/merchant")) {
      return { tab: "merchant" as PortalTab, merchantSubTab: "CATALOGUE" as const };
    }
    if (path.endsWith("/appointments")) {
      return { tab: "appointments" as PortalTab, merchantSubTab: "CATALOGUE" as const };
    }
    if (path.includes("/jewellery/vendor/") && params.vendorId) {
      return { tab: "vendors" as PortalTab, merchantSubTab: "CATALOGUE" as const };
    }
    return { tab: "catalog" as PortalTab, merchantSubTab: "CATALOGUE" as const };
  }, [location.pathname, params.vendorId]);

  const [activeTab, setActiveTab] = useState<PortalTab>(routeState.tab);
  useEffect(() => {
    setActiveTab(routeState.tab);
  }, [routeState.tab]);

  // Catalogue & URL-synced Filters
  const [products, setProducts] = useState<JewelleryProduct[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<JewelleryProduct[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);

  const [selectedCategory, setSelectedCategory] = useState<"ALL" | JewelleryCategory>(
    () => (searchParams.get("category") as JewelleryCategory) || "ALL"
  );
  const [selectedMaterial, setSelectedMaterial] = useState<"ALL" | JewelleryMaterial>(
    () => (searchParams.get("material") as JewelleryMaterial) || "ALL"
  );
  const [selectedStyle, setSelectedStyle] = useState<"ALL" | JewelleryStyle>(
    () => (searchParams.get("style") as JewelleryStyle) || "ALL"
  );
  const [catalogFilters, setCatalogFilters] = useState<JewelleryCatalogFilters>({
    totalProducts: 0,
    materials: [],
    categories: [],
    styles: [],
  });
  const [selectedPurity, setSelectedPurity] = useState<string>(
    () => searchParams.get("purity") || "ALL"
  );
  const [selectedOccasion, setSelectedOccasion] = useState<string>(
    () => searchParams.get("occasion") || "ALL"
  );
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(() => {
    const raw = Number(searchParams.get("maxPrice") || "0");
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  });
  const [sortOrder, setSortOrder] = useState<JewellerySort>(
    () => (searchParams.get("sort") as JewellerySort) || "newest"
  );
  const [tryOnReadyOnly, setTryOnReadyOnly] = useState<boolean>(
    () => searchParams.get("tryOn") === "1"
  );
  const [searchQuery, setSearchQuery] = useState<string>(() => searchParams.get("q") || "");
  const [debouncedSearch, setDebouncedSearch] = useState<string>(() => searchParams.get("q") || "");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Vendors & Storefront
  const [vendors, setVendors] = useState<JewelleryVendor[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [activeVendorStore, setActiveVendorStore] = useState<JewelleryVendor | null>(null);
  const [vendorStoreProducts, setVendorStoreProducts] = useState<JewelleryProduct[]>([]);
  const [vendorTryOnOnly, setVendorTryOnOnly] = useState(false);
  const [loadingStore, setLoadingStore] = useState(false);

  // Modals / Selections / Compare / Recently Viewed / Enquiries
  const [selectedProduct, setSelectedProduct] = useState<JewelleryProduct | null>(null);
  const [tryOnProduct, setTryOnProduct] = useState<JewelleryProduct | null>(null);
  const [bookingVendorId, setBookingVendorId] = useState<string | undefined>(
    searchParams.get("vendorId") ?? undefined
  );

  const [wishlist, setWishlist] = useState<JewelleryWishlistItem[]>([]);
  const [enquiries, setEnquiries] = useState<JewelleryEnquiry[]>([]);
  const [bag, setBag] = useState<JewelleryProduct[]>(() => loadStoredProducts(BAG_STORAGE_KEY));
  const [recentlyViewed, setRecentlyViewed] = useState<JewelleryProduct[]>(() =>
    loadStoredProducts(RECENTLY_VIEWED_KEY)
  );
  const [compareList, setCompareList] = useState<JewelleryProduct[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showBagDrawer, setShowBagDrawer] = useState(false);

  // Fit Profile & Recommendations
  const [fitProfile, setFitProfile] = useState<FitProfile | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [showFitModal, setShowFitModal] = useState(false);
  const [savingFit, setSavingFit] = useState(false);

  // Sync query params (?vendorId=... / ?productId=...)
  useEffect(() => {
    const qVendorId = searchParams.get("vendorId");
    if (qVendorId) setBookingVendorId(qVendorId);
  }, [searchParams]);

  // 300ms search debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Keep catalogue filter state shareable in URL when on main /jewellery route
  useEffect(() => {
    if (location.pathname.toLowerCase() !== "/jewellery") return;
    const next = new URLSearchParams();
    if (selectedCategory !== "ALL") next.set("category", selectedCategory);
    if (selectedMaterial !== "ALL") next.set("material", selectedMaterial);
    if (selectedStyle !== "ALL") next.set("style", selectedStyle);
    if (selectedPurity !== "ALL") next.set("purity", selectedPurity);
    if (selectedOccasion !== "ALL") next.set("occasion", selectedOccasion);
    if (maxPriceFilter > 0) next.set("maxPrice", String(maxPriceFilter));
    if (sortOrder !== "newest") next.set("sort", sortOrder);
    if (tryOnReadyOnly) next.set("tryOn", "1");
    if (debouncedSearch) next.set("q", debouncedSearch);

    const currentStr = searchParams.toString();
    const nextStr = next.toString();
    if (currentStr !== nextStr) {
      setSearchParams(next, { replace: true });
    }
  }, [
    location.pathname,
    selectedCategory,
    selectedMaterial,
    selectedStyle,
    selectedPurity,
    selectedOccasion,
    maxPriceFilter,
    sortOrder,
    tryOnReadyOnly,
    debouncedSearch,
    searchParams,
    setSearchParams,
  ]);

  const loadCatalogFilters = useCallback(async () => {
    const nextFilters = await jewelleryService.getCatalogFilters();
    setCatalogFilters(nextFilters);
    setSelectedCategory((prev) =>
      prev !== "ALL" && !nextFilters.categories.some((c) => c.id === prev) ? "ALL" : prev
    );
    setSelectedMaterial((prev) =>
      prev !== "ALL" && !nextFilters.materials.some((m) => m.id === prev) ? "ALL" : prev
    );
    setSelectedStyle((prev) =>
      prev !== "ALL" && !nextFilters.styles.some((s) => s.id === prev) ? "ALL" : prev
    );
  }, []);

  // Load initial vendors, featured, wishlist, enquiries, fit profile & dynamic catalogue filters
  const loadStaticSections = useCallback(async () => {
    setLoadingVendors(true);
    try {
      const [vends, featured, wish, enqs, profile] = await Promise.all([
        jewelleryService.getNearbyVendors(),
        jewelleryService.getFeaturedProducts(),
        jewelleryService.getWishlist(),
        jewelleryService.getMyEnquiries(),
        jewelleryService.getFitProfile(),
        loadCatalogFilters(),
      ]);
      setVendors(vends);
      setFeaturedProducts(featured);
      setWishlist(wish);
      setEnquiries(enqs);
      setFitProfile(profile);
    } finally {
      setLoadingVendors(false);
    }
  }, [loadCatalogFilters]);

  useEffect(() => {
    void loadStaticSections();
  }, [loadStaticSections]);

  // Load recommendations whenever fitProfile or selectedCategory changes
  useEffect(() => {
    if (!fitProfile) {
      setRecommendations([]);
      return;
    }
    const recCat = selectedCategory === "NECKLACE" ? "NECKLACE" : "EARRINGS";
    void jewelleryService.getRecommendations(recCat, 6).then(setRecommendations);
  }, [fitProfile, selectedCategory]);

  // Server-side filtered product query
  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setCatalogError(null);
    try {
      const res = await jewelleryService.getProductsPage({
        category: selectedCategory,
        material: selectedMaterial,
        purity: selectedPurity,
        occasion: selectedOccasion,
        style: selectedStyle,
        maxPrice: maxPriceFilter > 0 ? maxPriceFilter : undefined,
        sort: sortOrder,
        search: debouncedSearch || undefined,
        page,
        size: 20,
      });
      setProducts(res.items);
      setTotalElements(res.totalElements);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err: any) {
      const msg = err?.message || "Could not load jewellery marketplace data.";
      setCatalogError(msg);
      showError(msg);
    } finally {
      setLoadingProducts(false);
    }
  }, [
    selectedCategory,
    selectedMaterial,
    selectedStyle,
    selectedPurity,
    selectedOccasion,
    maxPriceFilter,
    sortOrder,
    debouncedSearch,
    page,
  ]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const recordRecentlyViewed = useCallback((product: JewelleryProduct) => {
    setRecentlyViewed((prev) => {
      const next = [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 6);
      try {
        safeStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  // Deep-link product detail (/jewellery/:id) or try-on (?productId=)
  useEffect(() => {
    const productIdParam = params.id || searchParams.get("productId");
    if (!productIdParam) return;
    const isTryOnRoute = location.pathname.toLowerCase().endsWith("/try-on");
    const existing = products.find((p) => String(p.id) === String(productIdParam));
    if (existing) {
      if (isTryOnRoute) {
        setTryOnProduct(existing);
      } else {
        setSelectedProduct(existing);
        recordRecentlyViewed(existing);
      }
      return;
    }
    void jewelleryService.getProductById(productIdParam).then((fetched) => {
      if (!fetched) return;
      if (isTryOnRoute) {
        setTryOnProduct(fetched);
      } else {
        setSelectedProduct(fetched);
        recordRecentlyViewed(fetched);
      }
    });
  }, [params.id, searchParams, location.pathname, products, recordRecentlyViewed]);

  // Deep-link vendor storefront (/jewellery/vendor/:vendorId)
  const openVendorStorefront = useCallback(async (vendorId: string) => {
    setLoadingStore(true);
    setActiveTab("vendors");
    try {
      const [vend, vProds] = await Promise.all([
        jewelleryService.getVendorById(vendorId),
        jewelleryService.getVendorProducts(vendorId),
      ]);
      setActiveVendorStore(vend);
      setVendorStoreProducts(vProds);
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    if (params.vendorId && !location.pathname.toLowerCase().endsWith("/vendor/appointments")) {
      void openVendorStorefront(params.vendorId);
    } else if (!params.vendorId) {
      setActiveVendorStore(null);
    }
  }, [params.vendorId, location.pathname, openVendorStorefront]);

  // Persist bag
  useEffect(() => {
    try {
      safeStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage quota errors
    }
  }, [bag]);

  // Client-side fallback filter for mock/offline compatibility + try-on-ready toggle
  const displayedProducts = useMemo(() => {
    return products.filter((p) => {
      if (tryOnReadyOnly && !p.tryOnAssetUrl) return false;
      if (maxPriceFilter > 0 && p.totalPrice > maxPriceFilter) return false;
      if (
        selectedPurity !== "ALL" &&
        !(p.purity || "").toLowerCase().includes(selectedPurity.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [products, tryOnReadyOnly, maxPriceFilter, selectedPurity]);

  const displayedStoreProducts = useMemo(() => {
    return vendorStoreProducts.filter((p) => (!vendorTryOnOnly ? true : Boolean(p.tryOnAssetUrl)));
  }, [vendorStoreProducts, vendorTryOnOnly]);

  const similarProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return products.filter(
      (p) =>
        p.id !== selectedProduct.id &&
        (p.category === selectedProduct.category || p.material === selectedProduct.material)
    );
  }, [selectedProduct, products]);

  const vendorPhoneMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of vendors) {
      if (v.phoneNumber) map.set(String(v.id), v.phoneNumber);
    }
    return map;
  }, [vendors]);

  // Actions
  const handleSelectTab = (tab: PortalTab) => {
    setActiveTab(tab);
    if (tab === "catalog") navigate("/jewellery");
    if (tab === "tryon") navigate("/jewellery/try-on");
    if (tab === "wishlist") navigate("/jewellery/wishlist");
    if (tab === "appointments") navigate("/jewellery/appointments");
    if (tab === "merchant") navigate("/jewellery/merchant");
    if (tab === "vendors") {
      setActiveVendorStore(null);
      navigate("/jewellery");
    }
  };

  const handleStartTryOn = (product?: JewelleryProduct) => {
    if (product) {
      setTryOnProduct(product);
      navigate(`/jewellery/try-on?productId=${product.id}`);
    } else {
      navigate("/jewellery/try-on");
    }
    setActiveTab("tryon");
  };

  const handleSelectProduct = (product: JewelleryProduct) => {
    setSelectedProduct(product);
    recordRecentlyViewed(product);
    navigate(`/jewellery/${product.id}`);
  };

  const handleCloseProductModal = () => {
    setSelectedProduct(null);
    if (params.id) {
      navigate("/jewellery");
    }
  };

  const handleToggleWishlist = async (product: JewelleryProduct) => {
    try {
      const nextWishlisted = await jewelleryService.toggleWishlist(product);
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, isWishlisted: nextWishlisted } : item))
      );
      setVendorStoreProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, isWishlisted: nextWishlisted } : item))
      );
      if (selectedProduct?.id === product.id) {
        setSelectedProduct({ ...selectedProduct, isWishlisted: nextWishlisted });
      }
      const updated = await jewelleryService.getWishlist();
      setWishlist(updated);
      showSuccess(nextWishlisted ? "Saved to wishlist!" : "Removed from wishlist.");
    } catch (err: any) {
      showError(err?.message || "Could not update wishlist.");
    }
  };

  const handleToggleCompare = (product: JewelleryProduct) => {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 3) {
        showError("You can compare up to 3 designs at a time.");
        return prev;
      }
      return [...prev, product];
    });
  };

  const handleAddToBag = (product: JewelleryProduct) => {
    setBag((prev) => (prev.some((x) => x.id === product.id) ? prev : [...prev, product]));
    showSuccess(`${product.name} added to viewing bag!`);
  };

  const handleRemoveFromBag = (productId: string) => {
    setBag((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleApplyFestiveCollection = (c: FestiveCollection) => {
    setSelectedCategory(c.category ?? "ALL");
    setSelectedMaterial(c.material ?? "ALL");
    setSelectedOccasion(c.occasion ?? "ALL");
    setMaxPriceFilter(c.maxPrice ?? 0);
    setSearchQuery(c.search ?? "");
    setPage(0);
    showSuccess(`Filtered by ${c.title}`);
  };

  const handleSaveFitShape = async (faceShape: FitProfile["faceShape"]) => {
    setSavingFit(true);
    try {
      const next: FitProfile = { faceShape, confidence: 0.92 };
      await jewelleryService.saveFitProfile(next);
      setFitProfile(next);
      setShowFitModal(false);
      showSuccess(`Fit profile saved (${faceShape} face shape).`);
    } catch (err: any) {
      showError(err?.message || "Could not save fit profile.");
    } finally {
      setSavingFit(false);
    }
  };

  const handleDeleteFitProfile = async () => {
    setSavingFit(true);
    try {
      await jewelleryService.deleteFitProfile();
      setFitProfile(null);
      setRecommendations([]);
      setShowFitModal(false);
      showSuccess("Fit profile erased (DPDP compliance).");
    } catch (err: any) {
      showError(err?.message || "Could not delete fit profile.");
    } finally {
      setSavingFit(false);
    }
  };

  const handleOpenRecommendation = async (rec: RecommendationItem) => {
    const prodId = String(rec.productId);
    const local = products.find((p) => String(p.id) === prodId);
    if (local) {
      handleSelectProduct(local);
      return;
    }
    const fetched = await jewelleryService.getProductById(prodId);
    if (fetched) {
      handleSelectProduct(fetched);
    } else {
      navigate(`/jewellery/${prodId}`);
    }
  };

  const handleBookWithVendor = (vendorId: string) => {
    setBookingVendorId(vendorId);
    setActiveTab("appointments");
    navigate(`/jewellery/appointments?vendorId=${vendorId}`);
  };

  const hasActiveFilters =
    selectedCategory !== "ALL" ||
    selectedMaterial !== "ALL" ||
    selectedStyle !== "ALL" ||
    selectedPurity !== "ALL" ||
    selectedOccasion !== "ALL" ||
    maxPriceFilter > 0 ||
    sortOrder !== "newest" ||
    tryOnReadyOnly ||
    Boolean(searchQuery);

  const clearAllFilters = () => {
    setSelectedCategory("ALL");
    setSelectedMaterial("ALL");
    setSelectedStyle("ALL");
    setSelectedPurity("ALL");
    setSelectedOccasion("ALL");
    setMaxPriceFilter(0);
    setSortOrder("newest");
    setTryOnReadyOnly(false);
    setSearchQuery("");
    setPage(0);
  };

  const visibleTabs = [
    { id: "catalog" as const, label: "Discover", icon: Sparkles },
    { id: "tryon" as const, label: "Virtual Try-On", icon: Camera },
    { id: "vendors" as const, label: "Jewellery Shops", icon: Store },
    { id: "appointments" as const, label: "Consultations", icon: Calendar },
    { id: "wishlist" as const, label: `Wishlist (${wishlist.length})`, icon: Heart },
    { id: "enquiries" as const, label: `My Enquiries (${enquiries.length})`, icon: MessageCircle },
    ...(canAccessMerchant
      ? [{ id: "merchant" as const, label: "Jeweller Console", icon: SlidersHorizontal }]
      : []),
  ];

  return (
    <div className="min-h-full bg-[#F9FAFC] text-[#44475B] pb-16">
      {/* ── Compact Mana Community Super App Hero Banner ── */}
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 pt-2.5 sm:pt-3">
        <div
          style={{ background: "var(--hero-gradient)" }}
          className="bg-[#1E1B4B] text-white px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl relative overflow-hidden border border-[#4F46E5]/30 shadow-xs"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 relative z-10">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[10px] font-bold tracking-wider uppercase shrink-0">
                  <Sparkles className="w-2.5 h-2.5 text-[#FFB800]" />
                  Mana Jewellery Hub
                </span>
                <h1 className="m-0 text-base sm:text-lg lg:text-xl font-extrabold tracking-tight leading-snug text-white">
                  Discover Jewellery.{" "}
                  <span className="text-[#00D09C]">Celebrate Every Occasion.</span>
                </h1>
              </div>
              <p className="mt-1 text-[#C7D2FE] text-xs max-w-2xl leading-snug line-clamp-1">
                Verified community jewellers, transparent hallmark quotes, DPDP-private virtual try-on & direct WhatsApp enquiries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStartTryOn()}
                className="px-3.5 py-2 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs flex items-center gap-1.5 hover:bg-[#00BA8B] transition-all shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                Launch Try-On Studio
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("vendors")}
                className="px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-xs flex items-center gap-1.5 hover:bg-white/15 transition-all cursor-pointer whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5 text-[#00D09C]" />
                Nearby Jewellers ({vendors.length})
              </button>
              <button
                type="button"
                onClick={() => setShowBagDrawer(true)}
                className="px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-xs flex items-center gap-1.5 hover:bg-white/15 cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#FFB800]" />
                Bag ({bag.length})
              </button>
            </div>
          </div>
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-[#00D09C]/10 rounded-full blur-3xl pointer-events-none" />
        </div>
      </div>

      {/* ── Secondary Navigation Tabs ── */}
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 mt-3">
        <div className="flex items-center gap-1.5 border-b border-[#EBEFF2] pb-2.5 overflow-x-auto">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  activeTab === t.id
                    ? "bg-[#4F46E5] text-white shadow-xs"
                    : "bg-white border border-[#EBEFF2] text-[#44475B] hover:border-[#4F46E5]/30 hover:text-[#4F46E5]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 mt-5">
        {/* TAB 1: DISCOVER / CATALOGUE */}
        {activeTab === "catalog" && (
          <div className="space-y-6">
            {/* Search & Quick Categories Right Up Top */}
            <div className="space-y-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#EBEFF2] shadow-2xs">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C7E8C]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search jewellery by design, occasion, vendor..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm text-[#0D0D2B] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by purity"
                    value={selectedPurity}
                    onChange={(e) => {
                      setSelectedPurity(e.target.value);
                      setPage(0);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs font-semibold text-[#44475B]"
                  >
                    {PURITIES.map((p) => (
                      <option key={p.key} value={p.key}>{p.label}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by occasion"
                    value={selectedOccasion}
                    onChange={(e) => {
                      setSelectedOccasion(e.target.value);
                      setPage(0);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs font-semibold text-[#44475B]"
                  >
                    {OCCASIONS.map((o) => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by budget"
                    value={String(maxPriceFilter)}
                    onChange={(e) => {
                      setMaxPriceFilter(Number(e.target.value));
                      setPage(0);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs font-semibold text-[#44475B]"
                  >
                    {PRICE_RANGES.map((r) => (
                      <option key={r.key} value={r.key}>{r.label}</option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort jewellery"
                    value={sortOrder}
                    onChange={(e) => {
                      setSortOrder(e.target.value as JewellerySort);
                      setPage(0);
                    }}
                    className="px-2.5 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs font-semibold text-[#44475B]"
                  >
                    {SORT_OPTIONS.map((s) => (
                      <option key={s.key} value={s.key}>{s.label}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setTryOnReadyOnly((prev) => !prev)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      tryOnReadyOnly
                        ? "border-[#A7F3D0] bg-[#E6FAF5] text-[#008767]"
                        : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                    }`}
                  >
                    Try-On Ready
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Dynamic Material / Composition Chips (Populated from Published Inventory) */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by material">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C7E8C] shrink-0 mr-1">
                    Material
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMaterial("ALL");
                      setPage(0);
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                      selectedMaterial === "ALL"
                        ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA]"
                        : "border-[#EBEFF2] bg-white text-[#7C7E8C] hover:bg-[#F9FAFC]"
                    }`}
                  >
                    All Materials
                  </button>
                  {catalogFilters.materials.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => {
                        setSelectedMaterial(mat.id as JewelleryMaterial);
                        setPage(0);
                      }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                        selectedMaterial === mat.id
                          ? "border-[#4F46E5] bg-[#EEF2FF] text-[#4338CA] font-bold"
                          : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                      }`}
                    >
                      {mat.name}{" "}
                      <span className="text-[10px] opacity-75">({mat.count})</span>
                    </button>
                  ))}
                </div>

                {/* Dynamic Product Category Chips */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C7E8C] shrink-0 mr-1">
                    Category
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("ALL");
                      setPage(0);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                      selectedCategory === "ALL"
                        ? "bg-[#E6FAF5] border-[#A7F3D0] text-[#008767]"
                        : "bg-[#F9FAFC] border-[#EBEFF2] text-[#44475B] hover:bg-[#F0F4FF]"
                    }`}
                  >
                    All Categories
                  </button>
                  {catalogFilters.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id as JewelleryCategory);
                        setPage(0);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                        selectedCategory === cat.id
                          ? "bg-[#E6FAF5] border-[#A7F3D0] text-[#008767]"
                          : "bg-[#F9FAFC] border-[#EBEFF2] text-[#44475B] hover:bg-[#F0F4FF]"
                      }`}
                    >
                      {cat.name}{" "}
                      <span className="text-[10px] font-semibold opacity-75">({cat.count})</span>
                    </button>
                  ))}
                </div>

                {/* Dynamic Style / Finish Chips (Only rendered when published SKUs carry styles) */}
                {catalogFilters.styles.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter by style">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C7E8C] shrink-0 mr-1">
                      Style
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStyle("ALL");
                        setPage(0);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                        selectedStyle === "ALL"
                          ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
                          : "border-[#EBEFF2] bg-white text-[#7C7E8C] hover:bg-[#F9FAFC]"
                      }`}
                    >
                      All Styles
                    </button>
                    {catalogFilters.styles.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStyle(st.id as JewelleryStyle);
                          setPage(0);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                          selectedStyle === st.id
                            ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] font-bold"
                            : "border-[#EBEFF2] bg-white text-[#44475B] hover:bg-[#F9FAFC]"
                        }`}
                      >
                        {st.name}{" "}
                        <span className="text-[10px] opacity-75">({st.count})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Product Grid */}
            {loadingProducts ? (
              <div className="py-12 text-center text-sm text-[#7C7E8C] flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#4F46E5]" />
                Loading jewellery designs…
              </div>
            ) : catalogError ? (
              <div className="bg-white rounded-2xl p-8 border border-rose-200 text-center space-y-3">
                <p className="text-sm text-rose-600 font-semibold">{catalogError}</p>
                <button
                  type="button"
                  onClick={() => void loadProducts()}
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-bold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : displayedProducts.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 border border-[#EBEFF2] text-center space-y-2">
                <p className="text-sm font-semibold text-[#0D0D2B]">No jewellery items match your filters.</p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-bold text-[#4F46E5] underline cursor-pointer"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                  {displayedProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onSelect={handleSelectProduct}
                      onTryOn={handleStartTryOn}
                      onToggleWishlist={handleToggleWishlist}
                      onOpenVendor={(vendorId) => navigate(`/jewellery/vendor/${vendorId}`)}
                      onEnquire={handleSelectProduct}
                      onToggleCompare={handleToggleCompare}
                      isCompared={compareList.some((c) => c.id === p.id)}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[#7C7E8C]">
                      Page {page + 1} of {totalPages} ({totalElements} designs)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page === 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEFF2] bg-white text-xs font-semibold text-[#44475B] disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={page + 1 >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEFF2] bg-white text-xs font-semibold text-[#44475B] disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Curated Festive Collections */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base sm:text-lg font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#4F46E5]" />
                  Curated Festive Collections
                </h2>
                <button
                  type="button"
                  onClick={() => setShowFitModal(true)}
                  className="text-xs font-bold text-[#4F46E5] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#00D09C]" />
                  {fitProfile ? `Fit Profile: ${fitProfile.faceShape.toUpperCase()} (Edit)` : "Set Fit Profile"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {FESTIVE_COLLECTIONS.map((c) => (
                  <button
                    key={c.title}
                    type="button"
                    onClick={() => handleApplyFestiveCollection(c)}
                    className={`cursor-pointer text-left rounded-2xl p-4 sm:p-5 bg-gradient-to-br ${c.accent} text-white shadow-xs hover:scale-[1.01] transition-all border border-white/10`}
                  >
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#00D09C]/20 text-[#A7F3D0] text-[10px] font-bold tracking-wider uppercase mb-2">
                      {c.tag}
                    </span>
                    <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white">{c.title}</h3>
                    <p className="text-xs text-slate-200 mt-1 leading-relaxed">{c.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* "For You" Proportion-based Recommendations */}
            {recommendations.length > 0 && (
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EBEFF2] shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#00D09C]" />
                      For You (Proportions Match)
                    </h2>
                    <p className="text-xs text-[#7C7E8C]">
                      Tailored to face structure and neckline measurements with transparent match scoring
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFitModal(true)}
                    className="px-3 py-1 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4338CA] text-xs font-bold cursor-pointer"
                  >
                    DPDP Protected Fit Profile · Edit
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.productId}
                      onClick={() => handleOpenRecommendation(rec)}
                      className="bg-[#F9FAFC] rounded-xl p-3.5 border border-[#EBEFF2] flex items-center justify-between gap-3 cursor-pointer hover:border-[#4F46E5]/50 transition-all"
                    >
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E6FAF5] text-[#008767] text-[10px] font-bold">
                          <span>{Math.round(rec.score * 100) / 100} Proportion Match</span>
                        </div>
                        <h4 className="font-bold text-sm text-[#0D0D2B] mt-1 truncate">{rec.name}</h4>
                        <p className="text-xs text-[#7C7E8C] mt-0.5 line-clamp-1">{rec.reason}</p>
                        <p className="text-sm font-extrabold text-[#4F46E5] mt-1">
                          ₹{rec.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const p = products.find((x) => String(x.id) === String(rec.productId));
                          if (p) {
                            handleStartTryOn(p);
                          } else {
                            navigate(`/jewellery/try-on?productId=${rec.productId}`);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs hover:bg-[#00BA8B] shrink-0 cursor-pointer"
                      >
                        Try On
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verified Jewellers Nearby Strip */}
            {vendors.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-extrabold text-[#0D0D2B] tracking-tight">
                    Verified Jewellers Nearby
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("vendors")}
                    className="text-xs font-bold text-[#4F46E5] hover:underline cursor-pointer"
                  >
                    Explore all shops ({vendors.length}) →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {vendors.slice(0, 3).map((v) => (
                    <div
                      key={v.id}
                      onClick={() => navigate(`/jewellery/vendor/${v.id}`)}
                      className="bg-white rounded-2xl p-4 border border-[#EBEFF2] shadow-2xs hover:border-[#4F46E5]/50 transition-all cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-[#0D0D2B] truncate">{v.shopName}</h3>
                        <p className="text-xs text-[#7C7E8C] truncate">{v.address}</p>
                        {v.bisHallmarkLicense && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#008767] mt-1">
                            <ShieldCheck className="w-3 h-3" /> {v.bisHallmarkLicense}
                          </span>
                        )}
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-bold shrink-0">
                        ★ {v.rating.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Featured & Recently Viewed */}
            {featuredProducts.length > 0 && (
              <div>
                <h2 className="text-base font-extrabold text-[#0D0D2B] tracking-tight mb-3">Featured Designs</h2>
                <div className="flex items-center gap-3.5 overflow-x-auto pb-2">
                  {featuredProducts.map((p) => (
                    <div
                      key={`feat-${p.id}`}
                      onClick={() => handleSelectProduct(p)}
                      className="min-w-[200px] max-w-[200px] bg-white rounded-2xl border border-[#EBEFF2] p-3 shadow-2xs hover:border-[#4F46E5]/50 cursor-pointer shrink-0"
                    >
                      <img
                        src={p.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                        alt={p.name}
                        className="w-full h-32 object-cover rounded-xl mb-2"
                      />
                      <h4 className="font-bold text-xs text-[#0D0D2B] truncate">{p.name}</h4>
                      <p className="text-xs font-extrabold text-[#4F46E5] mt-0.5">
                        {formatProductPrice(p).primary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recentlyViewed.length > 0 && (
              <div>
                <h2 className="text-base font-extrabold text-[#0D0D2B] tracking-tight mb-3 flex items-center gap-2">
                  <History className="w-4 h-4 text-[#4F46E5]" />
                  Recently Viewed
                </h2>
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {recentlyViewed.map((p) => (
                    <button
                      key={`rv-${p.id}`}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className="min-w-[190px] max-w-[190px] text-left bg-white rounded-xl border border-[#EBEFF2] p-2.5 flex items-center gap-2.5 hover:border-[#4F46E5]/50 shrink-0 cursor-pointer"
                    >
                      <img
                        src={p.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                        alt={p.name}
                        className="w-11 h-11 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0D0D2B] truncate">{p.name}</p>
                        <p className="text-[11px] font-bold text-[#4F46E5]">
                          {formatProductPrice(p).primary}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: VIRTUAL TRY-ON STUDIO */}
        {activeTab === "tryon" && (
          <TryOnStudioTab
            products={products}
            selectedProduct={tryOnProduct}
            onSelectProduct={setTryOnProduct}
            onToggleWishlist={handleToggleWishlist}
            onAddToBag={handleAddToBag}
          />
        )}

        {/* TAB 3: VERIFIED JEWELLERS & VENDOR STOREFRONT */}
        {activeTab === "vendors" && (
          <div className="space-y-5">
            {activeVendorStore ? (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveVendorStore(null);
                    navigate("/jewellery");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#44475B] hover:text-[#4F46E5] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to All Jewellers
                </button>

                <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D0D2B] tracking-tight">
                        {activeVendorStore.shopName}
                      </h2>
                      <span className="px-2 py-0.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-bold">
                        ★ {activeVendorStore.rating.toFixed(1)} ({activeVendorStore.reviewCount})
                      </span>
                    </div>
                    <p className="text-xs text-[#7C7E8C]">
                      {activeVendorStore.ownerName} · {activeVendorStore.address}
                      {activeVendorStore.openHours ? ` · ${activeVendorStore.openHours}` : ""}
                    </p>
                    {activeVendorStore.bisHallmarkLicense && (
                      <p className="text-xs text-[#008767] font-semibold flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4" />
                        BIS Hallmark Verified: <span className="font-mono">{activeVendorStore.bisHallmarkLicense}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeVendorStore.phoneNumber && (
                      <a
                        href={`tel:${activeVendorStore.phoneNumber}`}
                        className="px-3.5 py-2 rounded-xl border border-[#EBEFF2] text-[#44475B] font-semibold text-xs flex items-center gap-1.5 hover:bg-[#F9FAFC]"
                      >
                        <Phone className="w-3.5 h-3.5" /> Call
                      </a>
                    )}
                    {buildWhatsAppUrl(activeVendorStore.phoneNumber, activeVendorStore.shopName) && (
                      <a
                        href={buildWhatsAppUrl(activeVendorStore.phoneNumber, activeVendorStore.shopName)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl border border-[#A7F3D0] bg-[#E6FAF5] text-[#008767] font-bold text-xs flex items-center gap-1.5 hover:bg-[#D1F5EB]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleBookWithVendor(activeVendorStore.id)}
                      className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white font-bold text-xs flex items-center gap-1.5 hover:bg-[#4338CA] cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" /> Book Visit
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-[#0D0D2B] text-base tracking-tight">
                    Store Catalogue ({displayedStoreProducts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setVendorTryOnOnly((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                      vendorTryOnOnly
                        ? "border-[#A7F3D0] bg-[#E6FAF5] text-[#008767]"
                        : "border-[#EBEFF2] bg-white text-[#44475B]"
                    }`}
                  >
                    Try-On Ready
                  </button>
                </div>

                {loadingStore ? (
                  <div className="py-10 text-center text-xs text-[#7C7E8C]">Loading storefront…</div>
                ) : displayedStoreProducts.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-[#EBEFF2] text-center text-xs text-[#7C7E8C]">
                    No matching products from this jeweller.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                    {displayedStoreProducts.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={handleSelectProduct}
                        onTryOn={handleStartTryOn}
                        onToggleWishlist={handleToggleWishlist}
                        onEnquire={handleSelectProduct}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">
                      Verified Jewellers Nearby
                    </h2>
                    <p className="text-xs text-[#7C7E8C]">
                      Local community partner boutiques with certified hallmark licensing
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectTab("merchant")}
                    className="px-3 py-1.5 rounded-xl border border-[#EBEFF2] bg-white text-xs font-bold text-[#4F46E5] hover:bg-[#F0F4FF] cursor-pointer shrink-0"
                  >
                    Partner Jeweller Portal →
                  </button>
                </div>

                {loadingVendors ? (
                  <div className="py-10 text-center text-xs text-[#7C7E8C]">Loading jewellers…</div>
                ) : vendors.length === 0 ? (
                  <div className="bg-white rounded-2xl p-10 border border-[#EBEFF2] text-center text-sm text-[#7C7E8C]">
                    No verified jewellers available in your area yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                    {vendors.map((v) => {
                      const waUrl = buildWhatsAppUrl(v.phoneNumber, v.shopName);
                      return (
                        <div
                          key={v.id}
                          className="bg-white rounded-2xl p-5 border border-[#EBEFF2] shadow-2xs flex flex-col justify-between hover:border-[#DFE4E8] transition-all"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/jewellery/vendor/${v.id}`)}
                                  className="font-bold text-[#0D0D2B] text-base hover:text-[#4F46E5] text-left cursor-pointer tracking-tight"
                                >
                                  {v.shopName}
                                </button>
                                <p className="text-xs text-[#7C7E8C]">
                                  {v.ownerName}
                                  {v.distance ? ` · ${v.distance}` : ""}
                                </p>
                              </div>
                              <span className="px-2 py-0.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-bold flex items-center gap-1 shrink-0">
                                ★ {v.rating.toFixed(1)} ({v.reviewCount})
                              </span>
                            </div>

                            <div className="p-3 rounded-xl bg-[#F9FAFC] border border-[#EBEFF2] space-y-1">
                              {v.bisHallmarkLicense ? (
                                <p className="text-xs text-[#44475B] flex items-center gap-1.5">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#008767] shrink-0" />
                                  <span>
                                    BIS Hallmark Verified:{" "}
                                    <strong className="text-[#0D0D2B] font-mono">{v.bisHallmarkLicense}</strong>
                                  </span>
                                </p>
                              ) : (
                                <p className="text-xs text-[#008767] font-semibold flex items-center gap-1.5">
                                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                  <span>Verified Partner Jeweller</span>
                                </p>
                              )}
                              <p className="text-xs text-[#7C7E8C]">{v.address}</p>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {v.specialties.map((s, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA] text-[10px] font-semibold"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-5 pt-3.5 border-t border-[#EBEFF2] flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              {v.phoneNumber && (
                                <a
                                  href={`tel:${v.phoneNumber}`}
                                  className="p-2 rounded-xl border border-[#EBEFF2] text-[#44475B] hover:text-[#4F46E5] hover:bg-[#F0F4FF]"
                                  title="Call"
                                >
                                  <Phone className="w-4 h-4" />
                                </a>
                              )}
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-xl border border-[#A7F3D0] bg-[#E6FAF5] text-[#008767] hover:bg-[#D1F5EB]"
                                  title="WhatsApp"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => navigate(`/jewellery/vendor/${v.id}`)}
                                className="px-3 py-2 rounded-xl border border-[#EBEFF2] text-[#44475B] font-semibold text-xs hover:bg-[#F9FAFC] cursor-pointer"
                              >
                                Storefront
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBookWithVendor(v.id)}
                                className="px-3.5 py-2 rounded-xl bg-[#4F46E5] text-white font-bold text-xs hover:bg-[#4338CA] transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                Book Visit
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 4: CONSULTATIONS & APPOINTMENTS */}
        {activeTab === "appointments" && (
          <AppointmentsTab vendors={vendors} preselectedVendorId={bookingVendorId} />
        )}

        {/* TAB 5: WISHLIST */}
        {activeTab === "wishlist" && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                  Saved Jewellery Wishlist
                </h2>
                <p className="text-xs text-[#7C7E8C]">
                  Pieces you saved for virtual try-on, price enquiry, or in-store consultation
                </p>
              </div>
            </div>

            {wishlist.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm text-[#7C7E8C]">Your jewellery wishlist is empty.</p>
                <button
                  type="button"
                  onClick={() => handleSelectTab("catalog")}
                  className="px-4 py-2 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs cursor-pointer"
                >
                  Explore Catalogue
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {wishlist.map((item) => {
                  const p = item.product;
                  if (!p) return null;
                  return (
                    <ProductCard
                      key={item.id}
                      product={{ ...p, isWishlisted: true }}
                      onSelect={handleSelectProduct}
                      onTryOn={handleStartTryOn}
                      onToggleWishlist={handleToggleWishlist}
                      onOpenVendor={(vendorId) => navigate(`/jewellery/vendor/${vendorId}`)}
                      onEnquire={handleSelectProduct}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: MY ENQUIRIES */}
        {activeTab === "enquiries" && (
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-4">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#4F46E5]" />
                My Jewellery Enquiries
              </h2>
              <p className="text-xs text-[#7C7E8C]">
                Track designs you enquired about with community jewellers
              </p>
            </div>

            {enquiries.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-[#7C7E8C]">No enquiries sent yet.</p>
                <button
                  type="button"
                  onClick={() => handleSelectTab("catalog")}
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white font-bold text-xs cursor-pointer"
                >
                  Browse Designs
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="p-4 rounded-2xl border border-[#EBEFF2] bg-[#F9FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0D0D2B]">{enq.productName}</span>
                        <span className="px-2 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA] text-[10px] font-mono font-bold">
                          {enq.enquiryRef}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] text-[10px] font-bold">
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#7C7E8C] mt-0.5">
                        {enq.vendorName} {enq.productSku ? `· SKU ${enq.productSku}` : ""}
                      </p>
                      {enq.message && <p className="text-xs text-[#44475B] mt-1 italic">"{enq.message}"</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/jewellery/${enq.productId}`)}
                      className="px-3.5 py-2 rounded-xl border border-[#EBEFF2] bg-white text-xs font-bold text-[#4F46E5] hover:bg-[#F0F4FF] cursor-pointer shrink-0"
                    >
                      View Design
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: MERCHANT CONSOLE */}
        {activeTab === "merchant" && (
          <MerchantConsoleTab
            defaultSubTab={routeState.merchantSubTab}
            onCatalogUpdated={() => {
              void loadProducts();
              void loadCatalogFilters();
              void loadStaticSections();
            }}
          />
        )}
      </div>

      {/* ── Floating Compare Bar ── */}
      {compareList.length > 0 && (
        <div
          style={{ background: "var(--hero-gradient)" }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#1E1B4B] text-white px-4 py-3 rounded-2xl shadow-xl border border-[#4F46E5]/50 flex items-center gap-4 max-w-[92vw]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <GitCompare className="w-4 h-4 text-[#00D09C] shrink-0" />
            <span className="truncate">{compareList.length} / 3 selected for comparison</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={compareList.length < 2}
              onClick={() => setShowCompareModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs disabled:opacity-40 cursor-pointer"
            >
              Compare Now
            </button>
            <button
              type="button"
              onClick={() => setCompareList([])}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Clear comparison"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Side-by-Side Comparison Modal ── */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">Compare Jewellery Designs</h3>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                className="p-1 text-[#7C7E8C] hover:text-[#0D0D2B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EBEFF2]">
                    <th className="py-2 pr-4 font-bold text-[#7C7E8C]">Specification</th>
                    {compareList.map((p) => (
                      <th key={p.id} className="py-2 px-3 font-bold text-[#0D0D2B] min-w-[180px]">
                        <img
                          src={p.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                          alt={p.name}
                          className="w-20 h-20 object-cover rounded-xl mb-1.5"
                        />
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEFF2]">
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-[#7C7E8C]">Price</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-extrabold text-[#4F46E5]">
                        {formatProductPrice(p).primary}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-[#7C7E8C]">Material & Purity</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.material} {p.purity ? `· ${p.purity}` : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-[#7C7E8C]">Net Weight</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">
                        {p.netWeightG != null ? `${p.netWeightG} g` : "Seller specified"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-[#7C7E8C]">HUID</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-2.5 px-3 font-mono">{p.huid || "—"}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-[#7C7E8C]">Jeweller</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-2.5 px-3">{p.vendorName}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Fit Profile Setup & Erasure Modal ── */}
      {showFitModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">Your Proportion Fit Profile</h3>
                <p className="text-xs text-[#7C7E8C]">
                  Used strictly to rank drop lengths and necklace proportions. Erasable anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFitModal(false)}
                className="p-1 text-[#7C7E8C] hover:text-[#0D0D2B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {FACE_SHAPES.map((fs) => (
                <button
                  key={fs.key}
                  type="button"
                  disabled={savingFit}
                  onClick={() => handleSaveFitShape(fs.key)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    fitProfile?.faceShape === fs.key
                      ? "border-[#00D09C] bg-[#E6FAF5]"
                      : "border-[#EBEFF2] hover:border-[#4F46E5]/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#0D0D2B]">{fs.label}</span>
                    {fitProfile?.faceShape === fs.key && (
                      <span className="text-[10px] font-bold text-[#008767] uppercase">Active</span>
                    )}
                  </div>
                  <p className="text-xs text-[#7C7E8C] mt-0.5">{fs.desc}</p>
                  <p className="text-[11px] text-[#4F46E5] font-semibold mt-1">{fs.tip}</p>
                </button>
              ))}
            </div>

            {fitProfile && (
              <button
                type="button"
                disabled={savingFit}
                onClick={handleDeleteFitProfile}
                className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Fit Profile (DPDP Right to Erasure)
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Viewing & Cart Bag Drawer ── */}
      {showBagDrawer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-md h-full p-5 sm:p-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#EBEFF2] pb-3">
                <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#4F46E5]" />
                  Viewing & Cart Bag ({bag.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBagDrawer(false)}
                  className="p-1 text-[#7C7E8C] hover:text-[#0D0D2B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {bag.length === 0 ? (
                <p className="text-xs text-[#7C7E8C] py-10 text-center">
                  No jewellery items added yet. Add pieces from the catalogue to reserve an in-store viewing.
                </p>
              ) : (
                <div className="space-y-3">
                  {bag.map((item) => (
                    <div key={item.id} className="p-3 rounded-2xl border border-[#EBEFF2] flex items-center gap-3">
                      <img
                        src={item.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs text-[#0D0D2B] truncate">{item.name}</h4>
                        <p className="text-[11px] text-[#7C7E8C]">{item.vendorName}</p>
                        <p className="text-xs font-extrabold text-[#4F46E5]">
                          {formatProductPrice(item).primary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromBag(item.id)}
                        className="p-1.5 text-[#7C7E8C] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {bag.length > 0 && (
              <div className="pt-4 border-t border-[#EBEFF2] space-y-3">
                <div className="flex justify-between text-sm font-bold text-[#0D0D2B]">
                  <span>Estimated Total</span>
                  <span>
                    ₹{bag.reduce((sum, x) => sum + x.totalPrice, 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const firstVendor = bag[0]?.vendorId;
                    setShowBagDrawer(false);
                    if (firstVendor) {
                      handleBookWithVendor(firstVendor);
                    } else {
                      handleSelectTab("appointments");
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-[#4F46E5] text-white font-bold text-xs hover:bg-[#4338CA] cursor-pointer"
                >
                  Book In-Store Trial for Selected Items
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Product Detail Modal ── */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          vendorPhone={vendorPhoneMap.get(String(selectedProduct.vendorId))}
          similarProducts={similarProducts}
          onClose={handleCloseProductModal}
          onTryOn={handleStartTryOn}
          onToggleWishlist={handleToggleWishlist}
          onAddToBag={handleAddToBag}
          onOpenVendor={(vendorId) => navigate(`/jewellery/vendor/${vendorId}`)}
          onSelectSimilar={(sim) => handleSelectProduct(sim)}
          onEnquiryCreated={(created) => setEnquiries((prev) => [created, ...prev])}
        />
      )}
    </div>
  );
}
