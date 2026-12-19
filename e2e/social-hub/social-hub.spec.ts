import { test, expect, type Page } from "@playwright/test";
import { MOCK_TOKEN, MOCK_USER_WITH_PROFILE, mockAuthRoutes } from "../fixtures/auth";

const SOCIAL_HUB_USER = {
  ...MOCK_USER_WITH_PROFILE,
  roles: ["ADMIN"],
  enabledModules: ["SOCIAL_CIRCLES", "EVENTS", "COMMUNITY_FEED", "ADMIN_HUB"],
  permissions: Array.from(
    new Set([
      ...MOCK_USER_WITH_PROFILE.permissions,
      "social-hub",
      "social-hub-create",
      "social-hub-discover",
      "kitty-party",
      "kitty-party-create",
    ]),
  ),
};

const BOOTSTRAP_RESPONSE = {
  communityId: 1,
  enabled: true,
  readEnabled: true,
  writeEnabled: true,
  canonicalBasePath: "/api/v1/social",
  supportedCapabilities: [
    "MEMBERSHIP",
    "CHAT",
    "FEED_POLLS",
    "EVENTS",
    "EXPENSES",
    "KITTY_LEDGER",
    "GAMES",
    "VENDORS",
    "ANALYTICS",
  ],
  readableCapabilities: [
    "MEMBERSHIP",
    "CHAT",
    "FEED_POLLS",
    "EVENTS",
    "EXPENSES",
    "KITTY_LEDGER",
    "GAMES",
    "VENDORS",
    "ANALYTICS",
  ],
  writableCapabilities: [
    "MEMBERSHIP",
    "CHAT",
    "FEED_POLLS",
    "EVENTS",
    "EXPENSES",
    "KITTY_LEDGER",
    "GAMES",
    "VENDORS",
    "ANALYTICS",
  ],
  legacyFallbackAvailable: true,
  generatedAt: "2026-12-18T10:00:00Z",
};

const SAMPLE_CIRCLE = {
  id: 101,
  communityId: 1,
  name: "Mana Queens Kitty",
  description: "Monthly kitty gathering, rotation ledger & Tambola",
  categoryCode: "KITTY_PARTY",
  privacyType: "PRIVATE",
  approvalRequired: true,
  maxMembers: 16,
  currentUserRole: "OWNER",
  isMember: true,
  currentMembersCount: 12,
  legacySourceSystem: "KITTY_CIRCLE",
  legacySourceId: 201,
  legacyKittyCircleId: 201,
  legacySocialGroupId: 301,
  capabilities: [
    { capabilityCode: "MEMBERSHIP", enabled: true },
    { capabilityCode: "CHAT", enabled: true },
    { capabilityCode: "EVENTS", enabled: true, config: { hostSchedule: { cadence: "MONTHLY", hostOrderUserIds: [1, 2] } } },
    { capabilityCode: "KITTY_LEDGER", enabled: true },
    { capabilityCode: "GAMES", enabled: true },
  ],
};

