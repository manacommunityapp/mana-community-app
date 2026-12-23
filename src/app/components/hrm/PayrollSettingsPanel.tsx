import { useEffect, useState } from "react";
import { hrmService } from "../../../services/hrm/hrmService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import { INDIAN_STATES } from "../../../utils/payrollFiles";

/** HR settings that change statutory deductions for the whole organisation. */
export default function PayrollSettingsPanel({ orgId }: { orgId: number }) {
  const [state, setState] = useState("");
  const [restrictPf, setRestrictPf] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    hrmService.getPayrollSettings(orgId)
      .then((s) => { if (alive) { setState(s.payrollStateCode ?? ""); setRestrictPf(s.pfRestrictToWageCeiling !== false); } })
      .catch((e: Error) => alive && showError(e.message || "Could not load payroll settings"))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [orgId]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await hrmService.updatePayrollSettings(orgId, { payrollStateCode: state, pfRestrictToWageCeiling: restrictPf });
      showSuccess("Payroll settings saved. They apply from the next run you process.");
    } catch (err) {
      showError((err as Error).message || "Could not save payroll settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  const selected = INDIAN_STATES.find((s) => s.code === state);
  return (
    <form onSubmit={save} className="space-y-4 max-w-xl">
      <h3 className="font-semibold text-gray-700">Payroll settings</h3>
      <div>
        <label htmlFor="ps-state" className="block text-xs text-gray-500 mb-1">Payroll state (for professional tax)</label>
        <select id="ps-state" value={state} onChange={(e) => setState(e.target.value)} className="border rounded px-3 py-2 text-base w-full">
          <option value="">Not set: use the PT typed into each salary</option>
          {INDIAN_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
        {selected && !selected.ptSlabs && (
          <p className="text-xs text-amber-700 mt-1">No PT slabs are loaded for {selected.name} yet, so the amount typed into each salary is used.</p>
        )}
        <p className="text-xs text-gray-500 mt-1">An employee's own work state, if set, takes precedence.</p>
      </div>
      <label htmlFor="ps-pf" className="flex items-start gap-2 text-sm">
        <input id="ps-pf" type="checkbox" checked={restrictPf} onChange={(e) => setRestrictPf(e.target.checked)} className="h-5 w-5 mt-0.5" />
        <span>Cap PF at the ₹15,000 wage ceiling (the usual choice). Untick to pay PF on full basic + DA.</span>
      </label>
      <button type="submit" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded text-sm min-h-[44px] disabled:opacity-50">
        {saving ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
