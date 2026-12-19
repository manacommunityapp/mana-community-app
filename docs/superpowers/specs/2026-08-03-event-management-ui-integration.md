# Event Management UI Integration — Design Spec

> **Implementation update (December 2026):** The sections below describe the original
> Figma port and are kept for history. For the current routes, permissions, service
> contracts and testing conventions see **"Current Implementation"** at the end of this file.

**Date:** 2026-08-03
**Status:** Approved
**Source:** Figma AI export at `D:\Application\applications\backup\Figma AI\event\Sports Scheduler Page\`
**Target:** `mana-community-app` (React 19 + Vite 8 + Tailwind v4 + shadcn/ui)
**Approach:** Direct port with color/component adaptation (Approach A)

---

## Overview

Port 15 event management components from a Figma AI export into the existing mana-community-app, replacing the current single-page `Events.tsx` with a full sub-module that mirrors the Sports module pattern (`SportsLayout` + nested routes + pill nav).

## Source Components (3,090 lines total)

| Component | Lines | Route | Key Features |
|---|---|---|---|
| EventsLayout | 140 | /events/* | Breadcrumb, pill nav, Outlet |
| EventsDashboard | 239 | /events | 8 KPIs, 3 Recharts, event list, tasks |
| EventsCreate | 698 | /events/create | 6-step wizard (Basics→Schedule→Reg→Budget→Media→Review) |
| EventsPlanning | 147 | /events/planning | Milestone timeline, task board with filters |
| EventsRegistration | 145 | /events/registration | Admin table, category filters, stats strip |
| EventsUserRegistration | 628 | /events/register | 4-step public wizard (Pass→Details→Payment→Confirm) |
| EventsPrograms | 133 | /events/programs | Day tabs, vertical timeline with icons |
| EventsVolunteers | 151 | /events/volunteers | Dept cards, volunteer directory table |
| EventsSponsors | 134 | /events/sponsors | Package tiers, sponsor list, progress bar |
| EventsDonations | 116 | /events/donations | Donation ledger, type summary, target progress |
| EventsAuction | 180 | /events/auction | Bid cards, live feed, leaderboard |
| EventsFood | 116 | /events/food | Menu prep progress, ingredient stock |
| EventsFinance | 135 | /events/finance | Summary tiles, expense BarChart, income PieChart |
| EventsVenue | 120 | /events/venue | Zone occupancy, facility status |
| EventsGallery | 106 | /events/gallery | Album/grid toggle, photo tiles |
| EventsReports | 122 | /events/reports | Report cards, AreaChart, RadarChart |

---

## File Structure

```
src/app/components/events/
├── EventsLayout.tsx
├── EventsDashboard.tsx
├── EventsCreate.tsx
├── EventsPlanning.tsx
├── EventsRegistration.tsx
├── EventsUserRegistration.tsx
├── EventsPrograms.tsx
├── EventsVolunteers.tsx
├── EventsSponsors.tsx
├── EventsDonations.tsx
├── EventsAuction.tsx
├── EventsFood.tsx
├── EventsFinance.tsx
├── EventsVenue.tsx
├── EventsGallery.tsx
└── EventsReports.tsx
```

The existing `Events.tsx` is renamed to `Events.legacy.tsx` and continues serving `cpn/events`.

---

## Routing Changes

**Before** (flat, single component):
```tsx
{ path: "events", element: <PermissionGuard permission={VIEW_EVENTS} requiredModule="EVENTS"><Events /></PermissionGuard> }
```

**After** (nested, 15 child routes):
```tsx
{
  path: "events",
  element: <PermissionGuard permission={VIEW_EVENTS} requiredModule="EVENTS"><EventsLayout /></PermissionGuard>,
  children: [
    { index: true, element: <EventsDashboard /> },
    { path: "create", element: <PermissionGuard permission={CREATE_EVENT}><EventsCreate /></PermissionGuard> },
    { path: "planning", element: <EventsPlanning /> },
    { path: "registration", element: <EventsRegistration /> },
    { path: "register", element: <EventsUserRegistration /> },
    { path: "programs", element: <EventsPrograms /> },
    { path: "volunteers", element: <EventsVolunteers /> },
    { path: "sponsors", element: <EventsSponsors /> },
    { path: "donations", element: <EventsDonations /> },
    { path: "auction", element: <EventsAuction /> },
    { path: "food", element: <EventsFood /> },
    { path: "finance", element: <EventsFinance /> },
    { path: "venue", element: <EventsVenue /> },
    { path: "gallery", element: <EventsGallery /> },
    { path: "reports", element: <EventsReports /> },
  ],
}
```

CPN route unchanged: `{ path: "events", element: <Events /> }` imports from `Events.legacy.tsx`.

---

## Adaptation Rules

### Color Mapping

| Figma (orange/amber) | Target (indigo/violet) |
|---|---|
| `#ea580c` | `#4f46e5` |
| `#f59e0b` | `#7c3aed` |
| `linear-gradient(135deg, #ea580c, #f59e0b)` | `linear-gradient(135deg, #4f46e5, #7c3aed)` |
| `rgba(234,88,12,0.12)` | `rgba(99,102,241,0.12)` |
| `rgba(234,88,12,0.35)` | `rgba(99,102,241,0.35)` |
| `orange-500` / `amber-400` Tailwind classes | `indigo-600` / `violet-500` |
| `bg-orange-50` | `bg-indigo-50` |
| `text-orange-600` | `text-indigo-600` |
| `focus:ring-orange-50` | `focus:ring-indigo-50` |

