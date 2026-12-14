/**
 * Print pop-ups are written by this app and inherit its content security policy, which blocks
 * inline handlers and scripts. So their buttons and printing are wired from here.
 *
 * Mark buttons with `data-print` or `data-close`.
 */
export function wirePrintWindow(win: Window, { autoPrintAfterMs }: { autoPrintAfterMs?: number } = {}): void {
  win.document.querySelectorAll("[data-print]").forEach((el) => el.addEventListener("click", () => win.print()));
  win.document.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", () => win.close()));
  if (autoPrintAfterMs == null) return;

  const print = () => win.setTimeout(() => win.print(), autoPrintAfterMs);
  // Wait for images such as QR codes before printing.
  if (win.document.readyState === "complete") print();
  else win.addEventListener("load", print, { once: true });
}
