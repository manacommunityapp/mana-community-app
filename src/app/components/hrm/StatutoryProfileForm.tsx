import { useEffect, useState } from "react";
import { hrmService } from "../../../services/hrm/hrmService";
import { showError, showSuccess } from "../../../utils/ToastUtils";
import { INDIAN_STATES, validateStatutoryUpdate } from "../../../utils/payrollFiles";
import type { StatutoryProfile, StatutoryProfileUpdate, StatutoryGender, TaxRegime } from "../../../types/hrm";

interface Props {
  orgId: number;
  employeeId: number;
}

/**
 * HR form for an employee's statutory and bank details. PAN and the account number come back masked,
 * so those inputs start empty and are only sent when HR types a new value.
 */
export default function StatutoryProfileForm({ orgId, employeeId }: Props) {
  const [profile, setProfile] = useState<StatutoryProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gender, setGender] = useState<StatutoryGender | "">("");
  const [workState, setWorkState] = useState("");
  const [regime, setRegime] = useState<TaxRegime>("NEW");
  const [pfApplicable, setPfApplicable] = useState(true);
  const [pan, setPan] = useState("");
  const [uan, setUan] = useState("");
  const [esic, setEsic] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");

  function apply(p: StatutoryProfile) {
    setProfile(p);
    setGender(p.gender ?? "");
    setWorkState(p.workStateCode ?? "");
    setRegime(p.taxRegime ?? "NEW");
    setPfApplicable(p.pfApplicable !== false);
    setUan(p.uanNumber ?? "");
    setEsic(p.esicNumber ?? "");
    setAccountName(p.bankAccountName ?? "");
    setIfsc(p.bankIfsc ?? "");
    setPan("");
    setAccountNumber("");
  }

  useEffect(() => {
    let alive = true;
    hrmService.getStatutoryProfile(orgId, employeeId)
      .then((p) => alive && apply(p))
      .catch((e: Error) => alive && showError(e.message || "Could not load statutory details"))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [orgId, employeeId]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const update: StatutoryProfileUpdate = {
      gender, workStateCode: workState, taxRegime: regime, pfApplicable,
      uanNumber: uan, esicNumber: esic, bankAccountName: accountName, bankIfsc: ifsc,
    };
    if (pan.trim()) update.panNumber = pan.trim();
    if (accountNumber.trim()) update.bankAccountNumber = accountNumber.trim();
    const problem = validateStatutoryUpdate(update);
    if (problem) { showError(problem); return; }
    setSaving(true);
    try {
      apply(await hrmService.updateStatutoryProfile(orgId, employeeId, update));
      showSuccess("Statutory details saved");
    } catch (err) {
      showError((err as Error).message || "Could not save statutory details");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!profile) return <p className="text-sm text-muted-foreground">Statutory details are available to HR admins and HR managers only.</p>;

  const field = "w-full border rounded px-3 py-2 text-base bg-background";
  const label = "block text-xs text-muted-foreground mb-1";
  return (
    <form onSubmit={save} className="space-y-6 max-w-3xl">
      {!profile.bankDetailsComplete && (
        <p className="text-sm rounded bg-amber-50 text-amber-800 px-3 py-2">
          Bank account and IFSC are missing, so this employee is left out of the bank advice file.
        </p>
      )}
      <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <legend className="font-semibold mb-2">Payroll</legend>
        <div>
          <label htmlFor="sp-gender" className={label}>Gender (used for state PT slabs)</label>
          <select id="sp-gender" value={gender} onChange={(e) => setGender(e.target.value as StatutoryGender | "")} className={field}>
            <option value="">Not set</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="sp-state" className={label}>Work state (blank uses the organisation's)</label>
          <select id="sp-state" value={workState} onChange={(e) => setWorkState(e.target.value)} className={field}>
            <option value="">Organisation's payroll state</option>
            {INDIAN_STATES.map((s) => <option key={s.code} value={s.code}>{s.name}{s.ptSlabs ? "" : " (PT typed in salary)"}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sp-regime" className={label}>Income-tax regime</label>
          <select id="sp-regime" value={regime} onChange={(e) => setRegime(e.target.value as TaxRegime)} className={field}>
            <option value="NEW">New regime</option><option value="OLD">Old regime</option>
          </select>
        </div>
        <label htmlFor="sp-pf" className="flex items-center gap-2 text-sm mt-6">
          <input id="sp-pf" type="checkbox" checked={pfApplicable} onChange={(e) => setPfApplicable(e.target.checked)} className="h-5 w-5" />
          Provident fund applies
        </label>
      </fieldset>
      <fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <legend className="font-semibold mb-2">Statutory numbers</legend>
        <div>
          <label htmlFor="sp-pan" className={label}>PAN {profile.panMasked !== "-" && `(saved: ${profile.panMasked})`}</label>
          <input id="sp-pan" value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} placeholder="Type to replace" maxLength={10} autoComplete="off" className={field} />
        </div>
        <div>
          <label htmlFor="sp-uan" className={label}>UAN</label>
          <input id="sp-uan" value={uan} onChange={(e) => setUan(e.target.value)} inputMode="numeric" maxLength={12} className={field} />
        </div>
        <div>
          <label htmlFor="sp-esic" className={label}>ESIC number</label>
          <input id="sp-esic" value={esic} onChange={(e) => setEsic(e.target.value)} inputMode="numeric" maxLength={17} className={field} />
        </div>
      </fieldset>
      <fieldset className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <legend className="font-semibold mb-2">Salary bank account</legend>
        <div>
          <label htmlFor="sp-acname" className={label}>Account holder name</label>
          <input id="sp-acname" value={accountName} onChange={(e) => setAccountName(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="sp-acno" className={label}>Account number {profile.bankAccountMasked !== "-" && `(saved: ${profile.bankAccountMasked})`}</label>
          <input id="sp-acno" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Type to replace" inputMode="numeric" autoComplete="off" className={field} />
        </div>
        <div>
          <label htmlFor="sp-ifsc" className={label}>IFSC</label>
          <input id="sp-ifsc" value={ifsc} onChange={(e) => setIfsc(e.target.value.toUpperCase())} maxLength={11} className={field} />
        </div>
      </fieldset>
      <button type="submit" disabled={saving} className="bg-blue-600 text-white px-5 py-2 rounded text-sm min-h-[44px] disabled:opacity-50">
        {saving ? "Saving…" : "Save statutory details"}
      </button>
    </form>
  );
}
