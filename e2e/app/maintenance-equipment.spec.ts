import { test, expect, type Page } from "@playwright/test";
import { PEOPLE, isApi, signIn } from "./support/fake-server";
import { expectNotCrashed, open, watchForErrors } from "./support/screen";

// The generator and water pages show what the server holds and nothing else: an empty community
// looks empty, a failed request looks failed, and a refused save is never reported as saved.

const GENERATOR_PAGE = "/community/generator-maintenance";
const WATER_PAGE = "/community/water-maintenance";

const generator = {
  id: 7,
  name: "Test generator",
  makeModel: "Test model",
  serialNumber: "SN-1",
  capacityKva: 125,
  location: null,
  fuelTankCapacityLiters: 400,
  currentFuelLiters: 210.5,
  totalRunHours: 42.25,
  lastServiceHours: 0,
  serviceIntervalHours: 250,
  batteryVoltage: null,
  coolantTempCelsius: null,
  oilPressureBar: null,
  status: "STANDBY",
  amcVendor: null,
};
const tank = {
  id: 3,
  name: "Test sump",
  tankType: "UG_RAW",
  location: null,
  capacityLiters: 50000,
  currentLevelLiters: 20000,
  lowLevelThresholdLiters: 10000,
  sensorStatus: "OFFLINE",
};
const pump = {
  id: 4,
  name: "Test pump",
  pumpType: "TRANSFER_PUMP",
  location: null,
  ratedKw: 5.5,
  dutyCycleHours: 4,
  totalRunHours: 12,
  status: "STANDBY",
  isDutyPump: false,
  motorHealthRating: null,
};
const overview = {
  totalCapacityLiters: 0,
  currentStorageLiters: 0,
  currentStoragePercentage: 0,
  totalTankersThisMonth: 0,
  totalTankerExpenditureThisMonth: 0,
  totalPumpsCount: 0,
  runningPumpsCount: 0,
  lowStorageAlert: true,
};

type Answer = { status?: number; json: unknown };

/** Answers one maintenance address, by the end of its path. The answer is worked out per request. */
async function answer(page: Page, method: string, path: string, reply: () => Answer) {
  await page.route((url) => isApi(url) && url.pathname.endsWith(path), (route) =>
    route.request().method() === method ? route.fulfill(reply()) : route.fallback(),
  );
}

test.beforeEach(async ({ page }) => {
  await signIn(page, PEOPLE.superAdmin);
  await answer(page, "GET", "/water-maintenance/overview", () => ({ json: overview }));
});

test("a community without equipment sees none", async ({ page }) => {
  const errors = watchForErrors(page);
  await open(page, GENERATOR_PAGE);
  await expect(page.getByText("No generators registered yet")).toBeVisible();

  await open(page, WATER_PAGE);
  await expect(page.getByText("No storage tanks registered yet")).toBeVisible();
  await expect(page.getByText("No tests yet")).toBeVisible();
  await expect(page.getByText(/CRITICAL/)).toHaveCount(0);
  await page.getByRole("button", { name: /Pump House & HYPN/ }).click();
  await expect(page.getByText("No pumps registered yet").last()).toBeVisible();
  await expectNotCrashed(page, errors);
});

test("a failed request is shown as a failure and can be tried again", async ({ page }) => {
  let down = true;
  await answer(page, "GET", "/generator-maintenance/generators", () => (down ? { status: 503, json: {} } : { json: [generator] }));
  await answer(page, "GET", "/water-maintenance/tanks", () => (down ? { status: 503, json: {} } : { json: [tank] }));
  await answer(page, "GET", `/tanks/${tank.id}/cleaning`, () => ({ json: [] }));

  for (const [url, name] of [[GENERATOR_PAGE, generator.name], [WATER_PAGE, tank.name]]) {
    down = true;
    await open(page, url);
    const problem = page.getByRole("alert").filter({ hasText: "These records could not be loaded" });
    await expect(problem).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/registered yet/)).toHaveCount(0);
    down = false;
    await problem.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText(name).first()).toBeVisible();
    await expect(problem).toHaveCount(0);
  }
});

test("readings nobody recorded are shown as not recorded", async ({ page }) => {
  const errors = watchForErrors(page);
  await answer(page, "GET", "/generator-maintenance/generators", () => ({ json: [generator] }));
  await answer(page, "GET", "/water-maintenance/pumps", () => ({ json: [pump] }));

  await open(page, GENERATOR_PAGE);
  const battery = page.locator("div.bg-white", { hasText: "Cranking Battery" }).last();
  await expect(battery.getByText("Not recorded")).toHaveCount(3);
  await expect(page.getByText("No helpline number recorded.")).toBeVisible();

  await open(page, WATER_PAGE);
  await page.getByRole("button", { name: /Pump House & HYPN/ }).click();
  await expect(page.getByText("Motor Health").locator("..")).toContainText("Not recorded");
  await expectNotCrashed(page, errors);
});

test("a refused run stays in the form until the server accepts it", async ({ page }) => {
  let refuse = true;
  await answer(page, "GET", "/generator-maintenance/generators", () => ({ json: [generator] }));
  await answer(page, "POST", "/generator-maintenance/runs", () =>
    refuse ? { status: 400, json: { message: "The run overlaps another one" } } : { json: { id: 1, generator } },
  );
  await open(page, GENERATOR_PAGE);
  await page.getByRole("button", { name: "Log Run" }).click();

  const form = page.locator("form");
  await form.locator('input[type="datetime-local"]').nth(0).fill("2026-05-20T10:00");
  await form.locator('input[type="datetime-local"]').nth(1).fill("2026-05-20T11:30");
  const numbers = form.locator('input[type="number"]');
  await expect(numbers.nth(0)).toHaveValue("210.5");
  await numbers.nth(1).fill("190.25");
  await numbers.nth(2).fill("70");
  await form.getByRole("button", { name: "Save Run Log" }).click();

  await expect(page.getByText(/The run was not saved\. The run overlaps another one/)).toBeVisible();
  await expect(numbers.nth(1)).toHaveValue("190.25");
  await expect(page.getByText(/run logged successfully/)).toHaveCount(0);

  refuse = false;
  await form.getByRole("button", { name: "Save Run Log" }).click();
  await expect(page.getByText(/run logged successfully/)).toBeVisible();
  await expect(form).toHaveCount(0);
});

test("a refused water test stays in the form", async ({ page }) => {
  await answer(page, "POST", "/water-maintenance/quality-tests", () => ({ status: 403, json: { message: "Access denied" } }));
  await open(page, WATER_PAGE);
  await page.getByRole("button", { name: "Quality & Potability" }).click();
  await page.getByRole("button", { name: "+ Record Water Test" }).click();
  const form = page.locator("form");
  for (const [index, value] of ["7.2", "210", "150"].entries()) {
    await expect(form.locator('input[type="number"]').nth(index)).toHaveValue("");
    await form.locator('input[type="number"]').nth(index).fill(value);
  }
  await form.locator('input[type="text"]').fill("Test technician");
  await form.getByRole("button", { name: /Log Test/ }).click();
  await expect(page.getByText(/The water test was not saved\./)).toBeVisible();
  await expect(form).toBeVisible();
});
