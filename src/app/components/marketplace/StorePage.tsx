import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Loader2, MapPin, MessageCircle, ShieldCheck, ShoppingBag } from "lucide-react";
import { listingService, type ListingResponse } from "../../../services/marketplace/listingService";
import { useChat } from "../../../contexts/ChatContext";
import { ListingCard } from "./Marketplace";

const PAGE_SIZE = 12;

/** One seller's active listings, so a shopper can browse a store rather than the whole community. */
export function StorePage() {
  const { sellerId } = useParams();
  const navigate = useNavigate();
  const { startConversation } = useChat();
  const id = Number(sellerId);

  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(id) || id <= 0) {
      setFailed(true);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    listingService
      .getListings(undefined, undefined, page, PAGE_SIZE, { sellerId: id })
      .then((res) => {
        if (!live) return;
        setListings((prev) => (page === 0 ? res.content : [...prev, ...res.content]));
        setTotal(res.totalElements);
        setFailed(false);
      })
      .catch(() => { if (live) setFailed(true); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [id, page]);

  const seller = listings[0]?.seller;
  const location = listings.find((l) => l.location)?.location;
  const categories = [...new Set(listings.map((l) => l.category).filter(Boolean))].slice(0, 4);

  return (
    <div className="space-y-6 text-slate-900 dark:text-white">
      <button
        onClick={() => navigate("/marketplace?tab=vendors")}
        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> All stores
      </button>

      <div className="bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="h-24 bg-gradient-to-r from-indigo-600 to-purple-600" />
        <div className="px-6 pb-6 -mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#262644] border-4 border-white dark:border-[#1E1E36] shadow-md flex items-center justify-center text-2xl font-black text-indigo-600">
              {seller?.fullName?.charAt(0) ?? "?"}
            </div>
            <div className="pb-1">
              <h1 className="text-lg font-black flex items-center gap-1.5">
                {seller?.fullName ?? "Store"}
                {seller?.verified && <ShieldCheck className="w-4 h-4 text-emerald-500" />}
              </h1>
              <p className="text-xs text-slate-400 flex items-center gap-3">
                <span>{total} {total === 1 ? "listing" : "listings"}</span>
                {location && <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{location}</span>}
              </p>
              {categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {categories.map((c) => (
                    <span key={c} className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#262644] text-[10px] font-bold text-slate-600 dark:text-slate-300">{c}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
          {seller && (
            <button
              onClick={() => startConversation(String(seller.id))}
              className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Message
            </button>
          )}
        </div>
      </div>

      {loading && listings.length === 0 ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-indigo-600 animate-spin" /></div>
      ) : failed && listings.length === 0 ? (
        <div className="flex flex-col items-center py-16 bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 text-center p-6">
          <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">We couldn't load this store</p>
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center py-16 bg-white dark:bg-[#1E1E36] rounded-3xl border border-slate-200 dark:border-slate-800 text-center p-6">
          <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">This store has nothing listed right now</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => <ListingCard key={item.id} item={item} />)}
          </div>
          {listings.length < total && (
            <div className="flex justify-center">
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={loading}
                className="px-5 py-2 bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 text-xs font-bold rounded-xl cursor-pointer hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "Loading…" : "Show more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