Status colors remain unchanged: emerald for success, rose for errors, amber for warnings.

### Animation Replacement

| Figma (motion/react) | Target (CSS) |
|---|---|
| `motion.div initial={{ opacity: 0, y: 20 }}` | `className="animate-fade-in-up"` |
| `AnimatePresence mode="wait"` | CSS `transition-all duration-200` |
| Stagger delays (0.04-0.06s) | Stagger CSS classes (`.stagger-1`, `.stagger-2`, etc.) or remove |
| `motion` hover/tap animations | `card-hover-lift` class or `hover:shadow-md transition-shadow` |

### Component Replacement

| Figma (custom inline) | Target (shadcn/ui) |
|---|---|
| Custom `<input>` with Tailwind | `<Input />` from `@/app/components/ui/input` |
| Custom `<select>` | `<Select>` from `@/app/components/ui/select` |
| Custom `<textarea>` | `<Textarea />` from `@/app/components/ui/textarea` |
| Custom `<button>` | `<Button />` from `@/app/components/ui/button` |
| Custom toggle switch | `<Switch />` from `@/app/components/ui/switch` |
| Custom checkbox | `<Checkbox />` from `@/app/components/ui/checkbox` |
| Custom tabs | `<Tabs>` from `@/app/components/ui/tabs` |
| Custom dialog/modal | `<Dialog>` from `@/app/components/ui/dialog` |
| Custom progress bar | `<Progress />` from `@/app/components/ui/progress` |
| Custom table | `<Table>` from `@/app/components/ui/table` |
| Custom badge/chip | `<Badge />` from `@/app/components/ui/badge` |
| Custom card wrapper | `<Card>` from `@/app/components/ui/card` |
| `cn()` local definition | Import from `@/app/components/ui/utils` |

### Data Strategy

All components keep hardcoded mock data arrays with `// TODO: wire to eventService` comments. The existing `src/services/events/eventService.ts` will be extended with new endpoints when the backend Event Management ERP APIs are built.

### Charts

Recharts 3.8.1 is already installed. Chart color swaps:
- Area/Bar fill: `#ea580c` → `#4f46e5`
- Gradient stops: orange/amber → indigo/violet
- Pie chart slices: keep multi-color palette, swap primary slice to indigo

---

## EventsLayout Design

Cloned from `SportsLayout.tsx` (160 lines) with these changes:

- Icon: `CalendarDays` (instead of `Trophy`)
- Title: "Event Management"
- Subtitle: "Planning, Registration, Finance & more"
- Gradient: `linear-gradient(135deg, #4f46e5, #7c3aed)` (indigo)
- 15 nav items with Lucide icons (same as Figma export)
- Permission-gated visibility per nav item using existing `VIEW_EVENTS`, `CREATE_EVENT`, `REGISTER_EVENT` constants
- Additional permission constants to be added as needed

