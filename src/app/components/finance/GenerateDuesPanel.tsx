import React, { useEffect, useState } from "react";
import { maintenanceDuesService, type BillingSchedule } from "../../../services/finance/maintenanceDuesService";

const CHARGE_FIELDS = [
  { key: "maintenancePerSqft", label: "Maintenance per sq.ft (₹)" },
  { key: "flatRate", label: "Fixed charge per flat (₹)" },
  { key: "sinkingFund", label: "Sinking fund (₹)" },
  { key: "waterCharges", label: "Water charges (₹)" },
  { key: "parkingCharges", label: "Parking charges (₹)" },
] as const;

type ChargeKey = (typeof CHARGE_FIELDS)[number]["key"];

const currentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

interface Props {
  communityId: number;
  onGenerated: () => void;
}

/** Raises one maintenance invoice per flat for a month. */
export function GenerateDuesPanel({ communityId, onGenerated }: Props) {
  const [month, setMonth] = useState(currentPeriod);
  const [amounts, setAmounts] = useState<Record<ChargeKey, string>>({
    maintenancePerSqft: "",
    flatRate: "",
    sinkingFund: "",
    waterCharges: "",
    parkingCharges: "",
  });
  const [applyGst, setApplyGst] = useState(true);
  const [dueDays, setDueDays] = useState("15");
  const [includeVacant, setIncludeVacant] = useState(false);
  const [vacantPayer, setVacantPayer] = useState("");
  const [tower, setTower] = useState("");
  const [occupancy, setOccupancy] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const hasCharge = Object.values(amounts).some(value => Number(value) > 0);
  const targeted = tower.trim() !== "" || occupancy !== "";

  const [billingDay, setBillingDay] = useState("1");
  const [schedule, setSchedule] = useState<BillingSchedule>();

  useEffect(() => {
    let cancelled = false;
    maintenanceDuesService
      .getBillingSchedule(communityId)
      .then(found => {
        if (!cancelled && found?.dayOfMonth) {
          setSchedule(found);
          setBillingDay(String(found.dayOfMonth));
        }
      })
      .catch(() => { /* no schedule shown; saving still reports failures */ });
    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const chargeValues = () =>
    Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, Number(value) || 0])) as Record<ChargeKey, number>;

  const saveSchedule = async (enabled: boolean) => {
    setBusy(true);
    setResult(null);
    try {
      const charges = enabled ? chargeValues() : schedule!;
      const saved = await maintenanceDuesService.saveBillingSchedule(communityId, {
        ...charges,
        applyGst: enabled ? applyGst : schedule!.applyGst,
        dueDays: enabled ? Number(dueDays) || 15 : schedule!.dueDays,
        includeVacantFlats: enabled ? includeVacant : schedule!.includeVacantFlats,
        vacantFlatsPayerEmail: enabled ? vacantPayer.trim() || undefined : schedule!.vacantFlatsPayerEmail,
        dayOfMonth: Number(billingDay) || 1,
        enabled,
      });
      setSchedule(saved);
      setResult({ ok: true, text: enabled ? `Invoices will be raised on day ${saved.dayOfMonth} of each month.` : "Monthly billing stopped." });
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "Could not save the schedule." });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const charges = Object.fromEntries(
        Object.entries(amounts).map(([key, value]) => [key, Number(value) || 0]),
      ) as Record<ChargeKey, number>;
      const response = await maintenanceDuesService.generateBulkDues(communityId, {
        month,
        ...charges,
        applyGst,
        dueDays: Number(dueDays) || 15,
        includeVacantFlats: includeVacant && !targeted,
        vacantFlatsPayerEmail: includeVacant && !targeted && vacantPayer.trim() ? vacantPayer.trim() : undefined,
        tower: tower.trim() || undefined,
        occupancy: occupancy || undefined,
        additionalChargeReference: reference.trim() || undefined,
      });
      if (response.status === "ALREADY_GENERATED") {
        setResult({ ok: false, text: response.message ?? `Dues for ${month} were already generated.` });
        return;
      }
      const left = response.unbilledFlats ?? [];
      const leftNote = left.length
        ? ` ${left.length} registered flats got no invoice: ${left.slice(0, 10).join(", ")}${left.length > 10 ? "…" : ""}.`
        : "";
      setResult({
        ok: response.status === "SUCCESS" && !left.length,
        text:
          (response.status === "PARTIAL"
            ? `Generated ${response.generated} invoices for ${month}; ${response.failed ?? 0} flats failed. Run again to retry them.`
            : `Generated ${response.generated} invoices for ${month}.`) + leftNote,
      });
      onGenerated();
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : "Could not generate dues." });
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs";

  return (
    <form
      onSubmit={submit}
      className="space-y-4 bg-white dark:bg-[#1E1E36] p-5 rounded-2xl border border-slate-200 dark:border-slate-800"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Billing month
          <input type="month" required value={month} onChange={e => setMonth(e.target.value)} className={inputClass} />
        </label>
        {CHARGE_FIELDS.map(field => (
          <label key={field.key} className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {field.label}
            <input
              type="number"
              min="0"
              step="0.01"
              value={amounts[field.key]}
              onChange={e => setAmounts(prev => ({ ...prev, [field.key]: e.target.value }))}
              className={inputClass}
            />
          </label>
        ))}
        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Days until due
          <input type="number" min="0" value={dueDays} onChange={e => setDueDays(e.target.value)} className={inputClass} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <input type="checkbox" checked={applyGst} onChange={e => setApplyGst(e.target.checked)} />
        Apply GST where the monthly charge crosses ₹7,500
      </label>
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
        <input type="checkbox" checked={includeVacant} onChange={e => setIncludeVacant(e.target.checked)} />
        Also bill vacant flats to their owner on record
      </label>
      {includeVacant && (
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
          Account that pays for flats with no owner (builder or society email, optional)
          <input type="email" value={vacantPayer} onChange={e => setVacantPayer(e.target.value)} className={inputClass} />
        </label>
      )}
      <fieldset className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <legend className="font-bold">Only some residents (optional)</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="font-bold">
            Only this tower
            <input value={tower} onChange={e => setTower(e.target.value)} placeholder="e.g. A" className={inputClass} />
          </label>
          <label className="font-bold">
            Only owners or tenants
            <select value={occupancy} onChange={e => setOccupancy(e.target.value)} className={inputClass}>
              <option value="">Everyone</option>
              <option value="Owner">Owners</option>
              <option value="Tenant">Tenants</option>
            </select>
          </label>
          <label className="font-bold">
            Reference for this levy {targeted ? "(required)" : "(optional)"}
            <input value={reference} onChange={e => setReference(e.target.value)} placeholder="e.g. Tower A lift levy" className={inputClass} />
          </label>
        </div>
        {targeted && <p>A run for some residents is a separate levy: it does not count as the month's main run, and vacant flats are not billed in it.</p>}
      </fieldset>
      <button
        type="submit"
        disabled={busy || !hasCharge || (targeted && !reference.trim())}
        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl"
      >
        {busy ? "Generating..." : "Generate invoices"}
      </button>
      <fieldset className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
        <legend className="font-bold">Repeat every month</legend>
        <p>
          {schedule?.enabled
            ? `On: day ${schedule.dayOfMonth} of each month.${schedule.lastError ? ` Last attempt: ${schedule.lastError}` : ""}`
            : "Off. Saving uses the charges entered above."}
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label className="font-bold">
            Day of month (1-28)
            <input type="number" min="1" max="28" value={billingDay} onChange={e => setBillingDay(e.target.value)} className={inputClass} />
          </label>
          <button type="button" disabled={busy || !hasCharge} onClick={() => void saveSchedule(true)} className="px-3 py-2 rounded-lg border border-indigo-600 text-indigo-600 disabled:opacity-50 font-bold">
            Save monthly schedule
          </button>
          {schedule?.enabled && (
            <button type="button" disabled={busy} onClick={() => void saveSchedule(false)} className="px-3 py-2 rounded-lg border border-slate-300 font-bold">
              Stop
            </button>
          )}
        </div>
      </fieldset>
      {result && (
        <p
          role="status"
          className={`text-xs font-semibold ${result.ok ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}`}
        >
          {result.text}
        </p>
      )}
    </form>
  );
}
