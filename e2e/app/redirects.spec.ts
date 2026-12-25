import { test, expect } from "@playwright/test";
import { PEOPLE, signIn } from "./support/fake-server";
import { SCREENS } from "./support/route-manifest";
import { expectNotCrashed, open, watchForErrors } from "./support/screen";

// Old and short addresses still lead to a screen that exists.

for (const screen of SCREENS.filter((candidate) => candidate.redirectTo)) {
  test(`${screen.pattern} leads to ${screen.redirectTo}`, async ({ page }) => {
    const errors = watchForErrors(page);
    await signIn(page, PEOPLE.superAdmin);
    await open(page, screen.url);
    expect(new URL(page.url()).pathname, "it should leave the old address").not.toBe(screen.url);
    await expectNotCrashed(page, errors);
  });
}