---

## Permissions

Existing constants in `src/constants/permissions.ts`:
- `VIEW_EVENTS` — gates the entire events module
- `CREATE_EVENT` — gates event creation
- `REGISTER_EVENT` — gates event registration

All other sub-pages (planning, sponsors, donations, etc.) are gated at the module level by `VIEW_EVENTS` initially. More granular permissions can be added later as the backend implements role-based access per sub-feature.

---

## No New Dependencies

- `motion`/`framer-motion`: NOT added — replaced with CSS animations
- `recharts`: Already installed (v3.8.1)
- `lucide-react`: Already installed (v1.8.0)
- All shadcn/ui components: Already installed (48 components)

---

## Implementation Order

1. Rename `Events.tsx` → `Events.legacy.tsx`, update CPN import
2. Create `EventsLayout.tsx` (clone SportsLayout pattern)
3. Port all 15 components with color/component/animation adaptations
4. Update `routes.tsx` with nested event routes
5. Verify in browser — all 15 routes render with mock data

---

## Current Implementation (December 2026)

### Routes (`src/app/routes.tsx`)

`/events` is a nested lazy-loaded portal wrapped in `EventsLayout` (shared breadcrumbs,
permission-filtered pill nav, dev-only sample-data toggle, per-page `EventsErrorBoundary`).

| Route | Component | Guard (any-of, unless noted) |
|---|---|---|
| `/events` | `EventDashboardWrapper` | `VIEW_EVENTS`, `VIEW_EVENT_DASHBOARD`, `VIEW_EVENT_ADMIN_DASHBOARD`, `VIEW_EVENT_USER_DASHBOARD` |
| `/events/member-flow` | `EventMemberFlow` | super admin only |
| `/events/schedule` | `EventsSchedule` | `VIEW_EVENTS`, `VIEW_EVENT_SCHEDULE` |
| `/events/registration` | `EventsRegistrationHub` | `VIEW_EVENTS`, `VIEW_EVENT_REGISTRATION`, `REGISTER_EVENT` |
| `/events/forms` | `EventsFormsHub` | `MANAGE_EVENT_FORMS`, `VIEW_EVENT_FORMS` (+ admin) |
| `/events/pooja`, `/events/:id/pooja` | `EventsPoojaSeva` | `VIEW_EVENTS`, `REGISTER_EVENT` |
| `/events/meals`, `/events/:id/meals` | `EventsMealTokens` | `VIEW_EVENTS`, `REGISTER_EVENT` |
| `/events/people` | `EventsPeople` | `VIEW_EVENTS`, `VIEW_EVENT_PEOPLE` |
| `/events/fundraising` | `EventsFundraising` | `VIEW_EVENTS`, `VIEW_EVENT_FUNDRAISING` |
| `/events/operations` | `EventsOperations` | `VIEW_EVENTS`, `VIEW_EVENT_OPERATIONS` |
| `/events/media` | `EventsGallery` | `VIEW_EVENTS`, `VIEW_EVENT_MEDIA`, `VIEW_EVENT_GALLERY` |
| `/events/reports` | `EventsReports` | `VIEW_EVENTS`, `VIEW_EVENT_MEDIA`, `VIEW_EVENT_REPORTS`, `VIEW_EVENT_DASHBOARD` |
| `/events/create`, `/events/:id/edit` | `EventEditor` | `CREATE_EVENT`, `MANAGE_EVENT_DASHBOARD` |
| `/events/dashboard-preview` | `EventUserDashboardPreview` | admin + `VIEW_EVENTS`/`REGISTER_EVENT` |
| `/events/access` | `EventsAccessManagement` | admin + `MANAGE_EVENT_DASHBOARD`/`VIEW_EVENT_ADMIN_DASHBOARD`/`VIEW_EVENT_DASHBOARD` |
| `/event-register/:eventId` | `EventPublicRegistration` | authenticated (redirects to `/login?redirect=...`) |

`EventDashboardWrapper` renders the admin dashboard, user dashboard or an explicit
access-denied state based on dashboard permissions (it never silently swaps to another view).

### Navigation and permissions

