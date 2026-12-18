import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Heart,
  Layers,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import {
  jewelleryService,
  type JewelleryProduct,
} from "../../../services/jewellery/jewelleryService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import { FALLBACK_JEWELLERY_IMAGE } from "./JewelleryHelpers";

const BODY_PART_LABELS: Record<string, string> = {
  EARRINGS: "Ears & Face",
  NECKLACE: "Neck",
  RING: "Hand & Finger",
  BANGLE: "Wrist",
  BRACELET: "Wrist",
  MAANG_TIKKA: "Forehead",
  PENDANT: "Neck",
  NOSE_RING: "Nose",
};

const POLL_INTERVAL_MS = 1200;
const MAX_POLL_ATTEMPTS = 25;

export function TryOnStudioTab({
  products,
  selectedProduct,
  onSelectProduct,
  onToggleWishlist,
  onAddToBag,
}: {
  products: JewelleryProduct[];
  selectedProduct: JewelleryProduct | null;
  onSelectProduct: (p: JewelleryProduct) => void;
  onToggleWishlist: (p: JewelleryProduct) => void;
  onAddToBag: (p: JewelleryProduct) => void;
}) {
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingMode, setPendingMode] = useState<"camera" | "gallery">("gallery");
  const [showLiveArInfo, setShowLiveArInfo] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "completed" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [splitSlider, setSplitSlider] = useState(50);
  const [sideBySide, setSideBySide] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tryOnProducts = useMemo(() => {
    const withAr = products.filter((p) => Boolean(p.tryOnAssetUrl));
    return withAr.length > 0 ? withAr : products;
  }, [products]);

  const activeProduct = selectedProduct ?? tryOnProducts[0] ?? null;

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (sourcePreviewUrl && sourcePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(sourcePreviewUrl);
      }
    };
  }, [sourcePreviewUrl]);

  const startPolling = (jobId: string) => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    let attempts = 0;
    setStatus("processing");

    pollTimerRef.current = setInterval(async () => {
      attempts += 1;
      if (attempts > MAX_POLL_ATTEMPTS) {
        clearInterval(pollTimerRef.current!);
        pollTimerRef.current = null;
        setStatus("error");
        setErrorMessage("Try-on processing timed out. Please try again with a clearer portrait.");
        return;
      }
      try {
        const job = await jewelleryService.getPhotoJobStatus(jobId);
        if (job.status === "COMPLETED" && job.outputUrl) {
          clearInterval(pollTimerRef.current!);
          pollTimerRef.current = null;
          setResultUrl(job.outputUrl);
          setStatus("completed");
          showSuccess("Virtual Try-On applied successfully!");
        } else if (job.status === "FAILED" || job.status === "EXPIRED") {
          clearInterval(pollTimerRef.current!);
          pollTimerRef.current = null;
          setStatus("error");
          setErrorMessage(job.errorCode || "Could not process portrait. Please try another photo.");
        }
      } catch {
        // Keep polling on transient network blips
      }
    }, POLL_INTERVAL_MS);
  };

  const runUploadPipeline = async (file: File) => {
    if (!activeProduct) {
      showError("Please select a jewellery item first.");
      return;
    }

    if (sourcePreviewUrl && sourcePreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(sourcePreviewUrl);
    }
    const localUrl = URL.createObjectURL(file);
    setSourcePreviewUrl(localUrl);
    setResultUrl(null);
    setErrorMessage(null);
    setStatus("uploading");

    try {
      const slot = await jewelleryService.requestPhotoUploadUrl();
      await jewelleryService.uploadPhotoToPresignedUrl(
        slot.presignedUploadUrl,
        file,
        file.type || slot.contentType || "image/jpeg"
      );

      const session = await jewelleryService.startTryOnSession({
        productId: activeProduct.id,
        mode: "PHOTO",
        platform: "web",
      });

      const job = await jewelleryService.submitPhotoJob(session.id, slot.s3Key);
      setActiveJobId(job.id);
      if (job.status === "COMPLETED" && job.outputUrl) {
        setResultUrl(job.outputUrl);
        setStatus("completed");
        showSuccess("Virtual Try-On applied successfully!");
      } else {
        startPolling(job.id);
      }
    } catch (err: any) {
      setStatus("error");
      const msg = err?.message || "Upload failed. Please try again.";
      setErrorMessage(msg);
      showError(msg);
    }
  };

  const handleOpenConsent = (mode: "camera" | "gallery") => {
    setPendingMode(mode);
    setShowConsentModal(true);
  };

  const handleAcceptConsent = () => {
    setShowConsentModal(false);
    if (fileInputRef.current) {
      if (pendingMode === "camera") {
        fileInputRef.current.setAttribute("capture", "user");
      } else {
        fileInputRef.current.removeAttribute("capture");
      }
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void runUploadPipeline(file);
    }
  };

  const handleDeletePhoto = async () => {
    if (!activeJobId) {
      setSourcePreviewUrl(null);
      setResultUrl(null);
      setStatus("idle");
      return;
    }
    try {
      await jewelleryService.deletePhoto(activeJobId);
      setActiveJobId(null);
      setSourcePreviewUrl(null);
      setResultUrl(null);
      setStatus("idle");
      showSuccess("Photo scheduled for immediate DPDP erasure.");
    } catch (err: any) {
      showError(err?.message || "Could not delete try-on photo.");
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EBEFF2] shadow-2xs">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        data-testid="tryon-file-input"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EBEFF2] pb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0D0D2B] tracking-tight flex items-center gap-2">
              <Camera className="w-5 h-5 sm:w-6 sm:h-6 text-[#4F46E5]" />
              Virtual Try-On Studio
            </h2>
            <p className="text-xs sm:text-sm text-[#7C7E8C] mt-1">
              {activeProduct
                ? `Try on ${activeProduct.name} (${BODY_PART_LABELS[activeProduct.category] || "Portrait"})`
                : "Preview how earrings, necklaces, and bridal jewellery suit your neckline and face proportions"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#E6FAF5] border border-[#A7F3D0] text-[#008767] text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              DPDP Right to Erasure Active
            </span>
            <button
              type="button"
              onClick={() => setShowLiveArInfo(true)}
              className="px-3 py-1.5 rounded-full bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#4338CA] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#4F46E5]" />
              Live AR
            </button>
          </div>
        </div>

        {/* Try-On Ready Items Carousel */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#44475B] uppercase tracking-wider">
              Try-On Ready Items ({tryOnProducts.length})
            </label>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {tryOnProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProduct(p)}
                className={`cursor-pointer text-left flex items-center gap-3 p-2.5 rounded-2xl border transition-all whitespace-nowrap shrink-0 ${
                  activeProduct?.id === p.id
                    ? "border-[#4F46E5] bg-[#EEF2FF]/60 shadow-2xs"
                    : "border-[#EBEFF2] hover:border-[#DFE4E8]"
                }`}
              >
                <img
                  src={p.imageUrls[0] || FALLBACK_JEWELLERY_IMAGE}
                  alt={p.name}
                  className="w-10 h-10 rounded-xl object-cover"
                />
                <div>
                  <p className="text-xs font-bold text-[#0D0D2B]">{p.name}</p>
                  <p className="text-[11px] text-[#4F46E5] font-bold">
                    ₹{p.totalPrice.toLocaleString("en-IN")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Try-On Canvas Area */}
        <div
          style={{ background: "var(--hero-gradient)" }}
          className="relative aspect-[16/10] sm:aspect-video min-h-[280px] sm:min-h-[340px] max-h-[480px] rounded-2xl bg-[#1E1B4B] overflow-hidden flex items-center justify-center border border-[#312E81]"
        >
          {status === "idle" && (
            <div className="text-center p-6 sm:p-8 text-white space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#00D09C]/15 border border-[#00D09C]/35 flex items-center justify-center mx-auto text-[#00D09C]">
                <Camera className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight">Ready to preview on your portrait</h3>
                <p className="text-xs text-[#C7D2FE] max-w-md mx-auto mt-1 leading-relaxed">
                  Upload or capture a clear front-facing portrait. Photos are encrypted in transit via S3 presigned upload and auto-purged within 24 hours.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenConsent("camera")}
                  className="px-5 py-2.5 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs sm:text-sm hover:bg-[#00BA8B] transition-all shadow-md active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Take Photo
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenConsent("gallery")}
                  className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs sm:text-sm hover:bg-white/20 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#00D09C]" />
                  Upload Photo
                </button>
              </div>
            </div>
          )}

          {status === "uploading" && (
            <div className="text-center text-white space-y-3 p-6">
              <div className="w-10 h-10 border-4 border-[#00D09C] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold">Uploading photo… encrypting to secure S3 enclave</p>
            </div>
          )}

          {status === "processing" && (
            <div className="text-center text-white space-y-3 p-6">
              <div className="w-10 h-10 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold">Applying jewellery… matching proportions & lighting</p>
            </div>
          )}

          {status === "error" && (
            <div className="text-center text-white space-y-3 p-8 max-w-md">
              <p className="text-sm font-semibold text-rose-300">{errorMessage || "Try-on failed"}</p>
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="px-4 py-2 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Try Another Photo
              </button>
            </div>
          )}

          {status === "completed" && (
            <div className="relative w-full h-full">
              {sideBySide ? (
                <div className="grid grid-cols-2 w-full h-full">
                  <div className="relative h-full border-r border-white/20">
                    <img
                      src={sourcePreviewUrl || FALLBACK_JEWELLERY_IMAGE}
                      alt="Before portrait"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#1E1B4B]/85 text-white text-xs font-bold">
                      Before
                    </span>
                  </div>
                  <div className="relative h-full">
                    <img
                      src={resultUrl || sourcePreviewUrl || FALLBACK_JEWELLERY_IMAGE}
                      alt="With Jewellery preview"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-[#00D09C] text-[#0D0D2B] text-xs font-bold">
                      With Jewellery
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {/* Base: Try-on Result */}
                  <img
                    src={resultUrl || sourcePreviewUrl || FALLBACK_JEWELLERY_IMAGE}
                    alt="With Jewellery preview"
                    className="w-full h-full object-cover"
                  />
                  {/* Clipped Before overlay */}
                  {sourcePreviewUrl && (
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitSlider}% 0 0)` }}
                    >
                      <img
                        src={sourcePreviewUrl}
                        alt="Before portrait"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  {sourcePreviewUrl && (
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#00D09C] shadow-lg pointer-events-none"
                      style={{ left: `${splitSlider}%` }}
                    />
                  )}
                </>
              )}

              {/* Bottom Controls */}
              <div className="absolute bottom-3 left-3 right-3 bg-[#1E1B4B]/90 backdrop-blur-md rounded-2xl p-3 border border-white/15 flex flex-wrap items-center justify-between gap-2.5 text-white">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="compare-btn"
                    onClick={() => setSideBySide((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-[#00D09C]" />
                    {sideBySide ? "Slider View" : "Side-by-Side"}
                  </button>
                  {!sideBySide && (
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={splitSlider}
                      onChange={(e) => setSplitSlider(Number(e.target.value))}
                      aria-label="Before and After split slider"
                      className="w-28 sm:w-44 accent-[#00D09C] cursor-pointer"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Photo
                  </button>
                  {activeProduct && (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(activeProduct)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                        Save Look
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToBag(activeProduct)}
                        className="px-3.5 py-1.5 rounded-xl bg-[#00D09C] text-[#0D0D2B] font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Add to Cart
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DPDP Consent Gate Modal */}
      {showConsentModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-[#E6FAF5] border border-[#A7F3D0] flex items-center justify-center text-[#008767]">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">Your Photo, Your Privacy</h3>
              <p className="text-xs text-[#7C7E8C] mt-1">
                Under the Digital Personal Data Protection (DPDP) Act, your biometrics and photos are strictly shielded:
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-[#44475B] bg-[#F9FAFC] p-4 rounded-2xl border border-[#EBEFF2]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#008767] flex-shrink-0 mt-0.5" />
                <span><strong>Deleted automatically within 24 hours</strong> from transient storage</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#008767] flex-shrink-0 mt-0.5" />
                <span><strong>Encrypted in transit and at rest</strong> via AWS S3 enclave keys</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#008767] flex-shrink-0 mt-0.5" />
                <span><strong>Not used for identity / face recognition</strong> or model training</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#008767] flex-shrink-0 mt-0.5" />
                <span><strong>Never shared with third parties</strong> or external merchants</span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#EBEFF2] text-[#44475B] font-semibold text-xs hover:bg-[#F9FAFC] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAcceptConsent}
                className="flex-1 py-2.5 rounded-xl bg-[#4F46E5] text-white font-bold text-xs hover:bg-[#4338CA] cursor-pointer"
              >
                I Understand – Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live AR Native SDK Info Modal */}
      {showLiveArInfo && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#EBEFF2] space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center text-[#4F46E5]">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#0D0D2B] tracking-tight">Live AR Camera Tracking</h3>
              <p className="text-xs text-[#44475B] mt-1 leading-relaxed">
                Real-time 60fps Live AR face and ear landmark tracking requires the native mobile AR SDK in the Mana Community mobile app. On web, use Photo Try-On above for encrypted portrait previewing.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLiveArInfo(false)}
              className="w-full py-2.5 rounded-xl bg-[#4F46E5] text-white font-bold text-xs hover:bg-[#4338CA] cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
