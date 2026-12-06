import { useCallback, useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useAuth } from "../../../contexts/AuthContext";
import {
  childSecurityService,
  type ChildProfile,
  type GuardianChild,
  type GuardianExit,
} from "../../../services/childsecurity/childSecurityService";

const POLL_MS = 5000;
const card = "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3";
const select = "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent p-2 text-sm";

const words = (value: string) => value.replace(/_/g, " ").toLowerCase();
const message = (error: unknown, fallback: string) => (error instanceof Error && error.message ? error.message : fallback);

export default function ChildExitApprovals() {
  const { user } = useAuth();
  const roles: string[] = (user as { roles?: string[] } | null)?.roles ?? [];
  const isGate = roles.some((r) => /ADMIN|SECURITY|GUARD/.test(r));
  const isOffice = roles.some((r) => /ADMIN/.test(r));

  const [exits, setExits] = useState<GuardianExit[]>([]);
  const [children, setChildren] = useState<GuardianChild[]>([]);
  const [registered, setRegistered] = useState<ChildProfile[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [mine, kids, all] = await Promise.all([
        childSecurityService.getMyExits(),
        childSecurityService.getMyChildren(),
        isGate ? childSecurityService.getAllChildren() : Promise.resolve([] as ChildProfile[]),
      ]);
      setExits(mine);
      setChildren(kids);
      setRegistered(all);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [isGate]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  /** Runs one change and reloads; resolves to false when the server refused it. */
  const run = async (action: () => Promise<unknown>, done: string, failed: string) => {
    if (busy) return false;
    setBusy(true);
    try {
      await action();
      setNotice(done);
      await load();
      return true;
    } catch (error) {
      setNotice(message(error, failed));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const answer = (exit: GuardianExit, approved: boolean) =>
    run(
      () => childSecurityService.guardianRespond(exit.requestId, exit.guardianId, approved),
      approved ? `${exit.childName} may leave. The gate can see your approval.` : `${exit.childName} will be held at the gate.`,
      "Your answer was NOT recorded. Call the gate.",
    );

  const waiting = exits.filter((e) => e.status === "PENDING");
  const answered = exits.filter((e) => e.status !== "PENDING");

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6 text-slate-800 dark:text-slate-200">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Child exit approvals</h1>
        <p className="text-sm text-slate-500">When your child is at the gate, the request appears here.</p>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl bg-red-600 text-white text-sm font-semibold p-3">
          Requests cannot be loaded. If your child may be at the gate, call the gate now.
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 text-blue-900 text-sm p-3">
          {notice}
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-bold text-slate-900 dark:text-white">Waiting for you</h2>
        {waiting.length === 0 && !loadError && <p className="text-sm text-slate-500">No child is waiting.</p>}
        {waiting.map((exit) => (
          <div key={exit.requestId} className={`${card} border-amber-400`}>
            <div className="font-bold">
              {exit.childName} at gate {exit.gateId}
            </div>
            <p className="text-sm">
              Leaving {words(exit.exitType)}
              {exit.companionName
                ? ` with ${exit.companionName}${exit.companionRelation ? ` (${exit.companionRelation})` : ""}${exit.companionPhone ? `, ${exit.companionPhone}` : ""}`
                : ""}
              . Asked at {new Date(exit.requestedAt).toLocaleTimeString()} by {exit.guardOnDuty}.
            </p>
            <div className="flex flex-wrap gap-2 items-center">
              <Button disabled={busy || !exit.canApprove} onClick={() => void answer(exit, true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                Approve
              </Button>
              <Button disabled={busy} variant="destructive" onClick={() => void answer(exit, false)}>
                Deny
              </Button>
              {!exit.canApprove && <span className="text-xs text-slate-500">Only the primary parent can approve.</span>}
            </div>
          </div>
        ))}
      </section>

      {answered.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold text-slate-900 dark:text-white">Recent</h2>
          {answered.map((exit) => (
            <div key={exit.requestId} className="text-sm flex justify-between gap-3 border-b border-slate-100 dark:border-slate-800 py-1.5">
              <span>
                {exit.childName}: {words(exit.status)}
                {exit.approvedByName ? ` by ${exit.approvedByName}` : ""}
              </span>
              <span className="text-slate-500">{new Date(exit.requestedAt).toLocaleString()}</span>
            </div>
          ))}
        </section>
      )}

      <MyChildren list={children} busy={busy} run={run} />

      {isGate && <GateDesk list={registered} guardName={user?.fullName ?? "Gate"} canVerify={isOffice} busy={busy} run={run} />}
    </div>
  );
}

type Run = (action: () => Promise<unknown>, done: string, failed: string) => Promise<boolean>;

function MyChildren({ list, busy, run }: { list: GuardianChild[]; busy: boolean; run: Run }) {
  const [child, setChild] = useState({ childName: "", age: "", schoolName: "", exitLockEnabled: true });
  const [guardian, setGuardian] = useState({ childId: 0, name: "", phone: "", relationship: "", kind: "PARENT" });

  const register = async () => {
    const saved = await run(
      () =>
        childSecurityService.registerChild({
          childName: child.childName.trim(),
          age: child.age ? Number(child.age) : undefined,
          schoolName: child.schoolName.trim() || undefined,
          exitLockEnabled: child.exitLockEnabled,
        }),
      "Registered. The society office has to verify it before the gate can use it.",
      "The child could not be registered.",
    );
    if (saved) setChild({ childName: "", age: "", schoolName: "", exitLockEnabled: true });
  };

  const addGuardian = async () => {
    const { childId, ...details } = guardian;
    const saved = await run(
      () => childSecurityService.addGuardian(childId, details),
      "Guardian added.",
      "The guardian could not be added.",
    );
    if (saved) setGuardian({ childId: 0, name: "", phone: "", relationship: "", kind: "PARENT" });
  };

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-slate-900 dark:text-white">My children</h2>
      {list.map((c) => (
        <div key={c.id} className={card}>
          <div className="flex justify-between gap-2">
            <span className="font-semibold">{c.childName}</span>
            <span className="text-xs text-slate-500">{c.status === "ACTIVE" ? "Verified" : "Waiting for verification"}</span>
          </div>
          <ul className="text-sm text-slate-600 dark:text-slate-400">
            {c.guardians.map((g) => (
              <li key={g.id}>
                {g.name} ({words(g.role)})
              </li>
            ))}
          </ul>
          {c.primary && guardian.childId !== c.id && (
            <Button variant="outline" size="sm" onClick={() => setGuardian((g) => ({ ...g, childId: c.id }))}>
              Add guardian
            </Button>
          )}
          {guardian.childId === c.id && (
            <div className="grid sm:grid-cols-2 gap-2">
              <Input aria-label="Guardian name" placeholder="Name" value={guardian.name} onChange={(e) => setGuardian((g) => ({ ...g, name: e.target.value }))} />
              <Input aria-label="Guardian phone" placeholder="Phone" value={guardian.phone} onChange={(e) => setGuardian((g) => ({ ...g, phone: e.target.value }))} />
              <Input aria-label="Relationship" placeholder="Relationship" value={guardian.relationship} onChange={(e) => setGuardian((g) => ({ ...g, relationship: e.target.value }))} />
              <select aria-label="Guardian kind" className={select} value={guardian.kind} onChange={(e) => setGuardian((g) => ({ ...g, kind: e.target.value }))}>
                <option value="PARENT">Second parent</option>
                <option value="EMERGENCY">Emergency contact</option>
                <option value="PICKUP">Pickup only (cannot approve)</option>
              </select>
              <Button disabled={busy || !guardian.name.trim() || !guardian.phone.trim()} onClick={() => void addGuardian()}>
                Save guardian
              </Button>
            </div>
          )}
        </div>
      ))}
      <div className={card}>
        <div className="font-semibold text-sm">Register a child</div>
        <div className="grid sm:grid-cols-3 gap-2">
          <Input aria-label="Child name" placeholder="Child's name" value={child.childName} onChange={(e) => setChild((c) => ({ ...c, childName: e.target.value }))} />
          <Input aria-label="Age" placeholder="Age" type="number" min={0} max={17} value={child.age} onChange={(e) => setChild((c) => ({ ...c, age: e.target.value }))} />
          <Input aria-label="School" placeholder="School (optional)" value={child.schoolName} onChange={(e) => setChild((c) => ({ ...c, schoolName: e.target.value }))} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={child.exitLockEnabled} onChange={(e) => setChild((c) => ({ ...c, exitLockEnabled: e.target.checked }))} />
          Only the primary parent can approve an exit
        </label>
        <Button disabled={busy || !child.childName.trim()} onClick={() => void register()}>
          Register
        </Button>
      </div>
    </section>
  );
}

function GateDesk({ list, guardName, canVerify, busy, run }: { list: ChildProfile[]; guardName: string; canVerify: boolean; busy: boolean; run: Run }) {
  const empty = { childId: "", gate: "", exitType: "WITH_GUARDIAN", companionName: "", companionRelation: "", companionPhone: "" };
  const [form, setForm] = useState(empty);
  const usable = list.filter((c) => c.status !== "INACTIVE");
  const unverified = list.filter((c) => c.status === "INACTIVE");

  const ask = async () => {
    const sent = await run(
      () =>
        childSecurityService.initiateExit(
          Number(form.childId), guardName, form.gate.trim(), form.exitType,
          form.companionName.trim(), form.companionPhone.trim(), form.companionRelation.trim(),
        ),
      "Request raised. Keep the child at the gate until it shows as approved.",
      "The request was NOT raised. Call the parent.",
    );
    if (sent) setForm(empty);
  };

  const field = (key: keyof typeof empty, label: string) => (
    <Input aria-label={label} placeholder={label} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
  );

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-slate-900 dark:text-white">Gate desk</h2>
      <div className={card}>
        <div className="font-semibold text-sm">A child wants to leave</div>
        <div className="grid sm:grid-cols-2 gap-2">
          <select aria-label="Child" className={select} value={form.childId} onChange={(e) => setForm((f) => ({ ...f, childId: e.target.value }))}>
            <option value="">Choose the child</option>
            {usable.map((c) => (
              <option key={c.id} value={c.id}>
                {c.childName} - {c.towerName} {c.flatNumber}
              </option>
            ))}
          </select>
          <select aria-label="Leaving" className={select} value={form.exitType} onChange={(e) => setForm((f) => ({ ...f, exitType: e.target.value }))}>
            <option value="WITH_GUARDIAN">With a guardian</option>
            <option value="WITH_AUTHORIZED_PICKUP">With an authorised pickup</option>
            <option value="UNACCOMPANIED">Alone</option>
            <option value="SCHOOL_BUS">School bus</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
          {field("gate", "Gate")}
          {field("companionName", "Companion name")}
          {field("companionRelation", "Companion relation")}
          {field("companionPhone", "Companion phone")}
        </div>
        <Button disabled={busy || !form.childId || !form.gate.trim()} onClick={() => void ask()}>
          Ask the parent
        </Button>
      </div>
      {unverified.length > 0 && (
        <div className={card}>
          <div className="font-semibold text-sm">Registrations to verify</div>
          {unverified.map((c) => (
            <div key={c.id} className="flex justify-between items-center gap-2 text-sm">
              <span>
                {c.childName} - {c.towerName} {c.flatNumber}
              </span>
              {canVerify ? (
                <Button size="sm" disabled={busy} onClick={() => void run(() => childSecurityService.verifyChild(c.id), `${c.childName} verified.`, "Could not verify.")}>
                  Verify
                </Button>
              ) : (
                <span className="text-xs text-slate-500">Office to verify</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