async function setupSocialHubMocks(page: Page) {
  await page.addInitScript(
    ({ token, user }) => {
      localStorage.setItem("mana_token", token);
      localStorage.setItem("mana_refresh_token", `${token}_refresh`);
      localStorage.setItem("mana_user", JSON.stringify(user));
      localStorage.setItem("mana_privacy_preferences_fallback", JSON.stringify({ analytics: false, essential: true }));
      localStorage.setItem("mana_cookie_consent", JSON.stringify({ analytics: false, essential: true }));
      localStorage.setItem(
        "mana_consent_banner_v1",
        JSON.stringify({ analytics: true, marketing: true, version: "2026-10-27-v1", timestamp: new Date().toISOString() }),
      );
    },
    { token: MOCK_TOKEN, user: SOCIAL_HUB_USER },
  );
  await mockAuthRoutes(page);
  await page.route("**/api/users/me", async (r) => r.fulfill({ status: 200, json: SOCIAL_HUB_USER }));
  await page.route("**/api/users/profile", async (r) => r.fulfill({ status: 200, json: SOCIAL_HUB_USER }));
  await page.route("**/api/menu-permissions**", async (r) =>
    r.fulfill({ status: 200, json: SOCIAL_HUB_USER.permissions }),
  );
  await page.route("**/api/v1/social/hub/bootstrap", async (r) =>
    r.fulfill({ status: 200, json: BOOTSTRAP_RESPONSE }),
  );
  await page.route("**/api/v1/social/me/social-hub/dashboard", async (r) =>
    r.fulfill({
      status: 200,
      json: {
        communityId: 1,
        totalMyCircles: 1,
        discoverableCircles: 1,
        pendingInvitations: 0,
        pendingJoinRequestsForMyCircles: 0,
        activeKittyCycles: 1,
        generatedAt: "2026-12-18T10:00:00Z",
      },
    }),
  );
  await page.route("**/api/v1/social/me/circles**", async (r) =>
    r.fulfill({ status: 200, json: { content: [SAMPLE_CIRCLE], totalElements: 1, totalPages: 1, number: 0, size: 20, last: true } }),
  );
  await page.route("**/api/v1/social/circles/discover**", async (r) =>
    r.fulfill({ status: 200, json: { content: [SAMPLE_CIRCLE], totalElements: 1, totalPages: 1, number: 0, size: 50, last: true } }),
  );
  await page.route("**/api/v1/social/invitations", async (r) => r.fulfill({ status: 200, json: [] }));
  await page.route("**/api/v1/social/circles/101", async (r) => r.fulfill({ status: 200, json: SAMPLE_CIRCLE }));
  await page.route("**/api/v1/social/circles/101/capabilities", async (r) =>
    r.fulfill({ status: 200, json: SAMPLE_CIRCLE.capabilities }),
  );
  await page.route("**/api/v1/social/circles/101/members", async (r) =>
    r.fulfill({
      status: 200,
      json: [
        { memberId: 1, userId: 1, fullName: "Arjun Sharma", roleCode: "OWNER", status: "ACTIVE" },
        { memberId: 2, userId: 2, fullName: "Meera Kapoor", roleCode: "MEMBER", status: "ACTIVE" },
      ],
    }),
  );
  await page.route("**/api/v1/kitty-circles/my**", async (r) =>
    r.fulfill({
      status: 200,
      json: {
        content: [
          {
            id: 201,
            circleName: "Mana Queens Kitty",
            categoryCode: "KITTY_PARTY",
            privacyType: "PRIVATE",
            currentMembersCount: 12,
            currentUserRole: "OWNER",
          },
        ],
      },
    }),
  );
  await page.route("**/api/v1/kitty-expenses/**", async (r) => r.fulfill({ status: 200, json: [] }));
  await page.route("**/api/v1/kitty-ledger/**", async (r) => r.fulfill({ status: 404, json: {} }));
  await page.route("**/api/v1/kitty-events/**", async (r) => r.fulfill({ status: 200, json: [] }));
  await page.route("**/api/v1/kitty-games/**", async (r) => r.fulfill({ status: 200, json: null }));
  await page.route("**/api/v1/social/groups/301/**", async (r) => r.fulfill({ status: 200, json: [] }));
}

test.describe("Social Hub & Kitty / Play Tambola journeys", () => {
  test("renders dashboard and distinct create wizard steps per CTA", async ({ page }) => {
    await setupSocialHubMocks(page);
    await page.goto("/social-hub", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("One home for every community circle")).toBeVisible();
    await expect(page.getByText("Mana Queens Kitty")).toBeVisible();

    // "+ Create Circle" opens Step 1 (Choose type)
    await page.getByRole("button", { name: /Create Circle/i }).first().click();
    await expect(page.getByRole("heading", { name: "Create a Social Circle" })).toBeVisible();
    await expect(page.getByText("Choose your circle type")).toBeVisible();
    await page.getByRole("button", { name: "Close wizard" }).click();

    // "+ Kitty Circle" opens directly on Step 2 (Create Kitty Circle)
    await page.getByRole("button", { name: /Kitty Circle/i }).click();
    await expect(page.getByRole("heading", { name: "Create Kitty Circle" })).toBeVisible();
    await page.getByRole("button", { name: "Close wizard" }).click();

    // "+ Interest Club" opens directly on Step 2 (Create Interest Club)
    await page.getByRole("button", { name: /Interest Club/i }).click();
    await expect(page.getByRole("heading", { name: "Create Interest Club" })).toBeVisible();
  });

  test("nested workspace tab route renders host rotation and Kitty/Tambola has Back to Social Hub", async ({ page }) => {
    await setupSocialHubMocks(page);
    await page.goto("/social-hub/circles/101/events", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Recurring Host Rotation (Social Hosting)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save Schedule" })).toBeVisible();

    await page.goto("/kitty-party/201/housie", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("link", { name: /Back to Social Hub/i })).toBeVisible();
    await expect(page.getByText(/Live Housie \/ Tambola/i)).toBeVisible();
  });
});
