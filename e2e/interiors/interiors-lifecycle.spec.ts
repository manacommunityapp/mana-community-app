import { test, expect } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, injectAuth, mockAuthRoutes } from "../fixtures/auth";

const INTERIORS_USER = {
  ...MOCK_USER_WITH_PROFILE,
  enabledModules: ["SERVICE_PLATFORM", "MARKETPLACE", "SPORTS", "EVENTS"],
  permissions: [
    ...MOCK_USER_WITH_PROFILE.permissions,
    "View Service Catalog",
    "View Service Providers",
    "View Service Requests",
    "Create Service Request",
    "View Work Orders",
  ],
};

test.describe("Interiors Marketplace Full 10-Step Lifecycle", () => {
  test("discovers designer, submits brief, schedules site visit, revises & accepts quote, pays/releases milestone, signs off & reviews", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await injectAuth(page);
    await mockAuthRoutes(page);
    await page.addInitScript(
      ({ user }) => {
        localStorage.setItem("mana_user", JSON.stringify(user));
      },
      { user: INTERIORS_USER },
    );

    let projectState: any = null;
    let siteVisits: any[] = [];
    let changeRequests: any[] = [];
    let milestones: any[] = [];

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes("/api/auth/")) {
        return route.fulfill({ status: 200, json: { token: MOCK_TOKEN, user: INTERIORS_USER } });
      }
      if (url.includes("/api/users/me") || url.includes("/api/users/profile")) {
        return route.fulfill({ status: 200, json: INTERIORS_USER });
      }
      if (url.includes("/api/profile")) {
        return route.fallback();
      }
      if (url.includes("/api/community/modules")) {
        return route.fulfill({
          status: 200,
          json: ["SPORTS", "EVENTS", "COMMUNITY_FEED", "ADMIN_HUB", "SERVICE_PLATFORM"],
        });
      }
      if (url.includes("/api/menu-permissions")) {
        return route.fulfill({
          status: 200,
          json: [
            "View Service Catalog",
            "View Service Providers",
            "View Service Requests",
            "Create Service Request",
            "View Work Orders",
          ],
        });
      }
      if (url.includes("/api/service-platform/interiors/designers/saved")) {
        return route.fulfill({ status: 200, json: [] });
      }
      if (url.includes("/api/service-platform/interiors/inspirations")) {
        return route.fulfill({ status: 200, json: [] });
      }
      if (url.includes("/api/service-platform/interiors/designers/100/reviews")) {
        return route.fulfill({ status: 200, json: [] });
      }
      if (url.includes("/api/service-platform/interiors/designers/100")) {
        return route.fulfill({
          status: 200,
          json: {
            id: 100,
            userId: 20,
            userName: "Vikram Studio",
            providerType: "COMPANY",
            businessName: "Vikram Design Studio",
            bio: "Hyderabad residential interiors",
            profileImageUrl: null,
            verificationStatus: "VERIFIED",
            verifiedCredentialLevel: "LICENSED",
            avgRating: 4.8,
            totalJobsCompleted: 6,
            serviceAreas: "[\"Miyapur\"]",
            portfolio: "[]",
            offerings: [{ id: 1, title: "Full Home Interiors", description: "Turnkey", basePrice: 150000, pricingUnit: "PROJECT" }],
          },
        });
      }
      if (url.endsWith("/api/service-platform/interiors/designers")) {
        return route.fulfill({
          status: 200,
          json: [
            {
              id: 100,
              userId: 20,
              userName: "Vikram Studio",
              providerType: "COMPANY",
              businessName: "Vikram Design Studio",
              bio: "Hyderabad residential interiors",
              profileImageUrl: null,
              verificationStatus: "VERIFIED",
              verifiedCredentialLevel: "LICENSED",
              avgRating: 4.8,
              totalJobsCompleted: 6,
              serviceAreas: "[\"Miyapur\"]",
              portfolio: "[]",
              offerings: [{ id: 1, title: "Full Home Interiors", description: "Turnkey", basePrice: 150000, pricingUnit: "PROJECT" }],
            },
          ],
        });
      }
      if (url.endsWith("/api/service-platform/interiors/projects") && method === "POST") {
        projectState = {
          id: 200,
          title: "3 BHK Apartment interiors · Miyapur",
          status: "SUBMITTED",
          propertyType: "Apartment",
          homeSize: "3 BHK",
          locality: "Miyapur",
          stylePreference: "Modern",
          focusAreas: ["Kitchen"],
          budgetMin: 500000,
          budgetMax: 1000000,
          projectScope: "Modular kitchen and wardrobes",
          preferredStart: "2026-12-20",
          createdAt: new Date().toISOString(),
          invitedDesignerIds: [100],
          quotes: [
            {
              id: 600,
              projectId: 200,
              providerId: 100,
              providerName: "Vikram Design Studio",
              quotedAmount: 118000,
              estimatedDurationDays: 30,
              materialAllowance: 80000,
              laborAmount: 20000,
              taxAmount: 18000,
              notes: "Initial proposal",
              status: "SUBMITTED",
              versionNumber: 1,
              revisionRequested: false,
              createdAt: new Date().toISOString(),
              lineItems: [],
            },
          ],
          workOrder: null,
          review: null,
          attachments: [],
          milestoneApprovals: [],
          materialOrders: [],
          siteVisits: [],
        };
        return route.fulfill({ status: 201, json: projectState });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200") && method === "GET") {
        return route.fulfill({ status: 200, json: { ...projectState, siteVisits } });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/site-visits") && method === "GET") {
        return route.fulfill({ status: 200, json: siteVisits });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/site-visits") && method === "POST") {
        const body = route.request().postDataJSON();
        const visit = {
          id: 400,
          projectId: 200,
          providerId: body.providerId,
          providerName: "Vikram Design Studio",
          requestedBy: 1,
          scheduledDate: body.scheduledDate,
          timeSlot: body.timeSlot,
          status: "CONFIRMED",
          visitNotes: body.visitNotes,
          measurementsSummary: "Kitchen 12x10 ft",
          createdAt: new Date().toISOString(),
        };
        siteVisits = [visit];
        return route.fulfill({ status: 201, json: visit });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/quotes/600/request-revision") && method === "POST") {
        const body = route.request().postDataJSON();
        projectState = {
          ...projectState,
          quotes: [
            {
              ...projectState.quotes[0],
              quotedAmount: 106200,
              status: "SUBMITTED",
              versionNumber: 2,
              revisionNote: body.note,
            },
          ],
        };
        return route.fulfill({ status: 200, json: projectState.quotes[0] });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/quotes/600/accept") && method === "POST") {
        projectState = {
          ...projectState,
          status: "ASSIGNED",
          quotes: [{ ...projectState.quotes[0], status: "ACCEPTED" }],
          workOrder: {
            id: 700,
            providerId: 100,
            status: "COMPLETED",
            providerName: "Vikram Design Studio",
            scheduledStart: new Date().toISOString(),
            scheduledEnd: null,
            actualStart: new Date().toISOString(),
            actualEnd: new Date().toISOString(),
            notes: "All work finished",
            residentSignoff: false,
            providerSignoff: true,
            checklistItems: JSON.stringify([{ id: "m1", title: "Kitchen installation", done: true }]),
            materialsUsed: "HDHMR",
            beforePhotos: null,
            afterPhotos: null,
            invoiceId: null,
          },
        };
        return route.fulfill({ status: 200, json: projectState });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/change-requests") && method === "GET") {
        return route.fulfill({ status: 200, json: changeRequests });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/change-requests") && method === "POST") {
        const body = route.request().postDataJSON();
        const cr = { id: 800, projectId: 200, proposedBy: 1, ...body, status: "PENDING", createdAt: new Date().toISOString() };
        changeRequests = [cr];
        return route.fulfill({ status: 201, json: cr });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/payment-schedule") && method === "GET") {
        return route.fulfill({ status: 200, json: milestones });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/payment-schedule") && method === "POST") {
        const body = route.request().postDataJSON();
        const ms = {
          id: 900,
          projectId: 200,
          providerId: 100,
          title: body.title,
          amount: body.amount,
          status: "AUTHORIZED",
          workMilestoneId: body.workMilestoneId ?? null,
        };
        milestones = [ms];
        return route.fulfill({ status: 201, json: ms });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/milestones/m1/approve") && method === "POST") {
        projectState = { ...projectState, milestoneApprovals: ["m1"] };
        return route.fulfill({ status: 200, json: projectState });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/payment-schedule/900/release") && method === "POST") {
        milestones = [{ ...milestones[0], status: "RELEASED", payoutReference: "INT-ESCROW-200-900" }];
        return route.fulfill({ status: 200, json: milestones[0] });
      }
      if (url.endsWith("/api/service-platform/work-orders/700/signoff") && method === "PATCH") {
        projectState = { ...projectState, status: "COMPLETED", workOrder: { ...projectState.workOrder, residentSignoff: true } };
        return route.fulfill({ status: 200, json: projectState.workOrder });
      }
      if (url.endsWith("/api/service-platform/interiors/projects/200/review") && method === "POST") {
        const body = route.request().postDataJSON();
        projectState = { ...projectState, review: { id: 1000, ...body, reviewerName: "Arjun Sharma", createdAt: new Date().toISOString() } };
        return route.fulfill({ status: 201, json: projectState.review });
      }

      return route.fulfill({ status: 200, json: [] });
    });

    await page.addLocatorHandler(
      page.getByRole("dialog", { name: /Cookie and tracking consent/i }),
      async () => {
        await page.getByRole("button", { name: "Accept All" }).click();
      },
    );

    // 1. Discover designer & view offerings
    await page.goto("/services/interiors", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Vikram Design Studio").first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "View profile" }).first().click();
    await expect(page.getByRole("dialog").getByText("Full Home Interiors")).toBeVisible();

    // 2. Submit customer project brief
    await page.getByRole("dialog").getByRole("button", { name: /Request a quote/i }).click();
    await page.locator('select[name="propertyType"]').selectOption("Apartment");
    await page.locator('select[name="homeSize"]').selectOption("3 BHK");
    await page.locator('input[name="locality"]').fill("Miyapur");
    await page.locator('select[name="budget"]').selectOption("fiveToTen");
    await page.locator('textarea[name="projectScope"]').fill("Modular kitchen and wardrobes");
    await page.getByRole("button", { name: /Send project brief/i }).click();
    await page.getByRole("button", { name: /Track project and quotes/i }).click();

    // 3. Schedule site visit
    await expect(page.getByText("Site visits & measurements")).toBeVisible({ timeout: 15_000 });
    const siteVisitDate = page.locator('input[type="date"]').first();
    await siteVisitDate.fill("2026-12-20");
    await expect(page.getByRole("button", { name: "Request site visit" })).toBeEnabled();
    await page.getByRole("button", { name: "Request site visit" }).click();
    await expect(page.getByText("Site measurements: Kitchen 12x10 ft")).toBeVisible();

    // 4 & 5. Request quote revision -> v2 updated -> Accept quote
    await page.getByRole("button", { name: "Request revision" }).click();
    await page.getByPlaceholder(/Describe changes needed/i).fill("Switch to HDHMR");
    await page.getByRole("button", { name: "Send revision request" }).click();
    await expect(page.getByText("v2").first()).toBeVisible();
    await page.getByRole("button", { name: "Accept quote" }).click();

    // 6 & 7. Propose change, schedule milestone, approve work milestone, release escrow
    await expect(page.getByRole("heading", { name: "Scope change requests" })).toBeVisible();
    await page.getByPlaceholder(/Change summary/i).fill("Add tall pantry unit");
    await page.getByRole("button", { name: "Propose change request" }).click();
    await expect(page.getByText("Add tall pantry unit")).toBeVisible();

    await page.getByPlaceholder(/Milestone title/i).fill("Kitchen handover");
    await page.getByPlaceholder("Amount ₹").fill("50000");
    await page.getByRole("button", { name: "Add payment milestone" }).click();
    await page.getByRole("button", { name: "Approve milestone" }).click();
    await page.getByRole("button", { name: "Release escrow" }).click();
    await expect(page.getByText(/INT-ESCROW-200-900/)).toBeVisible();

    // 9 & 10. Resident signoff & review
    await page.getByRole("button", { name: "Confirm completion" }).click();
    await expect(page.getByText("Completion confirmed", { exact: true })).toBeVisible();
    await page.getByPlaceholder(/Share a few details/i).fill("Great finish and timely execution");
    await page.getByRole("button", { name: "Submit review" }).click();
    await expect(page.getByText("Great finish and timely execution")).toBeVisible();

    expect(errors).toEqual([]);
  });
});
