import { useCallback, useEffect, useState } from "react";
import {
  localOffersService,
  type LocalBusiness,
  type LocalCoupon,
  type LocalOffer,
  type OfferCategory,
} from "../../../services/finance/localOffersService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700";
const row = "flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm";

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const noBusiness = { name: "", categoryCode: "", phone: "", address: "" };
const noOffer = { businessId: "", title: "", discountPercentage: "", validUntil: "", maxClaims: "" };
const noCoupon = { code: "", title: "", discountType: "PERCENTAGE", discountValue: "", validUntil: "" };

/** The office adds local businesses and their deals; residents see them in the app. */
export function LocalOffersAdmin() {
  const [categories, setCategories] = useState<OfferCategory[]>([]);
  const [businesses, setBusinesses] = useState<LocalBusiness[]>([]);
  const [offers, setOffers] = useState<LocalOffer[]>([]);
  const [coupons, setCoupons] = useState<LocalCoupon[]>([]);
  const [business, setBusiness] = useState(noBusiness);
  const [offer, setOffer] = useState(noOffer);
  const [coupon, setCoupon] = useState(noCoupon);
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState<{ text: string; claimId: string | null }>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [c, b, o, k] = await Promise.all([
        localOffersService.categories(),
        localOffersService.businesses(),
        localOffersService.offers(),
        localOffersService.coupons(),
      ]);
      setCategories(c);
      setBusinesses(b);
      setOffers(o);
      setCoupons(k);
    } catch (e) {
      setMessage(reason(e, "Could not load the offers."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const change = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await load();
      setMessage(done);
    } catch (e) {
      setMessage(reason(e, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const check = () =>
    change(async () => {
      const result = await localOffersService.checkVoucher(code);
      setChecked({
        text: result.offerTitle ? `${result.message} ${result.offerTitle}${result.residentName ? `, ${result.residentName}` : ""}` : result.message,
        claimId: result.valid ? result.claimId : null,
      });
    }, "");

  const text = <T extends Record<string, string>>(form: T, set: (f: T) => void, key: keyof T & string, label: string, type = "text") => (
    <input aria-label={label} placeholder={label} type={type} className={field} value={form[key]} onChange={(e) => set({ ...form, [key]: e.target.value })} />
  );

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700 dark:text-slate-200">{message}</p>}

      <section className={card}>
        <h2 className="text-sm font-bold">Check a voucher</h2>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Voucher code" placeholder="MANA-XXXXXXXX" className={field} value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" className={button} disabled={busy || !code.trim()} onClick={check}>Check</button>
          {checked?.claimId && (
            <button
              type="button"
              className={quiet}
              disabled={busy}
              onClick={() => change(async () => {
                await localOffersService.redeem(checked.claimId!);
                setChecked(undefined);
                setCode("");
              }, "Voucher marked as used.")}
            >
              Mark as used
            </button>
          )}
        </div>
        {checked && <p className="text-sm">{checked.text}</p>}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Businesses</h2>
        <div className="flex flex-wrap gap-2">
          {text(business, setBusiness, "name", "Business name")}
          <select aria-label="Category" className={field} value={business.categoryCode} onChange={(e) => setBusiness({ ...business, categoryCode: e.target.value })}>
            <option value="">Category…</option>
            {categories.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
          {text(business, setBusiness, "phone", "Phone (optional)", "tel")}
          {text(business, setBusiness, "address", "Address (optional)")}
          <button
            type="button"
            className={button}
            disabled={busy || !business.name.trim() || !business.categoryCode}
            onClick={() => change(async () => {
              await localOffersService.addBusiness(business);
              setBusiness(noBusiness);
            }, "Business added.")}
          >
            Add business
          </button>
        </div>
        {businesses.map((b) => (
          <div key={b.id} className={row}>
            <span><b>{b.name}</b> · {b.categoryName} · {b.activeDealsCount} live offers</span>
            <button type="button" className={quiet} disabled={busy} onClick={() => change(() => localOffersService.remove("businesses", b.id), "Removed.")}>Remove</button>
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Offers</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Business" className={field} value={offer.businessId} onChange={(e) => setOffer({ ...offer, businessId: e.target.value })}>
            <option value="">Business…</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          {text(offer, setOffer, "title", "Offer title")}
          {text(offer, setOffer, "discountPercentage", "% off (optional)", "number")}
          <label className="flex items-center gap-1 text-xs text-slate-600">
            Valid until
            {text(offer, setOffer, "validUntil", "Offer valid until", "date")}
          </label>
          {text(offer, setOffer, "maxClaims", "Vouchers (blank = no limit)", "number")}
          <button
            type="button"
            className={button}
            disabled={busy || !offer.businessId || !offer.title.trim() || !offer.validUntil}
            onClick={() => change(async () => {
              await localOffersService.addOffer({
                businessId: Number(offer.businessId),
                title: offer.title,
                dealType: offer.discountPercentage ? "PERCENTAGE_OFF" : "DISCOUNT",
                discountPercentage: offer.discountPercentage ? Number(offer.discountPercentage) : undefined,
                validUntil: offer.validUntil,
                maxClaims: offer.maxClaims ? Number(offer.maxClaims) : undefined,
              });
              setOffer(noOffer);
            }, "Offer added.")}
          >
            Add offer
          </button>
        </div>
        {offers.map((o) => (
          <div key={o.id} className={row}>
            <span><b>{o.title}</b> · {o.businessName} · until {o.validUntil} · {o.claimedCount}{o.maxClaims ? ` of ${o.maxClaims}` : ""} taken</span>
            <button type="button" className={quiet} disabled={busy} onClick={() => change(() => localOffersService.remove("offers", o.id), "Removed.")}>Remove</button>
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Coupons</h2>
        <div className="flex flex-wrap gap-2">
          {text(coupon, setCoupon, "code", "Code")}
          {text(coupon, setCoupon, "title", "Coupon title")}
          <select aria-label="Coupon kind" className={field} value={coupon.discountType} onChange={(e) => setCoupon({ ...coupon, discountType: e.target.value })}>
            <option value="PERCENTAGE">Percent off</option>
            <option value="FLAT_AMOUNT">Rupees off</option>
          </select>
          {text(coupon, setCoupon, "discountValue", "Discount", "number")}
          {text(coupon, setCoupon, "validUntil", "Coupon valid until", "date")}
          <button
            type="button"
            className={button}
            disabled={busy || !coupon.code.trim() || !coupon.title.trim() || !(Number(coupon.discountValue) > 0) || !coupon.validUntil}
            onClick={() => change(async () => {
              await localOffersService.addCoupon({ ...coupon, discountValue: Number(coupon.discountValue) });
              setCoupon(noCoupon);
            }, "Coupon added.")}
          >
            Add coupon
          </button>
        </div>
        {coupons.map((c) => (
          <div key={c.id} className={row}>
            <span><b>{c.code}</b> · {c.title} · {c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `₹${c.discountValue}`} off · until {c.validUntil}</span>
            <button type="button" className={quiet} disabled={busy} onClick={() => change(() => localOffersService.remove("coupons", c.id), "Removed.")}>Remove</button>
          </div>
        ))}
      </section>
    </div>
  );
}
