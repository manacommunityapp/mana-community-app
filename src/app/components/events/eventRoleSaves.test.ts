import { describe, expect, it } from "vitest";
import { EVENT_PERMISSION_MATRIX, VIEW_FEED } from "../../../constants/permissions";
import { eventRoleSaves } from "./eventRoleSaves";

const [first, second] = EVENT_PERMISSION_MATRIX.filter((row) => !row.isGroupHeader).flatMap((row) => row.view ? [row.view] : []);

describe("saving event permissions", () => {
  it("keeps everything a role holds outside events", () => {
    const stored = [{ name: "MEMBER", permissions: [VIEW_FEED, "Added By The Server Later", first] }];
    expect(eventRoleSaves([{ name: "MEMBER", permissions: new Set([second]) }], stored))
      .toEqual([{ name: "MEMBER", permissions: [VIEW_FEED, "Added By The Server Later", second] }]);
  });

  it("does not send roles that were left alone or that the server does not list", () => {
    const stored = [{ name: "MEMBER", permissions: [VIEW_FEED, first] }];
    expect(eventRoleSaves([
      { name: "MEMBER", permissions: new Set([first]) },
      { name: "COMMUNITY_ADMIN", permissions: new Set([first]) },
    ], stored)).toEqual([]);
  });
});
