import { useCallback, useEffect, useState } from "react";
import { dayLabel, messageOf, roleLabel, runsTheSociety, today, type AccessReview, type AccessReviewItem, type AccessReviewOverview } from "../lib/accessControl";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { DateField } from "./DateField";
import { DialogForm } from "./DialogForm";
import { EmptyState } from "./EmptyState";
import { Select } from "./Input";
import { NotificationBanner } from "./NotificationBanner";
import { Spinner } from "./Spinner";

export interface AccessReviewsClient {
  getReviews(): Promise<AccessReviewOverview>;
  /** @param dueOn the last day to decide, such as 2027-01-31; two weeks from now when null */
  startReview(dueOn: string | null): Promise<AccessReviewOverview>;
  /** @param everyMonths 3, 6 or 12; null for no reviews by themselves */
  scheduleReviews(everyMonths: number | null): Promise<AccessReviewOverview>;
  getReviewItems(reviewId: number): Promise<AccessReviewItem[]>;
  /** Keeps, or takes away at once, what these items are about. */
  decideReview(reviewId: number, items: number[], keep: boolean): Promise<AccessReviewOverview>;
  finishReview(reviewId: number): Promise<AccessReviewOverview>;
}

const DECISIONS = {
  KEEP: { label: "Kept", variant: "success" },
  REMOVE: { label: "Removed", variant: "danger" },
  GONE: { label: "Already gone", variant: "default" },
} as const;

/** What the item is about: "Treasurer" or "Individual permissions". */
export function reviewedLabel(item: Pick<AccessReviewItem, "role">): string {
  return item.role === null ? "Individual permissions" : roleLabel(item.role);
}

export function reviewResult(review: Pick<AccessReview, "kept" | "removed" | "open">): string {
  return `${review.kept} kept, ${review.removed} removed${review.open ? `, ${review.open} not decided and left as they were` : ""}`;
}

type Step = { kind: "start" } | { kind: "finish"; review: AccessReview } | { kind: "remove"; review: AccessReview; item: AccessReviewItem };

