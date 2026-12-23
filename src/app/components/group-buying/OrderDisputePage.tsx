import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { ArrowLeft, AlertTriangle, CheckCircle2 } from "lucide-react";
import { groupBuyingService, type DisputeResolution, type OrderDispute } from "../../../services/group-buying/groupBuyingService";
import { groupBuyingError, useGroupOrder } from "./useGroupOrder";

type IssueCategory = "QUALITY" | "QUANTITY" | "WRONG_ITEM" | "DELAYED" | "NOT_RECEIVED";
const CATEGORIES: { value: IssueCategory; label: string; desc: string }[] = [
  { value: "QUALITY", label: "Quality Issue", desc: "Product damaged or poor quality" },
  { value: "QUANTITY", label: "Quantity Mismatch", desc: "Received less than ordered" },
  { value: "WRONG_ITEM", label: "Wrong Item", desc: "Received a different product" },
  { value: "DELAYED", label: "Delayed Delivery", desc: "Significantly late delivery" },
  { value: "NOT_RECEIVED", label: "Not Received", desc: "Never received the order" },
];

export function OrderDisputePage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { order, loading, error: loadError, retry } = useGroupOrder(orderId);
  const [category, setCategory] = useState<IssueCategory | null>(null);
  const [description, setDescription] = useState("");
  const [requestedResolution, setRequestedResolution] = useState<DisputeResolution>("REFUND");
  const [submitted, setSubmitted] = useState<OrderDispute | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = Boolean(order?.orderNumber && order.dealId && category && description.trim() && !submitting);
  const handleSubmit = async () => {
    if (!canSubmit || !order?.orderNumber || !category) return;
    setSubmitting(true);
    setError(null);
    try {
      setSubmitted(await groupBuyingService.raiseDispute({
        orderId: order.orderNumber, dealId: order.dealId, reason: CATEGORIES.find((item) => item.value === category)!.label,
        description: description.trim(), requestedResolution,
      }));
    } catch (failure: unknown) {
      setError(groupBuyingError(failure, "Could not submit this dispute. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return (
    <div style={{ maxWidth: 500, margin: "0 auto", padding: "60px 16px", textAlign: "center" }}>
      <CheckCircle2 size={64} style={{ color: "#10b981", marginBottom: 16 }} />
      <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: "0 0 8px" }}>Dispute Raised</h2>
      <p style={{ fontSize: 13, color: "var(--muted)" }}>Reference: {submitted.id} · Status: {submitted.status}</p>
      <p style={{ fontSize: 13, color: "var(--muted)" }}>Track the response in your order history.</p>
      <button onClick={() => navigate("/group-buying/my-orders")}>Back to orders</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "24px 16px" }}>
      <button onClick={() => navigate(-1)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "var(--text)", fontSize: 13, fontWeight: 600, marginBottom: 20 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: "0 0 4px" }}>Report an Issue</h1>
      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 20 }}>Order: {orderId}</p>
      {loading && <p role="status">Loading order…</p>}
      {loadError && <div role="alert">{loadError} <button onClick={retry}>Try again</button></div>}
      {order && <p>{order.dealTitle}</p>}

      {/* Issue Category */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>What went wrong?</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CATEGORIES.map(c => (
            <button key={c.value} disabled={submitting} onClick={() => setCategory(c.value)} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderRadius: 12, cursor: "pointer", textAlign: "left",
              border: `1.5px solid ${category === c.value ? "#ef4444" : "rgba(148,163,184,0.15)"}`,
              background: category === c.value ? "rgba(239,68,68,0.04)" : "var(--card)",
            }}>
              <AlertTriangle size={18} style={{ color: category === c.value ? "#ef4444" : "var(--muted)", flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: category === c.value ? "#ef4444" : "var(--text)" }}>{c.label}</div>
                <div style={{ fontSize: 10, color: "var(--muted)" }}>{c.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Describe the issue</div>
        <textarea aria-label="Issue description" disabled={submitting} maxLength={2000} value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder="Please provide details about the problem..."
          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(148,163,184,0.15)", background: "var(--card)", color: "var(--text)", fontSize: 12, resize: "vertical", boxSizing: "border-box" }} />
      </div>

      <label style={{ display: "block", marginBottom: 20 }}>Requested resolution
        <select aria-label="Requested resolution" value={requestedResolution} disabled={submitting} onChange={(event) => setRequestedResolution(event.target.value as DisputeResolution)} style={{ display: "block", marginTop: 8, padding: 10 }}>
          <option value="REFUND">Refund</option>
          <option value="REPLACEMENT">Replacement</option>
          <option value="EXCHANGE">Exchange</option>
          <option value="REPAIR">Repair</option>
          <option value="OTHER">Other</option>
        </select>
      </label>
      {error && <p role="alert" style={{ color: "#ef4444" }}>{error}</p>}
      <button onClick={() => void handleSubmit()} disabled={!canSubmit} style={{
        width: "100%", padding: "14px 24px", borderRadius: 12,
        background: !canSubmit ? "rgba(148,163,184,0.2)" : "#ef4444",
        color: !canSubmit ? "var(--muted)" : "#fff",
        border: "none", cursor: !canSubmit ? "not-allowed" : "pointer",
        fontSize: 15, fontWeight: 800,
      }}>
        {submitting ? "Submitting…" : "Raise Dispute"}
      </button>
    </div>
  );
}
