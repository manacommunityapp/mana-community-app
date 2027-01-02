import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  closeOnBackdropClick?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]";

/** What to return to when each open dialog closes, nearest first. */
const returnsTo = new WeakMap<Element, readonly HTMLElement[]>();

/**
 * What has focus now. When that is inside a dialog, this one may be replacing it, so what opened that dialog follows:
 * it is still there when the button that was pressed is gone.
 */
function openedFrom(): readonly HTMLElement[] {
  if (typeof document === "undefined" || !(document.activeElement instanceof HTMLElement) || document.activeElement === document.body) return [];
  const pressed = document.activeElement;
  const around = pressed.closest('[role="dialog"]');
  return [pressed, ...((around && returnsTo.get(around)) ?? [])];
}

/** Focuses the first that is still on the page and takes it. */
function focusFirst(elements: readonly HTMLElement[]) {
  for (const element of elements) {
    if (!element.isConnected) continue;
    element.focus({ preventScroll: true });
    if (document.activeElement === element) return;
  }
}

/** While open, the dialog has the keyboard focus. Closing it gives the focus back to what opened it. */
export function Modal({ open, ...dialog }: ModalProps) {
  return open ? <OpenModal {...dialog} /> : null;
}

function OpenModal({
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnBackdropClick = true,
  className,
}: Omit<ModalProps, "open">) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusedInside = useRef<HTMLElement | null>(null);
  // Read before anything in the dialog can take the focus.
  const [openers] = useState(openedFrom);

  // A layout effect, so that a dialog that is replaced gives the focus back before the next one takes it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    returnsTo.set(dialog, openers);
    // A field with autoFocus has it already. Otherwise the dialog itself takes it, so that its title is read out and
    // Enter does not press anything.
    if (!dialog.contains(document.activeElement)) focusFirst([...(focusedInside.current ? [focusedInside.current] : []), dialog]);
    return () => {
      const active = document.activeElement;
      const inside = dialog.contains(active);
      focusedInside.current = inside ? active as HTMLElement : null;
      // Focus that has moved on by itself stays where it is.
      if (inside || active === document.body) focusFirst(openers);
    };
  }, [openers]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const tabbable = () => [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((element) => element.tabIndex >= 0);

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        // The press would take the focus from the dialog, or from what it is given back to.
        event.preventDefault();
        if (closeOnBackdropClick) onClose();
      }}
    >
      {/* Tabbing past either end of the dialog lands here, and goes on from the other end. */}
      <div tabIndex={0} onFocus={() => focusFirst(tabbable().reverse())} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-xl focus:outline-none",
          SIZE_CLASSES[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="font-heading text-lg font-semibold">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="text-sm text-[var(--muted-foreground)]">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] px-5 py-4">{footer}</div> : null}
      </div>
      <div tabIndex={0} onFocus={() => focusFirst(tabbable())} />
    </div>
  );

  if (typeof document === "undefined") return content;
  return createPortal(content, document.body);
}
