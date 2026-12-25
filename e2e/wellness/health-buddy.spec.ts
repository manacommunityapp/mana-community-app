import { test, expect } from "@playwright/test";
import { signIn } from "../healthguard/sign-in";

const idli = { foodCatalogId: 1, foodName: "Idli", quantity: 2, unit: "pieces", calories: 130, protein: 4, carbs: 26, fat: 1 };

test("a typed meal shows real figures, says what was not found, and saves", async ({ page }) => {
  await signIn(page);
  await page.route("**/api/wellness/meals/analyze", (route) => {
    expect(route.request().postDataJSON()).toEqual({ text: "2 idlis and coffee", mealType: "LUNCH" });
    return route.fulfill({ json: { items: [idli], notFound: [{ text: "coffee", similar: [] }], totalCalories: 130, isJunkFood: false } });
  });
  let saved: { items: { foodName: string; calories: number }[]; sourceType: string } | undefined;
  await page.route("**/api/wellness/meals", (route) => {
    saved = route.request().postDataJSON();
    return route.fulfill({ json: { id: 1 } });
  });

  await page.goto("/wellness/log-meal");
  await page.getByLabel("What did you eat?").fill("2 idlis and coffee");
  await page.getByRole("button", { name: "Look up these foods" }).click();
  await expect(page.getByText("Not found in the food list")).toBeVisible();
  await expect(page.getByText("2 pieces", { exact: false })).toBeVisible();
  await expect(page.getByText("buddy will be notified", { exact: false })).toHaveCount(0);

  await page.getByLabel("Calories in coffee").fill("40");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("170", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save Meal" }).click();
  await expect(page).toHaveURL(/food-journal/);
  expect(saved?.items.map((i) => [i.foodName, i.calories])).toEqual([["Idli", 130], ["coffee", 40]]);
  expect(saved?.sourceType).toBe("MANUAL");
});

test("challenges show the server's answer, with no made-up leaderboard", async ({ page }) => {
  await signIn(page);
  const walk = { id: 3, title: "Walk 100 km", challengeType: "WALKING", status: "ACTIVE", startDate: "2026-12-01", endDate: "2099-01-01", targetValue: 100, targetUnit: "km", communityId: 1, participantCount: 1, joined: false };
  await page.route("**/api/wellness/challenges", (route) => route.fulfill({ json: [walk] }));
  await page.route("**/api/wellness/challenges/3/join", (route) => route.fulfill({ status: 409, json: { message: "This challenge is full." } }));

  await page.goto("/wellness/challenges");
  await expect(page.getByText("Walk 100 km")).toBeVisible();
  await expect(page.getByText("Top Finishers")).toHaveCount(0);
  await expect(page.getByText("Ravi Kumar")).toHaveCount(0);
  await page.getByRole("button", { name: "Join Challenge" }).click();
  await expect(page.getByRole("alert")).toContainText("This challenge is full.");
  await expect(page.getByRole("button", { name: "Join Challenge" })).toBeVisible();
});

test("an admin adds a challenge and a dietitian", async ({ page }) => {
  await signIn(page);
  const challenges: object[] = [];
  const providers: object[] = [];
  await page.route("**/api/wellness/challenges", (route) => {
    if (route.request().method() === "POST") {
      challenges.push({ id: 1, status: "ACTIVE", communityId: 1, participantCount: 0, joined: false, ...route.request().postDataJSON() });
      return route.fulfill({ status: 201, json: challenges[0] });
    }
    return route.fulfill({ json: challenges });
  });
  await page.route("**/api/wellness/providers", (route) => {
    if (route.request().method() === "POST") {
      providers.push({ id: 1, communityId: 1, active: true, ...route.request().postDataJSON() });
      return route.fulfill({ status: 201, json: providers[0] });
    }
    return route.fulfill({ json: providers });
  });

  await page.goto("/wellness/challenges");
  await page.getByRole("button", { name: "Add challenge" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Name", { exact: true }).fill("Walk 50 km");
  await form.getByLabel("Ends").fill("2099-01-01");
  await form.getByLabel("Target").fill("50");
  await form.getByRole("button", { name: "Add challenge" }).click();
  await expect(page.getByText("Walk 50 km")).toBeVisible();
  expect(challenges[0]).toMatchObject({ challengeType: "WALKING", targetValue: 50, targetUnit: "km" });

  await page.goto("/wellness/providers");
  await page.getByRole("button", { name: "Add provider" }).click();
  await page.getByLabel("Name").fill("Meena Rao");
  await page.getByLabel("Phone").fill("080 1234");
  await page.getByRole("dialog").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("link", { name: "080 1234" })).toHaveAttribute("href", "tel:080 1234");
  expect(providers[0]).toMatchObject({ providerType: "DIETITIAN", availableInPerson: true, availableOnline: false });
});
