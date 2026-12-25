import { test, expect, type Page } from "@playwright/test";
import { openParking as open, refused } from "./parkingPage";

const BAYS = [
  { id: 1, communityId: 1, basement: "P1", bayNumber: "07", bayType: "VISITOR", vehicleClearance: "SUV", status: "AVAILABLE" },
  { id: 2, communityId: 1, basement: "P1", bayNumber: "08", bayType: "VISITOR", vehicleClearance: "SUV", status: "OCCUPIED" },
  { id: 3, communityId: 1, basement: "P9", bayNumber: "01", bayType: "RESIDENT", vehicleClearance: "ANY", status: "OCCUPIED" },
];
const STATUS = { totalVisitorBays: 2, available: 1, occupied: 1, activeBookings: 1, availableByBasement: { P1: 1 } };
const CHARGERS = [
  { id: 1, communityId: 1, chargerCode: "NORTH-1", powerKw: 11, status: "CHARGING", connectorType: "CCS2" },
  { id: 2, communityId: 1, chargerCode: "NORTH-2", powerKw: 11, status: "AVAILABLE" },
];

const EV = { "GET /status": { json: STATUS }, "GET /bays": { json: BAYS }, "GET /ev/chargers": { json: CHARGERS } };
const alert = (page: Page, text: string) => page.getByRole("alert").filter({ hasText: text });

test("shows the society's own bays and chargers", async ({ page }) => {
  const sent = await open(page, "/parking/ev", EV);
  await expect(page.getByText("Basement P1")).toBeVisible();
  await expect(page.getByText("1 of 2 free")).toBeVisible();
  await expect(page.getByText("Basement P9")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("visitor.png"), fullPage: true });
  await page.getByRole("button", { name: "EV Charging" }).click();
  await expect(page.getByRole("row")).toHaveCount(3);
  await expect(page.getByRole("row", { name: /NORTH-1 11 kW CCS2 CHARGING/ })).toBeVisible();
  expect(sent.some(({ request }) => request.includes("communityId"))).toBe(false);
});

test("says so when nothing has been set up", async ({ page }) => {
  await open(page, "/parking/ev", { "GET /status": { json: { totalVisitorBays: 0, available: 0, occupied: 0, activeBookings: 0, availableByBasement: {} } } });
  await expect(page.getByText("No visitor bays have been set up")).toBeVisible();
  await page.getByRole("button", { name: "EV Charging" }).click();
  await expect(page.getByText("No chargers have been set up")).toBeVisible();
  await page.getByRole("button", { name: "Violations" }).click();
  await expect(page.getByText("No visitor vehicles are reported")).toBeVisible();
});

test("shows why the figures could not be loaded, and no figures", async ({ page }) => {
  await open(page, "/parking/ev", { "GET /status": refused(400, "Choose a society."), "GET /bays": refused(400, "Choose a society.") });
  await expect(alert(page, "Choose a society.")).toBeVisible();
  await expect(page.getByText("–", { exact: true })).toHaveCount(4);
});

for (const [status, reason] of [[400, "Vehicle number is not valid."], [403, "Only gate staff can do this."], [404, "Society not found."]] as const) {
  test(`refused with ${status}: every EV dashboard action shows the reason and no result`, async ({ page }) => {
    const no = refused(status, reason);
    await open(page, "/parking/ev", {
      ...EV, "POST /visitor/allocate": no, "POST /ev/reserve": no, "POST /ev/end-session/55": no,
      "POST /violation/report": no, "GET /violation/check": no,
    });
    await page.getByPlaceholder("Vehicle Number").fill("TN-09-Z-1");
    await page.getByPlaceholder("Visitor Name").fill("Asha");
    await page.getByPlaceholder("Host Flat").fill("C-7");
    await page.getByRole("button", { name: "Allocate Nearest Bay" }).click();
    await expect(alert(page, reason)).toBeVisible();
    await expect(page.getByText("Booking ID")).toHaveCount(0);

    await page.getByRole("button", { name: "EV Charging" }).click();
    await page.getByPlaceholder("Vehicle Number").fill("TN-09-Z-1");
    await page.getByRole("button", { name: "Reserve & Start" }).click();
    await expect(alert(page, reason)).toHaveCount(1);
    await page.getByPlaceholder("Session ID").fill("55");
    await page.getByRole("button", { name: "End & Calculate" }).click();
    await expect(alert(page, reason)).toHaveCount(2);
    await expect(page.getByText(/Charging started|Total to bill/)).toHaveCount(0);

    await page.getByRole("button", { name: "Violations" }).click();
    await page.getByPlaceholder("Vehicle Number").fill("TN-09-Z-1");
    await page.getByRole("button", { name: "Report Violation" }).click();
    await expect(alert(page, reason)).toHaveCount(1);
    await page.getByRole("button", { name: "Check Vehicle" }).click();
    await expect(alert(page, reason)).toHaveCount(2);
    await expect(page.getByRole("status").filter({ hasText: "FIRE LANE" })).toHaveCount(0);
    await expect(page.getByText(/recorded|notified|Registered:/)).toHaveCount(0);
  });

  test(`refused with ${status}: vehicle and slot changes show the reason and keep the list`, async ({ page }) => {
    const no = refused(status, reason);
    await open(page, "/parking", {
      "GET /slots": { json: [{ id: 4, slotNumber: "P1-22", slotType: "OPEN", status: "AVAILABLE" }] },
      "GET /vehicles": { json: [{ id: 6, ownerId: 2, ownerName: "Meera", numberPlate: "TN-22-A-5", status: "ACTIVE" }] },
      "POST /slots": no, "PUT /slots/4": no, "DELETE /slots/4": no,
      "POST /vehicles": no, "PUT /vehicles/6": no, "DELETE /vehicles/6": no,
    });
    page.on("dialog", (dialog) => dialog.accept());
    for (const [tab, record, add, save, remove, field] of [
      ["Parking Slots", "P1-22", "Add Slot", "Save Slot", "Delete", "e.g. B1-P12, B2-P44"],
      ["Resident Vehicles", "TN-22-A-5", "Register Vehicle", "Save Vehicle", "Remove", "e.g. KA-01-AB-1234"],
    ]) {
      await page.getByRole("button", { name: tab }).click();
      for (const start of [add, "Edit"]) {
        await page.getByRole("button", { name: start }).click();
        if (start === add) await page.getByPlaceholder(field).fill("NEW-1");
        await page.getByRole("button", { name: save }).click();
        await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(reason);
        await page.getByRole("button", { name: "Cancel" }).click();
      }
      await page.getByRole("button", { name: remove }).click();
      await expect(alert(page, reason)).toBeVisible();
      await expect(page.getByText(record, { exact: true })).toBeVisible();
    }
  });
}

