import { test, expect, type Page } from "@playwright/test";
import { openParking, refused, type Answer } from "./parkingPage";

const HUB = "/parking/ev-charging";
const CHARGERS = [
  { id: 3, deviceId: "EAST-3", slotNumber: "E-3", connectorType: "CCS2", maxKwRating: 30, status: "AVAILABLE", lastHeartbeatAt: null },
  { id: 4, deviceId: "EAST-4", slotNumber: null, connectorType: null, maxKwRating: null, status: "OCCUPIED_IDLE", lastHeartbeatAt: null },
];
const session = (over: object) => ({
  id: 71, chargerId: 4, chargerDeviceId: "EAST-4", slotNumber: null, residentId: 1, residentName: "Asha", vehicleNumber: "TN-01-EV-7",
  startedAt: "2026-12-20T10:00:00", endedAt: null, startMeterKwh: 50, endMeterKwh: null, totalKwh: null, totalCost: null,
  status: "ACTIVE", cfbosWalletTransactionId: null, stopReason: null, ...over,
});
const FINISHED = session({ id: 70, status: "COMPLETED", endedAt: "2026-12-20T11:00:00", totalKwh: 0, totalCost: 0, cfbosWalletTransactionId: 881 });
const LIVE = { chargerId: 4, currentPowerKw: 0, voltage: 401.2, currentAmps: null, temperatureCelsius: null, meterReadingKwh: 52, stateOfChargePercent: 41, timestamp: "2026-12-20T10:20:00" };
const READY: Record<string, Answer> = {
  "GET /ev/chargers": { json: CHARGERS },
  "GET /ev/sessions/my": { json: [FINISHED] },
  "GET /vehicles/mine": { json: [{ id: 21, numberPlate: "TN-01-EV-7" }] },
};
const CHARGING = { ...READY, "GET /ev/sessions/my": { json: [session({}), FINISHED] }, "GET /ev/chargers/4/live": { json: LIVE } };

const tab = (page: Page, name: RegExp) => page.getByRole("tab", { name }).click();
const alert = (page: Page, text: string) => page.getByRole("alert").filter({ hasText: text });
/** Figures and names of the demonstration data this screen used to show. */
const DEMO = /KA-01-EV|Nexon|B1-EV|B2-EV|412\.5|108\.8|8\.50|CO₂|EV-GATE|INV-EV/;

test("shows the society's own chargers and the person's own sessions", async ({ page }) => {
  await openParking(page, HUB, CHARGING);
  await expect(page.getByText("Charging Session #71")).toBeVisible();
  for (const figure of ["41 %", "0.0 kW", "52.0 kWh", "401.2 V"]) await expect(page.getByText(figure, { exact: true })).toBeVisible();
  await expect(page.getByText("–", { exact: true })).toHaveCount(2);
  await page.screenshot({ path: test.info().outputPath("session.png"), fullPage: true });
  await tab(page, /Chargers \(2\)/);
  await expect(page.getByRole("group", { name: "EAST-4" })).toContainText("PLUGGED IN, IDLE");
  await expect(page.getByRole("group", { name: "EAST-3" })).toContainText("30.0 kW");
  await expect(page.getByRole("button", { name: "Start Charging" }).first()).toBeDisabled();
  await page.screenshot({ path: test.info().outputPath("chargers.png"), fullPage: true });
  await tab(page, /History \(1\)/);
  await expect(page.getByText("₹0.00")).toBeVisible();
  await expect(page.getByText("transaction 881")).toBeVisible();
  await expect(page.getByText(DEMO)).toHaveCount(0);
});

test("says so when there is nothing yet", async ({ page }) => {
  await openParking(page, HUB, {});
  await expect(page.getByText("You have no charging session running.")).toBeVisible();
  await tab(page, /Chargers/);
  await expect(page.getByText("No chargers have been set up")).toBeVisible();
  await tab(page, /History/);
  await expect(page.getByText("You have no finished charging sessions.")).toBeVisible();
  await expect(page.getByText(DEMO)).toHaveCount(0);
});

for (const [status, reason] of [[400, "The request is not valid."], [403, "You may not use this charger."], [404, "Charger not found."]] as const) {
  const no = refused(status, reason);

  test(`refused with ${status}: the lists show the reason, no records and no counts`, async ({ page }) => {
    await openParking(page, HUB, { "GET /ev/chargers": no, "GET /ev/sessions/my": no });
    await expect(alert(page, reason)).toBeVisible();
    for (const name of [/^Chargers$/, /^History$/]) {
      await tab(page, name);
      await expect(alert(page, reason)).toBeVisible();
    }
    await expect(page.getByText(DEMO)).toHaveCount(0);
  });

  test(`refused with ${status}: reserving, starting and stopping show the reason and claim nothing`, async ({ page }) => {
    const sent = await openParking(page, HUB, { ...READY, "POST /ev/book": no, "POST /ev/sessions/start": no });
    await tab(page, /Chargers/);
    const charger = page.getByRole("group", { name: "EAST-3" });
    await charger.getByRole("button", { name: "Reserve" }).click();
    await page.getByLabel("Vehicle number").fill("TN-01-EV-7");
    await page.getByLabel("Date").fill("2027-01-10");
    await page.getByLabel("Start time").fill("18:00");
    await page.getByRole("button", { name: "Confirm Reservation" }).click();
    await expect(alert(page, reason)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();

    await charger.getByRole("button", { name: "Start Charging" }).click();
    await page.getByLabel("Vehicle (optional)").selectOption({ label: "TN-01-EV-7" });
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(alert(page, reason)).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: /reserved|started/ })).toHaveCount(0);
    expect(sent.find(({ request }) => request === "POST /ev/sessions/start")?.body).toEqual({ chargerId: 3, vehicleId: 21 });

    await openParking(page, HUB, { ...CHARGING, "POST /ev/sessions/71/stop": no });
    await page.getByRole("button", { name: "Stop Charging" }).click();
    await page.getByLabel("Reading on the charger").fill("55.5");
    await page.getByRole("button", { name: "Stop and Pay" }).click();
    await expect(alert(page, reason)).toBeVisible();
    await expect(page.getByText(/Charging stopped/)).toHaveCount(0);
  });
}

test("shows what the server answered when it accepts", async ({ page }) => {
  await openParking(page, HUB, { ...READY, "POST /ev/sessions/start": { json: session({ id: 72, chargerDeviceId: "EAST-3" }) } });
  await tab(page, /Chargers/);
  await page.getByRole("group", { name: "EAST-3" }).getByRole("button", { name: "Start Charging" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Charging started at EAST-3." })).toBeVisible();
});

test("reserving says it is not available yet, as the server does", async ({ page }) => {
  await openParking(page, HUB, { ...READY, "POST /ev/book": refused(501, "EV slot booking is unavailable") });
  await tab(page, /Chargers/);
  await page.getByRole("group", { name: "EAST-3" }).getByRole("button", { name: "Reserve" }).click();
  await page.getByLabel("Vehicle number").fill("TN-01-EV-7");
  await page.getByLabel("Date").fill("2027-01-10");
  await page.getByLabel("Start time").fill("18:00");
  await page.getByRole("button", { name: "Confirm Reservation" }).click();
  await expect(alert(page, "This feature is not available yet.")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("reserve.png") });
});
