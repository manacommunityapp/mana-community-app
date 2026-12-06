import { useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { mediaService } from "../../../services/files/mediaService";
import { officeService } from "../../../services/finance/officeService";

const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";

/** A resident reports a payment made outside the app; the office checks it before it counts. */
export function OfflinePaymentForm({ invoiceId, dueAmount, onSubmitted }: { invoiceId: number; dueAmount: number; onSubmitted?: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("CHEQUE");
  const [amount, setAmount] = useState(String(dueAmount));
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const needsReference = mode !== "CASH" && mode !== "OTHER";

  const submit = async () => {
    setBusy(true);
    setMessage("");
    try {
      let proofUrl: string | undefined;
      if (proof) {
        const communityId = Number(user?.communityId);
        if (!Number.isFinite(communityId) || communityId <= 0) throw new Error("Your account must be linked to a community to upload proof.");
        const uploaded = await mediaService.upload(proof, {
          module: "FINANCE", moduleId: String(invoiceId), communityId, subContext: "offline-payment-proof", altText: "Offline payment proof",
        });
        proofUrl = uploaded.url;
      }
      await officeService.submitClaim({
        invoiceId, mode, amount: Number(amount), referenceNo: reference.trim() || undefined, paidOn, proofUrl, note: note.trim() || undefined,
      });
      setMessage("Sent. The office will check it and update your bill.");
      setOpen(false);
      onSubmitted?.();
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={() => setOpen((v) => !v)} className="px-4 py-2 border border-slate-300 text-xs font-bold rounded-xl hover:bg-slate-50">
        I paid another way
      </button>
      {message && <p role="status" className="text-xs text-slate-700">{message}</p>}
      {open && (
        <div className="rounded-xl border border-slate-200 p-3 space-y-2 text-slate-800">
          <div className="flex flex-wrap gap-2">
            <select aria-label="How you paid" className={field} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="CHEQUE">Cheque</option>
              <option value="CASH">Cash at the office</option>
              <option value="EFT">Bank transfer</option>
              <option value="UPI">UPI outside Mana</option>
              <option value="OTHER">Other</option>
            </select>
            <input aria-label="Amount paid" type="number" min={0} className={`${field} w-32`} value={amount} onChange={(e) => setAmount(e.target.value)} />
            <input aria-label="Date paid" type="date" max={new Date().toISOString().slice(0, 10)} className={field} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            {needsReference && (
              <input aria-label="Cheque number or reference" className={field} placeholder="Cheque no. or reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            )}
          </div>
          <input aria-label="Note" className={`${field} w-full`} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <label className="block text-xs text-slate-600">
            Proof, such as a photo of the receipt or transfer (optional)
            <input type="file" accept="image/*,.pdf" className="block mt-1" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
          </label>
          <button type="button" disabled={busy || !Number(amount) || (needsReference && !reference.trim())} onClick={submit}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl disabled:opacity-50">
            Send for checking
          </button>
        </div>
      )}
    </div>
  );
}
