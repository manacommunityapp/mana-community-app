import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FilePlus2, Loader2, RefreshCw, Send, Trophy } from 'lucide-react';
import { useTenantContext } from '../../../contexts/TenantContext';
import { procurementSourcingService, type ProcurementPurchaseOrder, type ProcurementRfq, type SupplierOption, type SupplierQuote } from '../../../services/procurement/procurementSourcingService';

const money = (amount?: number) => `₹${Number(amount ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const date = (value?: string) => value ? new Date(value).toLocaleDateString('en-IN') : '—';

export function ProcurementSourcingPanel() {
  const { communityId } = useTenantContext();
  const [rfqs, setRfqs] = useState<ProcurementRfq[]>([]);
  const [quotes, setQuotes] = useState<SupplierQuote[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ProcurementPurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [inviteRfq, setInviteRfq] = useState<ProcurementRfq | null>(null);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<number[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', productName: '', category: 'OTHER', quantity: '1', unit: 'units', targetPricePerUnit: '', deliveryLocation: '', deliveryDeadline: '', quotationDeadline: '', estimatedValue: '', approvedBudget: '', notes: '' });

  const load = useCallback(async () => {
    if (!communityId) {
      setRfqs([]); setQuotes([]); setPurchaseOrders([]); setSelectedId(null);
      setError('Community scope is unavailable. Sign in to a community to manage requests for quotation.');
      return;
    }
    setLoading(true); setError(null); setNotice(null);
    try {
      const [rows, orders, supplierRows] = await Promise.all([procurementSourcingService.listRfqs(), procurementSourcingService.listPurchaseOrders(), procurementSourcingService.listVerifiedSuppliers()]);
      setRfqs(rows);
      setPurchaseOrders(orders);
      setSuppliers(supplierRows.filter(supplier => supplier.verificationStatus === 'VERIFIED'));
      setSelectedId((current) => current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null);
    } catch {
      setRfqs([]); setPurchaseOrders([]); setQuotes([]);
      setError('Sourcing records could not be loaded. No sample bids or purchase orders are shown.');
    } finally { setLoading(false); }
  }, [communityId]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    let active = true;
    if (!communityId || !selectedId) { setQuotes([]); return () => { active = false; }; }
    procurementSourcingService.listQuotes(selectedId)
      .then((rows) => { if (active) setQuotes(rows); })
      .catch(() => { if (active) { setQuotes([]); setError('Quotes for this request could not be loaded.'); } });
    return () => { active = false; };
  }, [communityId, selectedId]);

  const updateForm = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const createRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!communityId || !form.title.trim() || !form.productName.trim() || !form.deliveryLocation.trim() || !form.deliveryDeadline || !form.quotationDeadline || Number(form.quantity) < 1) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      const created = await procurementSourcingService.createRfq({
        title: form.title.trim(), description: form.description.trim(),
        items: [{ productName: form.productName.trim(), description: form.description.trim(), category: form.category, unit: form.unit.trim() || 'units', quantity: Number(form.quantity), targetPricePerUnit: form.targetPricePerUnit ? Number(form.targetPricePerUnit) : undefined }],
        deliveryLocation: form.deliveryLocation.trim(), deliveryDeadline: form.deliveryDeadline, quotationDeadline: form.quotationDeadline,
        estimatedValue: form.estimatedValue ? Number(form.estimatedValue) : undefined, approvedBudget: form.approvedBudget ? Number(form.approvedBudget) : undefined, notes: form.notes.trim(),
      });
      setForm({ title: '', description: '', productName: '', category: 'OTHER', quantity: '1', unit: 'units', targetPricePerUnit: '', deliveryLocation: '', deliveryDeadline: '', quotationDeadline: '', estimatedValue: '', approvedBudget: '', notes: '' });
      setNotice(`${created.rfqNumber} was saved as a draft.`);
      await load(); setSelectedId(created.id);
    } catch { setError('The request could not be saved. Check required dates and values, then try again.'); }
    finally { setSaving(false); }
  };

  const publish = async (rfq: ProcurementRfq, supplierIds: number[]) => {
    setSaving(true); setError(null); setNotice(null);
    try {
      const updated = await procurementSourcingService.publishRfq(rfq.id, supplierIds);
      setInviteRfq(null); setSelectedSupplierIds([]);
      setNotice(`${updated.rfqNumber} is open for quotation and visible to ${supplierIds.length} invited supplier(s) in the Mana supplier portal.`);
      await load();
    } catch { setError('The request could not be opened. Select verified suppliers and verify the quotation deadline.'); }
    finally { setSaving(false); }
  };

  const award = async (quote: SupplierQuote) => {
    if (!selectedId || !window.confirm(`Award ${quote.supplierName} at ${money(quote.grandTotal)} and create a purchase order?`)) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      const order = await procurementSourcingService.awardQuote(selectedId, quote.id);
      setNotice(`Award recorded. Purchase order ${order.poNumber} was created for ${order.supplierName}.`);
      await load();
      setQuotes(await procurementSourcingService.listQuotes(selectedId));
    } catch { setError('The quote was not awarded. Check that the request and quote are still eligible.'); }
    finally { setSaving(false); }
  };

  const selected = rfqs.find((row) => row.id === selectedId) ?? null;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">Purchase requests and quote comparison</h2><p className="mt-1 text-sm text-slate-600">Create a request, open it for quotation, compare submitted offers, then award and create a purchase order.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh</button></div>
    {!communityId && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{error}</div>}
    {error && communityId && <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</div>}
    {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</div>}

    <form onSubmit={(event) => void createRequest(event)} className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-3">
      <div className="md:col-span-3"><h3 className="flex items-center gap-2 font-semibold"><FilePlus2 size={17} />New request for quotation</h3><p className="mt-1 text-xs text-slate-500">The current RFQ API accepts line items; this form creates one initial line.</p></div>
      <input required aria-label="Request title" placeholder="Request title" value={form.title} onChange={(e) => updateForm('title', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <input required aria-label="Item or service" placeholder="Item or service" value={form.productName} onChange={(e) => updateForm('productName', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <select aria-label="Category" value={form.category} onChange={(e) => updateForm('category', e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">{['OTHER','CLEANING_SUPPLIES','ELECTRICAL','PLUMBING','OFFICE_SUPPLIES','GARDENING','SECURITY_EQUIPMENT','FURNITURE','IT_EQUIPMENT','FOOD_BEVERAGE','MAINTENANCE','PACKAGING'].map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</select>
      <input required aria-label="Quantity" type="number" min="1" placeholder="Quantity" value={form.quantity} onChange={(e) => updateForm('quantity', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <input aria-label="Unit" placeholder="Unit (e.g. units)" value={form.unit} onChange={(e) => updateForm('unit', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <input aria-label="Target unit price" type="number" min="0" step="0.01" placeholder="Target price per unit" value={form.targetPricePerUnit} onChange={(e) => updateForm('targetPricePerUnit', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <input required aria-label="Delivery location" placeholder="Delivery location" value={form.deliveryLocation} onChange={(e) => updateForm('deliveryLocation', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <label className="text-xs text-slate-600">Delivery by<input required aria-label="Delivery deadline" type="date" value={form.deliveryDeadline} onChange={(e) => updateForm('deliveryDeadline', e.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs text-slate-600">Quotes due by<input required aria-label="Quotation deadline" type="date" value={form.quotationDeadline} onChange={(e) => updateForm('quotationDeadline', e.target.value)} className="mt-1 block w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <input aria-label="Estimated value" type="number" min="0" step="0.01" placeholder="Estimated value" value={form.estimatedValue} onChange={(e) => updateForm('estimatedValue', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <input aria-label="Approved budget" type="number" min="0" step="0.01" placeholder="Approved budget" value={form.approvedBudget} onChange={(e) => updateForm('approvedBudget', e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
      <textarea aria-label="Description and specifications" placeholder="Description and specifications" value={form.description} onChange={(e) => updateForm('description', e.target.value)} className="min-h-10 rounded-lg border px-3 py-2 text-sm md:col-span-2" />
      <div className="md:col-span-3"><button disabled={!communityId || saving} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? <Loader2 size={15} className="animate-spin" /> : <FilePlus2 size={15} />}Save draft</button></div>
    </form>

    <div className="grid gap-4 lg:grid-cols-[minmax(260px,.75fr)_minmax(0,1.5fr)]">
      <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Requests ({rfqs.length})</h3>{loading && <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" />Loading records…</p>}{!loading && !rfqs.length && <p className="mt-3 text-sm text-slate-500">No requests for quotation have been created.</p>}<div className="mt-3 space-y-2">{rfqs.map((rfq) => <button key={rfq.id} onClick={() => setSelectedId(rfq.id)} className={`w-full rounded-lg border p-3 text-left ${selectedId === rfq.id ? 'border-indigo-400 bg-indigo-50' : 'hover:bg-slate-50'}`}><span className="block text-xs font-semibold text-indigo-700">{rfq.rfqNumber} · {rfq.status.replaceAll('_', ' ')}</span><span className="mt-1 block text-sm font-semibold text-slate-900">{rfq.title}</span><span className="mt-1 block text-xs text-slate-500">{rfq.quotesReceived} quote(s) · {(rfq.invitedSupplierIds?.split(',').filter(Boolean).length ?? 0)} invited · due {date(rfq.quotationDeadline)}</span></button>)}</div></section>
      <section className="min-w-0 rounded-xl border bg-white p-4">{selected ? <><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{selected.title}</h3><p className="mt-1 text-xs text-slate-500">{selected.rfqNumber} · {selected.deliveryLocation} · delivery {date(selected.deliveryDeadline)}</p></div>{selected.status === 'DRAFT' && <button onClick={() => { setInviteRfq(selected); setSelectedSupplierIds([]); }} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Send size={14} />Invite suppliers</button>}</div><div className="mt-4 overflow-x-auto"><table className="w-full min-w-[580px] text-left text-xs"><thead className="border-b text-slate-500"><tr><th className="py-2">Requested item</th><th>Qty</th><th>Target</th><th>Specs</th></tr></thead><tbody>{(selected.items ?? []).map((item) => <tr key={item.id} className="border-b"><td className="py-2 font-medium">{item.productName}</td><td>{item.quantity} {item.unit}</td><td>{item.targetPricePerUnit ? money(item.targetPricePerUnit) : '—'}</td><td>{item.specifications || item.description || '—'}</td></tr>)}</tbody></table></div><div className="mt-5"><h4 className="font-semibold">Submitted quotes ({quotes.length})</h4>{!quotes.length ? <p className="mt-2 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No vendor quotes have been submitted for this request.</p> : <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="border-b text-slate-500"><tr><th className="py-2">Supplier</th><th>Total</th><th>Tax</th><th>Delivery</th><th>Valid to</th><th>Status</th><th /></tr></thead><tbody>{quotes.map((quote) => <tr key={quote.id} className="border-b"><td className="py-3"><span className="font-semibold">{quote.supplierName}</span><span className="ml-2 text-slate-500">★ {quote.supplierRating?.toFixed(1) ?? '—'}</span></td><td className="font-semibold">{money(quote.grandTotal)}</td><td>{money(quote.gstAmount)}</td><td>{date(quote.deliveryDate)}</td><td>{date(quote.validUntil)}</td><td>{quote.status}</td><td>{['QUOTES_RECEIVED','COMPARING'].includes(selected.status) && ['SUBMITTED','SHORTLISTED'].includes(quote.status) && <button onClick={() => void award(quote)} disabled={saving} className="inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold disabled:opacity-50"><Trophy size={13} />Award</button>}</td></tr>)}</tbody></table></div>}</div></> : <p className="py-12 text-center text-sm text-slate-500">Select a request to compare submitted quotes.</p>}</section>
    </div>

    <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Purchase orders created from awarded quotes ({purchaseOrders.length})</h3>{purchaseOrders.length ? <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="border-b text-slate-500"><tr><th className="py-2">PO</th><th>RFQ</th><th>Supplier</th><th>Total</th><th>Delivery by</th><th>Status</th></tr></thead><tbody>{purchaseOrders.map((po) => <tr key={po.id} className="border-b"><td className="py-2 font-semibold">{po.poNumber}</td><td>{po.rfqNumber}</td><td>{po.supplierName}</td><td>{money(po.grandTotal)}</td><td>{date(po.deliveryDeadline)}</td><td>{po.status}</td></tr>)}</tbody></table></div> : <p className="mt-2 text-sm text-slate-500">No purchase orders have been generated from an RFQ award.</p>}</section>
    <p className="text-xs text-slate-600">Suppliers see requests addressed to their verified profile after signing in to the supplier portal. Outbound email invitations are not enabled.</p>
    {inviteRfq && <div role="dialog" aria-modal="true" aria-labelledby="invite-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl"><div className="flex items-start justify-between gap-3"><div><h3 id="invite-title" className="text-lg font-bold">Invite verified suppliers</h3><p className="mt-1 text-sm text-slate-600">{inviteRfq.rfqNumber} · {inviteRfq.title}</p><p className="text-xs text-slate-500">Select up to 24 suppliers. They can access the request in their Mana supplier portal.</p></div><button onClick={() => setInviteRfq(null)} className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="Close supplier selection">×</button></div><div className="mt-4 max-h-80 space-y-2 overflow-y-auto">{suppliers.map(supplier => <label key={supplier.id} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3"><input type="checkbox" checked={selectedSupplierIds.includes(supplier.id)} disabled={!selectedSupplierIds.includes(supplier.id) && selectedSupplierIds.length >= 24} onChange={event => setSelectedSupplierIds(ids => event.target.checked ? [...ids, supplier.id] : ids.filter(id => id !== supplier.id))} className="mt-1" /><span><span className="block text-sm font-semibold">{supplier.businessName}</span><span className="text-xs text-slate-500">{supplier.categories || 'General supplier'}{supplier.city ? ` · ${supplier.city}` : ''}</span></span></label>)}{!suppliers.length && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No verified suppliers are available.</p>}</div><div className="mt-5 flex justify-end gap-2"><button onClick={() => setInviteRfq(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button onClick={() => void publish(inviteRfq, selectedSupplierIds)} disabled={saving || selectedSupplierIds.length === 0} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Opening…' : `Open for ${selectedSupplierIds.length} supplier(s)`}</button></div></div></div>}
  </div>;
}
