import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Package, Star, ThumbsUp } from "lucide-react";
import { groupBuyingService } from "../../../services/group-buying/groupBuyingService";
import { useDemandBoard } from "./useDemandBoard";
import { groupBuyingError } from "./useGroupOrder";

export function DemandDetail() {
  const { demandId } = useParams<{ demandId: string }>();
  const navigate = useNavigate();
  const { items, loading, error: loadError, reload } = useDemandBoard();
  const demand = items.find((item) => item.id === demandId);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept = async (offerId: string) => {
    if (!demand || acceptingId || demand.status !== "OPEN") return;
    setAcceptingId(offerId);
    setError(null);
    try {
      const deal = await groupBuyingService.acceptVendorOffer(demand.id, offerId);
      navigate(`/group-buying/deal/${encodeURIComponent(deal.id)}`);
    } catch (failure: unknown) {
      setError(groupBuyingError(failure, "Could not accept this offer. Please try again."));
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 16px", color: "var(--text)" }}>
      <button onClick={() => navigate("/group-buying/demand-board")} style={{ display: "flex", gap: 6, background: "none", border: "none", color: "var(--text)", cursor: "pointer", marginBottom: 20 }}><ArrowLeft size={16} /> Back to demand board</button>
      {loading ? <p role="status">Loading request…</p> : loadError ? (
        <div role="alert">{loadError} <button onClick={reload}>Try again</button></div>
      ) : !demand ? (
        <div style={{ textAlign: "center", padding: 40 }}><Package size={32} /><p>Request not found in this community.</p></div>
      ) : (
        <>
          <section style={{ padding: 24, borderRadius: 14, background: "var(--card)", border: "1px solid rgba(148,163,184,0.1)", marginBottom: 20 }}>
            <span style={{ color: "var(--muted)", fontSize: 12 }}>{demand.category} · {demand.status}</span>
            <h1 style={{ fontSize: 22 }}>{demand.title}</h1>
            <p>{demand.description}</p>
            <p style={{ display: "flex", alignItems: "center", gap: 5 }}><ThumbsUp size={14} /> {demand.upvotes} interested</p>
          </section>
          <h2 style={{ fontSize: 16 }}>Vendor offers ({demand.vendorOffers?.length || 0})</h2>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>Only the resident who created this request can accept an offer. Accepting creates a group deal at the offered price.</p>
          {error && <p role="alert" style={{ color: "#ef4444" }}>{error}</p>}
          {demand.vendorOffers?.length ? demand.vendorOffers.map((offer) => (
            <article key={offer.id} style={{ padding: 18, borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", background: "var(--card)", marginBottom: 12 }}>
              <h3>{offer.vendorName}</h3>
              <p style={{ fontSize: 20, fontWeight: 800, color: "#10b981" }}>₹{offer.price}</p>
              <p>Minimum quantity: {offer.moq}</p>
              {offer.rating !== undefined && <p><Star size={12} /> {offer.rating}</p>}
              {offer.deliveryDate && <p>Delivery date: {offer.deliveryDate}</p>}
              {offer.terms && <p>{offer.terms}</p>}
              <button aria-label={`Accept offer ${offer.id} from ${offer.vendorName}`} disabled={!!acceptingId || demand.status !== "OPEN"} onClick={() => void accept(offer.id)} style={{ padding: "10px 16px", border: "none", borderRadius: 8, background: "#059669", color: "#fff", cursor: acceptingId ? "wait" : "pointer", opacity: demand.status === "OPEN" ? 1 : 0.5 }}>
                {acceptingId === offer.id ? "Accepting…" : "Accept offer"}
              </button>
            </article>
          )) : <p>No vendor offers yet.</p>}
          {demand.status !== "OPEN" && <p>This request is closed to further votes and offer acceptance.</p>}
        </>
      )}
    </div>
  );
}
