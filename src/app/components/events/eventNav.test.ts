import { describe, expect, it } from "vitest";
import { getVisibleEventNavItems, isEventNavItemVisible, EVENT_NAV_ITEMS } from "./eventNav";
import {
  MANAGE_EVENT_DASHBOARD,
  MANAGE_EVENT_FORMS,
  REGISTER_EVENT,
  VIEW_EVENT_DASHBOARD,
  VIEW_EVENT_SCHEDULE,
  VIEW_EVENTS,
} from "../../../constants/permissions";

function makeCtx(perms: string[], opts: { isAdmin?: boolean; isSuperAdmin?: boolean } = {}) {
  const granted = new Set(perms);
  return {
    hasPermission: (p: string) => granted.has(p),
    isAdmin: opts.isAdmin ?? false,
    isSuperAdmin: opts.isSuperAdmin ?? false,
  };
}

describe("eventNav visibility", () => {
  it("shows only items whose permissions the user holds", () => {
    const ctx = makeCtx([VIEW_EVENT_DASHBOARD, VIEW_EVENT_SCHEDULE]);
    const visible = getVisibleEventNavItems(ctx).map(i => i.to);
    expect(visible).toEqual(["/events", "/events/schedule"]);
  });

  it("uses any-of permission matching", () => {
    const forms = EVENT_NAV_ITEMS.find(i => i.to === "/events/forms")!;
    expect(isEventNavItemVisible(forms, makeCtx([MANAGE_EVENT_FORMS], { isAdmin: true }))).toBe(true);
    expect(isEventNavItemVisible(forms, makeCtx([MANAGE_EVENT_FORMS], { isAdmin: false }))).toBe(false);
  });

  it("restricts member flow to super admins", () => {
    const memberFlow = EVENT_NAV_ITEMS.find(i => i.to === "/events/member-flow")!;
    expect(
      isEventNavItemVisible(
        memberFlow,
        makeCtx([MANAGE_EVENT_DASHBOARD], { isAdmin: true, isSuperAdmin: false }),
      ),
    ).toBe(false);
    expect(
      isEventNavItemVisible(
        memberFlow,
        makeCtx([MANAGE_EVENT_DASHBOARD], { isAdmin: true, isSuperAdmin: true }),
      ),
    ).toBe(true);
  });

  it("hides access control from non-admin users", () => {
    const ctx = makeCtx([VIEW_EVENTS, REGISTER_EVENT], { isAdmin: false });
    const visible = getVisibleEventNavItems(ctx).map(i => i.to);
    expect(visible).toContain("/events");
    expect(visible).not.toContain("/events/access");
    expect(visible).not.toContain("/events/forms");
  });

  it("all nav paths are unique and start with /events", () => {
    const paths = EVENT_NAV_ITEMS.map(i => i.to);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every(p => p.startsWith("/events"))).toBe(true);
  });
});
