import { useCallback, useEffect, useState, type FormEvent } from "react";
import { dayLabel, messageOf, roleLabel, today, type AccessRequest, type AccessRequestPage, type TemporaryRole } from "../lib/accessControl";
import { Badge, type BadgeVariant } from "./Badge";
import { Button } from "./Button";
import { DateField } from "./DateField";
import { EmptyState } from "./EmptyState";
import { FormField, Select, Textarea } from "./Input";
import { Modal } from "./Modal";
import { NotificationBanner } from "./NotificationBanner";
import { Spinner } from "./Spinner";
import { periodLabel } from "./TemporaryRoles";

export interface MyAccessClient {
  /** The roles the signed-in person could ask for now. */
  getRequestableRoles(): Promise<string[]>;
  getMyRequests(): Promise<AccessRequest[]>;
  getMyTemporaryRoles(): Promise<TemporaryRole[]>;
  /** @param until the last day it is needed, or null for good */
  askForRole(role: string, reason: string, until: string | null): Promise<unknown>;
  withdrawRequest(id: number): Promise<unknown>;
}

export interface AccessRequestsClient {
  /** Open ones first; the first page is 0. */
  getRequests(openOnly: boolean, page: number): Promise<AccessRequestPage>;
  /** @param until the last day to give it for, or null for good */
  approveRequest(id: number, note: string, until: string | null): Promise<unknown>;
  declineRequest(id: number, note: string): Promise<unknown>;
}

const LONGEST_TEXT = 500;

