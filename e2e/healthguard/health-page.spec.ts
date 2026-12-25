import { test, expect, type Page } from "@playwright/test";
import { signIn } from "./sign-in";

async function openHealth(page: Page, path = "/health") {
  await signIn(page);
  await page.route("**/privacy/consents*", (route) =>
    route.fulfill({ json: [{ id: 1, purpose: "HEALTH_RECORDS", status: "GRANTED" }] }));
  await page.route("**/api/health/patients/family", (route) =>
    route.fulfill({ json: [{ patientUuid: "p-1", fullName: "Asha", relationship: "SPOUSE" }] }));
  return () => page.goto(path);
}

const doctor = {
  id: 4, name: "Dr Meera", specialty: "Dentist", qualifications: ["BDS"], consultationFee: 500, verifiedBadge: true,
  consultationModes: ["IN_PERSON"], slots: [{ date: "2027-01-05", startTime: "10:30", endTime: "11:00" }],
};

test("a resident asks a real doctor for a time and is told it is not confirmed yet", async ({ page }) => {
  const go = await openHealth(page);
  let sent: unknown;
  await page.route("**/api/health/doctors", (route) => route.fulfill({ json: [doctor] }));
  await page.route("**/api/health/appointments", (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ json: { appointmentUuid: "a-1" } });
  });
  await go();

  await expect(page.getByRole("heading", { name: "Dr Meera" })).toBeVisible();
  await page.getByRole("button", { name: "Request appointment" }).click();
  await page.getByLabel("Patient").selectOption("p-1");
  await page.getByRole("button", { name: "Send request" }).click();

  await expect(page.getByText("The doctor still has to confirm it.", { exact: false })).toBeVisible();
  expect(sent).toMatchObject({ doctorId: 4, patientId: "p-1", slotDate: "2027-01-05", slotStartTime: "10:30" });
});

test("a failure is shown as a failure, never as sample doctors", async ({ page }) => {
  const go = await openHealth(page);
  await page.route("**/api/health/doctors", (route) => route.fulfill({ status: 500, json: {} }));
  await go();

  await expect(page.getByText("Could not load doctors", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Request appointment" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Call 108" })).toHaveAttribute("href", "tel:108");
  await expect(page.getByRole("link", { name: /Tele-MANAS/ })).toHaveAttribute("href", "tel:14416");
});

test("no allowance means no invented cover or policy", async ({ page }) => {
  const go = await openHealth(page, "/health/allowance");
  await page.route("**/api/health/benefits/summary", (route) => route.fulfill({ json: { communityAllowance: 0 } }));
  await go();

  await expect(page.getByText("Your society has not given you a health allowance.")).toBeVisible();
  await expect(page.getByText(/POL-MANA|sum insured/i)).toHaveCount(0);
});

test("the old dashboard and video room links open the real page", async ({ page }) => {
  const go = await openHealth(page, "/healthcare/video-room/12");
  await page.route("**/api/health/appointments/my", (route) => route.fulfill({ json: [] }));
  await go();
  await expect(page.getByText("You have no appointments.")).toBeVisible();

  await page.route("**/api/health/doctors", (route) => route.fulfill({ json: [] }));
  await page.goto("/health-dashboard");
  await expect(page.getByText("Your society has not added any doctors yet.")).toBeVisible();
});

test("a medicine request goes to the society office and is not called an order", async ({ page }) => {
  const go = await openHealth(page, "/health?tab=medicines");
  let sent: unknown;
  await page.route("**/api/health/pharmacy/orders/my", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/health/pharmacy/orders", (route) => {
    sent = route.request().postDataJSON();
    return route.fulfill({ json: { orderUuid: "o-1", items: [], status: "PLACED" } });
  });
  await go();

  await page.getByLabel("Medicine 1").fill("Paracetamol 500");
  await page.getByLabel("Quantity").fill("2");
  await page.getByLabel("Deliver to").fill("Tower A, 402");
  await page.getByRole("button", { name: "Send to society office" }).click();

  await expect(page.getByText("Nothing has been ordered or charged yet.", { exact: false })).toBeVisible();
  expect(sent).toEqual({ items: [{ medicineName: "Paracetamol 500", quantity: 2 }], deliverySlot: "Any time", deliveryAddress: "Tower A, 402" });
});

test("an admission request that reached nobody is shown as not sent", async ({ page }) => {
  const go = await openHealth(page, "/health?tab=admissions");
  await page.route("**/api/health/ipd/my", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/health/ipd/book", (route) =>
    route.fulfill({ status: 409, json: { message: "Your request was not sent because your society has no admin in the app to receive it." } }));
  await go();

  await page.getByLabel("Patient name").fill("Ravi");
  await page.getByLabel("Hospital", { exact: true }).fill("City Hospital");
  await page.getByLabel("Contact phone").fill("9000000001");
  await page.getByRole("button", { name: "Send to society office" }).click();

  await expect(page.getByRole("alert")).toContainText("was not sent");
  await expect(page.getByText("no bed is reserved", { exact: false })).toHaveCount(0);
});
