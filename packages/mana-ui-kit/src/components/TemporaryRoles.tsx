import { useState, type FormEvent, type ReactNode } from "react";
import { dayLabel, messageOf, roleLabel, today, type AccessPerson, type AccessRole, type TemporaryRole } from "../lib/accessControl";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { DateField } from "./DateField";
import { EmptyState } from "./EmptyState";
import { FormField, Select } from "./Input";
import { Modal } from "./Modal";
import { NotificationBanner } from "./NotificationBanner";

export interface TemporaryRolesClient {
  /** Those that apply now or will later, soonest to end first. */
  getTemporaryRoles(): Promise<TemporaryRole[]>;
  /** Dates are days such as 2027-01-31, both included. Without a first day it starts now. */
  giveTemporaryRole(personId: number, role: string, from: string | null, until: string): Promise<unknown>;
  changeTemporaryRole(id: number, until: string): Promise<unknown>;
  endTemporaryRole(id: number): Promise<unknown>;
  /** Makes it one of the person's permanent roles. */
  keepTemporaryRole(id: number): Promise<unknown>;
}

/** "31 Jan 2027", or both days when it has yet to start. */
export function periodLabel(held: Pick<TemporaryRole, "from" | "until" | "started">): string {
  return held.started ? `until ${dayLabel(held.until)}` : `from ${dayLabel(held.from)} until ${dayLabel(held.until)}`;
}

type Step = { kind: "change" | "end" | "keep"; held: TemporaryRole };

export function TemporaryRolesPanel({ client, held, onChanged }: { client: TemporaryRolesClient; held: TemporaryRole[]; onChanged(done: string): void }) {
  const [step, setStep] = useState<Step | null>(null);
  return (
    <section aria-label="Temporary roles" className="space-y-2">
      <h2 className="text-sm font-semibold">Temporary roles</h2>
      {held.length === 0 ? (
        <EmptyState title="Nobody has a temporary role" description="Find a person above to give them a role until a date. It ends by itself." />
      ) : (
        <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
          {held.map((entry) => {
            const what = `${roleLabel(entry.role)} of ${entry.personName ?? "someone who has left"}`;
            return (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold">{entry.personName ?? "Someone who has left"}: {roleLabel(entry.role)}</p>
                  <p className="text-[var(--muted-foreground)] first-letter:uppercase">
                    {entry.started ? "" : "Starts later, "}{periodLabel(entry)}{entry.givenBy ? `, given by ${entry.givenBy}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" aria-label={`Change the end date: ${what}`} onClick={() => setStep({ kind: "change", held: entry })}>Change end date</Button>
                  <Button size="sm" variant="outline" aria-label={`Make permanent: ${what}`} onClick={() => setStep({ kind: "keep", held: entry })}>Make permanent</Button>
                  <Button size="sm" variant="outline" aria-label={`End now: ${what}`} onClick={() => setStep({ kind: "end", held: entry })}>End now</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {step ? <StepDialog {...step} client={client} onClose={() => setStep(null)} onDone={(done) => { setStep(null); onChanged(done); }} /> : null}
    </section>
  );
}

function StepDialog({ kind, held, client, onClose, onDone }: Step & { client: TemporaryRolesClient; onClose(): void; onDone(done: string): void }) {
  const [until, setUntil] = useState(held.until);
  const person = held.personName ?? "this person";
  const role = roleLabel(held.role);
  const texts = {
    change: { title: `Change when ${role} ends for ${person}`, action: "Save", done: `${role} now ends after ${dayLabel(until)}.` },
    end: { title: `End ${role} for ${person} now?`, action: "End now", done: `${person} no longer has the role ${role}.` },
    keep: { title: `Make ${role} permanent for ${person}?`, action: "Make permanent", done: `${person} keeps the role ${role}.` },
  }[kind];
  return (
    <DialogForm
      title={texts.title}
      action={texts.action}
      danger={kind === "end"}
      disabled={kind === "change" && (!until || until === held.until)}
      onClose={onClose}
      onSubmit={async () => {
        await (kind === "change" ? client.changeTemporaryRole(held.id, until) : kind === "end" ? client.endTemporaryRole(held.id) : client.keepTemporaryRole(held.id));
        onDone(texts.done);
      }}
    >
      {kind === "change" ? (
        <DateField label="Last day" required min={held.started ? today() : held.from} value={until} onChange={(event) => setUntil(event.target.value)} />
      ) : kind === "end" ? (
        <p className="text-sm">Only this role goes. Their other roles stay.</p>
      ) : held.replacesOwnPermissions ? (
        <NotificationBanner variant="warning">
          {person} also has permissions given to them individually. Making the role permanent removes those, and they get only what their roles allow.
        </NotificationBanner>
      ) : (
        <p className="text-sm">The role no longer ends on {dayLabel(held.until)}.</p>
      )}
    </DialogForm>
  );
}

export function GiveTemporaryRoleDialog({ person, roles, client, onClose, onDone }: {
  person: AccessPerson; roles: AccessRole[]; client: TemporaryRolesClient; onClose(): void; onDone(done: string): void;
}) {
  const [role, setRole] = useState("");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const choices = roles.filter((entry) => !NEVER_TEMPORARY.has(entry.name) && !person.roles.includes(entry.name));
  return (
    <DialogForm
      title={`Give ${person.name} a temporary role`}
      action="Give role"
      disabled={!role || !until}
      onClose={onClose}
      onSubmit={async () => {
        await client.giveTemporaryRole(person.id, role, from || null, until);
        onDone(`${person.name} has the role ${roleLabel(role)} ${from && from > today() ? `from ${dayLabel(from)} ` : ""}until ${dayLabel(until)}.`);
      }}
    >
      <p className="text-sm text-[var(--muted-foreground)]">It is added to what they already have, and ends by itself after the last day.</p>
      <FormField label="Role" htmlFor="temporary-role">
        <Select id="temporary-role" required value={role} onChange={(event) => setRole(event.target.value)}>
          <option value="">Choose a role</option>
          {choices.map((entry) => <option key={entry.name} value={entry.name}>{roleLabel(entry.name)}</option>)}
        </Select>
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <DateField label="First day (optional)" hint="Empty means now." min={today()} max={until || undefined} value={from} onChange={(event) => setFrom(event.target.value)} />
        <DateField label="Last day" required min={from || today()} value={until} onChange={(event) => setUntil(event.target.value)} />
      </div>
    </DialogForm>
  );
}

/** The server refuses these too. They come from a sign-up of their own, or run the society. */
const NEVER_TEMPORARY = new Set(["USER", "MEMBER", "RESIDENT", "OWNER", "TENANT", "VENDOR", "ADMIN", "SOCIETY_ADMIN", "COMMUNITY_ADMIN", "SUPER_ADMIN"]);

export function TemporaryRoleBadge({ held }: { held: TemporaryRole }) {
  return <Badge variant="warning">{roleLabel(held.role)} {periodLabel(held)}</Badge>;
}

function DialogForm({ title, action, danger, disabled, onClose, onSubmit, children }: {
  title: string; action: string; danger?: boolean; disabled?: boolean; onClose(): void; onSubmit(): Promise<void>; children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit();
    } catch (cause) {
      setError(messageOf(cause));
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={title}>
      <form className="space-y-4 text-left" onSubmit={(event) => void submit(event)}>
        {children}
        {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={danger ? "danger" : "primary"} disabled={busy || disabled}>{action}</Button>
        </div>
      </form>
    </Modal>
  );
}