const STATUS: Record<AccessRequest["status"], { label: string; variant: BadgeVariant }> = {
  PENDING: { label: "Waiting for a decision", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  DECLINED: { label: "Declined", variant: "danger" },
  WITHDRAWN: { label: "Withdrawn", variant: "default" },
};

/** Tells the buttons of one request from those of the next. */
function asked(request: AccessRequest): string {
  return `${roleLabel(request.role)} for ${request.personName ?? "someone who has left"}`;
}

function Decision({ request }: { request: AccessRequest }) {
  if (!request.decidedAt || request.status === "WITHDRAWN") return null;
  return (
    <p className="text-[var(--muted-foreground)]">
      {STATUS[request.status].label}{request.status === "APPROVED" && request.until ? ` until ${dayLabel(request.until)}` : ""}{request.decidedBy ? ` by ${request.decidedBy}` : ""}, {dayLabel(request.decidedAt)}
      {request.decisionNote ? `: ${request.decisionNote}` : ""}
    </p>
  );
}

/** Ask for a role, and follow what became of it. Fits a page of its own or a "no access" screen. */
export function MyAccessView({ client }: { client: MyAccessClient }) {
  const [roles, setRoles] = useState<string[]>([]);
  const [requests, setRequests] = useState<AccessRequest[] | null>(null);
  const [role, setRole] = useState("");
  const [reason, setReason] = useState("");
  const [until, setUntil] = useState("");
  const [held, setHeld] = useState<TemporaryRole[]>([]);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<{ variant: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [offered, mine, temporary] = await Promise.all([client.getRequestableRoles(), client.getMyRequests(), client.getMyTemporaryRoles()]);
      setRoles(offered);
      setRequests(mine);
      setHeld(temporary);
    } catch (cause) {
      setLoadError(messageOf(cause));
    }
  }, [client]);

  useEffect(() => { void load(); }, [load]);

  async function run(done: string, change: () => Promise<unknown>): Promise<boolean> {
    setBusy(true);
    setNotice(null);
    try {
      await change();
      await load();
      setNotice({ variant: "success", text: done });
      return true;
    } catch (cause) {
      setNotice({ variant: "error", text: messageOf(cause) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await run("Your request was sent. An administrator will decide.", () => client.askForRole(role, reason.trim(), until || null))) {
      setRole("");
      setReason("");
      setUntil("");
    }
  }

  if (loadError) {
    return (
      <NotificationBanner variant="error" title="Access requests could not be loaded">
        {loadError} <button type="button" className="font-medium underline" onClick={() => void load()}>Try again</button>
      </NotificationBanner>
    );
  }
  if (!requests) return <div className="grid min-h-40 place-items-center"><Spinner label="Loading access requests" /></div>;

  const waiting = new Set(requests.filter((request) => request.status === "PENDING").map((request) => request.role));
  const open = roles.filter((name) => !waiting.has(name));
  return (
    <div className="space-y-4 text-left">
      {notice ? <NotificationBanner variant={notice.variant} onDismiss={() => setNotice(null)}>{notice.text}</NotificationBanner> : null}
      {held.length ? (
        <ul aria-label="Your temporary roles" className="space-y-1 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm">
          {held.map((entry) => <li key={entry.id}>{entry.started ? "You have" : "You will have"} the role <span className="font-semibold">{roleLabel(entry.role)}</span> {periodLabel(entry)}.</li>)}
        </ul>
      ) : null}
      {open.length ? (
        <form className="space-y-3" onSubmit={(event) => void submit(event)}>
          <FormField label="Role you need" htmlFor="access-role">
            <Select id="access-role" required value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="">Choose a role</option>
              {open.map((name) => <option key={name} value={name}>{roleLabel(name)}</option>)}
            </Select>
          </FormField>
          <FormField label="Why you need it" htmlFor="access-reason">
            <Textarea id="access-reason" required maxLength={LONGEST_TEXT} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </FormField>
          <DateField label="Until (optional)" hint="Leave empty if you need it for good." fieldClassName="max-w-xs" min={today()} value={until} onChange={(event) => setUntil(event.target.value)} />
          <Button type="submit" disabled={busy || !role || !reason.trim()}>Ask for access</Button>
        </form>
      ) : requests.length === 0 ? (
        <EmptyState title="No roles to ask for" description="Ask your society's administrator if you need more access." />
      ) : null}
      {requests.length ? (
        <ul aria-label="Your access requests" className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
          {requests.map((request) => (
            <li key={request.id} className="space-y-1.5 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{roleLabel(request.role)}</span>
                <Badge variant={STATUS[request.status].variant}>{STATUS[request.status].label}</Badge>
              </div>
              <p className="break-words">{request.reason}</p>
              <p className="text-[var(--muted-foreground)]">Asked {dayLabel(request.askedAt)}{request.status !== "APPROVED" && request.until ? `, needed until ${dayLabel(request.until)}` : ""}</p>
              <Decision request={request} />
              {request.status === "PENDING" ? (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void run("Your request was withdrawn.", () => client.withdrawRequest(request.id))}>Withdraw</Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Everyone's requests in the society, for whoever decides them. */
export function AccessRequestsPanel({ client, onApproved }: { client: AccessRequestsClient; onApproved?: () => void }) {
  const [openOnly, setOpenOnly] = useState(true);
  const [page, setPage] = useState(0);
  const [found, setFound] = useState<AccessRequestPage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState("");
  const [deciding, setDeciding] = useState<{ request: AccessRequest; approve: boolean } | null>(null);

  useEffect(() => {
    let current = true;
    setError("");
    client.getRequests(openOnly, page)
      .then((result) => {
        if (!current) return;
        // Deciding the last one on a page leaves it empty.
        if (result.content.length === 0 && page > 0) setPage(page - 1);
        else setFound(result);
      })
      .catch((cause: unknown) => { if (current) { setFound(null); setError(messageOf(cause)); } });
    return () => { current = false; };
  }, [client, openOnly, page, attempt]);

  return (
    <div className="space-y-4">
      <label className="block max-w-sm space-y-1.5 text-sm font-medium">Show
        <Select value={openOnly ? "open" : "all"} onChange={(event) => { setOpenOnly(event.target.value === "open"); setPage(0); }}>
          <option value="open">Waiting for a decision</option>
          <option value="all">Every request</option>
        </Select>
      </label>
      {done ? <NotificationBanner variant="success" onDismiss={() => setDone("")}>{done}</NotificationBanner> : null}
      {error ? (
        <NotificationBanner variant="error" title="The requests could not be loaded">
          {error} <button type="button" className="font-medium underline" onClick={() => setAttempt(attempt + 1)}>Try again</button>
        </NotificationBanner>
      ) : null}
      {!found && !error ? <div className="grid min-h-40 place-items-center"><Spinner label="Loading requests" /></div> : null}
      {found?.content.length === 0 ? (
        <EmptyState title={openOnly ? "Nothing to decide" : "No requests yet"} description="When someone asks for a role, it appears here." />
      ) : null}
      {found?.content.length ? (
        <ul aria-label="Access requests" className="space-y-3">
          {found.content.map((request) => (
            <li key={request.id} className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{request.personName ?? "Someone who has left"} asks for {roleLabel(request.role)}</span>
                <Badge variant={STATUS[request.status].variant}>{STATUS[request.status].label}</Badge>
              </div>
              <p className="break-words">{request.reason}</p>
              <p className="text-[var(--muted-foreground)]">
                Asked {dayLabel(request.askedAt)}{request.status !== "APPROVED" && request.until ? `, needed until ${dayLabel(request.until)}` : ""}. Has now: {request.currentRoles.length ? request.currentRoles.map(roleLabel).join(", ") : "no other role"}
              </p>
              <Decision request={request} />
              {request.status === "PENDING" ? (
                <div className="flex gap-2 pt-1">
                  <Button size="sm" aria-label={`Approve ${asked(request)}`} onClick={() => setDeciding({ request, approve: true })}>Approve</Button>
                  <Button size="sm" variant="outline" aria-label={`Decline ${asked(request)}`} onClick={() => setDeciding({ request, approve: false })}>Decline</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {found && found.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>Page {found.page + 1} of {found.totalPages}, {found.totalElements} requests</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={page + 1 >= found.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      ) : null}
      {deciding ? (
        <DecisionDialog
          {...deciding}
          client={client}
          onClose={() => setDeciding(null)}
          onDone={(until) => {
            const { request, approve } = deciding;
            setDeciding(null);
            setDone(`${request.personName ?? "The person"} ${approve ? "now has" : "was not given"} the role ${roleLabel(request.role)}${until ? ` until ${dayLabel(until)}` : ""}.`);
            setAttempt((count) => count + 1);
            if (approve) onApproved?.();
          }}
        />
      ) : null}
    </div>
  );
}

function DecisionDialog({ request, approve, client, onClose, onDone }: {
  request: AccessRequest; approve: boolean; client: AccessRequestsClient; onClose: () => void; onDone: (until: string | null) => void;
}) {
  const [note, setNote] = useState("");
  // A day that has passed while the request waited is no longer a choice to start from.
  const wanted = request.until && request.until >= today() ? request.until : "";
  const [limited, setLimited] = useState(Boolean(request.until));
  const [until, setUntil] = useState(wanted);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const person = request.personName ?? "this person";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await (approve ? client.approveRequest(request.id, note.trim(), limited ? until : null) : client.declineRequest(request.id, note.trim()));
      onDone(approve && limited ? until : null);
    } catch (cause) {
      setError(messageOf(cause));
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={approve ? `Give ${person} the role ${roleLabel(request.role)}?` : `Decline ${person}'s request?`}>
      <form className="space-y-4 text-left" onSubmit={(event) => void submit(event)}>
        {approve ? (
          <>
            <FormField label="How long" htmlFor="access-length">
              <Select id="access-length" value={limited ? "until" : "permanent"} onChange={(event) => setLimited(event.target.value === "until")}>
                <option value="permanent">Permanent</option>
                <option value="until">Until a date</option>
              </Select>
            </FormField>
            {limited ? <DateField label="Last day" required min={today()} value={until} onChange={(event) => setUntil(event.target.value)} /> : null}
          </>
        ) : null}
        {approve && !limited && request.replacesOwnPermissions ? (
          <NotificationBanner variant="warning">
            {person} also has permissions given to them individually. Approving removes those, and they get only what their roles allow.
          </NotificationBanner>
        ) : null}
        <FormField label="Note to the person (optional)" htmlFor="access-note">
          <Textarea id="access-note" maxLength={LONGEST_TEXT} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        </FormField>
        {error ? <NotificationBanner variant="error">{error}</NotificationBanner> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant={approve ? "primary" : "danger"} disabled={busy || (approve && limited && !until)}>{approve ? "Approve" : "Decline"}</Button>
        </div>
      </form>
    </Modal>
  );
}
