import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Send } from 'lucide-react';
import { procurementSourcingService, type ProcurementRfq } from '../../../services/procurement/procurementSourcingService';

type QuoteLine = { price: string; gst: string; leadTime: string };

export default function SupplierRfqPortal() {
  const [rfqs, setRfqs] = useState<ProcurementRfq[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [lines, setLines] = useState<Record<number, QuoteLine>>({});
  const [deliveryDate, setDeliveryDate] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const rows = await procurementSourcingService.listInvitedSupplierRfqs();
      setRfqs(rows);
      setSelectedId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id ?? null);
    } catch { setRfqs([]); setError('Invited requests could not be loaded. Confirm this account is linked to a verified supplier profile.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  const selected = rfqs.find(rfq => rfq.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return;
    const nextLines: Record<number, QuoteLine> = {};
    selected.items.forEach(item => { nextLines[item.id] = lines[item.id] ?? { price: '', gst: '18', leadTime: '3' }; });
    setLines(current => ({ ...current, ...nextLines }));
    setDeliveryDate(current => current || selected.deliveryDeadline);
  }, [selected?.id]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    const quoteItems = selected.items.map(item => ({
      rfqItemId: item.id,
      productName: item.productName,
      unit: item.unit,
      quantity: item.quantity,
      pricePerUnit: Number(lines[item.id]?.price),
      gstPercent: Number(lines[item.id]?.gst),
      leadTimeDays: Number(lines[item.id]?.leadTime),
    }));
    if (quoteItems.some(item => !Number.isFinite(item.pricePerUnit) || item.pricePerUnit < 0 || !Number.isFinite(item.gstPercent) || item.gstPercent < 0 || !Number.isInteger(item.leadTimeDays) || item.leadTimeDays < 0)) {
      setError('Enter a valid unit price, tax rate, and lead time for every line item.'); return;
    }
    if (!validUntil || !deliveryDate) { setError('Provide quote validity and delivery dates.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      await procurementSourcingService.submitSupplierQuote(selected.id, { items: quoteItems, deliveryCharge: Number(deliveryCharge) || 0, deliveryDate, validUntil, paymentTerms, notes });
      setNotice(`Your quotation for ${selected.rfqNumber} was submitted.`);
      await load();
    } catch { setError('The quotation could not be submitted. It may already have been submitted or the request may have closed.'); }
    finally { setSaving(false); }
  };

  return <main className="mx-auto max-w-6xl space-y-5 p-5 md:p-8">
    <header className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Supplier quotation portal</h1><p className="mt-1 text-sm text-slate-600">Review requests assigned to your verified supplier profile and submit itemized quotes.</p></div><button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh</button></header>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
    <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Invited requests ({rfqs.length})</h2>{loading && <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Loader2 size={15} className="animate-spin" />Loading…</p>}{!loading && !rfqs.length && <p className="mt-3 text-sm text-slate-500">No open requests are assigned to your supplier profile.</p>}<div className="mt-3 space-y-2">{rfqs.map(rfq => <button key={rfq.id} onClick={() => setSelectedId(rfq.id)} className={`w-full rounded-lg border p-3 text-left ${rfq.id === selectedId ? 'border-indigo-400 bg-indigo-50' : 'hover:bg-slate-50'}`}><span className="block text-xs font-semibold text-indigo-700">{rfq.rfqNumber}</span><span className="mt-1 block text-sm font-semibold">{rfq.title}</span><span className="mt-1 block text-xs text-slate-500">Quotes due {rfq.quotationDeadline}</span></button>)}</div></section>
      <section className="rounded-xl border bg-white p-5">{!selected ? <p className="py-12 text-center text-sm text-slate-500">Select an invited request to prepare a quotation.</p> : <form onSubmit={submit} className="space-y-5"><div><h2 className="text-lg font-bold">{selected.title}</h2><p className="mt-1 text-sm text-slate-600">{selected.description || 'Review the requested quantities and specifications below.'}</p><p className="mt-1 text-xs text-slate-500">Deliver to {selected.deliveryLocation} by {selected.deliveryDeadline} · quote deadline {selected.quotationDeadline}</p></div><div className="space-y-3">{selected.items.map(item => <div key={item.id} className="rounded-lg border p-4"><div className="font-semibold">{item.productName} · {item.quantity} {item.unit}</div><p className="mt-1 text-xs text-slate-500">{item.specifications || item.description || 'No additional specifications'}</p><div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-xs text-slate-600">Unit price<input required min="0" step="0.01" type="number" value={lines[item.id]?.price ?? ''} onChange={e => setLines(current => ({ ...current, [item.id]: { ...current[item.id], price: e.target.value } }))} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label><label className="text-xs text-slate-600">Tax %<input required min="0" step="0.01" type="number" value={lines[item.id]?.gst ?? '18'} onChange={e => setLines(current => ({ ...current, [item.id]: { ...current[item.id], gst: e.target.value } }))} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label><label className="text-xs text-slate-600">Lead time (days)<input required min="0" step="1" type="number" value={lines[item.id]?.leadTime ?? '3'} onChange={e => setLines(current => ({ ...current, [item.id]: { ...current[item.id], leadTime: e.target.value } }))} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label></div></div>)}</div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-slate-600">Delivery charge<input min="0" step="0.01" type="number" value={deliveryCharge} onChange={e => setDeliveryCharge(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label><label className="text-xs text-slate-600">Quote valid until<input required type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label><label className="text-xs text-slate-600">Delivery date<input required type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label><label className="text-xs text-slate-600">Payment terms<input value={paymentTerms} onChange={e => setPaymentTerms(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2 text-sm" /></label></div><textarea aria-label="Quote notes" placeholder="Notes, exclusions, or additional terms" value={notes} onChange={e => setNotes(e.target.value)} className="min-h-20 w-full rounded-md border px-3 py-2 text-sm" /><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}Submit quotation</button></form>}</section>
    </div>
  </main>;
}
