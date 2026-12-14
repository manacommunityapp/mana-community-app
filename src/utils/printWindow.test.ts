import { describe, expect, it, vi } from "vitest";
import { wirePrintWindow } from "./printWindow";

function fakeWindow(readyState: "complete" | "loading") {
  const listeners: Record<string, () => void> = {};
  const button = (name: string) => [{ addEventListener: (_: string, fn: () => void) => void (listeners[name] = fn) }];
  const win = {
    print: vi.fn(),
    close: vi.fn(),
    setTimeout: (fn: () => void) => fn(),
    addEventListener: (_: string, fn: () => void) => void (listeners.load = fn),
    document: {
      readyState,
      querySelectorAll: (selector: string) => button(selector === "[data-print]" ? "print" : "close"),
    },
  };
  return { win: win as unknown as Window, spies: win, listeners };
}

describe("wirePrintWindow", () => {
  it("connects the print and close buttons", () => {
    const { win, spies, listeners } = fakeWindow("complete");
    wirePrintWindow(win);
    expect(spies.print).not.toHaveBeenCalled();
    listeners.print();
    listeners.close();
    expect(spies.print).toHaveBeenCalledTimes(1);
    expect(spies.close).toHaveBeenCalledTimes(1);
  });

  it("prints by itself once the page has loaded", () => {
    const { win, spies, listeners } = fakeWindow("loading");
    wirePrintWindow(win, { autoPrintAfterMs: 400 });
    expect(spies.print).not.toHaveBeenCalled();
    listeners.load();
    expect(spies.print).toHaveBeenCalledTimes(1);
  });
});
