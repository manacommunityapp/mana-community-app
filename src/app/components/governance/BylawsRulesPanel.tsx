import { useState, useEffect, useCallback } from "react";
import {
  Scale, ShieldCheck, Save, CheckCircle2, XCircle, Plus, RefreshCw, Clock
} from "lucide-react";
import { toast } from "react-toastify";
import {
  governanceService,
  type CommunityBylawConfig,
  type CommitteeApprovalItem,
} from "../../../services/governance/governanceService";
import { useTenantContext } from "../../../contexts/TenantContext";

export function BylawsRulesPanel() {
  const { communityId } = useTenantContext();
  const [bylaws, setBylaws] = useState<CommunityBylawConfig | null>(null);
  const [approvals, setApprovals] = useState<CommitteeApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("EXPENSE");
  const [newAmount, setNewAmount] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creatingApproval, setCreatingApproval] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, appList] = await Promise.all([
        governanceService.getBylaws(communityId ?? undefined),
        governanceService.getApprovals(),
      ]);
      setBylaws(cfg);
      setApprovals(appList);
    } catch {
      toast.error("Unable to load bylaws configuration.");
    } finally {
      setLoading(false);
    }
  }, [communityId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveBylaws = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bylaws) return;
    setSaving(true);
    try {
      const updated = await governanceService.updateBylaws(bylaws, communityId ?? undefined);
      setBylaws(updated);
      toast.success(`Community bylaws saved (v${updated.version ?? 1}) and audit logged.`);
    } catch {
      toast.error("Failed to save community bylaws.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreatingApproval(true);
    try {
      await governanceService.createApproval({
        requestType: newType,
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
        amount: newAmount ? Number(newAmount) : undefined,
      });
      setNewTitle("");
      setNewAmount("");
      setNewDesc("");
      toast.success("Committee approval request submitted.");
      loadAll();
    } catch {
      toast.error("Failed to submit committee approval.");
    } finally {
      setCreatingApproval(false);
    }
  };

  const handleSignoff = async (id: number, decision: "APPROVE" | "REJECT") => {
    try {
      await governanceService.signoffApproval(id, decision);
      toast.success(`Recorded ${decision} sign-off.`);
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || "Sign-off failed (duplicate or already decided).");
    }
  };

  if (loading && !bylaws) {
    return (
      <div className="p-12 text-center">
        <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-indigo-600" /> Community Bylaws, Rules & MC Sign-Offs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure statutory quorum, proxy caps, voting weights, defaulter rules, and manage multi-member MC approvals.
          </p>
        </div>
        {bylaws?.version && (
          <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-black rounded-xl border border-indigo-200 dark:border-indigo-800 self-start">
            Bylaw Rulebook v{bylaws.version}
          </span>
        )}
      </div>

      {bylaws && (
        <form onSubmit={handleSaveBylaws} className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-5 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Default AGM Quorum (%)</span>
              <input
                type="number"
                step="0.5"
                value={bylaws.defaultQuorumPct}
                onChange={(e) => setBylaws({ ...bylaws, defaultQuorumPct: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>AGM Notice Days Prior</span>
              <input
                type="number"
                value={bylaws.agmNoticeDaysPrior}
                onChange={(e) => setBylaws({ ...bylaws, agmNoticeDaysPrior: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Defaulter Cutoff (Days Overdue)</span>
              <input
                type="number"
                value={bylaws.defaulterCutoffDays}
                onChange={(e) => setBylaws({ ...bylaws, defaulterCutoffDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Pause Amenity Booking After (Days Overdue, 0 = Never)</span>
              <input
                type="number"
                min={0}
                value={bylaws.amenityBlockOverdueDays ?? 0}
                onChange={(e) => setBylaws({ ...bylaws, amenityBlockOverdueDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Pause Non-urgent Helpdesk After (Days Overdue, 0 = Never)</span>
              <input
                type="number"
                min={0}
                value={bylaws.helpdeskBlockOverdueDays ?? 0}
                onChange={(e) => setBylaws({ ...bylaws, helpdeskBlockOverdueDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Max Proxies Per Holder</span>
              <input
                type="number"
                value={bylaws.maxProxiesPerHolder}
                onChange={(e) => setBylaws({ ...bylaws, maxProxiesPerHolder: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Default Voting Weight Mode</span>
              <select
                value={bylaws.defaultVotingMode}
                onChange={(e) => setBylaws({ ...bylaws, defaultVotingMode: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              >
                <option value="ONE_FLAT_ONE_VOTE">One Flat = One Vote</option>
                <option value="UDS_WEIGHTED">UDS Area Weighted</option>
                <option value="SHARE_UNIT_WEIGHTED">Share Units Weighted</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>MC Min Sign-Offs Required</span>
              <input
                type="number"
                min={1}
                value={bylaws.committeeMinApprovals}
                onChange={(e) => setBylaws({ ...bylaws, committeeMinApprovals: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Ordinary Majority (%)</span>
              <input
                type="number"
                step="0.5"
                value={bylaws.simpleMajorityPct}
                onChange={(e) => setBylaws({ ...bylaws, simpleMajorityPct: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Special Resolution (%)</span>
              <input
                type="number"
                step="0.01"
                value={bylaws.specialResolutionPct}
                onChange={(e) => setBylaws({ ...bylaws, specialResolutionPct: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>MC Spend Approval Threshold (INR)</span>
              <input
                type="number"
                value={bylaws.committeeApprovalRequiredAbove}
                onChange={(e) => setBylaws({ ...bylaws, committeeApprovalRequiredAbove: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={bylaws.ownersOnlyVoting}
                onChange={(e) => setBylaws({ ...bylaws, ownersOnlyVoting: e.target.checked })}
              />
              Restrict statutory voting & nominations to verified flat owners
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={bylaws.secretBallotRequiredForElections}
                onChange={(e) => setBylaws({ ...bylaws, secretBallotRequiredForElections: e.target.checked })}
              />
              Require Chaumian blind-signature secret ballot for MC elections
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Pet Rules</span>
              <textarea
                rows={2}
                value={bylaws.petRules ?? ""}
                onChange={(e) => setBylaws({ ...bylaws, petRules: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Renovation Rules</span>
              <textarea
                rows={2}
                value={bylaws.renovationRules ?? ""}
                onChange={(e) => setBylaws({ ...bylaws, renovationRules: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
            <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Parking Rules</span>
              <textarea
                rows={2}
                value={bylaws.parkingRules ?? ""}
                onChange={(e) => setBylaws({ ...bylaws, parkingRules: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving Bylaws..." : "Save Bylaws & Audit Version"}
            </button>
          </div>
        </form>
      )}

      {/* ── Committee Multi-Member Approvals ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleCreateApproval} className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3 shadow-xs">
          <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-indigo-600" /> Request MC Approval
          </h3>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
          >
            <option value="EXPENSE">Capital Expense</option>
            <option value="VENDOR_CONTRACT">Vendor Contract</option>
            <option value="BYLAW_CHANGE">Bylaw Amendment</option>
            <option value="POLICY">Policy Update</option>
          </select>
          <input
            type="text"
            placeholder="Approval title (e.g., Solar Inverter AMC)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
            required
          />
          <input
            type="number"
            placeholder="Amount in INR (optional)"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
          />
          <textarea
            rows={2}
            placeholder="Justification / notes..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#262644] text-xs"
          />
          <button
            type="submit"
            disabled={creatingApproval}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black cursor-pointer disabled:opacity-50"
          >
            {creatingApproval ? "Submitting..." : "Submit for MC Quorum Sign-Off"}
          </button>
        </form>

        <div className="lg:col-span-2 space-y-3">
          {approvals.length === 0 ? (
            <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-xs text-slate-500">
              <ShieldCheck className="w-7 h-7 text-indigo-400 mx-auto mb-2" />
              No committee approval requests queued yet.
            </div>
          ) : (
            approvals.map(({ approval, signoffs }) => (
              <div key={approval.id} className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] font-black">
                      {approval.requestType}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black ${
                      approval.status === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700"
                        : approval.status === "REJECTED"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-700"
                    }`}>
                      {approval.status} ({approval.approvalsCount}/{approval.requiredApprovals})
                    </span>
                  </div>
                  {approval.amount != null && (
                    <span className="text-xs font-black text-indigo-600">
                      INR {Number(approval.amount).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white">{approval.title}</h4>
                  {approval.description && <p className="text-[11px] text-slate-500 mt-1">{approval.description}</p>}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {signoffs.length} member sign-offs recorded
                  </span>
                  {approval.status === "PENDING" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSignoff(approval.id, "APPROVE")}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleSignoff(approval.id, "REJECT")}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[11px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
