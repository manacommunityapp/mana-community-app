import { test, expect, type Page } from "@playwright/test";
import { batches, timeFor } from "./support/batches";
import { PEOPLE, signIn, signedOut } from "./support/fake-server";
import { SCREENS, type Guard, type Screen } from "./support/route-manifest";
import { NO_MODULE, NO_PERMISSION, goInApp, open, screenBody } from "./support/screen";

// The other half of `all-screens.spec.ts`: the same screens stay closed to people who should not
// see them. What each screen needs is read from the route files, so a guard that stops working, or
// a new guarded screen, is covered without touching this file.
//
// Each test signs in once and walks through a batch of screens, all checked even when one fails.

const needsModule = (guard: Guard) => !!guard.requiredModule || !!guard.anyModules?.length;
const needsPermission = (guard: Guard) =>
  !!guard.permission || !!guard.anyPermissions?.length || !!guard.anyRoles || !!guard.superAdminOnly || !!guard.adminOnly || !!guard.sportsAdminOnly || !!guard.vendorOnly;

const own = SCREENS.filter((screen) => !screen.redirectTo);

async function expectAllRefused(page: Page, screens: Screen[], message: string) {
  await open(page, screens[0].url);
  for (const screen of screens) {
    await test.step(screen.pattern, async () => {
      // Every refusal reads the same, so clear the last one first or it would count for this screen.
      await goInApp(page, "/terms");
      await expect(page.locator("#root")).not.toContainText(message);
      await goInApp(page, screen.url);
      await expect.soft(screenBody(page), `${screen.pattern} should be closed`).toContainText(message);
    });
  }
}

test.describe("signed out, every private screen asks you to sign in", () => {
  for (const batch of batches(own.filter((screen) => !screen.isPublic))) {
    test(batch.title, async ({ page }) => {
      test.setTimeout(timeFor(batch));
      await signedOut(page);
      await open(page, "/login");
      for (const screen of batch.screens) {
        await test.step(screen.pattern, async () => {
          await goInApp(page, screen.url);
          // Signing in must bring them back to the screen they asked for.
          const expected = screen.url === "/" ? "/login" : `/login?redirect=${encodeURIComponent(screen.url)}`;
          await expect.soft(page, `${screen.pattern} should ask for a sign-in`).toHaveURL(expected);
        });
      }
    });
  }
});

test.describe("a module the community has switched off stays closed", () => {
  for (const batch of batches(own.filter((screen) => screen.guards.some(needsModule)))) {
    test(batch.title, async ({ page }) => {
      test.setTimeout(timeFor(batch));
      await signIn(page, PEOPLE.residentWithoutModules);
      await expectAllRefused(page, batch.screens, NO_MODULE);
    });
  }
});

test.describe("a resident without the permission is refused", () => {
  for (const batch of batches(own.filter((screen) => screen.guards.some(needsPermission)))) {
    test(batch.title, async ({ page }) => {
      test.setTimeout(timeFor(batch));
      await signIn(page, PEOPLE.residentWithoutPermissions);
      await expectAllRefused(page, batch.screens, NO_PERMISSION);
    });
  }
});
