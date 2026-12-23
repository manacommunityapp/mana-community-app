import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Package, ShoppingCart, Star } from "lucide-react";
import { groupBuyingService, type VendorProfile } from "../../../services/group-buying/groupBuyingService";

export function VendorProfilePage() {
  const { vendorId } = useParams<{ vendorId: string }>();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void groupBuyingService.fetchDeals().then(() => {
      if (active && vendorId) setVendor(groupBuyingService.getVendorProfile(vendorId) || null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [vendorId]);

  if (loading) return <div style={{ maxWidth: 600, margin: "0 auto", padding: "40px 16px", textAlign: "center", color: "var(--muted)" }}>Loading vendor deals…</div>;

  if (!vendor) return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "40px 16px", textAlign: "center" }}>
      <Package size={48} style={{ color: "var(--muted)" }} />
      <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginTop: 8 }}>No active group deals for this vendor</div>
      <button onClick={() => navigate("/group-buying")} style={{ marginTop: 12, padding: "8px 16px", borderRadius: 8, background: "var(--gold)", color: "#000", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Back</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "24px 16px" }}>
      <button onClick={() => navigate(-1)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: "var(--text)", fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div style={{ background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", padding: 24, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "rgba(16,185,129,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ShoppingCart size={24} style={{ color: "#10b981" }} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", margin: "0 0 2px" }}>{vendor.name}</h1>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{vendor.category}</div>
            {vendor.rating !== undefined && <div style={{ display: "flex", alignItems: "center", gap: 3, marginTop: 4, fontSize: 12, fontWeight: 700, color: "#f59e0b" }}><Star size={13} style={{ fill: "#f59e0b" }} /> {vendor.rating.toFixed(1)} deal rating</div>}
          </div>
        </div>
        <p style={{ fontSize: 12, color: "var(--muted)", margin: "16px 0 0" }}>Active community group deals from this vendor.</p>
      </div>

      <div style={{ background: "var(--card)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.1)", padding: 20 }}>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", margin: "0 0 14px" }}>Active group deals</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {vendor.products.map((deal) => (
            <button key={deal.dealId} onClick={() => navigate(`/group-buying/deal/${deal.dealId}`)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 14px", borderRadius: 10, background: "rgba(148,163,184,0.04)", border: "1px solid transparent", cursor: "pointer", textAlign: "left" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{deal.name}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#10b981", whiteSpace: "nowrap" }}>₹{deal.price}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