export function AccessReviewsPanel({ client, onRemoved }: { client: AccessReviewsClient; onRemoved?: () => void }) {
  const [overview, setOverview] = useState<AccessReviewOverview | null>(null);
  const [past, setPast] = useState<AccessReview | null>(null);
  const [items, setItems] = useState<AccessReviewItem[] | null>(null);
  const [openOnly, setOpenOnly] = useState(true);
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const review = past ?? overview?.current ?? null;
  const reviewId = review?.id ?? null;

  useEffect(() => {
    let current = true;
    setError("");
    client.getReviews()
      .then((found) => { if (current) setOverview(found); })
      .catch((cause: unknown) => { if (current) setError(messageOf(cause)); });
    return () => { current = false; };
  }, [client, attempt]);

  useEffect(() => { setItems(null); }, [reviewId]);
  // Every answer from the server brings a new overview, and with it the list as it is now.
  useEffect(() => {
    if (reviewId === null) return;
    let current = true;
    client.getReviewItems(reviewId)
      .then((found) => { if (current) setItems(found); })
      .catch((cause: unknown) => { if (current) setError(messageOf(cause)); });
    return () => { current = false; };
  }, [client, reviewId, overview]);

  const accept = useCallback((next: AccessReviewOverview, text: string) => {
    setOverview(next);
    setDone(text);
    setError("");
  }, []);

  async function change(action: () => Promise<AccessReviewOverview>, text: (next: AccessReviewOverview) => string) {
    setBusy(true);
    try {
      const next = await action();
      accept(next, text(next));
    } catch (cause) {
      setDone("");
      setError(messageOf(cause));
    }
    setBusy(false);
  }

  const finished = (next: AccessReviewOverview, text: string) => (next.current ? text : `${text} That was the last one, so the review is finished.`);

  if (!overview && !error) return <div className="grid min-h-40 place-items-center"><Spinner label="Loading reviews" /></div>;

  const shown = items?.filter((item) => past || !openOnly || (item.decision === null && item.held)) ?? null;
  return (
    <div className="space-y-4">
      {done ? <NotificationBanner variant="success" onDismiss={() => setDone("")}>{done}</NotificationBanner> : null}
      {error ? (
        <NotificationBanner variant="error">
          {error} <button type="button" className="font-medium underline" onClick={() => setAttempt(attempt + 1)}>Load again</button>
        </NotificationBanner>
      ) : null}

      {overview && !review ? (
        <EmptyState
          title="No review is open"
          description="A review lists everyone with a role beyond resident or vendor, and you decide who keeps it. Nothing is taken away unless you say so."
          action={<Button onClick={() => setStep({ kind: "start" })}>Start a review</Button>}
        />
      ) : null}

      {review ? (
        <section aria-label="Access review" className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold">
                {review.finishedAt ? `Review finished ${dayLabel(review.finishedAt)}` : `Decide by ${dayLabel(review.dueOn)}`}
              </h2>
              <p className="text-sm text-[var(--muted-foreground)]">
                {review.finishedAt ? `${reviewResult(review)}.` : `${review.open} to decide, ${review.kept} kept, ${review.removed} removed. ${review.startedBy ? `Started by ${review.startedBy}` : "Started automatically"} ${dayLabel(review.startedAt)}.`}
              </p>
            </div>
            {past ? <Button size="sm" variant="outline" onClick={() => setPast(null)}>Close</Button>
              : <Button size="sm" variant="outline" onClick={() => setStep({ kind: "finish", review })}>Finish review</Button>}
          </div>
          {past ? null : (
            <label className="block max-w-sm space-y-1.5 text-sm font-medium">Show
              <Select value={openOnly ? "open" : "all"} onChange={(event) => setOpenOnly(event.target.value === "open")}>
                <option value="open">Still to decide</option>
                <option value="all">Everything in this review</option>
              </Select>
            </label>
          )}
          {!shown && !error ? <div className="grid min-h-24 place-items-center"><Spinner label="Loading the list" /></div> : null}
          {shown?.length === 0 ? <EmptyState title="Nothing left to decide" /> : null}
          {shown?.length ? (
            <ul aria-label="Roles in this review" className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
              {shown.map((item) => (
                <ReviewRow
                  key={item.id}
                  item={item}
                  busy={busy}
                  onKeep={review.finishedAt ? undefined : () => void change(() => client.decideReview(review.id, [item.id], true), (next) => finished(next, `${item.personName ?? "This person"} keeps: ${reviewedLabel(item)}.`))}
                  onRemove={review.finishedAt ? undefined : () => setStep({ kind: "remove", review, item })}
                />
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {overview ? (
        <label className="block max-w-sm space-y-1.5 text-sm font-medium">Start reviews automatically
          <Select
            value={String(overview.everyMonths ?? "")}
            disabled={busy}
            onChange={(event) => {
              const months = event.target.value ? Number(event.target.value) : null;
              void change(() => client.scheduleReviews(months), (next) => (next.nextOn ? `The next review starts on ${dayLabel(next.nextOn)}.` : "Reviews no longer start automatically."));
            }}
          >
            <option value="">Never</option>
            <option value="3">Every 3 months</option>
            <option value="6">Every 6 months</option>
            <option value="12">Every year</option>
          </Select>
          {overview.nextOn ? <span className="block font-normal text-[var(--muted-foreground)]">Next on {dayLabel(overview.nextOn)}. All administrators are told.</span> : null}
        </label>
      ) : null}

      {overview?.past.length ? (
        <section aria-label="Finished reviews" className="space-y-2">
          <h2 className="text-sm font-semibold">Finished reviews</h2>
          <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--card)]">
            {overview.past.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold">{dayLabel(entry.finishedAt ?? entry.startedAt)}{entry.finishedBy ? `, by ${entry.finishedBy}` : ""}</p>
                  <p className="text-[var(--muted-foreground)]">{reviewResult(entry)}</p>
                </div>
                <Button size="sm" variant="outline" aria-label={`Details of the review finished ${dayLabel(entry.finishedAt ?? entry.startedAt)}`} aria-pressed={past?.id === entry.id} onClick={() => setPast(entry)}>Details</Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {step ? (
        <StepDialog
          step={step}
          client={client}
          onClose={() => setStep(null)}
          onDone={(next, text) => {
            setStep(null);
            accept(next, step.kind === "remove" ? finished(next, text) : text);
            if (step.kind === "remove") onRemoved?.();
          }}
        />
      ) : null}
    </div>
  );
}

function ReviewRow({ item, busy, onKeep, onRemove }: { item: AccessReviewItem; busy: boolean; onKeep?: () => void; onRemove?: () => void }) {
  const what = `${reviewedLabel(item)} of ${item.personName ?? "someone who has left"}`;
  const finished = !onKeep;
  // What someone holds is as of today, which says nothing about a review of the past.
  const also = finished ? [] : item.otherRoles;
  const gone = item.decision === "REMOVE" || item.decision === "GONE" || !item.held;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
      <div className="min-w-0 space-y-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{item.personName ?? "Someone who has left"}: {reviewedLabel(item)}</span>
          {runsTheSociety(item.role) ? <Badge variant="warning">Full access</Badge> : null}
          {item.accountOff ? <Badge variant="warning">Account switched off</Badge> : null}
          {item.decision ? <Badge variant={DECISIONS[item.decision].variant}>{DECISIONS[item.decision].label}</Badge>
            : finished ? <Badge>Not decided</Badge> : !item.held ? <Badge>{DECISIONS.GONE.label}</Badge> : null}
        </p>
        {item.home || also.length ? (
          <p className="text-[var(--muted-foreground)]">
            {[item.home, also.length ? `Also has: ${also.map(roleLabel).join(", ")}` : ""].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        {item.permissions.length && !finished ? <p className="break-words text-[var(--muted-foreground)]">{item.permissions.join(", ")}</p> : null}
        {item.decidedBy && item.decidedAt ? <p className="text-[var(--muted-foreground)]">Decided by {item.decidedBy} {dayLabel(item.decidedAt)}</p> : null}
        {item.mine && !gone && !item.decision && !finished ? <p className="text-[var(--muted-foreground)]">This is you, so another administrator has to decide it.</p> : null}
      </div>
      {!finished && !gone && !item.mine ? (
        <div className="flex gap-2">
          {item.decision === "KEEP" ? null : <Button size="sm" disabled={busy} aria-label={`Keep: ${what}`} onClick={onKeep}>Keep</Button>}
          <Button size="sm" variant="outline" disabled={busy} aria-label={`Remove: ${what}`} onClick={onRemove}>Remove</Button>
        </div>
      ) : null}
    </li>
  );
}

function StepDialog({ step, client, onClose, onDone }: {
  step: Step; client: AccessReviewsClient; onClose(): void; onDone(next: AccessReviewOverview, text: string): void;
}) {
  const [dueOn, setDueOn] = useState(() => today(14));
  if (step.kind === "start") {
    return (
      <DialogForm title="Start an access review" action="Start review" disabled={!dueOn} onClose={onClose} onSubmit={async () => onDone(await client.startReview(dueOn), "The review has started. All administrators are told.")}>
        <p className="text-sm text-[var(--muted-foreground)]">It lists every role as it is held now. What nobody decides stays as it is.</p>
        <DateField label="Decide by" required min={today()} max={today(90)} value={dueOn} onChange={(event) => setDueOn(event.target.value)} />
      </DialogForm>
    );
  }
  if (step.kind === "finish") {
    return (
      <DialogForm title="Finish this review?" action="Finish review" onClose={onClose} onSubmit={async () => onDone(await client.finishReview(step.review.id), "The review is finished.")}>
        <p className="text-sm">{step.review.open ? `${step.review.open} not decided yet. They stay as they are.` : "Everything is decided."}</p>
      </DialogForm>
    );
  }
  const { review, item } = step;
  const person = item.personName ?? "this person";
  return (
    <DialogForm
      title={item.role === null ? `Remove the individual permissions of ${person}?` : `Remove ${reviewedLabel(item)} from ${person}?`}
      action="Remove"
      danger
      onClose={onClose}
      onSubmit={async () => onDone(await client.decideReview(review.id, [item.id], false), item.role === null ? `${person} no longer has individual permissions.` : `${person} no longer has the role ${reviewedLabel(item)}.`)}
    >
      <p className="text-sm">{item.role === null ? "This happens at once. They keep what their roles allow." : "This happens at once. Their other roles stay."} They are told.</p>
      {runsTheSociety(item.role) ? (
        <NotificationBanner variant="warning">{person} will no longer be able to run the society. To undo this, make them an administrator again under People.</NotificationBanner>
      ) : null}
      {item.replacesOwnPermissions ? (
        <NotificationBanner variant="warning">{person} also has permissions given to them individually. Removing the role removes those too.</NotificationBanner>
      ) : null}
    </DialogForm>
  );
}
