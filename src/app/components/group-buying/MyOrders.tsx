import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft, Package, MapPin, QrCode, Star, AlertTriangle,
} from "lucide-react";
import { groupBuyingService, type GroupOrder, type OrderDispute } from "../../../services/group-buying/groupBuyingService";
import { useAuth } from "../../../contexts/AuthContext";
import { groupBuyingError } from "./useGroupOrder";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING_PAYMENT: { bg: "rgba(245,158,11,0.1)", text: "#f59e0b" },
  CONFIRMED: { bg: "rgba(59,130,246,0.1)", text: "#3b82f6" },
  PROCESSING: { bg: "rgba(245,158,11,0.1)", text: "#f59e0b" },
  PREPARING: { bg: "rgba(245,158,11,0.1)", text: "#f59e0b" },
  OUT_FOR_DELIVERY: { bg: "rgba(59,130,246,0.1)", text: "#3b82f6" },
  READY: { bg: "rgba(139,92,246,0.1)", text: "#8b5cf6" },
  READY_FOR_PICKUP: { bg: "rgba(139,92,246,0.1)", text: "#8b5cf6" },
  PICKED_UP: { bg: "rgba(16,185,129,0.1)", text: "#10b981" },
  DELIVERED: { bg: "rgba(16,185,129,0.1)", text: "#10b981" },
  CANCELLED: { bg: "rgba(239,68,68,0.1)", text: "#ef4444" },
  REFUNDED: { bg: "rgba(148,163,184,0.1)", text: "#64748b" },
  DISPUTED: { bg: "rgba(239,68,68,0.1)", text: "#ef4444" },
};