- `src/app/components/events/eventNav.ts` is the single source of truth for the visible tabs.
  Pure helpers `isEventNavItemVisible` / `getVisibleEventNavItems` are unit-tested.
- `src/app/components/events/useEventPermissions.ts` maps granular event permissions
  (`CREATE_EVENT`, `CREATE_EDIT_EVENT_SCHEDULE`, `DELETE_EVENT_SCHEDULE`,
  `EXPORT_EVENT_REGISTRATION`, ...) to action flags.
- `CreateEventButton` and the schedule card/detail actions use `useEventPermissions`
  (edit/complete -> manage schedule, delete -> delete schedule, notify -> send notifications,
  register user -> manage registrations) instead of role-name heuristics.
- `EventsSchedule` lazy-loads its heavy tab views and modals (`EventsPlanning`, `EventsPrograms`,
  `EventsFood`, `CompetitionsSection`, `EventsPoojaSeva`, `EventsLunchDinner`,
  `EventsCulturalEvents`, `EditEventDialog`, `EventRegistrationWizard`) via `React.lazy` +
  `Suspense`.
- Granular permission strings live in `src/constants/permissions.ts` (`EVENTS - GRANULAR
  PERMISSIONS` and `EVENT_PERMISSION_MATRIX`). `EventsAccessManagement` edits role grants via
  `userService`.

### Services and error handling

- All event services use `apiClient` (`src/services/common/apiClient.ts`), including binary
  downloads via `apiClient.getBlob` / `postBlobWithHeaders` (report CSV export and donation
  template bulk upload).
- `eventService` no longer fabricates fallback lists or `Date.now()` IDs. `parseNumericId`
  accepts plain numeric ids and a single known prefix (`event-`, `ev-`, `pooja-`, `meal-`,
  `comp-`, `food-`, `cult-`) and rejects ambiguous composites such as `event-2026-1`.
- `getAllEvents` cache is keyed by `userId:communityId` and invalidated on scope switch or
  `mana_community_switched`/mutation events.
- `eventVenueService` and `eventProspectusService` propagate backend failures so pages show
  real error states; a prospectus 404 resolves to `EMPTY_PROSPECTUS`.
- Registration forms have no backend persistence endpoint yet. `EventsRegistrationForms`
  stores draft templates in browser `localStorage` (key `mana_event_registration_forms_v1`),
  labels them as browser-only drafts, and populates the event-name selector from
  `eventService.getAllEvents()`. `EventsFormsHub` reuses this real UI instead of duplicate
  hardcoded sample forms. `EventsFormEnhancements` starts with empty analytics, templates and
  conditional rules (no fabricated sample metrics). `EventCompleteDetailsModal` no longer
  fabricates a fallback description, time, capacity or helpline number when event fields are
  missing.
- Public/member registration (`EventPublicRegistration`, `EventsUserRegistration`) loads the
  selected event and programs from the API, validates email/phone/capacity/deadline, sends the
  registration payload plus activity/meal registrations, and surfaces API errors. Sample data
  is only used when the dev-only sample-data toggle (`EventMockToggle`, persisted in
  `STORAGE_KEYS.EVENT_MOCK_MODE`) is enabled in development builds.

### Logging and accessibility

- `src/utils/eventLog.ts` is a development-only scoped logger; production consoles stay clean.
  User-facing failures are shown through toasts/banners/error states.
- Page render failures are caught by `EventsErrorBoundary` with a retry action.
- Key modals (`PoojaRegistrationModal`, `GatePassModal`, `EventCompleteDetailsModal`) expose
  `role="dialog"`/`aria-modal` and escape-to-close; raw icon/action buttons include
  `type="button"` and accessible labels where needed.

### Tests

- Unit (Vitest): `src/services/events/eventService.cultural.test.ts`,
  `src/services/events/eventService.hardening.test.ts`,
  `src/services/events/eventVenueProspectus.test.ts`,
  `src/app/components/events/eventNav.test.ts`, `src/utils/eventDeadlineUtils.test.ts`.
- E2E (Playwright): `e2e/events/events-pages.spec.ts` covers the events dashboard,
  schedule/registration/forms/access routes and unauthenticated redirect.
