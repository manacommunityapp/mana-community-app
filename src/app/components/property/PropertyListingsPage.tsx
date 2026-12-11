import { useCallback, useEffect, useState } from "react";
import { fileUploadService } from "../../../services/files/fileUploadService";
import { propertyListingService, type ListingFilter, type ListingKind, type PropertyListing } from "../../../services/community/modulesService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";
const rupees = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const kindName: Record<ListingKind, string> = { RENT: "For rent", SALE: "For sale", PG: "PG" };

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function PropertyListingsPage() {
  const [filter, setFilter] = useState<ListingFilter>({});
  const [found, setFound] = useState<PropertyListing[]>([]);
  const [mine, setMine] = useState<PropertyListing[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ kind: "RENT", title: "", description: "", price: "", deposit: "", bedrooms: "", bathrooms: "", areaSqft: "", furnishing: "", availableFrom: "" });

  const load = useCallback(async () => {
    try {
      const [results, own] = await Promise.all([propertyListingService.search(filter), propertyListingService.mine()]);
      setFound(results);
      setMine(own);
    } catch (e) {
      setMessage(reason(e, "Could not load listings."));
    }
  }, [filter]);
  useEffect(() => {
    void load();
  }, [load]);

  const number = (value: string) => (value.trim() === "" ? undefined : Number(value));

  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  /** Uploads the chosen pictures to Mana's storage; a listing keeps links, never the pictures themselves. */
  const addPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = 8 - photos.length;
    const chosen = Array.from(files).slice(0, Math.max(room, 0));
    if (chosen.length === 0) {
      setMessage("A listing can have up to 8 photos.");
      return;
    }
    const bad = chosen.find((f) => !f.type.startsWith("image/") || f.size > 5 * 1024 * 1024);
    if (bad) {
      setMessage(`${bad.name} is not a picture under 5 MB.`);
      return;
    }
    setUploading(true);
    try {
      const done: string[] = [];
      for (const file of chosen) {
        done.push((await fileUploadService.upload(file, "MARKETPLACE", "property-listing", undefined, "property")).url);
      }
      setPhotos((current) => [...current, ...done]);
      setMessage(files.length > chosen.length ? "Only the first photos fit: a listing can have up to 8." : "");
    } catch (e) {
      setMessage(reason(e, "Could not upload the photos."));
    } finally {
      setUploading(false);
    }
  };

  const post = async () => {
    setBusy(true);
    try {
      await propertyListingService.create({
        kind: form.kind as ListingKind, title: form.title.trim(), description: form.description.trim() || undefined,
        price: Number(form.price), deposit: number(form.deposit), bedrooms: number(form.bedrooms), bathrooms: number(form.bathrooms),
        areaSqft: number(form.areaSqft), furnishing: form.furnishing || undefined, availableFrom: form.availableFrom || undefined,
        imageUrls: photos.length > 0 ? photos : undefined,
      });
      setPhotos([]);
      setForm({ ...form, title: "", description: "", price: "", deposit: "", bedrooms: "", bathrooms: "", areaSqft: "", availableFrom: "" });
      setMessage("Your listing is up.");
      await load();
    } catch (e) {
      setMessage(reason(e, "Could not post the listing."));
    } finally {
      setBusy(false);
    }
  };

  const close = async (id: number) => {
    setBusy(true);
    try {
      await propertyListingService.close(id);
      setMessage("Listing closed.");
      await load();
    } catch (e) {
      setMessage(reason(e, "Could not close the listing."));
    } finally {
      setBusy(false);
    }
  };

  const summary = (l: PropertyListing) =>
    [l.bedrooms != null && `${l.bedrooms} bed`, l.bathrooms != null && `${l.bathrooms} bath`, l.areaSqft != null && `${l.areaSqft} sq.ft`,
      l.furnishing && l.furnishing.toLowerCase(), l.availableFrom && `from ${l.availableFrom}`].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold text-slate-900">Homes in the society</h1>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}

      <section className={card}>
        <h2 className="text-sm font-bold">Search</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Kind" className={field} value={filter.kind ?? ""} onChange={(e) => setFilter({ ...filter, kind: e.target.value })}>
            <option value="">Rent, sale and PG</option>
            <option value="RENT">For rent</option>
            <option value="SALE">For sale</option>
            <option value="PG">PG</option>
          </select>
          <input aria-label="Lowest price" type="number" min={0} className={`${field} w-32`} placeholder="Min price ₹" value={filter.minPrice ?? ""} onChange={(e) => setFilter({ ...filter, minPrice: e.target.value })} />
          <input aria-label="Highest price" type="number" min={0} className={`${field} w-32`} placeholder="Max price ₹" value={filter.maxPrice ?? ""} onChange={(e) => setFilter({ ...filter, maxPrice: e.target.value })} />
          <input aria-label="Fewest bedrooms" type="number" min={0} className={`${field} w-28`} placeholder="Min beds" value={filter.minBedrooms ?? ""} onChange={(e) => setFilter({ ...filter, minBedrooms: e.target.value })} />
          <select aria-label="Furnishing" className={field} value={filter.furnishing ?? ""} onChange={(e) => setFilter({ ...filter, furnishing: e.target.value })}>
            <option value="">Any furnishing</option>
            <option value="UNFURNISHED">Unfurnished</option>
            <option value="SEMI">Semi-furnished</option>
            <option value="FULL">Fully furnished</option>
          </select>
          <input aria-label="Words" className={`${field} flex-1 min-w-40`} placeholder="Words, e.g. balcony" value={filter.q ?? ""} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
        </div>
        {found.length === 0 && <p className="text-sm text-slate-500">No homes match.</p>}
        {found.map((l) => (
          <article key={l.id} className="border-t border-slate-100 pt-3 text-sm space-y-1">
            <p className="font-semibold">
              {l.title} <span className="font-normal text-slate-500">· {kindName[l.kind]} · {rupees(l.price)}{l.kind === "SALE" ? "" : " a month"}{l.deposit ? ` · deposit ${rupees(l.deposit)}` : ""}</span>
            </p>
            {l.imageUrls && (
              <div className="flex flex-wrap gap-2">
                {l.imageUrls.split("\n").filter(Boolean).map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt={`${l.title}, photo ${i + 1}`} className="h-20 w-20 rounded-lg object-cover border border-slate-200" />
                  </a>
                ))}
              </div>
            )}
            <p className="text-slate-500">{summary(l)}</p>
            {l.description && <p className="text-slate-600">{l.description}</p>}
            <p className="text-slate-500">Listed by {l.ownerName}{l.flatLabel ? `, ${l.flatLabel}` : ""}. Message them from the community directory.</p>
          </article>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">List your home</h2>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Listing kind" className={field} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            <option value="RENT">For rent</option>
            <option value="SALE">For sale</option>
            <option value="PG">PG</option>
          </select>
          <input aria-label="Title" className={`${field} flex-1 min-w-56`} placeholder="Title, e.g. 2BHK in Tower B" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input aria-label="Price" type="number" min={0} className={`${field} w-32`} placeholder={form.kind === "SALE" ? "Price ₹" : "Rent ₹ a month"} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input aria-label="Deposit" type="number" min={0} className={`${field} w-32`} placeholder="Deposit ₹" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <input aria-label="Bedrooms" type="number" min={0} className={`${field} w-28`} placeholder="Bedrooms" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} />
          <input aria-label="Bathrooms" type="number" min={0} className={`${field} w-28`} placeholder="Bathrooms" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} />
          <input aria-label="Area" type="number" min={0} className={`${field} w-28`} placeholder="Sq.ft" value={form.areaSqft} onChange={(e) => setForm({ ...form, areaSqft: e.target.value })} />
          <select aria-label="Furnishing of your home" className={field} value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value })}>
            <option value="">Furnishing</option>
            <option value="UNFURNISHED">Unfurnished</option>
            <option value="SEMI">Semi-furnished</option>
            <option value="FULL">Fully furnished</option>
          </select>
          <input aria-label="Available from" type="date" className={field} value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={`${field} cursor-pointer`}>
            {uploading ? "Uploading…" : "Add photos"}
            <input aria-label="Add photos" type="file" accept="image/*" multiple className="hidden" disabled={uploading || photos.length >= 8}
              onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
          </label>
          <span className="text-xs text-slate-500">{photos.length} of 8 · pictures under 5 MB</span>
          {photos.map((url, i) => (
            <span key={url} className="relative">
              <img src={url} alt={`Photo ${i + 1}`} className="h-14 w-14 rounded-lg object-cover border border-slate-200" />
              <button type="button" aria-label={`Remove photo ${i + 1}`} className="absolute -top-1 -right-1 rounded-full bg-slate-800 px-1 text-xs text-white"
                onClick={() => setPhotos((current) => current.filter((u) => u !== url))}>×</button>
            </span>
          ))}
        </div>
        <textarea aria-label="Description" rows={3} maxLength={2000} className={`${field} w-full`} placeholder="Tell neighbours about it" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="button" className={button} disabled={busy || !form.title.trim() || !Number(form.price)} onClick={post}>Post listing</button>
      </section>

      {mine.length > 0 && (
        <section className={card}>
          <h2 className="text-sm font-bold">My listings</h2>
          {mine.map((l) => (
            <div key={l.id} className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
              <span>{l.title} · {kindName[l.kind]} · {rupees(l.price)} · {l.status.toLowerCase()}</span>
              {l.status === "ACTIVE" && <button type="button" className={quiet} disabled={busy} onClick={() => close(l.id)}>Close listing</button>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
