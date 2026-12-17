import { test, expect, type Page, type Route } from "@playwright/test";
import { injectAuth, mockAuthRoutes } from "../fixtures/auth";

const MY_PROFILE = {
  playerId: "1",
  playerName: "Arjun Sharma",
  sports: [{ sport: "CRICKET", skillLevel: "INTERMEDIATE", yearsPlaying: 4 }],
  location: "Block A, 101",
  bio: "Weekend cricketer",
  matchesPlayed: 5,
  rating: 0,
  availability: ["Saturday", "Sunday"],
  preferredTime: "EVENING",
  lastActive: "2026-12-16T10:00:00Z",
};

const PROFILES = [
  {
    playerId: "2",
    playerName: "Meera Krishnan",
    sports: [{ sport: "CRICKET", skillLevel: "INTERMEDIATE", yearsPlaying: 3 }],
    location: "Tower B, 204",
    bio: "Love weekend cricket",
    matchesPlayed: 8,
    rating: 0,
    availability: ["Saturday"],
    preferredTime: "EVENING",
    lastActive: "2026-12-16T10:00:00Z",
  },
  {
    playerId: "3",
    playerName: "Rahul Verma",
    sports: [{ sport: "FOOTBALL", skillLevel: "ADVANCED", yearsPlaying: 6 }],
    location: "Tower C, 305",
    bio: "Football every evening",
    matchesPlayed: 12,
    rating: 0,
    availability: ["Monday", "Wednesday"],
    preferredTime: "EVENING",
    lastActive: "2026-12-15T10:00:00Z",
  },
];

async function mockMatchmaking(page: Page, playpals: string[] = ["3"]) {
  await injectAuth(page);
  await mockAuthRoutes(page);
  await page.route("**/api/sports/dugout/matchmaking/profiles", (route: Route) =>
    route.fulfill({ status: 200, json: { profiles: PROFILES, myProfile: MY_PROFILE, playpals } }),
  );
  await page.route("**/api/comm/conversations?**", (route: Route) =>
    route.fulfill({ status: 200, json: [] }),
  );
}

test.describe("Sports matchmaking", () => {
  test.setTimeout(120_000);

  test("loads real profiles from the backend and ranks compatible players", async ({ page }) => {
    await mockMatchmaking(page);
    await page.goto("/sports/my-sports?tab=matchmaking");

    await expect(page.getByText("Meera Krishnan", { exact: true })).toBeVisible();
    await expect(page.getByText("Tower B, 204")).toBeVisible();
    await expect(page.getByText("1 players ranked by compatibility")).toBeVisible();
    // Seed/localStorage player names must not appear once the API responds.
    await expect(page.getByText("Arjun Desai")).toHaveCount(0);
  });

  test("shows PlayPals from the backend and toggles them through the API", async ({ page }) => {
    await mockMatchmaking(page, ["3"]);
    let toggleRequest = false;
    await page.route("**/api/sports/dugout/matchmaking/playpals/2", async (route) => {
      toggleRequest = true;
      expect(route.request().method()).toBe("POST");
      await route.fulfill({ status: 200, json: { added: true, playpals: ["3", "2"] } });
    });

    await page.goto("/sports/my-sports?tab=matchmaking");
    await page.getByRole("button", { name: /Add PlayPal/i }).click();

    await expect.poll(() => toggleRequest).toBe(true);
    await expect(page.getByRole("button", { name: /^PlayPal$/ })).toBeVisible();

    await page.getByRole("button", { name: /^PlayPals$/ }).last().click();
    await expect(page.getByText("Rahul Verma", { exact: true })).toBeVisible();
    await expect(page.getByText("Meera Krishnan", { exact: true })).toBeVisible();
  });

  test("persists profile edits to the backend", async ({ page }) => {
    await mockMatchmaking(page);
    let savedPayload: Record<string, unknown> | null = null;
    await page.route("**/api/sports/dugout/matchmaking/profile", async (route) => {
      savedPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        json: { ...MY_PROFILE, location: savedPayload?.location, bio: savedPayload?.bio },
      });
    });

    await page.goto("/sports/my-sports?tab=matchmaking");
    await page.getByRole("button", { name: /^Edit$/ }).click();

    const locationInput = page.getByPlaceholder("Flat / block / area");
    await locationInput.fill("Tower D, 410");
    await page.getByPlaceholder("Tell players a little about your game...").fill("Ready for weekend matches");
    await page.getByRole("button", { name: /Save Profile/i }).click();

    await expect.poll(() => savedPayload).not.toBeNull();
    expect(savedPayload).toMatchObject({
      location: "Tower D, 410",
      bio: "Ready for weekend matches",
    });
    await expect(page.getByText("Tower D")).toBeVisible();
  });

  test("uses the existing chat for player messages and conversation list", async ({ page }) => {
    let conversations: Record<string, unknown>[] = [];
    await mockMatchmaking(page);
    await page.unroute("**/api/comm/conversations?**");
    await page.route("**/api/comm/conversations?**", (route) =>
      route.fulfill({ status: 200, json: conversations }),
    );
    let directTarget: number | null = null;
    await page.route("**/api/comm/conversations/direct", async (route) => {
      directTarget = route.request().postDataJSON()?.targetUserId ?? null;
      await route.fulfill({
        status: 200,
        json: {
          id: "conv-42",
          type: "DIRECT",
          scope: "SINGLE_COMMUNITY",
          isGroup: false,
          unreadCount: 0,
          memberCount: 2,
          members: [],
          directPeer: { userId: 2, fullName: "Meera Krishnan", isOnline: true },
          createdAt: "2026-12-16T10:00:00Z",
        },
      });
    });

    await page.goto("/sports/my-sports?tab=matchmaking");
    await page.getByRole("button", { name: /^Message$/ }).first().click();

    await expect.poll(() => directTarget).toBe(2);
    await page.waitForURL("**/chat/conv-42");

    conversations = [
      {
        id: "conv-42",
        type: "DIRECT",
        scope: "SINGLE_COMMUNITY",
        isGroup: false,
        unreadCount: 2,
        memberCount: 2,
        members: [],
        directPeer: { userId: 2, fullName: "Meera Krishnan", isOnline: true },
        lastMessagePreview: "See you on Saturday",
        lastMessageAt: "2026-12-16T10:00:00Z",
        createdAt: "2026-12-16T09:00:00Z",
      },
    ];
    await page.goto("/sports/my-sports?tab=matchmaking");
    await page.getByRole("button", { name: /^Messages/ }).last().click();
    await expect(page.getByText("Meera Krishnan", { exact: true })).toBeVisible();
    await page.getByText("Meera Krishnan", { exact: true }).click();
    await page.waitForURL("**/chat/conv-42");
  });
});
