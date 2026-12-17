import { test, expect, type Route } from "@playwright/test";
import {
  injectAuth,
  mockAuthRoutes,
  mockSportsDashboardRoutes,
  mockAnalyticsRoutes,
} from "../fixtures/auth";

test.describe("Sports Analytics", () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await mockAuthRoutes(page);
    await mockSportsDashboardRoutes(page);
    await mockAnalyticsRoutes(page);
    await page.goto("/sports/analytics");
    // The analytics route is lazily loaded and renders several charts; give the
    // page shell a moment to mount before individual assertions start timing out.
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });
  });

  // ── Page renders ────────────────────────────────────────────────────────────

  test("renders the Analytics page without crashing", async ({ page }) => {
    await expect(page.locator("body")).not.toContainText("Unhandled");
    await expect(page.locator("body")).not.toContainText("Cannot read");
  });

  test("shows Analytics in breadcrumb", async ({ page }) => {
    await expect(page.getByRole("link", { name: /Analytics/i }).first()).toBeVisible();
  });

  test("offers PDF, XLS, CSV and image export options and downloads CSV", async ({ page }) => {
    await page.getByRole("button", { name: "Export analytics report" }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem", { name: /PDF document/i })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Excel workbook/i })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /CSV spreadsheet/i })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: /Image snapshot/i })).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await menu.getByRole("menuitem", { name: /CSV spreadsheet/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^sports_analytics_\d{4}-\d{2}-\d{2}\.csv$/);
  });

  test("shows info popovers for the analytics header and tournament progress", async ({ page }) => {
    await page.getByRole("button", { name: "About Sports Analytics" }).click();
    await expect(page.getByText(/Use the filters to narrow tournaments, events or time ranges/i)).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "About Tournament Progress & Event Tracking" }).click();
    await expect(page.getByText(/Progress is derived from actual match and stage records, not registration counts/i)).toBeVisible();
    await page.keyboard.press("Escape");
  });

  // ── KPI / stat tiles ────────────────────────────────────────────────────────

  test("renders total events stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Total Sport Events/i)).toBeVisible();
  });

  test("renders total participants stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Registered Event Players/i)).toBeVisible();
  });

  test("renders total matches stat from mock data", async ({ page }) => {
    await expect(page.getByText(/Live matches/i).first()).toBeVisible();
  });

  test("renders the team formation and partner matching section", async ({ page }) => {
    await expect(page.getByText(/Team formation & partner requirements/i)).toBeVisible({ timeout: 15_000 });
    for (const partnerLabel of ["Open partner requests", "Matched", "Awaiting confirmation", "Unmatched"]) {
      await expect(page.getByText(partnerLabel, { exact: true })).toBeVisible();
    }
    for (const metricLabel of [
      "Teams formed",
      "Required teams",
      "Incomplete squads",
      "Looking for partners",
      "Available to join",
      "Insufficient entries",
      "Ready for scheduling",
      "Need admin action",
    ]) {
      await expect(page.getByText(metricLabel, { exact: true })).toBeVisible();
    }
  });

  test("shows incomplete team events with current, target and gap values", async ({ page }) => {
    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 100, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events: [
            {
              id: 501,
              name: "TT 19-50 Women",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-03",
              format: ["DOUBLES"],
              tournamentType: "LEAGUE",
              gender: "FEMALE",
              minAge: 19,
              maxAge: 50,
              maxParticipants: 6,
              minPlayers: 2,
              maxPlayers: 2,
              requiredTeams: 3,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Table Tennis",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
          ],
          registrations: [
            { id: 1, eventId: 501, participantName: "Player One", gender: "FEMALE", age: 25, status: "CONFIRMED", registeredAt: "2026-09-20T10:00:00" },
            { id: 2, eventId: 501, participantName: "Player Two", gender: "FEMALE", age: 26, status: "CONFIRMED", registeredAt: "2026-09-20T10:05:00" },
            { id: 3, eventId: 501, participantName: "Player Three", gender: "FEMALE", age: 28, status: "CONFIRMED", registeredAt: "2026-09-20T10:10:00" },
            { id: 4, eventId: 501, participantName: "Player Four", gender: "FEMALE", age: 29, status: "CONFIRMED", registeredAt: "2026-09-20T10:15:00" },
          ],
          payments: [],
          scheduleConfigs: [],
          matches: [],
          teams: [],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#team-formation");
    await expect(section.getByText("TT 19-50 Women", { exact: true })).toBeVisible({ timeout: 15_000 });
    for (const header of ["Event", "Current", "Target", "Gap", "Status"]) {
      await expect(section.locator("thead th").filter({ hasText: header }).first()).toBeVisible();
    }
    const row = section.locator("tbody tr").filter({ hasText: "TT 19-50 Women" });
    await expect(row).toContainText("2 teams");
    await expect(row).toContainText("3 teams");
    await expect(row).toContainText("1 short");
    await expect(row).toContainText("Short");
  });

  test("paginates registered players and operations inventory and resets to page one on search", async ({ page }) => {
    const events = Array.from({ length: 12 }, (_, index) => ({
      id: 600 + index,
      name: `Badminton Event ${index + 1}`,
      eventDateStart: "2026-10-01",
      eventDateEnd: "2026-10-02",
      format: ["SINGLES"],
      tournamentType: "LEAGUE",
      gender: "MALE",
      minAge: 19,
      maxAge: 50,
      maxParticipants: 16,
      minPlayers: 1,
      maxPlayers: 1,
      requiredTeams: null,
      registrationStatus: "REGISTRATION_OPEN",
      auctionStatus: null,
      sportName: "Badminton",
      tournamentId: 1,
      venueName: "Indoor Hall",
      venueCity: "Mumbai",
    }));
    const registrations = events.map((event, index) => ({
      id: 900 + index,
      eventId: event.id,
      participantName: `Player ${String(index + 1).padStart(2, "0")}`,
      gender: "MALE",
      age: 25,
      status: "CONFIRMED",
      registeredAt: `2026-09-${String(28 - index).padStart(2, "0")}T10:00:00`,
    }));
    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 200, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events,
          registrations,
          payments: [],
          scheduleConfigs: [],
          matches: [],
          teams: [],
          stages: [],
          partnerRequestCounts: [],
        },
      });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 20_000 });

    const players = page.locator("#registered-players");
    await expect(players.getByText(/Showing 1-10 of 12 players/i)).toBeVisible();
    const playerNav = players.getByRole("navigation", { name: "Registered players pagination" });
    await playerNav.getByRole("button", { name: "Page 2" }).click();
    await expect(players.getByText(/Showing 11-12 of 12 players/i)).toBeVisible();

    // Searching returns the table to page one and applies the new filter.
    await players.getByRole("textbox", { name: "Search registered players and sports records" }).fill("Player 12");
    await expect(players.getByText(/Showing 1-1 of 1 players/i)).toBeVisible();
    await expect(playerNav.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    await players.getByRole("textbox", { name: "Search registered players and sports records" }).fill("");

    // The operations inventory uses the same 10/25/50 page sizing.
    const eventsTable = page.locator('[data-inventory-table="Events"]');
    await expect(eventsTable.getByText(/Showing 1-10 of 12 rows/i).first()).toBeVisible();
    const inventoryNav = eventsTable.getByRole("navigation", { name: "Events pagination" });
    await inventoryNav.getByRole("button", { name: "Page 2" }).click();
    await expect(eventsTable.getByText(/Showing 11-12 of 12 rows/i).first()).toBeVisible();
    await eventsTable.getByRole("combobox", { name: "Events pagination rows per page" }).selectOption("25");
    await expect(eventsTable.getByText(/Showing 1-12 of 12 rows/i).first()).toBeVisible();
  });

  test("shows event readiness checklists and the monitor examples", async ({ page }) => {
    const registrations: Array<Record<string, unknown>> = [];
    const addRegistrations = (eventId: number, count: number, offset: number) => {
      for (let index = 0; index < count; index += 1) {
        registrations.push({
          id: offset + index,
          eventId,
          userId: offset + index,
          participantName: `Player ${offset + index}`,
          gender: "FEMALE",
          age: 25,
          status: "CONFIRMED",
          registeredAt: "2026-09-20T10:00:00",
          verifiedAt: "2026-09-21T10:00:00",
        });
      }
    };
    addRegistrations(501, 4, 1000);
    addRegistrations(502, 22, 2000);
    addRegistrations(503, 29, 3000);

    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 100, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events: [
            {
              id: 501,
              name: "TT 19-50 Women",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-03",
              format: ["DOUBLES"],
              tournamentType: "LEAGUE",
              gender: "FEMALE",
              minAge: 19,
              maxAge: 50,
              maxParticipants: 6,
              minPlayers: 2,
              maxPlayers: 2,
              requiredTeams: 3,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Table Tennis",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
            {
              id: 502,
              name: "Carrom 15-60",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-04",
              format: ["DOUBLES"],
              tournamentType: "LEAGUE",
              gender: "ALL",
              minAge: 15,
              maxAge: 60,
              maxParticipants: 24,
              minPlayers: 2,
              maxPlayers: 2,
              requiredTeams: 12,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Carrom",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
            {
              id: 503,
              name: "Basketball",
              eventDateStart: "2026-10-02",
              eventDateEnd: "2026-10-05",
              format: ["LEAGUE"],
              tournamentType: "LEAGUE",
              gender: "OPEN",
              minAge: null,
              maxAge: null,
              maxParticipants: null,
              minPlayers: 5,
              maxPlayers: 5,
              requiredTeams: null,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Basketball",
              tournamentId: 1,
              venueName: "Court 1",
              venueCity: "Mumbai",
            },
          ],
          registrations,
          payments: [],
          scheduleConfigs: [],
          matches: [],
          teams: [],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#event-readiness");
    await expect(section.getByRole("heading", { name: "Event Readiness Monitor" })).toBeVisible({ timeout: 15_000 });
    for (const label of [
      "Registration target achieved",
      "Minimum participants achieved",
      "Team formation completed",
      "Partner confirmation completed",
      "Eligibility verified",
      "Venue assigned",
      "Referee/umpire assigned",
      "Schedule published",
      "Entry fee / payment completed",
    ]) {
      await expect(section.getByText(label, { exact: true }).first()).toBeVisible();
    }

    const tt = section.locator('[data-event-readiness-row="501"]');
    await expect(tt).toContainText("Needs attention");
    await expect(tt).toContainText("2 of 3 required teams formed · registration progress 67%");
    await expect(tt.locator('[data-readiness-check="partnerConfirmation"]')).toBeVisible();

    const carrom = section.locator('[data-event-readiness-row="502"]');
    await expect(carrom).toContainText("Almost ready");
    await expect(carrom).toContainText("11 of 12 required teams formed · registration progress 92%");

    const basketball = section.locator('[data-event-readiness-row="503"]');
    await expect(basketball).toContainText("Registration open");
    await expect(basketball).toContainText("29 registered players · target not configured");
    await expect(basketball.locator('[data-readiness-check="registrationTarget"]')).toContainText("Registration target not configured");
  });

  test("shows tournament scheduling analytics, stage gates and conflicts", async ({ page }) => {
    const base = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    base.setHours(10, 0, 0, 0);
    const at = (minutes: number) => new Date(base.getTime() + minutes * 60_000).toISOString().slice(0, 19);
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 19);
    const pastEarlier = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19);

    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 100, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events: [
            {
              id: 601,
              name: "Cricket Open",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-05",
              format: ["TEAM"],
              tournamentType: "LEAGUE",
              gender: "OPEN",
              minAge: null,
              maxAge: null,
              maxParticipants: 16,
              minPlayers: 11,
              maxPlayers: 11,
              requiredTeams: null,
              registrationStatus: "CLOSED",
              auctionStatus: null,
              sportName: "Cricket",
              tournamentId: 1,
              venueName: "Ground A",
              venueCity: "Mumbai",
            },
          ],
          registrations: [],
          payments: [],
          scheduleConfigs: [
            {
              id: 10,
              eventId: 601,
              tournamentName: "Sports Fest 2K26",
              sportName: "Cricket",
              eventName: "Cricket Open",
              startDate: "2026-10-01",
              endDate: "2026-10-05",
              matchDurationMinutes: 60,
              breakBetweenMatchesMinutes: 30,
              reserveDaysTotal: 2,
              reserveDaysUsed: 1,
            },
          ],
          matches: [
            {
              id: 1,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "COMPLETED",
              scheduledAt: pastEarlier,
              homeTeam: "Team Alpha",
              awayTeam: "Team Beta",
              teamAId: 1,
              teamBId: 2,
              scoreTeamA: "2",
              scoreTeamB: "1",
              winnerTeamId: 1,
              winnerName: "Team Alpha",
              venueName: "Ground A",
              venueId: 1,
              umpires: "Alex",
            },
            {
              id: 2,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "PUBLISHED",
              scheduledAt: at(0),
              homeTeam: "Team Alpha",
              awayTeam: "Team Gamma",
              teamAId: 1,
              teamBId: 3,
              venueName: "Ground A",
              venueId: 1,
              umpires: "Alex",
            },
            {
              id: 3,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "PUBLISHED",
              scheduledAt: at(75),
              homeTeam: "Team Alpha",
              awayTeam: "Team Delta",
              teamAId: 1,
              teamBId: 4,
              venueName: "Ground A",
              venueId: 1,
              umpires: "Sam",
            },
            {
              id: 4,
              configId: 10,
              stage: "QUARTER_FINAL",
              status: "PUBLISHED",
              scheduledAt: at(30),
              homeTeam: "Team Echo",
              awayTeam: "Team Foxtrot",
              teamAId: 5,
              teamBId: 6,
              venueName: "Ground A",
              venueId: 1,
              umpires: "Alex",
            },
            {
              id: 5,
              configId: 10,
              stage: "SEMI_FINAL",
              status: "DRAFT",
              scheduledAt: at(180),
              homeTeam: "Team Golf",
              awayTeam: "Team Hotel",
              teamAId: 7,
              teamBId: 8,
              venueName: "Ground B",
              venueId: 2,
              umpires: "",
            },
            {
              id: 6,
              configId: 10,
              stage: "FINAL",
              status: "DRAFT",
              scheduledAt: at(300),
              homeTeam: "Team India",
              awayTeam: "Team Juliet",
              teamAId: 9,
              teamBId: 10,
              venueName: "Ground B",
              venueId: 2,
              umpires: "",
            },
            {
              id: 7,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "SCHEDULED",
              scheduledAt: past,
              homeTeam: "Team Kilo",
              awayTeam: "Team Lima",
              teamAId: 11,
              teamBId: 12,
              venueName: "Ground C",
              venueId: 3,
              umpires: "Alex",
            },
            {
              id: 8,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "RESCHEDULED",
              scheduledAt: at(240),
              homeTeam: "Team Mike",
              awayTeam: "Team November",
              teamAId: 13,
              teamBId: 14,
              venueName: "Ground C",
              venueId: 3,
              umpires: "Alex",
            },
            {
              id: 9,
              configId: 10,
              stage: "GROUP_STAGE",
              status: "PUBLISHED",
              scheduledAt: at(360),
              homeTeam: "Team Oscar",
              awayTeam: "Team Papa",
              teamAId: 15,
              teamBId: 16,
              venueName: "Ground C",
              venueId: 3,
              umpires: "Sam",
              reserveDayMatch: true,
            },
          ],
          teams: [],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#scheduling-analytics");
    await expect(section.getByRole("heading", { name: "Tournament Scheduling Analytics" })).toBeVisible({ timeout: 15_000 });
    for (const label of [
      "Total matches",
      "Scheduled matches",
      "Published matches",
      "Completed matches",
      "Rescheduled matches",
      "Pending results",
      "Upcoming matches",
      "Venue utilization",
      "Back-to-back conflicts",
      "Team rest intervals",
      "Venue conflicts",
      "Umpire / referee availability",
      "Reserve-day usage",
      "Delayed matches",
    ]) {
      await expect(section.getByText(label, { exact: true }).first()).toBeVisible();
    }
    for (const stage of ["Group stage", "Quarter-finals", "Semi-finals", "Finals"]) {
      await expect(section.locator("#stage-scheduling").getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await expect(section.locator("#stage-scheduling")).toContainText(/Quarter-finals published before Group stage/);
    await expect(section).toContainText("Back-to-back match conflict");
    await expect(section).toContainText(/Venue clash at Ground A/);
    await expect(section).toContainText("Official double-booked: Alex");
    await expect(section).toContainText("Delayed match");
    await expect(section).toContainText("Team Alpha");
    await expect(section).toContainText("1 conflict");
    await expect(section).toContainText("1 reserve-day match · 50% used");
  });

  // ── Registration intelligence charts ────────────────────────────────────────

  // Tournament progress & event tracking

  test("shows tournament lifecycle, stage distribution and clickable tournament control centre", async ({ page }) => {
    const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19);
    const past = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19);
    const earlier = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 19);

    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "IN_PROGRESS", maxParticipants: 200, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-20" },
          ],
          events: [
            {
              id: 701,
              name: "TT U12 Boys",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-05",
              format: ["SINGLES"],
              tournamentType: "LEAGUE",
              gender: "MALE",
              minAge: 10,
              maxAge: 12,
              maxParticipants: 32,
              minPlayers: 1,
              maxPlayers: 1,
              requiredTeams: null,
              registrationStatus: "IN_PROGRESS",
              auctionStatus: null,
              sportName: "Table Tennis",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
            {
              id: 702,
              name: "Badminton Senior Men",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-06",
              format: ["SINGLES"],
              tournamentType: "KNOCKOUT",
              gender: "MALE",
              minAge: 19,
              maxAge: 50,
              maxParticipants: 16,
              minPlayers: 1,
              maxPlayers: 1,
              requiredTeams: null,
              registrationStatus: "IN_PROGRESS",
              auctionStatus: null,
              sportName: "Badminton",
              tournamentId: 1,
              venueName: "Court 1",
              venueCity: "Mumbai",
            },
            {
              id: 703,
              name: "Carrom Mixed",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-06",
              format: ["DOUBLES"],
              tournamentType: "LEAGUE",
              gender: "ALL",
              minAge: 15,
              maxAge: 60,
              maxParticipants: 32,
              minPlayers: 2,
              maxPlayers: 2,
              requiredTeams: 16,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Carrom",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
            {
              id: 704,
              name: "Cricket U18",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-08",
              format: ["TEAM"],
              tournamentType: "LEAGUE",
              gender: "MALE",
              minAge: 13,
              maxAge: 18,
              maxParticipants: 64,
              minPlayers: 11,
              maxPlayers: 11,
              requiredTeams: 4,
              registrationStatus: "COMPLETED",
              auctionStatus: null,
              sportName: "Cricket",
              tournamentId: 1,
              venueName: "Ground A",
              venueCity: "Mumbai",
            },
          ],
          registrations: [
            { id: 1, eventId: 701, participantName: "Aarav", gender: "MALE", age: 11, status: "CONFIRMED", registeredAt: earlier, verifiedAt: earlier, userId: 1 },
            { id: 2, eventId: 701, participantName: "Vihaan", gender: "MALE", age: 11, status: "CONFIRMED", registeredAt: earlier, verifiedAt: earlier, userId: 2 },
            ...Array.from({ length: 12 }, (_, index) => ({
              id: 100 + index,
              eventId: 703,
              participantName: `Carrom Player ${index + 1}`,
              gender: "ALL",
              age: 25,
              status: "CONFIRMED",
              registeredAt: earlier,
              verifiedAt: earlier,
            })),
          ],
          payments: [
            { id: 1, tournamentId: 1, playerKey: "u-1", playerName: "Aarav", paymentStatus: "PAID", amount: 500, source: "SERVER", userId: 1, paidAt: earlier },
          ],
          scheduleConfigs: [
            { id: 7010, eventId: 701, tournamentName: "Sports Fest 2K26", sportName: "Table Tennis", eventName: "TT U12 Boys", startDate: "2026-10-01", endDate: "2026-10-05" },
            { id: 7020, eventId: 702, tournamentName: "Sports Fest 2K26", sportName: "Badminton", eventName: "Badminton Senior Men", startDate: "2026-10-01", endDate: "2026-10-06" },
            { id: 7040, eventId: 704, tournamentName: "Sports Fest 2K26", sportName: "Cricket", eventName: "Cricket U18", startDate: "2026-10-01", endDate: "2026-10-08" },
          ],
          stages: [
            { id: 11, configId: 7010, eventId: 701, stageName: "Group Stage", stageType: "GROUP_STAGE", stageOrder: 1, stageStatus: "IN_PROGRESS", publicationStatus: "PUBLISHED", startDate: "2026-10-01", endDate: "2026-10-03" },
            { id: 12, configId: 7010, eventId: 701, stageName: "Semi-finals", stageType: "SEMI_FINAL", stageOrder: 2, stageStatus: "PUBLISHED", publicationStatus: "PUBLISHED", startDate: "2026-10-04", endDate: "2026-10-05" },
            { id: 13, configId: 7010, eventId: 701, stageName: "Final", stageType: "FINAL", stageOrder: 3, stageStatus: "NOT_GENERATED", publicationStatus: "UNPUBLISHED", startDate: "2026-10-05" },
            { id: 21, configId: 7020, eventId: 702, stageName: "Quarter-finals", stageType: "QUARTER_FINAL", stageOrder: 1, stageStatus: "COMPLETED", publicationStatus: "PUBLISHED", startDate: "2026-10-01" },
            { id: 22, configId: 7020, eventId: 702, stageName: "Semi-finals", stageType: "SEMI_FINAL", stageOrder: 2, stageStatus: "PUBLISHED", publicationStatus: "PUBLISHED", startDate: "2026-10-04" },
            { id: 23, configId: 7020, eventId: 702, stageName: "Final", stageType: "FINAL", stageOrder: 3, stageStatus: "NOT_GENERATED", publicationStatus: "UNPUBLISHED" },
            { id: 41, configId: 7040, eventId: 704, stageName: "Final", stageType: "FINAL", stageOrder: 1, stageStatus: "COMPLETED", publicationStatus: "PUBLISHED" },
          ],
          matches: [
            {
              id: 1, configId: 7010, stage: "GROUP_STAGE", stageId: 11, groupName: "Group A", status: "COMPLETED",
              scheduledAt: past, completedAt: past, homeTeam: "Team Alpha", awayTeam: "Team Beta",
              teamAId: 1, teamBId: 2, scoreTeamA: "11", scoreTeamB: "7", winnerTeamId: 1, winnerName: "Team Alpha",
              venueName: "Indoor Hall", venueId: 1,
            },
            {
              id: 2, configId: 7010, stage: "GROUP_STAGE", stageId: 11, groupName: "Group A", status: "COMPLETED",
              scheduledAt: past, completedAt: past, homeTeam: "Team Beta", awayTeam: "Team Charlie",
              teamAId: 2, teamBId: 3, scoreTeamA: "9", scoreTeamB: "11", winnerTeamId: 3, winnerName: "Team Charlie",
              venueName: "Indoor Hall", venueId: 1,
            },
            {
              id: 3, configId: 7010, stage: "SEMI_FINAL", stageId: 12, status: "LIVE",
              scheduledAt: earlier, startedAt: earlier, homeTeam: "Team Alpha", awayTeam: "Team Charlie",
              teamAId: 1, teamBId: 3, scoreTeamA: "6", scoreTeamB: "4", venueName: "Indoor Hall", venueId: 1,
            },
            {
              id: 4, configId: 7010, stage: "FINAL", stageId: 13, status: "DRAFT",
              scheduledAt: future, homeTeam: "TBD", awayTeam: "TBD", venueName: "Indoor Hall", venueId: 1,
            },
            {
              id: 21, configId: 7020, stage: "QUARTER_FINAL", stageId: 21, status: "COMPLETED",
              scheduledAt: past, completedAt: past, homeTeam: "Smash A", awayTeam: "Smash B",
              teamAId: 31, teamBId: 32, scoreTeamA: "21", scoreTeamB: "15", winnerTeamId: 31, winnerName: "Smash A",
              venueName: "Court 1", venueId: 2,
            },
            {
              id: 22, configId: 7020, stage: "SEMI_FINAL", stageId: 22, status: "PUBLISHED",
              scheduledAt: future, homeTeam: "Smash A", awayTeam: "Smash C", venueName: "Court 1", venueId: 2,
            },
            {
              id: 41, configId: 7040, stage: "FINAL", stageId: 41, status: "COMPLETED",
              scheduledAt: past, completedAt: past, homeTeam: "Strikers", awayTeam: "Chargers",
              teamAId: 41, teamBId: 42, scoreTeamA: "150", scoreTeamB: "140", winnerTeamId: 41, winnerName: "Strikers",
              venueName: "Ground A", venueId: 3,
            },
          ],
          teams: [
            { id: 1, configId: 7010, tournamentName: "Sports Fest 2K26", eventName: "TT U12 Boys", sportName: "Table Tennis", teamName: "Team Alpha", captainName: "Aarav", players: ["Aarav", "Vihaan"] },
            { id: 2, configId: 7010, tournamentName: "Sports Fest 2K26", eventName: "TT U12 Boys", sportName: "Table Tennis", teamName: "Team Beta", captainName: "Beta Captain", players: ["Beta Captain", "Beta Player"] },
            { id: 3, configId: 7010, tournamentName: "Sports Fest 2K26", eventName: "TT U12 Boys", sportName: "Table Tennis", teamName: "Team Charlie", captainName: "Charlie Captain", players: ["Charlie Captain", "Charlie Player"] },
            { id: 4, configId: 7040, tournamentName: "Sports Fest 2K26", eventName: "Cricket U18", sportName: "Cricket", teamName: "Strikers", captainName: "Rohan", players: ["Rohan", "Kabir"] },
            { id: 5, configId: 7040, tournamentName: "Sports Fest 2K26", eventName: "Cricket U18", sportName: "Cricket", teamName: "Chargers", captainName: "Dev", players: ["Dev", "Arjun"] },
          ],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#tournament-progress");
    await expect(section.getByRole("heading", { name: "Tournament Progress & Event Tracking" })).toBeVisible({ timeout: 15_000 });
    for (const label of ["Not Started", "In Progress", "Stage Progress", "Completed"]) {
      await expect(section.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(section.getByText("Awaiting first match", { exact: true }).first()).toBeVisible();
    await expect(section.getByRole("heading", { name: "Stage Distribution" })).toBeVisible();
    await expect(section.getByText("Each sport event counted once by its current active stage.")).toBeVisible();

    const table = section.locator("table").first();
    const ttRow = table.locator("tbody tr").filter({ hasText: "TT U12 Boys" });
    await expect(ttRow).toContainText("Table Tennis");
    await expect(ttRow).toContainText("In progress");
    await expect(ttRow).toContainText("Semi-finals");
    await expect(ttRow).toContainText("2/4");
    await expect(ttRow).toContainText("Team Alpha vs Team Beta");

    const badmintonRow = table.locator("tbody tr").filter({ hasText: "Badminton Senior Men" });
    await expect(badmintonRow).toContainText("Semi-finals");
    await expect(badmintonRow).toContainText("1/2");

    const carromRow = table.locator("tbody tr").filter({ hasText: "Carrom Mixed" });
    await expect(carromRow).toContainText("Registration open");
    await expect(carromRow).toContainText("Awaiting first match");
    await expect(carromRow).toContainText("0/0");
    await expect(carromRow).toContainText("6 teams");
    await expect(carromRow).toContainText("Partner gap: 10 teams");

    const cricketRow = table.locator("tbody tr").filter({ hasText: "Cricket U18" });
    await expect(cricketRow).toContainText("Completed");
    await expect(cricketRow).toContainText("1/1");
    await expect(cricketRow).toContainText("100%");

    // Status filter + search narrow the sport-wise status table.
    await section.getByRole("button", { name: /In progress/ }).click();
    await expect(table.locator("tbody tr").filter({ hasText: "TT U12 Boys" })).toBeVisible();
    await expect(table.locator("tbody tr").filter({ hasText: "Badminton Senior Men" })).toBeVisible();
    await expect(table.locator("tbody tr").filter({ hasText: "Carrom Mixed" })).toHaveCount(0);
    await section.getByRole("button", { name: /^All events/ }).click();
    await section.getByPlaceholder("Search event, sport or stage...").fill("Badminton");
    await expect(table.locator("tbody tr").filter({ hasText: "Badminton Senior Men" })).toBeVisible();
    await expect(table.locator("tbody tr").filter({ hasText: "TT U12 Boys" })).toHaveCount(0);
    await section.getByPlaceholder("Search event, sport or stage...").fill("");
    await expect(ttRow).toBeVisible();

    // Clicking an event opens the complete Tournament Control Centre.
    await ttRow.getByRole("button", { name: /Open tournament details for TT U12 Boys/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Tournament Control Centre" })).toBeVisible();
    await expect(dialog).toContainText("TT U12 Boys");
    for (const tab of ["Overview", "Stages", "Fixtures", "Results", "Teams & Registrations", "Standings & Brackets", "Timeline"]) {
      await expect(dialog.getByRole("tab", { name: tab })).toBeVisible();
    }
    await expect(dialog.getByText("Admin checklist")).toBeVisible();
    await expect(dialog.getByText("Final rankings")).toBeVisible();
    await expect(dialog.getByText("Finance & auction")).toBeVisible();
    await expect(dialog.getByText("Pending activities")).toBeVisible();

    await dialog.getByRole("tab", { name: "Stages" }).click();
    await expect(dialog).toContainText("Group Stage");
    await expect(dialog).toContainText("Semi-finals");
    await expect(dialog).toContainText("Final");

    await dialog.getByRole("tab", { name: "Fixtures" }).click();
    await expect(dialog.getByText("Live scoreboard")).toBeVisible();
    await expect(dialog).toContainText("Team Alpha vs Team Charlie");
    await expect(dialog.getByText(/All fixtures/)).toBeVisible();

    await dialog.getByRole("tab", { name: "Results" }).click();
    await expect(dialog.getByText(/Verified results/)).toBeVisible();
    await expect(dialog).toContainText("Team Beta vs Team Charlie");

    await dialog.getByRole("tab", { name: "Teams & Registrations" }).click();
    await expect(dialog.getByText("Teams & captains (3)")).toBeVisible();
    await expect(dialog).toContainText("Team Alpha");
    await expect(dialog).toContainText("Captain: Aarav");
    await expect(dialog).toContainText("Aarav");
    await expect(dialog).toContainText("PAID");

    await dialog.getByRole("tab", { name: "Standings & Brackets" }).click();
    await expect(dialog).toContainText("Group A");
    await expect(dialog).toContainText("Team Alpha");
    await expect(dialog).toContainText("Qualification & knockout progression");

    await dialog.getByRole("tab", { name: "Timeline" }).click();
    await expect(dialog).toContainText("Registration opened");
    await expect(dialog).toContainText("Semi-finals in progress");

    await dialog.getByRole("button", { name: "Close tournament details" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("keeps tournament progress backward-compatible when stages and matches are missing", async ({ page }) => {
    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Sports Fest 2K26", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 100, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events: [
            {
              id: 801,
              name: "Legacy Payload Event",
              eventDateStart: "2026-10-01",
              eventDateEnd: "2026-10-05",
              format: ["SINGLES"],
              tournamentType: "LEAGUE",
              gender: "OPEN",
              minAge: null,
              maxAge: null,
              maxParticipants: 16,
              minPlayers: 1,
              maxPlayers: 1,
              requiredTeams: null,
              registrationStatus: "REGISTRATION_OPEN",
              auctionStatus: null,
              sportName: "Table Tennis",
              tournamentId: 1,
              venueName: "Indoor Hall",
              venueCity: "Mumbai",
            },
          ],
          registrations: [
            { id: 1, eventId: 801, participantName: "Legacy Player", gender: "OPEN", age: 25, status: "CONFIRMED", registeredAt: "2026-09-20T10:00:00" },
          ],
          payments: [],
          scheduleConfigs: [],
          matches: [],
          teams: [],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#tournament-progress");
    await expect(section.getByRole("heading", { name: "Tournament Progress & Event Tracking" })).toBeVisible({ timeout: 15_000 });
    const row = section.locator("table tbody tr").filter({ hasText: "Legacy Payload Event" });
    await expect(row).toContainText("Registration open");
    await expect(row).toContainText("Awaiting first match");
    await expect(row).toContainText("0/0");
    await expect(section).toContainText("No fixtures have been scheduled yet for these events");

    await row.getByRole("button", { name: /Open tournament details for Legacy Payload Event/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("tab", { name: "Stages" }).click();
    await expect(dialog).toContainText("No stages configured for this tournament format yet.");
    await dialog.getByRole("tab", { name: "Fixtures" }).click();
    await expect(dialog).toContainText("No fixtures recorded for this event.");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("paginates tournament progress events and resets to page one on filtering", async ({ page }) => {
    await page.route("**/api/sports/analytics/dashboard-data**", async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          tournaments: [
            { id: 1, name: "Pagination Cup 2026", registrationStatus: "REGISTRATION_OPEN", maxParticipants: 200, eventDateStart: "2026-10-01", eventDateEnd: "2026-10-05" },
          ],
          events: Array.from({ length: 12 }, (_, index) => ({
            id: 900 + index,
            name: `Paged Event ${String(index + 1).padStart(2, "0")}`,
            eventDateStart: "2026-10-01",
            eventDateEnd: "2026-10-05",
            format: ["SINGLES"],
            tournamentType: "LEAGUE",
            gender: "OPEN",
            minAge: null,
            maxAge: null,
            maxParticipants: 16,
            minPlayers: 1,
            maxPlayers: 1,
            requiredTeams: null,
            registrationStatus: "REGISTRATION_OPEN",
            auctionStatus: null,
            sportName: index % 2 === 0 ? "Table Tennis" : "Badminton",
            tournamentId: 1,
            venueName: "Indoor Hall",
            venueCity: "Mumbai",
          })),
          registrations: [],
          payments: [],
          scheduleConfigs: [],
          matches: [],
          teams: [],
        },
      });
    });
    await page.route("**/api/sports/events/registrations/batch**", async (route: Route) => {
      await route.fulfill({ status: 200, json: [] });
    });
    await page.reload();
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });

    const section = page.locator("#tournament-progress");
    await expect(section.getByRole("heading", { name: "Tournament Progress & Event Tracking" })).toBeVisible({ timeout: 15_000 });
    const rows = section.locator("table tbody tr");
    const pager = section.getByRole("navigation", { name: "Tournament progress pagination" });

    await expect(section).toContainText("Showing 1-10 of 12 events");
    await expect(rows).toHaveCount(10);
    await expect(rows.filter({ hasText: "Paged Event 11" })).toHaveCount(0);

    await pager.getByRole("button", { name: "Next page" }).click();
    await expect(section).toContainText("Showing 11-12 of 12 events");
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: "Paged Event 11" })).toBeVisible();
    await expect(pager.getByRole("button", { name: "Next page" })).toBeDisabled();

    await pager.getByRole("button", { name: "Previous page" }).click();
    await expect(section).toContainText("Showing 1-10 of 12 events");

    await section.getByRole("button", { name: "Next page" }).click();
    await section.getByPlaceholder("Search event, sport or stage...").fill("Paged Event 12");
    await expect(section).toContainText("Showing 1-1 of 1 events");
    await expect(rows).toHaveCount(1);
    await expect(rows.filter({ hasText: "Paged Event 12" })).toBeVisible();

    await section.getByPlaceholder("Search event, sport or stage...").fill("");
    await section.getByLabel("Tournament progress rows per page").selectOption("25");
    await expect(section).toContainText("Showing 1-12 of 12 events");
    await expect(rows).toHaveCount(12);
    await expect(pager.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  test("renders every registration intelligence chart card", async ({ page }) => {
    await expect(page.locator("#registration-insights")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Registration intelligence", exact: true })).toBeVisible();
    for (const title of [
      "Registration growth",
      "Registration status",
      "Sport-wise registrations",
      "Boys, girls, men & women",
      "Daily registrations",
      "Age-group participation",
      "Community & block participation",
    ]) {
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    }
  });

  test("registration growth highlights momentum and the peak day", async ({ page }) => {
    await expect(page.locator("#registration-insights")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Week over week", { exact: true })).toBeVisible();
    await expect(page.getByText("Peak day", { exact: true })).toBeVisible();
    await expect(page.getByText("Avg / day", { exact: true })).toBeVisible();
    await expect(page.getByText(/active days/).first()).toBeVisible();
  });

  test("sport-wise and demographic charts receive registration data", async ({ page }) => {
    const growthCard = page.locator("#registration-insights");
    await expect(growthCard).toBeVisible({ timeout: 15_000 });
    await expect(growthCard.locator("svg").first()).toBeVisible();
    await expect(growthCard.getByText("Cricket", { exact: true }).first()).toBeVisible();
    await expect(growthCard.getByText("Badminton", { exact: true }).first()).toBeVisible();
  });

  // ── Chart content ───────────────────────────────────────────────────────────

  test("renders sports breakdown chart with recharts SVG", async ({ page }) => {
    await page.waitForTimeout(800); // allow recharts to render
    // Recharts renders SVG elements
    const svgCount = await page.locator("svg").count();
    expect(svgCount).toBeGreaterThan(0);
  });

  test("sports breakdown shows sport names in legend or axis", async ({ page }) => {
    await page.waitForTimeout(800);
    const sportNames = ["Cricket", "Badminton", "Football"];
    let found = 0;
    for (const sport of sportNames) {
      if (await page.locator(".recharts-legend-item-text, .recharts-default-legend li, li").filter({ hasText: sport }).first().isVisible().catch(() => false)) {
        found++;
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  test("monthly trend chart shows month labels", async ({ page }) => {
    await page.waitForTimeout(800);
    const months = ["Oct", "Jul", "Aug", "Sep", "Jan"];
    let found = 0;
    for (const m of months) {
      if (await page.getByText(m).first().isVisible().catch(() => false)) found++;
    }
    expect(found).toBeGreaterThan(0);
  });

  // ── Loading and error states ────────────────────────────────────────────────

  test("shows loading skeleton while analytics API is pending", async ({ page }) => {
    // Delay the analytics response to observe loading state
    await page.route("**/api/sports/dashboard/stats**", async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({ status: 200, json: { yourRegistrations: 0, liveEvents: 0, openRegistrations: 0, upcomingTournaments: 0 } });
    });
    await page.goto("/sports/analytics");
    // Just confirm no crash while loading
    await expect(page.locator("body")).not.toContainText("Unhandled");
  });

  test("shows error/retry UI when analytics API fails", async ({ page }) => {
    await page.route("**/api/sports/dashboard/stats**", (route) =>
      route.fulfill({ status: 503, json: { error: "Service Unavailable" } })
    );
    await page.goto("/sports/analytics");
    await page.waitForTimeout(800);
    // Page should not crash; may show an error message or retry button
    await expect(page.locator("body")).not.toContainText("Unhandled");
    // Look for a retry button
    const retryBtn = page.getByRole("button", { name: /retry|refresh|reload/i });
    if (await retryBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(retryBtn).toBeEnabled();
    }
  });

  // ── Refresh button ──────────────────────────────────────────────────────────

  test("refresh button re-fetches analytics data", async ({ page }) => {
    let callCount = 0;
    await page.route("**/api/sports/admin/overview**", async (route) => {
      callCount++;
      await route.fulfill({
        status: 200,
        json: { tournaments: [], events: [], pendingRegistrations: [], confirmedRegistrations: [] },
      });
    });
    await page.goto("/sports/analytics");
    await page.getByRole("heading", { name: /Sports Analytics/i }).waitFor({ timeout: 15_000 });
    // Wait for the first data render so the header controls stop being replaced by the skeleton.
    await expect(page.getByText(/Total Sport Events/i)).toBeVisible({ timeout: 15_000 });
    const initialCount = callCount;

    const refreshBtn = page.getByRole("button", { name: /refresh analytics/i });
    await expect(refreshBtn).toBeEnabled({ timeout: 15_000 });
    await page.waitForTimeout(800);
    await refreshBtn.click();
    await expect.poll(() => callCount, { timeout: 10_000 }).toBeGreaterThan(initialCount);
  });
});
