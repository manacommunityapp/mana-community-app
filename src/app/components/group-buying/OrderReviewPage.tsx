import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { ArrowLeft, Star, CheckCircle2 } from "lucide-react";
import { groupBuyingService } from "../../../services/group-buying/groupBuyingService";
import { groupBuyingError, useGroupOrder } from "./useGroupOrder";

function StarRating({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled: boolean }) {
  return (
    <div style={{ display: "flex", gap: 4 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} disabled={disabled} aria-label={`${label}: ${n} star${n === 1 ? "" : "s"}`} aria-pressed={value === n} onClick={() => onChange(n)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}>
          <Star size={24} style={{ color: n <= value ? "#f59e0b" : "rgba(148,163,184,0.3)", fill: n <= value ? "#f59e0b" : "none" }} />
        </button>
      ))}
    </div>
  );
}

export function OrderReviewPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { order, review, loading, error: loadError, retry } = useGroupOrder(orderId, true);
  const [dealRating, setDealRating] = useState(0);
  const [deliveryRating, setDeliveryRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligible = order && (order.status === "DELIVERED" || order.status === "PICKED_UP");
  const canSubmit = Boolean(eligible && !review && order?.orderNumber && order.dealId && dealRating > 0 && deliveryRating > 0 && !submitting);
  const handleSubmit = async () => {
    if (!canSubmit || !order?.orderNumber) return;
    setSubmitting(true);
    setError(null);
    try {
      await groupBuyingService.submitReview({
        orderId: order.orderNumber, dealId: order.dealId, productRating: dealRating, deliveryRating, comment: comment.trim(),
      });
      setSubmitted(true);
    } catch (failure: unknown) {
      setError(groupBuyingError(failure, "Could not submit your review. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted || review) return (
    <div style={{ maxWidth: 500, margin: "0 auto", padding: "60px 16px", textAlign: "center" }}>
      <CheckCircle2 size={64} style={{ color: "#10b981", marginBottom: 16 }} />
      <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: "0 0 8px" }}>{review ? "Review already submitted" : "Review Submitted!"}</h2>
      <p style={{ fontSize: 13, color: "var(--muted)" }}>Thank you for your feedback.</p>
      {review && <div><p>Product: {review.productRating}/5 · Delivery: {review.deliveryRating}/5</p><p>{review.comment}</p></div>}
      <button onClick={() => navigate("/group-buying/my-orders")}>Back to orders</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "24px 16px" }}>
      <button onClick={() => navigate(-1)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "var(--text)", fontSize: 13, fontWeight: 600, marginBottom: 20 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: "0 0 4px" }}>Leave a Review</h1>
      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 24 }}>Order: {orderId}</p>
      {loading && <p role="status">Loading order…</p>}
      {loadError && <div role="alert">{loadError} <button onClick={retry}>Try again</button></div>}
      {order && <p>{order.dealTitle}</p>}
      {order && !eligible && <p role="alert">Only delivered or collected orders can be reviewed.</p>}

      {/* Deal Rating */}
      <div style={{ background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", padding: 20, marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Rate the Deal</div>
        <StarRating label="Product rating" value={dealRating} onChange={setDealRating} disabled={!eligible || submitting} />
      </div>

      {/* Vendor Rating */}
      <div style={{ background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", padding: 20, marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Rate the Delivery</div>
        <StarRating label="Delivery rating" value={deliveryRating} onChange={setDeliveryRating} disabled={!eligible || submitting} />
      </div>

      {/* Comment */}
      <div style={{ background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", padding: 20, marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>Write a Review</div>
        <textarea aria-label="Review comment" disabled={submitting} value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="Share your experience..."
          style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(148,163,184,0.15)", background: "transparent", color: "var(--text)", fontSize: 12, resize: "vertical", boxSizing: "border-box" }} />
      </div>

      {error && <p role="alert" style={{ color: "#ef4444" }}>{error}</p>}
      <button onClick={() => void handleSubmit()} disabled={!canSubmit} style={{ width: "100%", padding: "14px 24px", borderRadius: 12, background: !canSubmit ? "rgba(148,163,184,0.2)" : "#f59e0b", color: !canSubmit ? "var(--muted)" : "#000", border: "none", cursor: !canSubmit ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 800 }}>
        {submitting ? "Submitting…" : "Submit Review"}
      </button>
    </div>
  );
}
