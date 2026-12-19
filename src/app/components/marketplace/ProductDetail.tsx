import { useParams, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  ArrowLeft, Heart, MessageCircle, Star, MapPin, CheckCircle, Clock,
  Tag, ShoppingCart, ImagePlus, Send, Loader2, Package, ShieldCheck,
  DollarSign, Flag, X, CheckCircle2, Share2, Sparkles,
} from "lucide-react";
import {
  listingService, reviewService, wishlistService, offerService, moderationService,
  type ListingResponse, type ReviewResponse, type ReviewStats
} from "../../../services/marketplace/listingService";
import { useAuth } from "../../../contexts/AuthContext";
import { useChat } from "../../../contexts/ChatContext";
import { useCart } from "../../../contexts/CartContext";
import { USE_MOCK_DATA, MOCK_LISTINGS, MOCK_REVIEWS, MOCK_REVIEW_STATS, MOCK_OFFERS, MOCK_REPORTS } from "./mockData";
import { showSuccess, showError } from "../../../utils/ToastUtils";
import { automationService, type MarketplaceOfferArbitrateResponse } from "../../../services/automation/automationService";

function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

function formatPrice(price: number, unit?: string): string {
  const formatted = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);
  return unit ? `${formatted} / ${unit}` : formatted;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { startConversation } = useChat();
  const { addItem } = useCart();

  const [listing, setListing] = useState<ListingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [stats, setStats] = useState<ReviewStats>({ averageRating: 0, totalReviews: 0 });
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);

  // Modals
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerPrice, setOfferPrice] = useState<number | "">("");
  const [offerNote, setOfferNote] = useState("");
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [isAnalyzingOffer, setIsAnalyzingOffer] = useState(false);
  const [offerAdvice, setOfferAdvice] = useState<MarketplaceOfferArbitrateResponse["negotiation"] | null>(null);

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("Inappropriate or Offensive Content");
  const [reportDetails, setReportDetails] = useState("");

  // Review form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    const lid = Number(id);
    setLoading(true);
    if (USE_MOCK_DATA) {
      const found = MOCK_LISTINGS.find((l) => l.id === lid) || MOCK_LISTINGS[0];
      setListing(found);
      setStats(MOCK_REVIEW_STATS);
      setReviews(MOCK_REVIEWS.filter((r) => r.listingId === lid || lid === 1));
      setWishlisted(false);
      setLoading(false);
    } else {
      Promise.all([
        listingService.getById(lid),
        reviewService.getListingStats(lid),
        reviewService.getListingReviews(lid, 0, 20),
        wishlistService.check(lid),
      ]).then(([l, s, r, w]) => {
        setListing(l);
        setStats(s);
        setReviews(r.content);
        setWishlisted(w.wishlisted);
      }).catch(() => {}).finally(() => setLoading(false));
    }
  }, [id]);

  const toggleWishlist = async () => {
    if (!id) return;
    setWishlistLoading(true);
    try {
      if (wishlisted) {
        await wishlistService.remove(Number(id));
        setWishlisted(false);
        showSuccess("Removed from wishlist");
      } else {
        await wishlistService.add(Number(id));
        setWishlisted(true);
        showSuccess("Saved to wishlist");
      }
    } catch {}
    setWishlistLoading(false);
  };

  const handleContact = () => {
    if (listing) startConversation(String(listing.seller.id));
  };

  const handleAddToCart = () => {
    if (!listing) return;
    addItem({
      id: listing.id,
      title: listing.title,
      price: listing.price,
      priceUnit: listing.priceUnit,
      category: listing.category,
      imageUrl: listing.imageUrls?.[0],
      sellerId: listing.seller.id,
      sellerName: listing.seller.fullName,
      maxQuantity: listing.availableQuantity,
      type: "PRODUCT",
    });
  };

  const soldOut = listing?.availableQuantity !== undefined && listing.availableQuantity <= 0;

  const handleBuyNow = () => {
    handleAddToCart();
    navigate("/marketplace?tab=cart");
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerPrice || !listing) return;
    setSubmittingOffer(true);
    try {
      if (USE_MOCK_DATA) {
        MOCK_OFFERS.unshift({
          id: Date.now(),
          listingId: listing.id,
          listingTitle: listing.title,
          originalPrice: listing.price,
          offerPrice: Number(offerPrice),
          buyer: { id: user?.userId ? Number(user.userId) : 100, fullName: user?.fullName || "Demo Resident", verified: true },
          sellerId: listing.seller.id,
          status: "PENDING",
          note: offerNote || undefined,
          createdAt: new Date().toISOString(),
        });
      } else {
        await offerService.submitOffer({
          listingId: listing.id,
          offerPrice: Number(offerPrice),
          note: offerNote || undefined,
        });
      }
      startConversation(String(listing.seller.id));
      showSuccess(`Offer of ₹${offerPrice} submitted to seller!`);
      setShowOfferModal(false);
      setOfferPrice("");
      setOfferNote("");
    } catch {
      showError("Failed to send offer. Please try again.");
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleAnalyzeOffer = async () => {
    if (!listing) return;
    const proposed = typeof offerPrice === "number" && offerPrice > 0 ? offerPrice : Math.round(listing.price * 0.85);
    setIsAnalyzingOffer(true);
    try {
      const res = await automationService.arbitrateMarketplaceOffer({
        listingId: listing.id,
        listingTitle: listing.title,
        listingPrice: listing.price,
        proposedPrice: proposed,
        buyerMessage: offerNote,
        category: listing.category,
        condition: listing.condition,
      });
      if (res && res.negotiation) {
        setOfferAdvice(res.negotiation);
        showSuccess("AI Bargain Advisor generated neighborly deal guidance!");
      }
    } catch {
      showError("Could not calculate bargain advice. Please try again.");
    } finally {
      setIsAnalyzingOffer(false);
    }
  };

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    try {
      if (USE_MOCK_DATA) {
        MOCK_REPORTS.unshift({
          id: Date.now(),
          listingId: listing.id,
          listingTitle: listing.title,
          sellerName: listing.seller.fullName,
          category: listing.category,
          price: listing.price,
          reason: reportReason,
          details: reportDetails || undefined,
          reportedBy: user?.fullName || "Resident (Tower A)",
          createdAt: new Date().toISOString(),
          status: "PENDING_REVIEW",
        });
      } else {
        await moderationService.reportListing(listing.id, reportReason, reportDetails);
      }
      showSuccess("Listing reported to community moderation team. Thank you!");
      setShowReportModal(false);
      setReportDetails("");
    } catch {
      showError("Failed to submit report.");
    }
  };

  const submitReview = async () => {
    if (!id) return;
    setSubmittingReview(true);
    try {
      const review = await reviewService.create({ listingId: Number(id), rating: reviewRating, comment: reviewComment });
      setReviews((prev) => [review, ...prev]);
      setStats((prev) => ({
        totalReviews: prev.totalReviews + 1,
        averageRating: ((prev.averageRating * prev.totalReviews) + reviewRating) / (prev.totalReviews + 1),
      }));
      setShowReviewForm(false);
      setReviewComment("");
      setReviewRating(5);
      showSuccess("Review submitted successfully!");
    } catch {
      showError("Failed to submit review.");
    }
    setSubmittingReview(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="text-center py-32">
        <p className="text-slate-500 dark:text-slate-400">Listing not found</p>
        <button onClick={() => navigate("/marketplace")} className="mt-4 text-indigo-600 font-bold text-xs cursor-pointer hover:underline">
          Back to Marketplace
        </button>
      </div>
    );
  }

  const isOwner = user?.userId && Number(user.userId) === listing.seller.id;

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-slate-900 dark:text-white">
      {/* Back button & Action Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/marketplace")}
          className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to listings
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-rose-500 transition-colors cursor-pointer px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <Flag className="w-3.5 h-3.5" /> Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Images Preview */}
        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="h-80 sm:h-96 bg-slate-50 dark:bg-[#262644] flex items-center justify-center">
              {listing.imageUrls.length > 0 ? (
                <img src={listing.imageUrls[selectedImage]} alt={listing.title} className="w-full h-full object-contain" />
              ) : (
                <ImagePlus className="w-16 h-16 text-slate-300" />
              )}
            </div>
            {listing.imageUrls.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto border-t border-slate-100 dark:border-slate-800">
                {listing.imageUrls.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      "w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 cursor-pointer transition-all",
                      selectedImage === i ? "border-indigo-600" : "border-transparent opacity-60 hover:opacity-100"
                    )}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product Info Sidebar */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 rounded-full">
                  {listing.category}
                </span>
                {listing.condition && (
                  <span className="text-[10px] text-slate-700 dark:text-slate-200 font-bold uppercase tracking-wider bg-slate-100 dark:bg-[#262644] px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700">
                    {listing.condition.replace(/_/g, " ")}
                  </span>
                )}
                {listing.warranty && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                    🛡️ {listing.warranty}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight">{listing.title}</h2>
              <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-2">{formatPrice(listing.price, listing.priceUnit)}</p>
            </div>

            <div className="space-y-1.5 text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              {listing.location && (
                <div className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                  <MapPin className="w-4 h-4 text-indigo-500 shrink-0" /> {listing.location}
                </div>
              )}
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5 shrink-0" /> Listed {timeAgo(listing.createdAt)}
              </div>
            </div>

            {/* Rating Summary */}
            {stats.totalReviews > 0 && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={cn("w-4 h-4", s <= Math.round(stats.averageRating) ? "text-amber-400 fill-amber-400" : "text-slate-300")} />
                  ))}
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{stats.averageRating.toFixed(1)}</span>
                <span className="text-xs text-slate-400">({stats.totalReviews} reviews)</span>
              </div>
            )}

            {/* CTAs */}
            {!isOwner && (
              <div className="space-y-2 pt-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleAddToCart}
                    disabled={soldOut}
                    className="py-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-indigo-200 dark:border-indigo-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ShoppingCart className="w-4 h-4" /> Add to Cart
                  </button>
                  <button
                    onClick={handleBuyNow}
                    disabled={soldOut}
                    className="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {soldOut ? "Out of stock" : "Buy Now"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShowOfferModal(true)}
                    className="py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <DollarSign className="w-4 h-4" /> Make an Offer
                  </button>
                  <button
                    onClick={handleContact}
                    className="py-2.5 bg-slate-100 dark:bg-[#262644] hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4 text-indigo-600" /> Chat
                  </button>
                </div>
              </div>
            )}

            {/* Wishlist Button */}
            <button
              onClick={toggleWishlist}
              disabled={wishlistLoading}
              className={cn(
                "w-full py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-2",
                wishlisted
                  ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-600"
                  : "bg-slate-50 dark:bg-[#262644] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              )}
            >
              <Heart className={cn("w-4 h-4", wishlisted && "fill-rose-500")} />
              {wishlisted ? "Saved in Wishlist" : "Save to Wishlist"}
            </button>
          </div>

          {/* Seller Card */}
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Seller Details</h3>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 text-indigo-600 font-bold text-sm flex items-center justify-center">
                {listing.seller.fullName?.charAt(0) ?? "?"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1">
                  {listing.seller.fullName}
                  {listing.seller.verified && <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">Verified Resident Neighbor</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      {listing.description && (
        <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Description</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">{listing.description}</p>
        </div>
      )}

      {/* Reviews Section */}
      <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Reviews ({stats.totalReviews})</h3>
          {!isOwner && !showReviewForm && (
            <button onClick={() => setShowReviewForm(true)} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
              Write a Review
            </button>
          )}
        </div>

        {/* Review Form */}
        {showReviewForm && (
          <div className="bg-slate-50 dark:bg-[#262644] rounded-2xl p-4 mb-4 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1 mb-3">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setReviewRating(s)} className="cursor-pointer">
                  <Star className={cn("w-5 h-5 transition-colors", s <= reviewRating ? "text-amber-400 fill-amber-400" : "text-slate-300")} />
                </button>
              ))}
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with this listing..."
              rows={3}
              className="w-full px-3 py-2 bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:border-indigo-600 text-slate-900 dark:text-white resize-none"
            />
            <div className="flex justify-end gap-2 mt-3">
              <button onClick={() => setShowReviewForm(false)} className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer">Cancel</button>
              <button onClick={submitReview} disabled={submittingReview} className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl disabled:opacity-50 cursor-pointer">
                {submittingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Submit Review
              </button>
            </div>
          </div>
        )}

        {/* Review List */}
        {reviews.length === 0 ? (
          <p className="text-xs text-slate-400">No reviews yet. Be the first neighbor to leave feedback!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="border-b border-slate-100 dark:border-slate-800 pb-4 last:border-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-xs font-bold text-indigo-600">
                      {r.reviewer.fullName?.charAt(0)}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.reviewer.fullName}</span>
                      {r.reviewer.verified && <CheckCircle className="inline w-3 h-3 text-emerald-500 ml-1" />}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400">{timeAgo(r.createdAt)}</span>
                </div>
                <div className="flex items-center gap-0.5 mt-1.5 ml-9">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className={cn("w-3 h-3", s <= r.rating ? "text-amber-400 fill-amber-400" : "text-slate-300")} />
                  ))}
                </div>
                {r.comment && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 ml-9">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Make an Offer Modal ── */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-amber-500" /> Make an Offer
              </h3>
              <button onClick={() => setShowOfferModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">Listing Listed Price: <span className="font-bold text-slate-900 dark:text-white">₹{listing.price}</span></p>
              <button
                type="button"
                onClick={handleAnalyzeOffer}
                disabled={isAnalyzingOffer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 transition-all disabled:opacity-50"
              >
                {isAnalyzingOffer ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                )}
                {isAnalyzingOffer ? "Analyzing Deal..." : "AI Bargain Advisor"}
              </button>
            </div>

            {offerAdvice && (
              <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AI Strategy:{" "}
                    <span className={clsx(
                      "px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide font-black",
                      offerAdvice.dealFairness === "fair" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
                      offerAdvice.dealFairness === "lowball" && "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
                      offerAdvice.dealFairness === "extreme_lowball" && "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
                      offerAdvice.dealFairness === "highball" && "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                    )}>
                      {(offerAdvice.dealFairness || offerAdvice.offerAssessment || "").replace("_", " ")}
                    </span>
                  </span>
                  {offerAdvice.recommendedCounterPrice && (
                    <button
                      type="button"
                      onClick={() => setOfferPrice(offerAdvice.recommendedCounterPrice)}
                      className="text-[10px] font-bold text-amber-700 dark:text-amber-400 underline hover:no-underline"
                    >
                      Use Rec: ₹{offerAdvice.recommendedCounterPrice}
                    </button>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                  {offerAdvice.justification}
                </p>
                {offerAdvice.suggestedNeighborMessage && (
                  <div className="p-2 rounded-xl bg-white/70 dark:bg-[#1E1E36]/70 border border-amber-200/40 dark:border-amber-900/30">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold text-slate-500">Drafted Courteous Note:</span>
                      <button
                        type="button"
                        onClick={() => setOfferNote(offerAdvice.suggestedNeighborMessage || "")}
                        className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        Insert Note
                      </button>
                    </div>
                    <p className="text-[11px] italic text-slate-700 dark:text-slate-300">
                      "{offerAdvice.suggestedNeighborMessage}"
                    </p>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSendOffer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Your Proposed Price (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  placeholder={`e.g. ${Math.round(listing.price * 0.85)}`}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Optional Message for Seller</label>
                <textarea
                  rows={3}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder="e.g. Can pick up today evening from your flat..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-amber-500 text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262644] rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOffer}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all disabled:opacity-50"
                >
                  {submittingOffer ? "Sending..." : "Submit Offer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Report Listing Modal ── */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-[#1E1E36] rounded-3xl p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-rose-600 flex items-center gap-2">
                <Flag className="w-4 h-4" /> Report Inappropriate Listing
              </h3>
              <button onClick={() => setShowReportModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendReport} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Reason for Reporting</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none text-slate-900 dark:text-white"
                >
                  <option value="Inappropriate or Offensive Content">Inappropriate or Offensive Content</option>
                  <option value="Prohibited or Illegal Item">Prohibited or Illegal Item</option>
                  <option value="Scam, Fraud or Counterfeit">Scam, Fraud or Counterfeit</option>
                  <option value="Price Gouging or Spam">Price Gouging or Spam</option>
                  <option value="Misleading Information">Misleading Information</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Additional Details</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide context for community moderators..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
