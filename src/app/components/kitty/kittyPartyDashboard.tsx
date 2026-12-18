import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Compass, Dices, Plus, Sparkles, Users, Wallet } from "lucide-react";
import { kittyPartyService } from "../../../services/kittyPartyService";
import type { KittyPartyCircleSummary, KittyPartyExpenseShare, KittyPartyCycle } from "../../../types/kittyPartyTypes";
import { SocialHubSubHeader } from "../social/SocialHubSubHeader";

export const KittyPartyDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [circles, setCircles] = useState<KittyPartyCircleSummary[]>([]);
  const [pendingShares, setPendingShares] = useState<KittyPartyExpenseShare[]>([]);
  const [activeCycle, setActiveCycle] = useState<KittyPartyCycle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [circlesRes, sharesRes] = await Promise.allSettled([
        kittyPartyService.getMyCircles(),
        kittyPartyService.getMyPendingShares(),
      ]);

      let userCircles: KittyPartyCircleSummary[] = [];
      if (circlesRes.status === "fulfilled" && circlesRes.value?.content) {
        userCircles = circlesRes.value.content;
        setCircles(userCircles);
      }
      if (sharesRes.status === "fulfilled" && Array.isArray(sharesRes.value)) {
        setPendingShares(sharesRes.value);
      }

      // Fetch active cycle across user circles in parallel instead of sequential N+1 awaiting
      if (userCircles.length > 0) {
        const cycleResults = await Promise.allSettled(
          userCircles.slice(0, 6).map((c) => kittyPartyService.getCircleActiveCycle(c.id)),
        );
        const firstActive = cycleResults.find(
          (r): r is PromiseFulfilledResult<KittyPartyCycle> =>
            r.status === "fulfilled" && Boolean(r.value?.id),
        );
        if (firstActive) {
          setActiveCycle(firstActive.value);
        }
      }
    } catch (e) {
      console.error("Failed to load Kitty Party dashboard", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-3.5 text-left font-sans">
      <SocialHubSubHeader
        section="Kitty & Play"
        subtitle="Manage monthly kitty contributions, payout rotations, and live Tambola rooms."
      />

      {/* Compact Header Banner (aligned to Social Hub sleek hero height) */}
      <div
        className="rounded-2xl px-5 py-3.5 text-white shadow-md"
        style={{ backgroundImage: "var(--hero-gradient)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-2xl space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200">
                <Sparkles className="h-3 w-3" />
                Kitty Savings &amp; Play
              </span>
              <span className="hidden text-indigo-300/60 sm:inline">•</span>
              <h1 className="m-0 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Mana Kitty &amp; Circles
              </h1>
            </div>
            <p className="m-0 text-xs text-indigo-100/85">
              Connect with friends, organize monthly kitty gatherings, track contribution ledgers, and play live Housie together.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/kitty-party/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-indigo-900 shadow-xs hover:bg-indigo-50 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Circle
            </Link>
            <Link
              to="/kitty-party/discover"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition"
            >
              <Compass className="h-3.5 w-3.5" />
              Discover Circles
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-card rounded-2xl px-4 py-3.5 border border-border shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="font-mono text-xl font-extrabold text-foreground">{circles.length}</div>
            <div className="text-xs text-muted-foreground font-medium">My Active Circles</div>
          </div>
        </div>

        <div className="bg-card rounded-2xl px-4 py-3.5 border border-border shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="font-mono text-xl font-extrabold text-foreground">
              ₹{pendingShares.reduce((acc, curr) => acc + (curr.shareAmount || 0), 0).toFixed(0)}
            </div>
            <div className="text-xs text-muted-foreground font-medium">Pending Expense Settlements</div>
          </div>
        </div>

        <div className="bg-card rounded-2xl px-4 py-3.5 border border-border shadow-2xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Dices className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-extrabold text-foreground">Mana Play</div>
            <div className="text-xs text-muted-foreground font-medium">90-Ball Free Tambola Live</div>
          </div>
        </div>
      </div>

      {/* Active Kitty Savings & Rotation Dashboard Indicators Section */}
      {activeCycle && (
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Savings &amp; Rotation Ledger</span>
              <h2 className="m-0 text-lg font-bold text-foreground">{activeCycle.cycleName}</h2>
            </div>
            <Link
              to={`/kitty-party/${activeCycle.circleId}/ledger`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline bg-primary/10 px-3 py-1.5 rounded-lg border border-primary/20"
            >
              Open Full Ledger &amp; Receipts
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Indicator 7: Full Cycle Progress Bar */}
          <div className="bg-muted/40 p-4 rounded-xl border border-border">
            <div className="flex justify-between items-center text-xs font-semibold text-foreground mb-1.5">
              <span>Full Cycle Progress: {activeCycle.cycleProgressPercent || Math.round((activeCycle.currentPeriod / activeCycle.memberCount) * 100)}%</span>
              <span className="text-muted-foreground font-mono font-medium">Month #{activeCycle.currentPeriod} of {activeCycle.memberCount} ({Math.max(0, activeCycle.memberCount - activeCycle.currentPeriod)} remaining)</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-primary h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(5, activeCycle.cycleProgressPercent || (activeCycle.currentPeriod / activeCycle.memberCount) * 100))}%` }}
              />
            </div>
          </div>

          {/* 6 Key Indicators Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* 1. Total Expected Collection */}
            <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
              <div className="text-[10px] font-bold text-muted-foreground uppercase">1. Total Expected</div>
              <div className="font-mono text-base font-extrabold text-foreground mt-1">₹{activeCycle.totalExpectedPerPeriod?.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">Target: ₹{(activeCycle.totalExpectedFullCycle || (activeCycle.totalExpectedPerPeriod * activeCycle.memberCount))?.toLocaleString()}</div>
            </div>

            {/* 2. Total Collected */}
            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200/70">
              <div className="text-[10px] font-bold text-emerald-700 uppercase">2. Total Collected</div>
              <div className="font-mono text-base font-extrabold text-emerald-800 mt-1">₹{(activeCycle.totalCollectedCurrentPeriod || 0)?.toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground">Cumulative: ₹{(activeCycle.totalCollectedFullCycle || 0)?.toLocaleString()}</div>
            </div>

            {/* 3. Pending Contributions */}
            <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/70">
              <div className="text-[10px] font-bold text-amber-700 uppercase">3. Pending Contrib.</div>
              <div className="font-mono text-base font-extrabold text-amber-800 mt-1">
                ₹{(activeCycle.pendingContributionsAmount != null ? activeCycle.pendingContributionsAmount : Math.max(0, activeCycle.totalExpectedPerPeriod - (activeCycle.totalCollectedCurrentPeriod || 0)))?.toLocaleString()}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {activeCycle.pendingContributionsCount ?? (activeCycle.memberCount - (activeCycle.paidContributionsCount || 0))} pending
              </div>
            </div>

            {/* 4. Current Month Beneficiary */}
            <div className="p-3 bg-primary/5 rounded-xl border border-primary/20">
              <div className="text-[10px] font-bold text-primary uppercase">4. Current Beneficiary</div>
              <div className="text-sm font-extrabold text-foreground mt-1 truncate" title={activeCycle.currentBeneficiaryName || "Unassigned"}>
                {activeCycle.currentBeneficiaryName || "Unassigned"}
              </div>
              <div className="text-[10px] text-primary">Month #{activeCycle.currentPeriod} Payout</div>
            </div>

            {/* 5. Previous Payouts */}
            <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-200/70">
              <div className="text-[10px] font-bold text-indigo-700 uppercase">5. Previous Payouts</div>
              <div className="font-mono text-base font-extrabold text-indigo-900 mt-1">
                {activeCycle.previousPayoutsCount ?? (activeCycle.currentPeriod > 1 ? activeCycle.currentPeriod - 1 : 0)} Disbursed
              </div>
              <div className="text-[10px] text-muted-foreground">
                ₹{(activeCycle.previousPayoutsTotalAmount || ((activeCycle.currentPeriod > 1 ? activeCycle.currentPeriod - 1 : 0) * activeCycle.totalExpectedPerPeriod))?.toLocaleString()} rotated
              </div>
            </div>

            {/* 6. Next Beneficiary */}
            <div className="p-3 bg-violet-50/60 rounded-xl border border-violet-200/70">
              <div className="text-[10px] font-bold text-violet-700 uppercase">6. Next Beneficiary</div>
              <div className="text-sm font-extrabold text-violet-900 mt-1 truncate" title={activeCycle.nextBeneficiaryName || "End of Cycle"}>
                {activeCycle.nextBeneficiaryName || (activeCycle.rotations?.find(r => r.periodNumber === activeCycle.currentPeriod + 1)?.beneficiaryName) || "Cycle End"}
              </div>
              <div className="text-[10px] text-violet-700">Month #{activeCycle.currentPeriod + 1}</div>
            </div>
          </div>
        </div>
      )}

      {/* My Circles Section */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="m-0 text-lg font-bold text-foreground">My Circles</h2>
          <Link to="/kitty-party/discover" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            View All Circles
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-muted-foreground text-sm">Loading your social circles...</div>
        ) : circles.length === 0 ? (
          <div className="text-center py-12 px-4">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-primary">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="m-0 text-base font-semibold text-foreground">No circles joined yet</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Start by creating your own private kitty group or join an existing neighborhood circle.
            </p>
            <div className="mt-4">
              <Link
                to="/kitty-party/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-xl text-sm shadow-sm hover:opacity-90"
              >
                <Plus className="w-4 h-4" />
                Create Your First Circle
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {circles.map((circle) => (
              <div
                key={circle.id}
                onClick={() => navigate(`/kitty-party/${circle.id}`)}
                className="cursor-pointer border border-border rounded-2xl p-5 hover:border-primary/50 hover:shadow-md transition bg-card flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                      {circle.categoryCode}
                    </span>
                    <span className="text-[11px] text-muted-foreground uppercase font-medium">
                      {circle.privacyType.replace("_", " ")}
                    </span>
                  </div>
                  <h3 className="m-0 text-base font-bold text-foreground line-clamp-1">{circle.circleName}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {circle.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    {circle.currentMembersCount} members
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    Open Circle
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default KittyPartyDashboard;
