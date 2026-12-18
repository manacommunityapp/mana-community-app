import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MessageCircle,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  X,
} from "lucide-react";
import {
  jewelleryService,
  type AppointmentStatus,
  type CreateJewelleryProductRequest,
  type EnquiryStatus,
  type JewelleryAppointment,
  type JewelleryCategory,
  type JewelleryEnquiry,
  type JewelleryMaterial,
  type JewelleryPriceType,
  type JewelleryProduct,
  type JewelleryStatus,
  type JewelleryStyle,
  type JewelleryVendor,
} from "../../../services/jewellery/jewelleryService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import {
  buildWhatsAppUrl,
  FALLBACK_JEWELLERY_IMAGE,
  formatProductPrice,
  getCategoryLabel,
  getMaterialLabel,
  getStyleLabel,
  JEWELLERY_CATEGORY_OPTIONS,
  JEWELLERY_MATERIAL_OPTIONS,
  JEWELLERY_STYLE_OPTIONS,
} from "./JewelleryHelpers";

function buildCustomerReplyWhatsAppUrl(
  phone: string | undefined,
  enquiry: JewelleryEnquiry
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const msg = `Hello ${enquiry.customerName || ""}, thank you for your enquiry (${enquiry.enquiryRef}) regarding ${enquiry.productName} on Mana Jewellery Hub. Here are the latest details:`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
}

