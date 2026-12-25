import { test, expect } from "@playwright/test";
import { batches, timeFor } from "./support/batches";
import { PEOPLE, signIn, signedOut, type Mood } from "./support/fake-server";
import { SCREENS } from "./support/route-manifest";
import { CRASHED, expectLoaded, expectNotCrashed, goInApp, NO_MODULE, NO_PERMISSION, open, screenBody, watchForErrors, watchRequests } from "./support/screen";

// Every screen in the app opens and stays up: in a community with no data yet, and while the server
// is not answering. This is the safety net for screens that have no test of their own.
//
// Private screens are walked in small batches inside one signed-in page, the way menu links work.
// Every screen of a batch is checked and named, even when an earlier one failed.

const MOODS: Record<Mood, string> = {
  empty: "with no data yet",
  down: "while the server is down",
};

const own = SCREENS.filter((screen) => !screen.redirectTo);

test.describe("every public page opens", () => {
  for (const screen of own.filter((candidate) => candidate.isPublic)) {
    test(screen.pattern, async ({ page }) => {
      const errors = watchForErrors(page);
      await signedOut(page);
      await open(page, screen.url);
      await expectNotCrashed(page, errors);
    });
  }
});

for (const mood of Object.keys(MOODS) as Mood[]) {
  test.describe(`every screen opens ${MOODS[mood]}`, () => {
    for (const batch of batches(own.filter((candidate) => !candidate.isPublic))) {
      test(batch.title, async ({ page }) => {
        test.setTimeout(timeFor(batch));
        const errors = watchForErrors(page);
        const settle = watchRequests(page);
        await signIn(page, PEOPLE.superAdmin, mood);
        await open(page, "/terms");

        for (const screen of batch.screens) {
          await test.step(screen.pattern, async () => {
            // A page without menus in between, so nothing left over is taken for this screen.
            await goInApp(page, "/terms");
            await expect(page.locator("main")).toHaveCount(0);
            errors.length = 0;

            await goInApp(page, screen.url);
            await expectLoaded(page, screen.pattern);
            await settle();

            const seen = await page.locator("#root").innerText();
            const problem = CRASHED.test(seen)
              ? `crashed: ${errors[0] ?? "nothing was logged"}`
              : errors.length
                ? `reported an error: ${errors[0]}`
                : (await screenBody(page).innerText()).includes(NO_MODULE) || (await screenBody(page).innerText()).includes(NO_PERMISSION)
                  ? "was refused to a super admin"
                  : new URL(page.url()).pathname === "/login"
                    ? "sent back to sign-in"
                    : "opened";
            expect.soft(`${screen.pattern} ${problem}`).toBe(`${screen.pattern} opened`);
          });
        }
      });
    }
  });
}
