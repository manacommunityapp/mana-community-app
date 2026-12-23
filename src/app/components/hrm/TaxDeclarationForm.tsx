import { useEffect, useState } from "react";
import { hrmService } from "../../../services/hrm/hrmService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import { financialYearOf } from "../../../utils/payrollFiles";
import type { TaxDeclaration, TaxRegime } from "../../../types/hrm";

const FIELDS: { key: keyof TaxDeclaration; label: string; hint: string }[] = [
  { key: "section80c", label: "Section 80C", hint: "PPF, ELSS, life insurance, tuition. Your PF is added automatically; capped at ₹1.5 lakh." },
  { key: "section80d", label: "Section 80D", hint: "Health insurance premiums." },
  { key: "hraExemption", label: "HRA exemption", hint: "Exempt part of house rent allowance." },
  { key: "homeLoanInterest", label: "Home-loan interest", hint: "Self-occupied home; capped at ₹2 lakh." },
  { key: "otherDeductions", label: "Other deductions", hint: "Any other deduction HR has agreed." },
];

/** The employee's own tax regime and declared deductions, which payroll uses to work out monthly TDS. */
export default function TaxDeclarationForm({ orgId }: { orgId: number }) {
  const fy = financialYearOf();
  const [regime, setRegime] = useState<TaxRegime>("NEW");
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    hrmService.getMyTaxDeclaration(orgId, fy)
      .then((d) => {
        if (!alive) return;
        setRegime(d.taxRegime ?? "NEW");
        setValues(Object.fromEntries(FIELDS.map((f) => [f.key, d[f.key] ? String(d[f.key]) : ""])));
      })
      .catch((e: Error) => alive && showError(e.message || "Could not load your tax declaration"))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [orgId, fy]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body: Partial<TaxDeclaration> = { financialYear: fy, taxRegime: regime };
    for (const f of FIELDS) {
      const raw = (values[f.key] ?? "").trim();
      const n = raw === "" ? 0 : Number(raw);
      if (!Number.isFinite(n) || n < 0) { showError(`${f.label} must be a positive amount`); return; }
      (body as Record<string, unknown>)[f.key] = n;
    }
    setSaving(true);
    try {
      await hrmService.saveMyTaxDeclaration(orgId, body);
      showSuccess("Tax declaration saved. It applies from the next payroll run.");
    } catch (err) {
      showError((err as Error).message || "Could not save your tax declaration");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-400">Loading…</p>;
  return (
    <form onSubmit={save} className="space-y-4 max-w-xl">
      <h3 className="font-semibold text-gray-700">Tax declaration for {fy}</h3>
      <div>
        <label htmlFor="td-regime" className="block text-xs text-gray-500 mb-1">Tax regime</label>
        <select id="td-regime" value={regime} onChange={(e) => setRegime(e.target.value as TaxRegime)} className="border rounded px-3 py-2 text-base w-full">
          <option value="NEW">New regime (lower rates, no deductions)</option>
          <option value="OLD">Old regime (uses the deductions below)</option>
        </select>
      </div>
      <fieldset disabled={regime === "NEW"} className="space-y-3 disabled:opacity-50">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={`td-${f.key}`} className="block text-sm font-medium">{f.label} (₹ a year)</label>
            <input id={`td-${f.key}`} type="number" min={0} step="1" inputMode="numeric" value={values[f.key] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
              className="border rounded px-3 py-2 text-base w-full" />
            <p className="text-xs text-gray-500 mt-1">{f.hint}</p>
          </div>
        ))}
      </fieldset>
      <p className="text-xs text-gray-500">These are declarations. HR may ask for proof before the year's last payroll.</p>
      <button type="submit" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded text-sm min-h-[44px] disabled:opacity-50">
        {saving ? "Saving…" : "Save declaration"}
      </button>
    </form>
  );
}
