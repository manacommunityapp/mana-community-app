import { expect, type Page } from "@playwright/test";

/** What the error screens and the access guards say. */
export const CRASHED = /Something went wrong|This section encountered an error|Page Not Found|Unexpected Application Error/i;
export const NO_MODULE = "Module Not Available";
export const NO_PERMISSION = "Access Denied";
const STILL_LOADING = /^\s*(Loading\.*|Verifying your access…?)\s*$/;

/** Collects what the page itself reports as broken. Call it before opening the page. */
export function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 300)));
  page.on("console", (entry) => {
    // A crash inside a screen is caught by React, which logs it instead of raising it.
    if (entry.type() === "error" && /\b(TypeError|ReferenceError|RangeError)\b/.test(entry.text())) errors.push(entry.text().slice(0, 300));
  });
  return errors;
}

/** The part of the page that belongs to the screen, without the menus around it. */
export function screenBody(page: Page) {
  return page.locator("main").first().or(page.locator("#root")).first();
}

/** Opens an address and waits until the screen has finished loading. */
export async function open(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await expect
    .poll(async () => {
      const text = await page.evaluate(() => (document.querySelector("main") ?? document.querySelector("#root"))?.textContent ?? "");
      return text.trim() !== "" && !STILL_LOADING.test(text);
    }, { message: `${url} never finished loading`, timeout: 30_000 })
    .toBe(true);
  // Let the first answers arrive and be drawn. Some screens keep asking, so this does not wait forever.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
}

export async function expectNotCrashed(page: Page, errors: string[]): Promise<void> {
  const crashed = await page.getByText(CRASHED).count();
  expect(crashed, `the screen crashed: ${errors[0] ?? "nothing was logged"}`).toBe(0);
  expect(errors, "the page reported errors").toEqual([]);
}

/** Moves to another address the way a menu link does, without loading the app again. */
export async function goInApp(page: Page, url: string): Promise<void> {
  await page.evaluate((to) => {
    history.pushState({}, "", to);
    dispatchEvent(new PopStateEvent("popstate", { state: {} }));
  }, url);
}

/** Waits until the page has asked for nothing for a moment. Works after `goInApp`, unlike "networkidle". */
export function watchRequests(page: Page) {
  let waiting = 0;
  let last = Date.now();
  const change = (by: number) => () => {
    waiting = Math.max(0, waiting + by);
    last = Date.now();
  };
  page.on("request", change(1));
  page.on("requestfinished", change(-1));
  page.on("requestfailed", change(-1));
  return async function settle(quietFor = 400, atMost = 6_000) {
    const start = Date.now();
    last = start;
    while (Date.now() - start < atMost && (waiting > 0 || Date.now() - last < quietFor)) await page.waitForTimeout(50);
  };
}

/** Waits until the screen inside the menus has drawn something other than "Loading". */
export async function expectLoaded(page: Page, name: string): Promise<void> {
  await expect
    .poll(async () => {
      const text = await page.evaluate(() => document.querySelector("main")?.textContent ?? document.querySelector("#root")?.textContent ?? "");
      return text.trim() !== "" && !STILL_LOADING.test(text);
    }, { message: `${name} never finished loading`, timeout: 20_000 })
    .toBe(true);
}
