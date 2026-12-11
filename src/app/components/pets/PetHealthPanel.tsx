import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { VIEW_ADMIN } from "../../../constants/permissions";
import { petService, type Pet } from "../../../services/pets/petService";
import { petHealthService, type PetVaccination, type PetVaccinationOverview } from "../../../services/community/modulesService";

const card = "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-slate-800 dark:text-slate-100";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const iso = (date: Date) => date.toISOString().slice(0, 10);

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Vaccination history for the signed-in resident's pets, and for the office a list of who is due. */
export function PetHealthPanel() {
  const { hasPermission } = useAuth();
  const office = hasPermission(VIEW_ADMIN);
  const [pets, setPets] = useState<Pet[]>([]);
  const [history, setHistory] = useState<Record<number, PetVaccination[]>>({});
  const [forms, setForms] = useState<Record<number, { vaccineName: string; givenOn: string; nextDueOn: string; vetName: string }>>({});
  const [overview, setOverview] = useState<PetVaccinationOverview>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const mine = await petService.getMyPets();
      setPets(mine);
      const entries = await Promise.all(mine.map(async (pet) => [pet.id, await petHealthService.history(pet.id)] as const));
      setHistory(Object.fromEntries(entries));
    } catch (e) {
      setMessage(reason(e, "Could not load your pets' vaccinations."));
    }
    if (office) {
      petHealthService.overview().then(setOverview).catch(() => setOverview(undefined));
    }
  }, [office]);

  useEffect(() => {
    void load();
  }, [load]);

  const formFor = (id: number) => forms[id] ?? { vaccineName: "", givenOn: iso(new Date()), nextDueOn: "", vetName: "" };

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message && <p role="status" className="text-sm text-slate-700 dark:text-slate-200">{message}</p>}

      {office && overview && (
        <section className={card}>
          <h2 className="text-lg font-bold">Pet vaccinations in the society</h2>
          <p className="text-xs font-bold">
            {overview.totalPets} pets · up to date {overview.upToDate} · due within 30 days {overview.dueSoon} · overdue {overview.overdue} · no record {overview.noRecord}
          </p>
          {overview.needingAttention.length === 0 && <p className="text-sm text-slate-500">Every pet is up to date.</p>}
          {overview.needingAttention.map((p) => (
            <p key={p.petId} className="border-t border-slate-100 pt-2 text-sm">
              <strong>{p.petName}</strong> ({p.species.toLowerCase()}) · {p.ownerName}{p.ownerFlat ? `, ${p.ownerFlat}` : ""} ·{" "}
              {p.state === "OVERDUE" ? `overdue since ${p.vaccineExpiryDate}` : p.state === "DUE_SOON" ? `due ${p.vaccineExpiryDate}` : "no vaccination on record"}
            </p>
          ))}
        </section>
      )}

      <section className={card}>
        <h2 className="text-lg font-bold">My pets' vaccinations</h2>
        {pets.length === 0 && <p className="text-sm text-slate-500">You have not registered a pet yet.</p>}
        {pets.map((pet) => {
          const form = formFor(pet.id);
          const records = history[pet.id] ?? [];
          return (
            <div key={pet.id} className="border-t border-slate-100 pt-3 space-y-2">
              <p className="font-semibold">
                {pet.name}
                <span className="font-normal text-slate-500">
                  {" "}· {pet.species.toLowerCase()}{pet.gender ? ` · ${pet.gender.toLowerCase()}` : ""}
                  {pet.vaccineExpiryDate ? ` · next due ${pet.vaccineExpiryDate}` : ""}
                </span>
              </p>
              {records.length === 0 && <p className="text-sm text-slate-500">No vaccinations recorded.</p>}
              {records.map((r) => (
                <p key={r.id} className="text-sm flex flex-wrap items-center gap-2">
                  <span>{r.vaccineName} · given {r.givenOn}{r.nextDueOn ? ` · next ${r.nextDueOn}` : ""}{r.vetName ? ` · ${r.vetName}` : ""}</span>
                  {r.certificateUrl && <a href={r.certificateUrl} target="_blank" rel="noreferrer" className="text-teal-700 underline">Certificate</a>}
                  <button type="button" className="text-xs text-red-600 underline" disabled={busy}
                    onClick={() => run(() => petHealthService.remove(pet.id, r.id), "Record removed.")}>Remove</button>
                </p>
              ))}
              <div className="flex flex-wrap gap-2">
                <input aria-label={`Vaccine for ${pet.name}`} className={field} placeholder="Vaccine, e.g. Rabies" value={form.vaccineName}
                  onChange={(e) => setForms({ ...forms, [pet.id]: { ...form, vaccineName: e.target.value } })} />
                <input aria-label="Given on" type="date" max={iso(new Date())} className={field} value={form.givenOn}
                  onChange={(e) => setForms({ ...forms, [pet.id]: { ...form, givenOn: e.target.value } })} />
                <input aria-label="Next due" type="date" className={field} value={form.nextDueOn}
                  onChange={(e) => setForms({ ...forms, [pet.id]: { ...form, nextDueOn: e.target.value } })} />
                <input aria-label="Vet" className={field} placeholder="Vet (optional)" value={form.vetName}
                  onChange={(e) => setForms({ ...forms, [pet.id]: { ...form, vetName: e.target.value } })} />
                <button type="button" className={button} disabled={busy || !form.vaccineName.trim()}
                  onClick={() => run(async () => {
                    await petHealthService.add(pet.id, {
                      vaccineName: form.vaccineName.trim(), givenOn: form.givenOn, nextDueOn: form.nextDueOn || undefined,
                      vetName: form.vetName.trim() || undefined,
                    });
                    setForms({ ...forms, [pet.id]: { vaccineName: "", givenOn: iso(new Date()), nextDueOn: "", vetName: "" } });
                  }, "Vaccination recorded.")}>
                  Record
                </button>
              </div>
            </div>
          );
        })}
        <p className="text-xs text-slate-500">You will get a reminder two weeks before the next dose is due, and weekly after it passes.</p>
      </section>
    </div>
  );
}