test("a resident is not asked for a flat; the office may choose one", async ({ page }) => {
  const started = { json: { startedCharging: true, sessionId: 81, chargerCode: "NORTH-2", queuePosition: 0, message: "Charging started on NORTH-2" } };
  const sent = await open(page, "/parking/ev", { ...EV, "POST /ev/reserve": started });
  await page.getByRole("button", { name: "EV Charging" }).click();
  await page.getByPlaceholder("Vehicle Number").fill("TN-09-Z-1");
  await page.getByRole("button", { name: "Reserve & Start" }).click();
  await expect(page.getByText("Charging started on NORTH-2")).toBeVisible();
  await page.getByPlaceholder("Flat to bill").fill("C-7");
  await page.getByRole("button", { name: "Reserve & Start" }).click();
  const reservations = () => sent.filter(({ request }) => request === "POST /ev/reserve").map(({ body }) => body);
  await expect.poll(reservations).toEqual([{ vehicleNumber: "TN-09-Z-1" }, { vehicleNumber: "TN-09-Z-1", flatNumber: "C-7" }]);
});

test("a resident sees no flat field", async ({ page }) => {
  await open(page, "/parking/ev", EV, ["RESIDENT"]);
  await page.getByRole("button", { name: "EV Charging" }).click();
  await expect(page.getByPlaceholder("Vehicle Number")).toBeVisible();
  await expect(page.getByPlaceholder("Flat to bill")).toHaveCount(0);
});

test("features the server cannot store yet say so and offer no action", async ({ page }) => {
  const missing = (what: string) => refused(501, `Parking ${what} is not configured`);
  await open(page, "/parking", {
    "GET /marketplace/listings": missing("marketplace storage"), "GET /marketplace/bookings/my": missing("marketplace storage"),
    "GET /swaps": missing("swap storage"), "GET /waitlist": missing("waitlist storage"), "GET /violations": missing("violation storage"),
  });
  await expect(page.getByText("No parking slots have been added yet.")).toBeVisible();
  for (const [tab, notes, ...actions] of [
    ["Spot Marketplace", 1, "List My Spot"], ["Swaps & Waitlist", 2, "Propose Swap", "Join Waitlist"], ["Violations Desk", 1, "Report Violation"],
  ] as [string, number, ...string[]][]) {
    await page.getByRole("button", { name: tab }).click();
    await expect(alert(page, "This feature is not available yet.")).toHaveCount(notes);
    for (const action of actions) await expect(page.getByRole("button", { name: action })).toHaveCount(0);
  }
  await page.screenshot({ path: test.info().outputPath("desk.png"), fullPage: true });
});

for (const [recorded, ownerNotified, message] of [
  [true, false, "The report is recorded on the visitor's booking. Nobody has been notified."],
  [false, true, "The owner has been notified in the app. The report is not recorded: only a visitor's booking can hold one."],
  [false, false, "This vehicle is not registered here and has no visitor booking, so the report is not recorded and nobody has been notified."],
] as const) {
  test(`a report says what was done: recorded ${recorded}, owner notified ${ownerNotified}`, async ({ page }) => {
    await open(page, "/parking/ev", {
      ...EV,
      "POST /violation/report": { json: { recorded, ownerNotified, vehicleNumber: "TN-09-Z-1", violationType: "FIRE_LANE", isWrongSlot: false, message } },
      "GET /violation/check": { json: { registered: true, inCorrectSpot: false, vehicleNumber: "TN-09-Z-1", flatNumber: null, assignedBay: null, message: "Vehicle may be in wrong spot" } },
    });
    await page.getByRole("button", { name: "Violations" }).click();
    await page.getByPlaceholder("Vehicle Number").fill("TN-09-Z-1");
    await page.getByRole("button", { name: "Report Violation" }).click();
    await expect(page.getByRole("status").filter({ hasText: message })).toBeVisible();
    await page.getByRole("button", { name: "Check Vehicle" }).click();
    await expect(page.getByText("Registered: Yes")).toBeVisible();
    await expect(page.getByText(/Flat:|null/)).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath("report.png"), fullPage: true });
  });
}