export function MerchantConsoleTab({
  defaultSubTab = "CATALOGUE",
  onCatalogUpdated,
}: {
  defaultSubTab?: "CATALOGUE" | "APPOINTMENTS" | "ENQUIRIES";
  onCatalogUpdated?: () => void;
}) {
  const [subTab, setSubTab] = useState<"CATALOGUE" | "APPOINTMENTS" | "ENQUIRIES">(defaultSubTab);
  const [loading, setLoading] = useState(true);
  const [vendor, setVendor] = useState<JewelleryVendor | null>(null);
  const [products, setProducts] = useState<JewelleryProduct[]>([]);
  const [appointments, setAppointments] = useState<JewelleryAppointment[]>([]);
  const [enquiries, setEnquiries] = useState<JewelleryEnquiry[]>([]);

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showEditStore, setShowEditStore] = useState(false);

  // Registration & Store Edit form state
  const [shopName, setShopName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [openHours, setOpenHours] = useState("10:30 AM - 8:30 PM");
  const [serviceAreas, setServiceAreas] = useState("");
  const [specialties, setSpecialties] = useState("Bridal, Gold, Diamond");
  const [bisLicense, setBisLicense] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [savingStore, setSavingStore] = useState(false);

  // Product create/edit state
  const [prodSku, setProdSku] = useState("");
  const [prodName, setProdName] = useState("");
  const [prodCategory, setProdCategory] = useState<JewelleryCategory>("EARRINGS");
  const [prodMaterial, setProdMaterial] = useState<JewelleryMaterial>("GOLD");
  const [prodStyle, setProdStyle] = useState<JewelleryStyle>("ANTIQUE");
  const [prodStatus, setProdStatus] = useState<JewelleryStatus>("ACTIVE");
  const [prodMadeToOrder, setProdMadeToOrder] = useState(false);
  const [prodPurity, setProdPurity] = useState("22K (916)");
  const [prodWeight, setProdWeight] = useState("");
  const [prodDescription, setProdDescription] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodPriceType, setProdPriceType] = useState<JewelleryPriceType>("FIXED");
  const [prodOccasion, setProdOccasion] = useState("");
  const [prodGoldRate, setProdGoldRate] = useState("");
  const [prodMakingCharges, setProdMakingCharges] = useState("");
  const [prodStoneCost, setProdStoneCost] = useState("");
  const [prodGstPercent, setProdGstPercent] = useState("3");
  const [prodStock, setProdStock] = useState("5");
  const [prodHuid, setProdHuid] = useState("");
  const [prodImageUrlsText, setProdImageUrlsText] = useState("");
  const [prodTryOnUrl, setProdTryOnUrl] = useState("");
  const [prodDropMm, setProdDropMm] = useState("");
  const [prodNecklaceIn, setProdNecklaceIn] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    setSubTab(defaultSubTab);
  }, [defaultSubTab]);

  const hydrateStoreForm = (profile: JewelleryVendor) => {
    setShopName(profile.shopName || "");
    setOwnerName(profile.ownerName || "");
    setPhoneNumber(profile.phoneNumber || "");
    setEmail(profile.email || "");
    setAddress(profile.address || "");
    setOpenHours(profile.openHours || "10:30 AM - 8:30 PM");
    setServiceAreas(profile.serviceAreas || "");
    setSpecialties(profile.specialties.join(", "));
    setBisLicense(profile.bisHallmarkLicense || "");
    setGstNumber(profile.gstNumber || "");
  };

  const loadMerchantData = async () => {
    setLoading(true);
    try {
      const profile = await jewelleryService.getMyVendorProfile();
      setVendor(profile);
      if (profile) {
        hydrateStoreForm(profile);
      }
      if (profile?.id) {
        const [prods, appts, enqs] = await Promise.all([
          jewelleryService.getVendorProducts(profile.id),
          jewelleryService.getVendorAppointments(),
          jewelleryService.getVendorEnquiries(),
        ]);
        setProducts(prods);
        setAppointments(appts);
        setEnquiries(enqs);
      } else {
        const appts = await jewelleryService.getVendorAppointments();
        setAppointments(appts);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMerchantData();
  }, []);

  const kpis = useMemo(
    () => ({
      activeSkus: products.filter((p) => p.status === "ACTIVE").length,
      pendingBookings: appointments.filter((a) => a.status === "PENDING").length,
      openEnquiries: enquiries.filter((e) => e.status === "OPEN").length,
      tryOnReady: products.filter((p) => Boolean(p.tryOnAssetUrl)).length,
    }),
    [products, appointments, enquiries]
  );

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !ownerName.trim() || !phoneNumber.trim() || !address.trim()) {
      showError("Shop name, owner name, phone number, and address are required.");
      return;
    }
    setSavingStore(true);
    try {
      const created = await jewelleryService.registerVendor({
        shopName: shopName.trim(),
        ownerName: ownerName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        address: address.trim(),
        openHours: openHours.trim() || undefined,
        serviceAreas: serviceAreas.trim() || undefined,
        specialties: specialties.trim() || undefined,
        bisHallmarkLicense: bisLicense.trim() || undefined,
        gstNumber: gstNumber.trim() || undefined,
      });
      setVendor(created);
      showSuccess("Store registered! Pending admin BIS verification.");
      await loadMerchantData();
    } catch (err: any) {
      showError(err?.message || "Registration failed. Ensure phone is a valid 10-digit Indian mobile.");
    } finally {
      setSavingStore(false);
    }
  };

  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !ownerName.trim() || !phoneNumber.trim() || !address.trim()) {
      showError("Shop name, owner name, phone number, and address are required.");
      return;
    }
    setSavingStore(true);
    try {
      const updated = await jewelleryService.updateMyVendorProfile({
        shopName: shopName.trim(),
        ownerName: ownerName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim() || undefined,
        address: address.trim(),
        openHours: openHours.trim() || undefined,
        serviceAreas: serviceAreas.trim() || undefined,
        specialties: specialties.trim() || undefined,
        bisHallmarkLicense: bisLicense.trim() || undefined,
        gstNumber: gstNumber.trim() || undefined,
      });
      setVendor(updated);
      setShowEditStore(false);
      showSuccess(
        updated.verificationStatus === "PENDING" && vendor?.verificationStatus === "REJECTED"
          ? "Store profile updated and resubmitted for BIS verification."
          : "Storefront details updated."
      );
      await loadMerchantData();
    } catch (err: any) {
      showError(err?.message || "Could not update store details.");
    } finally {
      setSavingStore(false);
    }
  };

  const openAddProductModal = () => {
    setEditingProductId(null);
    setProdSku("");
    setProdName("");
    setProdCategory("EARRINGS");
    setProdMaterial("GOLD");
    setProdStyle("ANTIQUE");
    setProdStatus(vendor?.isVerified ? "ACTIVE" : "DRAFT");
    setProdMadeToOrder(false);
    setProdPurity("22K (916)");
    setProdWeight("");
    setProdDescription("");
    setProdPrice("");
    setProdPriceType("FIXED");
    setProdOccasion("");
    setProdGoldRate("");
    setProdMakingCharges("");
    setProdStoneCost("");
    setProdGstPercent("3");
    setProdStock("5");
    setProdHuid("");
    setProdImageUrlsText("");
    setProdTryOnUrl("");
    setProdDropMm("");
    setProdNecklaceIn("");
    setShowProductModal(true);
  };

  const openEditProductModal = (p: JewelleryProduct) => {
    setEditingProductId(p.id);
    setProdSku(p.sku || "");
    setProdName(p.name || "");
    setProdCategory(p.category);
    setProdMaterial(p.material);
    setProdStyle(p.style || "ANTIQUE");
    setProdStatus(p.status || "ACTIVE");
    setProdMadeToOrder(Boolean(p.madeToOrder));
    setProdPurity(p.purity || "");
    setProdWeight(p.netWeightG != null ? String(p.netWeightG) : "");
    setProdDescription(p.description || "");
    setProdPrice(p.totalPrice ? String(p.totalPrice) : "");
    setProdPriceType(p.priceType || "FIXED");
    setProdOccasion(p.occasion || "");
    setProdGoldRate(p.goldRatePerGram != null ? String(p.goldRatePerGram) : "");
    setProdMakingCharges(p.makingCharges != null ? String(p.makingCharges) : "");
    setProdStoneCost(p.stoneCost != null ? String(p.stoneCost) : "");
    setProdGstPercent(p.gstPercent != null ? String(p.gstPercent) : "");
    setProdStock(String(p.stockQuantity ?? 1));
    setProdHuid(p.huid || "");
    setProdImageUrlsText((p.imageUrls || []).join("\n"));
    setProdTryOnUrl(p.tryOnAssetUrl || "");
    setProdDropMm("");
    setProdNecklaceIn("");
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || (prodPriceType !== "ENQUIRY" && (!prodPrice || Number(prodPrice) <= 0))) {
      showError("Please provide a valid product name and price (or choose Price on Enquiry).");
      return;
    }
    const parsedImages = prodImageUrlsText
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(Boolean);

    const payload: CreateJewelleryProductRequest = {
      sku: prodSku.trim() || undefined,
      name: prodName.trim(),
      category: prodCategory,
      material: prodMaterial,
      style: prodStyle,
      madeToOrder: prodMadeToOrder,
      status: prodStatus,
      purity: prodPurity.trim() || undefined,
      netWeightG: prodWeight ? Number(prodWeight) : undefined,
      description: prodDescription.trim() || undefined,
      goldRatePerGram: prodGoldRate ? Number(prodGoldRate) : undefined,
      makingCharges: prodMakingCharges ? Number(prodMakingCharges) : undefined,
      stoneCost: prodStoneCost ? Number(prodStoneCost) : undefined,
      gstPercent: prodGstPercent ? Number(prodGstPercent) : undefined,
      totalPrice: prodPrice ? Number(prodPrice) : 0,
      priceType: prodPriceType,
      occasion: prodOccasion.trim() || undefined,
      stockQuantity: Number(prodStock || 0),
      huid: prodHuid.trim() || undefined,
      imageUrls: parsedImages.length > 0 ? parsedImages : editingProductId ? [] : undefined,
      tryOnAssetUrl: prodTryOnUrl.trim() || (editingProductId ? "" : undefined),
      dropLengthMm: prodDropMm ? Number(prodDropMm) : undefined,
      necklaceLengthIn: prodNecklaceIn ? Number(prodNecklaceIn) : undefined,
    };

    setSavingProduct(true);
    try {
      if (editingProductId) {
        await jewelleryService.updateProduct(editingProductId, payload);
        showSuccess("Jewellery SKU updated!");
      } else {
        await jewelleryService.createProduct(payload);
        showSuccess(
          vendor?.isVerified
            ? "Jewellery item published to catalogue!"
            : "Product saved as DRAFT until your store is verified."
        );
      }
      setShowProductModal(false);
      await loadMerchantData();
      onCatalogUpdated?.();
    } catch (err: any) {
      showError(err?.message || "Could not save jewellery item.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleProductStatusChange = async (productId: string, status: JewelleryStatus) => {
    try {
      await jewelleryService.updateProductStatus(productId, status);
      showSuccess(`Product marked ${status.replace(/_/g, " ")}.`);
      await loadMerchantData();
      onCatalogUpdated?.();
    } catch (err: any) {
      showError(err?.message || "Could not update product status.");
    }
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    try {
      await jewelleryService.deleteProduct(productId);
      showSuccess(`"${name}" removed from catalogue.`);
      await loadMerchantData();
      onCatalogUpdated?.();
    } catch (err: any) {
      showError(err?.message || "Could not delete product.");
    }
  };

  const handleAppointmentStatus = async (apptId: string, status: AppointmentStatus) => {
    try {
      await jewelleryService.updateAppointmentStatus(apptId, status);
      showSuccess(`Appointment updated to ${status}.`);
      await loadMerchantData();
    } catch (err: any) {
      showError(err?.message || "Could not update appointment.");
    }
  };

  const handleEnquiryStatus = async (enquiryId: string, status: EnquiryStatus) => {
    try {
      await jewelleryService.updateEnquiryStatus(enquiryId, status);
      showSuccess(`Enquiry marked ${status}.`);
      await loadMerchantData();
    } catch (err: any) {
      showError(err?.message || "Could not update enquiry.");
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-10 border border-[#EBEFF2] text-center text-sm text-[#7C7E8C] flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#4F46E5]" />
        Loading Jeweller Merchant Console…
      </div>
    );
  }

  // Onboarding Form when no vendor profile exists yet
  if (!vendor && appointments.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#4F46E5]">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0D0D2B] tracking-tight">
              Register Your Jewellery Boutique
            </h2>
            <p className="text-xs text-[#7C7E8C]">
              List BIS hallmark-certified jewellery, answer WhatsApp leads & manage private consultations
            </p>
          </div>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Shop Name *</label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Sri Krishna Heritage Jewellers"
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Owner Name *</label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">10-Digit Phone *</label>
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="9876543210"
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Open Hours</label>
              <input
                type="text"
                value={openHours}
                onChange={(e) => setOpenHours(e.target.value)}
                placeholder="10:30 AM - 8:30 PM"
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Store Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Business Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">BIS Hallmark License</label>
              <input
                type="text"
                value={bisLicense}
                onChange={(e) => setBisLicense(e.target.value)}
                placeholder="HM-KA-88912"
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">GST Number</label>
              <input
                type="text"
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value)}
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#44475B] uppercase">Specialties</label>
              <input
                type="text"
                value={specialties}
                onChange={(e) => setSpecialties(e.target.value)}
                className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingStore}
            className="w-full py-3 rounded-xl bg-[#4F46E5] text-white font-bold text-sm hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
          >
            {savingStore ? "Submitting…" : "Register Jeweller Store"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EBEFF2] shadow-2xs">
          <p className="text-[11px] font-bold text-[#7C7E8C] uppercase tracking-wider">Active SKUs</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#0D0D2B] mt-0.5">
            {kpis.activeSkus}{" "}
            <span className="text-xs font-semibold text-[#7C7E8C]">/ {products.length} total</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EBEFF2] shadow-2xs">
          <p className="text-[11px] font-bold text-[#7C7E8C] uppercase tracking-wider">Try-On Ready</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#008767] mt-0.5">{kpis.tryOnReady}</p>
        </div>
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EBEFF2] shadow-2xs">
          <p className="text-[11px] font-bold text-[#7C7E8C] uppercase tracking-wider">Pending Visits</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#4F46E5] mt-0.5">{kpis.pendingBookings}</p>
        </div>
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#EBEFF2] shadow-2xs">
          <p className="text-[11px] font-bold text-[#7C7E8C] uppercase tracking-wider">Open Enquiries</p>
          <p className="text-xl sm:text-2xl font-extrabold text-[#92400E] mt-0.5">{kpis.openEnquiries}</p>
        </div>
      </div>

      {/* Store Banner */}
      {vendor && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EBEFF2] shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">{vendor.shopName}</h2>
              {vendor.isVerified ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#E6FAF5] text-[#008767] border border-[#A7F3D0] text-xs font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              ) : vendor.verificationStatus === "REJECTED" ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Verification Rejected
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] text-xs font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {vendor.verificationStatus || "PENDING"} Verification
                </span>
              )}
            </div>
            <p className="text-xs text-[#7C7E8C] mt-1 flex flex-wrap items-center gap-2">
              <span>{vendor.address}</span>
              {vendor.openHours && (
                <span className="inline-flex items-center gap-1 text-[#44475B] font-medium">
                  <Clock className="w-3 h-3 text-[#4F46E5]" /> {vendor.openHours}
                </span>
              )}
              {vendor.bisHallmarkLicense && (
                <span className="font-mono text-[#008767] font-semibold">
                  BIS: {vendor.bisHallmarkLicense}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowEditStore(true)}
              className="px-3 py-2 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-[#44475B] hover:border-[#4F46E5]/40 hover:text-[#4F46E5] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {vendor.verificationStatus === "REJECTED" ? "Edit & Resubmit" : "Edit Store"}
            </button>
            <button
              type="button"
              onClick={() => setSubTab("CATALOGUE")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                subTab === "CATALOGUE"
                  ? "bg-[#4F46E5] text-white"
                  : "bg-[#F9FAFC] border border-[#EBEFF2] text-[#44475B] hover:bg-[#F0F4FF]"
              }`}
            >
              <Package className="w-3.5 h-3.5" /> Catalogue ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("APPOINTMENTS")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                subTab === "APPOINTMENTS"
                  ? "bg-[#4F46E5] text-white"
                  : "bg-[#F9FAFC] border border-[#EBEFF2] text-[#44475B] hover:bg-[#F0F4FF]"
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Manage Bookings ({appointments.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("ENQUIRIES")}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                subTab === "ENQUIRIES"
                  ? "bg-[#4F46E5] text-white"
                  : "bg-[#F9FAFC] border border-[#EBEFF2] text-[#44475B] hover:bg-[#F0F4FF]"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" /> Enquiries ({enquiries.length})
            </button>
            {subTab === "CATALOGUE" && (
              <button
                type="button"
                onClick={openAddProductModal}
                className="px-4 py-2 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs flex items-center gap-1 hover:bg-[#00BA8B] cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add SKU
              </button>
            )}
          </div>
        </div>
      )}

      {vendor && !vendor.isVerified && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 flex-wrap ${
            vendor.verificationStatus === "REJECTED"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]"
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                vendor.verificationStatus === "REJECTED" ? "text-rose-600" : "text-[#FFB800]"
              }`}
            />
            <span>
              {vendor.verificationStatus === "REJECTED"
                ? "Your previous store verification was rejected. Update your BIS hallmark / GST details and resubmit for review."
                : "Your store is awaiting admin BIS verification. You can stage jewellery SKUs as DRAFT now; they can go ACTIVE once verified."}
            </span>
          </div>
          {vendor.verificationStatus === "REJECTED" && (
            <button
              type="button"
              onClick={() => setShowEditStore(true)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 cursor-pointer shrink-0"
            >
              Update & Resubmit
            </button>
          )}
        </div>
      )}

      {/* Catalogue Sub-Tab */}
      {subTab === "CATALOGUE" && vendor && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EBEFF2] shadow-2xs">
          {products.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-[#7C7E8C]">No jewellery SKUs listed yet.</p>
              <button
                type="button"
                onClick={openAddProductModal}
                className="px-4 py-2 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs cursor-pointer"
              >
                Add First Jewellery Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {products.map((p) => {
                const priceSummary = formatProductPrice(p).primary;
                return (
                  <div
                    key={p.id}
                    className="p-3.5 sm:p-4 rounded-2xl border border-[#EBEFF2] bg-[#F9FAFC] flex gap-3 items-start hover:border-[#DFE4E8] transition-all"
                  >
                    <img
                      src={p.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                      alt={p.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#F0F4FF] border border-[#EBEFF2]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-[#0D0D2B] truncate">{p.name}</h4>
                        <button
                          type="button"
                          onClick={() => openEditProductModal(p)}
                          className="px-2 py-1 rounded-lg border border-[#EBEFF2] bg-white text-[11px] font-bold text-[#4F46E5] hover:bg-[#F0F4FF] flex items-center gap-1 shrink-0 cursor-pointer"
                          title="Edit SKU"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <p className="text-xs font-extrabold text-[#4F46E5] mt-0.5">
                        {priceSummary}{" "}
                        <span className="font-medium text-[#7C7E8C]">· Stock {p.stockQuantity}</span>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="font-mono text-[#7C7E8C]">{p.sku}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA] font-semibold">
                          {getMaterialLabel(p.material)}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-white border border-[#EBEFF2] text-[#44475B] font-semibold">
                          {getCategoryLabel(p.category)}
                        </span>
                        {p.style && (
                          <span className="px-1.5 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] font-semibold">
                            {getStyleLabel(p.style)}
                          </span>
                        )}
                        {p.madeToOrder && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E6FAF5] text-[#008767] font-semibold">
                            Made to Order
                          </span>
                        )}
                        {p.huid && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E6FAF5] text-[#008767] font-mono font-semibold">
                            HUID {p.huid}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <select
                          aria-label={`Status for ${p.name}`}
                          value={p.status}
                          onChange={(e) => handleProductStatusChange(p.id, e.target.value as JewelleryStatus)}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[#EBEFF2] bg-white text-[#44475B]"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
                          <option value="DRAFT">DRAFT</option>
                          <option value="ARCHIVED">ARCHIVED</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          aria-label={`Delete ${p.name}`}
                          className="p-1.5 rounded-lg border border-[#EBEFF2] bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
                          title="Delete SKU"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Appointments Sub-Tab */}
      {subTab === "APPOINTMENTS" && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-4">
          <h3 className="text-base sm:text-lg font-extrabold text-[#0D0D2B] tracking-tight">
            Consultation Appointments
          </h3>
          {appointments.length === 0 ? (
            <p className="text-xs text-[#7C7E8C] py-8 text-center">No customer consultations booked yet.</p>
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => {
                const apptWa = buildWhatsAppUrl(appt.customerPhone, appt.customerName || "Resident");
                return (
                  <div
                    key={appt.id}
                    className="p-4 rounded-2xl border border-[#EBEFF2] bg-[#F9FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#0D0D2B]">
                          {appt.customerName || "Community Resident"}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#4338CA] text-[10px] font-bold">
                          {appt.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#7C7E8C] mt-0.5">
                        {appt.date} at {appt.time} · <strong className="text-[#44475B]">{appt.purpose}</strong>
                        {appt.customerPhone ? ` · ${appt.customerPhone}` : ""}
                      </p>
                      {appt.notes && <p className="text-xs text-[#44475B] mt-1 italic">"{appt.notes}"</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {appt.customerPhone && (
                        <a
                          href={`tel:${appt.customerPhone}`}
                          className="p-2 rounded-xl border border-[#EBEFF2] bg-white text-[#44475B] hover:text-[#4F46E5]"
                          title="Call Resident"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {apptWa && (
                        <a
                          href={apptWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl border border-[#A7F3D0] bg-[#E6FAF5] text-[#008767]"
                          title="Message on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {appt.status === "PENDING" && (
                        <button
                          type="button"
                          onClick={() => handleAppointmentStatus(appt.id, "CONFIRMED")}
                          className="px-3 py-1.5 rounded-xl bg-[#008767] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#006F54] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                        </button>
                      )}
                      {appt.status === "CONFIRMED" && (
                        <button
                          type="button"
                          onClick={() => handleAppointmentStatus(appt.id, "COMPLETED")}
                          className="px-3 py-1.5 rounded-xl bg-[#4F46E5] text-white text-xs font-bold hover:bg-[#4338CA] cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                      {["PENDING", "CONFIRMED"].includes(appt.status) && (
                        <button
                          type="button"
                          onClick={() => handleAppointmentStatus(appt.id, "CANCELLED")}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 bg-white text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                        >
                          Decline
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Enquiries Sub-Tab */}
      {subTab === "ENQUIRIES" && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs space-y-4">
          <h3 className="text-base sm:text-lg font-extrabold text-[#0D0D2B] tracking-tight">
            Customer Product Enquiries
          </h3>
          {enquiries.length === 0 ? (
            <p className="text-xs text-[#7C7E8C] py-8 text-center">No product enquiries received yet.</p>
          ) : (
            <div className="space-y-3">
              {enquiries.map((enq) => {
                const replyWa = buildCustomerReplyWhatsAppUrl(enq.customerPhone, enq);
                return (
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
                        <span className="px-2 py-0.5 rounded bg-[#E6FAF5] border border-[#A7F3D0] text-[10px] font-bold text-[#008767]">
                          {enq.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#7C7E8C] mt-0.5">
                        From: <strong className="text-[#44475B]">{enq.customerName}</strong>
                        {enq.customerPhone ? ` · ${enq.customerPhone}` : ""} · Channel: {enq.preferredChannel}
                      </p>
                      {enq.message && <p className="text-xs text-[#44475B] mt-1 italic">"{enq.message}"</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {replyWa && (
                        <a
                          href={replyWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-[#008767] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#006F54]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> Reply on WhatsApp
                        </a>
                      )}
                      {enq.customerPhone && (
                        <a
                          href={`tel:${enq.customerPhone}`}
                          className="p-2 rounded-xl border border-[#EBEFF2] bg-white text-[#44475B] hover:text-[#4F46E5]"
                          title="Call Customer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {enq.status === "OPEN" && (
                        <button
                          type="button"
                          onClick={() => handleEnquiryStatus(enq.id, "RESPONDED")}
                          className="px-3 py-1.5 rounded-xl bg-[#4F46E5] text-white text-xs font-bold hover:bg-[#4338CA] cursor-pointer"
                        >
                          Mark Responded
                        </button>
                      )}
                      {enq.status !== "CLOSED" && (
                        <button
                          type="button"
                          onClick={() => handleEnquiryStatus(enq.id, "CLOSED")}
                          className="px-3 py-1.5 rounded-xl border border-[#EBEFF2] bg-white text-[#44475B] text-xs font-semibold hover:bg-[#F0F4FF] cursor-pointer"
                        >
                          Close
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Edit Storefront Modal */}
      {showEditStore && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">Edit Storefront Details</h3>
              <button
                type="button"
                onClick={() => setShowEditStore(false)}
                className="p-1 text-[#7C7E8C] hover:text-[#0D0D2B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateStore} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Shop Name *</label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">WhatsApp / Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Open Hours</label>
                  <input
                    type="text"
                    value={openHours}
                    onChange={(e) => setOpenHours(e.target.value)}
                    placeholder="10:30 AM - 8:30 PM"
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[#44475B] uppercase">Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">BIS License</label>
                  <input
                    type="text"
                    value={bisLicense}
                    onChange={(e) => setBisLicense(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">GST Number</label>
                  <input
                    type="text"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Specialties</label>
                  <input
                    type="text"
                    value={specialties}
                    onChange={(e) => setSpecialties(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingStore}
                className="w-full py-3 rounded-xl bg-[#4F46E5] text-white font-bold text-sm hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
              >
                {savingStore ? "Saving…" : "Save Storefront Profile"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">
                {editingProductId ? "Edit Jewellery SKU" : "Add Jewellery SKU"}
              </h3>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1 text-[#7C7E8C] hover:text-[#0D0D2B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#44475B] uppercase">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">SKU Code</label>
                  <input
                    type="text"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="Auto-generated"
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#44475B] uppercase">Description</label>
                <textarea
                  rows={2}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Craftsmanship details, stone setting, customisation options..."
                  className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Category *</label>
                  <select
                    required
                    aria-label="Product Category"
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as JewelleryCategory)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    {JEWELLERY_CATEGORY_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Material / Composition *</label>
                  <select
                    required
                    aria-label="Material Composition"
                    value={prodMaterial}
                    onChange={(e) => setProdMaterial(e.target.value as JewelleryMaterial)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    {JEWELLERY_MATERIAL_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Style / Finish *</label>
                  <select
                    required
                    aria-label="Style or Finish"
                    value={prodStyle}
                    onChange={(e) => setProdStyle(e.target.value as JewelleryStyle)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    {JEWELLERY_STYLE_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Availability *</label>
                  <select
                    required
                    aria-label="Product Availability"
                    value={prodStatus}
                    onChange={(e) => setProdStatus(e.target.value as JewelleryStatus)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    <option value="ACTIVE">Published (Active)</option>
                    <option value="DRAFT">Draft (Hidden)</option>
                    <option value="OUT_OF_STOCK">Out of Stock</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Pricing Mode</label>
                  <select
                    value={prodPriceType}
                    onChange={(e) => setProdPriceType(e.target.value as JewelleryPriceType)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    <option value="FIXED">Fixed Price</option>
                    <option value="ESTIMATED">Estimated Price</option>
                    <option value="ENQUIRY">Price on Enquiry</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Occasion</label>
                  <select
                    value={prodOccasion}
                    onChange={(e) => setProdOccasion(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs sm:text-sm"
                  >
                    <option value="">General</option>
                    <option value="WEDDING">Wedding & Bridal</option>
                    <option value="FESTIVE">Festive</option>
                    <option value="DAILY">Daily Wear</option>
                    <option value="TEMPLE">Temple Heritage</option>
                    <option value="GIFTING">Gifting</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs font-semibold text-[#0D0D2B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodMadeToOrder}
                    onChange={(e) => setProdMadeToOrder(e.target.checked)}
                    className="rounded border-slate-300 text-[#4F46E5]"
                  />
                  <span>Made to Order (Enquire even if stock 0)</span>
                </label>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                <div className="col-span-2 sm:col-span-2">
                  <label className="text-xs font-bold text-[#44475B] uppercase">
                    {prodPriceType === "ENQUIRY" ? "Indicative ₹ (Optional)" : "Total Price (₹) *"}
                  </label>
                  <input
                    type="number"
                    required={prodPriceType !== "ENQUIRY"}
                    min="0"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Weight (g)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={prodWeight}
                    onChange={(e) => setProdWeight(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Purity</label>
                  <input
                    type="text"
                    value={prodPurity}
                    onChange={(e) => setProdPurity(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
              </div>

              {/* Transparent Price Breakdown Inputs */}
              <div className="p-3 rounded-xl bg-[#F0F4FF] border border-[#C7D2FE]/60 space-y-2">
                <p className="text-[11px] font-bold text-[#4F46E5] uppercase tracking-wider">
                  Transparent Price Breakdown (Shown to Customers)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-[#44475B] uppercase">Gold ₹ / gm</label>
                    <input
                      type="number"
                      min="0"
                      value={prodGoldRate}
                      onChange={(e) => setProdGoldRate(e.target.value)}
                      placeholder="7480"
                      className="w-full mt-0.5 p-2 rounded-lg border border-[#EBEFF2] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#44475B] uppercase">Making (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={prodMakingCharges}
                      onChange={(e) => setProdMakingCharges(e.target.value)}
                      placeholder="18500"
                      className="w-full mt-0.5 p-2 rounded-lg border border-[#EBEFF2] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#44475B] uppercase">Stone Cost (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={prodStoneCost}
                      onChange={(e) => setProdStoneCost(e.target.value)}
                      placeholder="0"
                      className="w-full mt-0.5 p-2 rounded-lg border border-[#EBEFF2] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-[#44475B] uppercase">GST (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={prodGstPercent}
                      onChange={(e) => setProdGstPercent(e.target.value)}
                      className="w-full mt-0.5 p-2 rounded-lg border border-[#EBEFF2] bg-white text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">HUID</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={prodHuid}
                    onChange={(e) => setProdHuid(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Drop (mm)</label>
                  <input
                    type="number"
                    value={prodDropMm}
                    onChange={(e) => setProdDropMm(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#44475B] uppercase">Necklace (in)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={prodNecklaceIn}
                    onChange={(e) => setProdNecklaceIn(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#44475B] uppercase">
                  Gallery Image URLs (one per line or comma-separated)
                </label>
                <textarea
                  rows={2}
                  value={prodImageUrlsText}
                  onChange={(e) => setProdImageUrlsText(e.target.value)}
                  placeholder="https://.../front.jpg&#10;https://.../closeup.jpg"
                  className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#44475B] uppercase">AR / Try-On Overlay URL</label>
                <input
                  type="url"
                  value={prodTryOnUrl}
                  onChange={(e) => setProdTryOnUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full mt-1 p-2.5 rounded-xl border border-[#EBEFF2] bg-[#F9FAFC] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="w-full py-3 rounded-xl bg-[#4F46E5] text-white font-bold text-sm hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
              >
                {savingProduct
                  ? "Saving…"
                  : editingProductId
                  ? "Save SKU Changes"
                  : "Publish Jewellery Item"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
