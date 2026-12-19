import React, { useEffect, useState } from "react";
import { useParams } from "react-router";
import { CheckCircle2, Receipt, X } from "lucide-react";
import { kittyPartyService } from "../../../services/kittyPartyService";
import type { KittyPartyExpenseShare } from "../../../types/kittyPartyTypes";
import { SocialHubSubHeader } from "../social/SocialHubSubHeader";

interface EmbeddedViewProps {
  circleId?: number;
  embedded?: boolean;
}

export const KittyPartyExpenseSplitView: React.FC<EmbeddedViewProps> = ({ circleId: circleIdProp, embedded = false }) => {
  const { id } = useParams<{ id: string }>();
  const circleId = circleIdProp ?? Number(id);

  const [shares, setShares] = useState<KittyPartyExpenseShare[]>([]);
  const [loading, setLoading] = useState(true);
  const [settleModalShare, setSettleModalShare] = useState<KittyPartyExpenseShare | null>(null);
  const [settleUtr, setSettleUtr] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    loadShares();
  }, [circleId]);

  const loadShares = async () => {
    try {
      setLoading(true);
      const res = await kittyPartyService.getMyPendingShares();
      setShares(res || []);
    } catch (e) {
      console.error("Failed to load expense shares", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleModalShare || !settleUtr.trim()) return;

    try {
      setIsSubmitting(true);
      await kittyPartyService.settleShare(settleModalShare.id, settleUtr.trim());
      setFeedback("Expense share settled successfully!");
      setSettleModalShare(null);
      setSettleUtr("");
      loadShares();
    } catch (err: any) {
      setFeedback(err?.message || "Failed to settle share");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={embedded ? "space-y-3.5 text-left font-sans" : "mx-auto max-w-5xl space-y-3.5 text-left font-sans"}>
      {!embedded && (
        <SocialHubSubHeader
          section="Expenses & Split"
          subtitle="Track shared gathering expenses and record UPI settlements."
          backToCircleId={circleId}
        />
      )}

      <div className="bg-card rounded-2xl px-5 py-3.5 border border-border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-primary flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4" />
          </div>
          <div>
            <h1 className="m-0 text-lg sm:text-xl font-extrabold text-foreground">Party Expenses &amp; Bill Split</h1>
            <p className="m-0 text-xs text-muted-foreground">
              Split catering, decoration, venue and cake bills equally or with custom amounts among gathering attendees.
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-xl font-medium">
          {feedback}
        </div>
      )}

      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm space-y-4">
        <h3 className="m-0 font-bold text-foreground text-base">My Pending Expense Shares</h3>

        {loading ? (
          <div className="py-8 text-center text-muted-foreground text-xs">Loading shares...</div>
        ) : shares.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <div className="mx-auto mb-2 w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="m-0 font-semibold text-foreground">All caught up!</p>
            <p className="m-0 text-xs text-muted-foreground mt-0.5">You have no pending party expense settlements.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {shares.map((s) => (
              <div key={s.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h4 className="m-0 text-sm font-bold text-foreground">{s.expenseDescription || "Party Expense"}</h4>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    Total Expense: <span className="font-mono">₹{s.totalExpenseAmount}</span> • Your Share:{" "}
                    <span className="font-mono font-bold text-foreground">₹{s.shareAmount}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                    {s.settlementStatus}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSettleModalShare(s)}
                    className="px-4 py-1.5 bg-primary text-primary-foreground font-bold rounded-xl text-xs shadow-sm hover:opacity-90"
                  >
                    Mark Paid
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Settle Modal */}
      {settleModalShare && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl text-left font-sans">
            <div className="flex justify-between items-center">
              <h3 className="m-0 text-lg font-bold text-foreground">Settle Expense Share</h3>
              <button
                type="button"
                onClick={() => setSettleModalShare(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSettle} className="space-y-3">
              <div>
                <span className="text-xs text-muted-foreground">Amount Due:</span>
                <div className="font-mono text-2xl font-bold text-foreground">₹{settleModalShare.shareAmount}</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground uppercase mb-1">
                  UPI UTR / Payment Reference *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 431099238102"
                  value={settleUtr}
                  onChange={(e) => setSettleUtr(e.target.value)}
                  className="w-full px-3.5 py-2 bg-input-background border border-border rounded-xl text-sm text-foreground"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSettleModalShare(null)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-primary text-primary-foreground font-bold rounded-xl text-xs shadow-sm hover:opacity-90 disabled:opacity-50"
                >
                  {isSubmitting ? "Settling..." : "Confirm Settlement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default KittyPartyExpenseSplitView;
