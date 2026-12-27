import { useState, type FormEvent, type ReactNode } from "react";
import { messageOf } from "../lib/accessControl";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { NotificationBanner } from "./NotificationBanner";

/** A question with one action. It stays open, and says why, when the action fails. */
export function DialogForm({ title, action, danger, disabled, onClose, onSubmit, children }: {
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
