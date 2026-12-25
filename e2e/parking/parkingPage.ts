import type { Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

export type Answer = { status?: number; json: unknown };
export const refused = (status: number, message: string): Answer => ({ status, json: { status, message } });

/** Signs in and answers the parking requests listed; "METHOD /path-ending" picks the request. */
export async function openParking(page: Page, path: string, answers: Record<string, Answer>, roles = ["ADMIN"]) {
  const user = {
    ...MOCK_USER_WITH_PROFILE,
    role: roles[0],
    roles,
    enabledModules: [...MOCK_USER_WITH_PROFILE.enabledModules, "PARKING", "PARKING_MGMT", "VISITORS"],
    permissions: [...MOCK_USER_WITH_PROFILE.permissions, "View Admin", "View Parking", "Manage Parking"],
  };
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), user);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: MOCK_TOKEN, user } }));
  await page.route(/\/api\/users\/(me|profile)/, (route) => route.fulfill({ json: user }));
  await page.route("**/api/community/modules**", (route) => route.fulfill({ json: user.enabledModules }));
  await page.route("**/api/menu-permissions**", (route) => route.fulfill({ json: user.permissions }));
  const sent: { request: string; body: unknown }[] = [];
  await page.route(/\/api\/parking(-ev)?\//, (route) => {
    const url = new URL(route.request().url());
    const request = `${route.request().method()} ${url.pathname.replace(/^\/api\/parking(-ev)?/, "")}`;
    sent.push({ request: request + url.search, body: route.request().postDataJSON() });
    return route.fulfill(answers[request] ?? { json: [] });
  });
  await page.goto(path);
  return sent;
}
