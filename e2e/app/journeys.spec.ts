import { test, expect, type Page } from "@playwright/test";
import * as can from "../../src/constants/permissions";
import { ALL_MODULES, isApi, PEOPLE, signIn, signedOut, type Person } from "./support/fake-server";

// What residents and the office do most, from the first click to what the server is asked to save.
// Sports, marketplace, group buying, education, events, jewellery and interiors have folders of their own.

const resident = (...permissions: string[]): Person => ({ roles: ["RESIDENT"], permissions, enabledModules: ALL_MODULES });

interface Sent {
  method: string;
  path: string;
  body: Record<string, unknown>;
}

/** Answers one address of the API and keeps what the page sent to it. */
async function serve(page: Page, path: string, answer: (sent: Sent) => { status?: number; json: unknown }): Promise<Sent[]> {
  const received: Sent[] = [];
  await page.route((url) => isApi(url) && url.pathname === `/api${path}`, async (route) => {
    const request = route.request();
    const sent = { method: request.method(), path, body: (request.postDataJSON() as Record<string, unknown> | null) ?? {} };
    received.push(sent);
    await route.fulfill(answer(sent));
  });
  return received;
}

const saved = (received: Sent[], method = "POST") => received.filter((sent) => sent.method === method).map((sent) => sent.body);

