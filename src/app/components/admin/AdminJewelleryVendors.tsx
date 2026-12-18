import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Gem, Loader2, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import {
  jewelleryService,
  type JewelleryVendor,
} from "../../../services/jewellery/jewelleryService";
import { showError, showSuccess } from "../../../utils/ToastUtils";

export function AdminJewelleryVendors() {
  const [vendors, setVendors] = useState<JewelleryVendor[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "VERIFIED" | "REJECTED">("ALL");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    try {
      const list = await jewelleryService.getAllVendors(statusFilter);
      setVendors(list);
    } catch (err: any) {
      showError(err?.message || "Failed to load jewellery vendors.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadVendors();
  }, [loadVendors]);

  const handleVerify = async (vendor: JewelleryVendor, verified: boolean) => {
    setUpdatingId(vendor.id);
    try {
      const updated = await jewelleryService.verifyVendor(vendor.id, verified);
      setVendors((prev) => prev.map((v) => (v.id === vendor.id ? updated : v)));
      showSuccess(
        verified
          ? `${vendor.shopName} verified and activated!`
          : `${vendor.shopName} marked as rejected.`
      );
    } catch (err: any) {
      showError(err?.message || "Failed to update vendor verification status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-card border border-border/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
            <Gem className="h-4 w-4 text-amber-500" />
            Jewellery Vendor BIS & KYC Verification
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Verify BIS hallmark licenses and activate partner jewellers before their SKUs go live.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(["ALL", "PENDING", "VERIFIED", "REJECTED"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                statusFilter === status
                  ? "bg-primary text-white"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {status}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadVendors()}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading jeweller applications…
        </div>
      ) : vendors.length === 0 ? (
        <div className="bg-card border border-border/80 rounded-xl p-10 text-center text-xs text-muted-foreground">
          No jewellery vendors found for filter "{statusFilter}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {vendors.map((v) => (
            <div
              key={v.id}
              className="bg-card border border-border/80 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-foreground">{v.shopName}</h4>
                    <p className="text-xs text-muted-foreground">
                      Owner: {v.ownerName} {v.phoneNumber ? `· ${v.phoneNumber}` : ""}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                      v.isVerified
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                        : v.verificationStatus === "REJECTED"
                        ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                        : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                    }`}
                  >
                    {v.verificationStatus || (v.isVerified ? "VERIFIED" : "PENDING")}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">{v.address}</p>

                <div className="flex flex-wrap gap-2 text-[11px] pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-foreground font-medium">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    BIS: {v.bisHallmarkLicense || "Not provided"}
                  </span>
                  {v.gstNumber && (
                    <span className="px-2 py-0.5 rounded bg-muted text-foreground font-medium">
                      GST: {v.gstNumber}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-end gap-2">
                {!v.isVerified && (
                  <button
                    type="button"
                    disabled={updatingId === v.id}
                    onClick={() => void handleVerify(v, true)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verify & Activate
                  </button>
                )}
                {v.verificationStatus !== "REJECTED" && (
                  <button
                    type="button"
                    disabled={updatingId === v.id}
                    onClick={() => void handleVerify(v, false)}
                    className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-600 text-xs font-semibold hover:bg-rose-50 disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