export function MyOrders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [revision, setRevision] = useState(0);
  const scope = `${user?.userId}:${user?.communityId}:${revision}`;
  const [result, setResult] = useState<{ scope: string; orders: GroupOrder[]; disputes: OrderDispute[]; orderError?: string; disputeError?: string }>();
  const [filter, setFilter] = useState<string>("All");

  useEffect(() => {
    let active = true;
    void Promise.allSettled([groupBuyingService.fetchMyOrders(), groupBuyingService.fetchMyDisputes()]).then(([orders, disputes]) => {
      if (!active) return;
      setResult({
        scope,
        orders: orders.status === "fulfilled" ? orders.value : [],
        disputes: disputes.status === "fulfilled" ? disputes.value : [],
        orderError: orders.status === "rejected" ? groupBuyingError(orders.reason, "Could not load your orders.") : undefined,
        disputeError: disputes.status === "rejected" ? groupBuyingError(disputes.reason, "Could not load your disputes.") : undefined,
      });
    });
    return () => { active = false; };
  }, [scope]);

  const loading = result?.scope !== scope;
  const orders = !loading && result ? result.orders : [];
  const disputes = !loading && result ? result.disputes : [];
  const orderError = !loading ? result?.orderError : undefined;
  const disputeError = !loading ? result?.disputeError : undefined;
  const filtered = filter === "All" ? orders : orders.filter(o => o.status === filter);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px" }}>
      <button onClick={() => navigate("/group-buying")} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "var(--text)", fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
        <ArrowLeft size={16} /> Back
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <div style={{ width: 42, height: 42, borderRadius: 12, background: "rgba(100,116,139,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Package size={22} style={{ color: "#64748b" }} />
        </div>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: 0 }}>My Orders</h1>
          <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>{loading ? "Loading orders…" : `${orders.length} total orders`}</p>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {["All", ...Object.keys(STATUS_COLORS)].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            fontSize: 10, fontWeight: 700, padding: "5px 12px", borderRadius: 8,
            border: `1px solid ${filter === f ? "var(--gold)" : "rgba(148,163,184,0.15)"}`,
            background: filter === f ? "rgba(212,160,23,0.1)" : "transparent",
            color: filter === f ? "var(--gold)" : "var(--muted)", cursor: "pointer",
          }}>{f === "All" ? "All" : f.charAt(0) + f.slice(1).toLowerCase().replaceAll("_", " ")}</button>
        ))}
      </div>

      {(orderError || disputeError) && <div role="alert" style={{ color: "#ef4444", marginBottom: 16 }}>
        {orderError && <p>Orders: {orderError}</p>}
        {disputeError && <p>Disputes: {disputeError}</p>}
        <button onClick={() => setRevision((current) => current + 1)}>Try again</button>
      </div>}
      {loading ? <p role="status">Loading order history…</p> : orderError ? null : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: 48, background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)" }}>
          <Package size={32} style={{ color: "var(--muted)", marginBottom: 8 }} />
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{filter === "All" ? "No orders yet" : "No orders match this status"}</div>
          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>{filter === "All" ? "Join a group deal to start saving!" : "Choose another status to see your orders."}</div>
          <button onClick={() => navigate("/group-buying/deals")} style={{ marginTop: 12, padding: "8px 20px", borderRadius: 8, background: "#059669", color: "#fff", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Browse Deals</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map(order => {
            const sc = STATUS_COLORS[order.status] || STATUS_COLORS.CONFIRMED;
            return (
              <div key={order.id} style={{ padding: 18, borderRadius: 14, background: "var(--card)", border: "1px solid rgba(148,163,184,0.1)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 10, fontFamily: "monospace", color: "var(--muted)" }}>{order.id}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 4, background: sc.bg, color: sc.text }}>{order.status}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 4, background: "rgba(148,163,184,0.06)", color: "var(--muted)" }}>{order.fulfillment}</span>
                  </div>
                  <span style={{ fontSize: 10, color: "var(--muted)" }}>{new Date(order.orderedAt).toLocaleDateString()}</span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>{order.dealTitle}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 11, color: "var(--muted)", marginBottom: 12 }}>
                  <span>Qty: {order.quantity}</span>
                  <span>₹{order.pricePerUnit}/unit</span>
                  {order.vendorName && <span>{order.vendorName}</span>}
                  {order.pickupPoint && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><MapPin size={10} />{order.pickupPoint}</span>}
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: "#10b981" }}>₹{order.totalAmount}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    {order.fulfillment === "PICKUP" && !["DELIVERED", "PICKED_UP", "CANCELLED", "REFUNDED"].includes(order.status) && (
                      <button onClick={() => navigate(`/group-buying/pickup-pass/${order.id}`)} style={{ display: "flex", alignItems: "center", gap: 3, padding: "6px 12px", borderRadius: 6, border: "1px solid rgba(139,92,246,0.2)", background: "rgba(139,92,246,0.05)", color: "#8b5cf6", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>
                        <QrCode size={12} /> Pickup Pass
                      </button>
                    )}
                    {["DELIVERED", "PICKED_UP"].includes(order.status) && !order.reviewed && (
                      <button onClick={() => navigate(`/group-buying/review/${order.id}`)} style={{ display: "flex", alignItems: "center", gap: 3, padding: "6px 12px", borderRadius: 6, border: "1px solid rgba(245,158,11,0.2)", background: "rgba(245,158,11,0.05)", color: "#f59e0b", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>
                        <Star size={12} /> Review
                      </button>
                    )}
                    <button onClick={() => navigate(`/group-buying/dispute/${order.id}`)} style={{ display: "flex", alignItems: "center", gap: 3, padding: "6px 12px", borderRadius: 6, border: "1px solid rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.05)", color: "#ef4444", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>
                      <AlertTriangle size={12} /> Issue
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!loading && !disputeError && <section style={{ marginTop: 28 }} aria-label="My disputes">
        <h2 style={{ fontSize: 18, color: "var(--text)" }}>My disputes</h2>
        {disputes.length === 0 ? <p style={{ color: "var(--muted)" }}>No disputes submitted.</p> : disputes.map((dispute) => (
          <article key={dispute.id} style={{ padding: 16, marginBottom: 10, borderRadius: 12, background: "var(--card)", border: "1px solid rgba(148,163,184,0.1)" }}>
            <p style={{ margin: "0 0 6px", fontWeight: 700 }}>{dispute.id} · {dispute.status}</p>
            <p>Order: {dispute.orderId} · {dispute.reason}</p>
            <p>{dispute.description}</p>
            {dispute.requestedResolution && <p>Requested resolution: {dispute.requestedResolution}</p>}
            {dispute.vendorResponse && <p>Vendor response: {dispute.vendorResponse}</p>}
          </article>
        ))}
      </section>}
    </div>
  );
}