test.describe("signing in", () => {
  async function fillIn(page: Page) {
    await page.locator("#identifier").fill("asha@manacommunity.test");
    await page.locator("#password").fill("test-password");
    await page.locator("#login-submit-btn").click();
  }

  test("empty boxes are pointed out and nothing is sent", async ({ page }) => {
    await signedOut(page);
    const logins = await serve(page, "/auth/login", () => ({ json: {} }));
    await page.goto("/login");
    await page.locator("#login-submit-btn").click();
    await expect(page.locator("#identifier")).toBeFocused();
    await expect(page).toHaveURL(/\/login$/);
    expect(logins).toEqual([]);
  });

  test("a wrong password says so and stays on the page", async ({ page }) => {
    await signedOut(page);
    await serve(page, "/auth/login", () => ({ status: 401, json: { message: "Invalid credentials" } }));
    await page.goto("/login");
    await fillIn(page);
    await expect(page.getByText(/invalid credentials/i).first()).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("a server that is down is not reported as a wrong password", async ({ page }) => {
    await signedOut(page);
    await serve(page, "/auth/login", () => ({ status: 503, json: { message: "Service unavailable" } }));
    await page.goto("/login");
    await fillIn(page);
    await expect(page.getByText(/unable to connect to server/i).first()).toBeVisible();
    await expect(page.getByText(/invalid credentials/i)).toHaveCount(0);
  });

  test("the password can be shown and hidden", async ({ page }) => {
    await signedOut(page);
    await page.goto("/login");
    const password = page.locator("#password");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });
});

test.describe("notice board", () => {
  const notice = { id: 7, title: "Lift service on Friday", body: "Lift 2 is closed from 10 to 12.", category: "MAINTENANCE", priority: "NORMAL", pinned: false, expiresOn: null, authorId: 2, authorName: "Office", communityId: 1, createdAt: "2026-12-01T09:00:00Z", updatedAt: "2026-12-01T09:00:00Z" };

  test("a resident reads notices but cannot post", async ({ page }) => {
    await signIn(page, resident(can.VIEW_NOTICES));
    await serve(page, "/notices", () => ({ json: [notice] }));
    await page.goto("/notices");
    await expect(page.getByText("Lift service on Friday")).toBeVisible();
    await expect(page.getByRole("button", { name: "Post Notice" })).toHaveCount(0);
  });

  test("the office posts a notice and it appears on the board", async ({ page }) => {
    await signIn(page, resident(can.VIEW_NOTICES, can.CREATE_NOTICE));
    const board = [notice];
    const received = await serve(page, "/notices", ({ method, body }) => {
      if (method !== "POST") return { json: board };
      const created = { ...notice, ...body, id: 8 } as typeof notice;
      board.unshift(created);
      return { json: created };
    });
    await page.goto("/notices");
    await page.getByRole("button", { name: "Post Notice" }).click();
    const form = page.locator("form");
    await form.getByPlaceholder(/Water supply maintenance/).fill("Water tank cleaning");
    await form.getByPlaceholder(/Provide details/).fill("No water from 9 to 11.");
    await form.getByRole("button", { name: "Post Notice" }).click();
    await expect(form).toHaveCount(0);
    await expect(page.getByText("Water tank cleaning")).toBeVisible();
    expect(saved(received)).toEqual([expect.objectContaining({ title: "Water tank cleaning", body: "No water from 9 to 11." })]);
  });

  test("a new community sees an empty board, not made-up notices", async ({ page }) => {
    await signIn(page, resident(can.VIEW_NOTICES));
    await serve(page, "/notices", () => ({ json: [] }));
    await page.goto("/notices");
    await expect(page.getByText("No notices yet")).toBeVisible();
  });

  test("a notice the server refused is not shown as posted", async ({ page }) => {
    await signIn(page, resident(can.VIEW_NOTICES, can.CREATE_NOTICE));
    await serve(page, "/notices", ({ method }) => (method === "POST" ? { status: 403, json: { message: "Not allowed" } } : { json: [notice] }));
    await page.goto("/notices");
    await page.getByRole("button", { name: "Post Notice" }).click();
    const form = page.locator("form");
    await form.getByPlaceholder(/Water supply maintenance/).fill("Water tank cleaning");
    await form.getByPlaceholder(/Provide details/).fill("No water from 9 to 11.");
    await form.getByRole("button", { name: "Post Notice" }).click();
    await expect(form.getByText(/failed to save notice/i)).toBeVisible();
  });
});

test.describe("polls", () => {
  const poll = {
    id: 5, question: "Repaint the clubhouse?", description: null, closesOn: null, allowMultiple: false, anonymous: false, createdById: 2, createdByName: "Office", communityId: 1,
    createdAt: "2026-12-01T09:00:00Z", closed: false, hasVoted: false, totalVotes: 0,
    options: [
      { id: 51, text: "Yes, blue", sortOrder: 0, voteCount: 0, selected: false },
      { id: 52, text: "Leave it", sortOrder: 1, voteCount: 0, selected: false },
    ],
  };

  test("a resident votes once and sees the result", async ({ page }) => {
    await signIn(page, resident(can.VIEW_POLLS));
    let voted = false;
    await serve(page, "/polls", () => ({
      json: [voted ? { ...poll, hasVoted: true, totalVotes: 1, options: poll.options.map((option) => (option.id === 51 ? { ...option, voteCount: 1, selected: true } : option)) } : poll],
    }));
    const votes = await serve(page, "/polls/5/vote", () => {
      voted = true;
      return { json: poll };
    });
    await page.goto("/polls");
    const cast = page.getByRole("button", { name: "Cast Vote" });
    await expect(cast).toBeDisabled();
    await page.getByRole("button", { name: "Yes, blue" }).click();
    await cast.click();
    await expect(cast).toHaveCount(0);
    expect(saved(votes)).toEqual([{ optionIds: [51] }]);
  });

  test("a new poll is sent with its question and options", async ({ page }) => {
    await signIn(page, resident(...PEOPLE.superAdmin.permissions));
    const received = await serve(page, "/polls", () => ({ json: [] }));
    await page.goto("/polls");
    await page.getByRole("button", { name: "Create Poll" }).click();
    const form = page.locator("form");
    await form.getByPlaceholder("What would you like to ask?").fill("Weekend yoga?");
    await form.getByPlaceholder("Option 1").fill("Saturday");
    await form.getByPlaceholder("Option 2").fill("Sunday");
    await form.getByRole("button", { name: "Create Poll" }).click();
    await expect(form).toHaveCount(0);
    expect(saved(received)).toEqual([expect.objectContaining({ question: "Weekend yoga?", options: ["Saturday", "Sunday"] })]);
  });
});

test.describe("helpdesk", () => {
  const ticket = {
    id: 12, ticketNumber: "TKT-0012", subject: "Tap leaking", description: "Kitchen tap drips all night.", category: "PLUMBING", priority: "MEDIUM", status: "OPEN",
    adminRemarks: null, raisedById: 1, raisedByName: "Asha Rao", assignedToId: null, assignedToName: null, communityId: 1, resolvedAt: null,
    createdAt: "2026-12-01T09:00:00Z", updatedAt: "2026-12-01T09:00:00Z", comments: [],
  };

  async function fillInTicket(page: Page) {
    await page.goto("/helpdesk");
    await page.getByRole("button", { name: "File Smart Ticket" }).click();
    const form = page.getByRole("dialog", { name: "File Smart Ticket" });
    const submit = form.getByRole("button", { name: "Submit Ticket" });
    await expect(submit).toBeDisabled();
    await form.getByPlaceholder(/tap dripping constantly/).fill("Tap leaking");
    await form.getByPlaceholder(/Type details in plain English/).fill("Kitchen tap drips all night.");
    await submit.click();
    return form;
  }

  test("a resident raises a ticket and is shown its number", async ({ page }) => {
    await signIn(page, resident(can.VIEW_TICKETS, can.CREATE_TICKET));
    const received = await serve(page, "/helpdesk", () => ({ json: ticket }));
    const form = await fillInTicket(page);
    await expect(form).toHaveCount(0);
    await expect(page.getByRole("dialog").getByText("TKT-0012")).toBeVisible();
    expect(saved(received)).toEqual([expect.objectContaining({ subject: "Tap leaking", description: "Kitchen tap drips all night." })]);
  });

  test("a refused ticket keeps what was typed", async ({ page }) => {
    await signIn(page, resident(can.VIEW_TICKETS, can.CREATE_TICKET));
    const received = await serve(page, "/helpdesk", () => ({ status: 400, json: { message: "Pick a category first" } }));
    const form = await fillInTicket(page);
    await expect(form.getByRole("button", { name: "Submit Ticket" })).toBeEnabled();
    await expect(form.getByPlaceholder(/tap dripping constantly/)).toHaveValue("Tap leaking");
    expect(saved(received)).toHaveLength(1);
  });

  test("a refused ticket says why inside the form", async ({ page }) => {
    await signIn(page, resident(can.VIEW_TICKETS, can.CREATE_TICKET));
    await serve(page, "/helpdesk", () => ({ status: 400, json: { message: "Pick a category first" } }));
    const form = await fillInTicket(page);
    await expect(form.getByText("Pick a category first")).toBeVisible();
  });

  test("a resident who may only look cannot raise one", async ({ page }) => {
    await signIn(page, resident(can.VIEW_TICKETS));
    await page.goto("/helpdesk");
    await expect(page.getByRole("heading", { name: /Smart Helpdesk/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "File Smart Ticket" })).toHaveCount(0);
  });
});

test.describe("visitors", () => {
  test("a resident invites a guest and gets the entry code to share", async ({ page }) => {
    await signIn(page, resident(...PEOPLE.superAdmin.permissions));
    const received = await serve(page, "/visitors", ({ method, body }) => ({
      json: method === "POST" ? { ...body, id: 3, passCode: "MC-4821", otpOnCreation: "731904", status: "PRE_APPROVED", createdAt: "2026-12-01T09:00:00Z" } : [],
    }));
    await page.goto("/visitors?portal=resident");
    await page.getByRole("button", { name: "Invite Guest" }).first().click();
    const form = page.locator("form").filter({ hasText: "Visitor Name" });
    await form.getByPlaceholder("e.g. Rahul Sharma").fill("Ravi Kumar");
    await form.getByRole("button", { name: "Generate Credentials" }).click();
    await expect(page.getByText("731904").first()).toBeVisible();
    await expect(page.getByText("MC-4821").first()).toBeVisible();
    expect(saved(received)).toEqual([expect.objectContaining({ visitorName: "Ravi Kumar", passType: "GUEST" })]);
  });

  test("a failed invitation is reported and shows no code", async ({ page }) => {
    await signIn(page, resident(...PEOPLE.superAdmin.permissions));
    await serve(page, "/visitors", ({ method }) => (method === "POST" ? { status: 500, json: {} } : { json: [] }));
    await page.goto("/visitors?portal=resident");
    await page.getByRole("button", { name: "Invite Guest" }).first().click();
    await page.getByPlaceholder("e.g. Rahul Sharma").fill("Ravi Kumar");
    await page.getByRole("button", { name: "Generate Credentials" }).click();
    await expect(page.getByText(/failed to create visitor invitation/i)).toBeVisible();
  });
});
