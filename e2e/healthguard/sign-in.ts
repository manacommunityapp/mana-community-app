import type { Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

const user = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: [...MOCK_USER_WITH_PROFILE.enabledModules, "HEALTH"],
  permissions: [...MOCK_USER_WITH_PROFILE.permissions, "View Admin"],
};

export async function signIn(page: Page) {
  await injectAuth(page);
  await page.addInitScript((u) => localStorage.setItem("mana_user", JSON.stringify(u)), user);
  await mockAuthRoutes(page);
  await page.route("**/api/auth/**", (route) => route.fulfill({ json: { token: MOCK_TOKEN, user } }));
  await page.route("**/api/users/me", (route) => route.fulfill({ json: user }));
}
