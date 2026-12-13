import { describe, expect, it } from "vitest";
import { buildAuctionResults, buildPdf, paginate, teamCsv } from "./auctionResults";
import type { AuctionPlayer, AuctionTeam } from "../../../../types/api";

const team = { id: 1, teamName: "Warriors", name: "Warriors", ownerName: "Asha", budget: 10000, spent: 4000 } as AuctionTeam;
const player = (id: number, name: string, status: string, soldPrice?: number, teamId?: number, role?: string) =>
  ({ id, name, status, soldPrice, role, assignedTeam: teamId ? { id: teamId } : undefined }) as unknown as AuctionPlayer;

describe("buildAuctionResults", () => {
  const results = buildAuctionResults("Season 1", [team], [
    player(1, "Ravi", "SOLD", 1000, 1),
    player(2, "Kiran", "SOLD", 3000, 1),
    player(3, "Zed", "QUEUED"),
    player(4, "Anu", "PASSED"),
    player(5, "Gone", "WITHDRAWN"),
    player(6, "Skipper", "QUEUED", undefined, undefined, "Captain"),
  ]);

  it("lists a squad and the sold players costliest first", () => {
    expect(results.teams[0].players.map(p => p.name)).toEqual(["Kiran", "Ravi"]);
    expect(results.sold[0]).toMatchObject({ name: "Kiran", teamName: "Warriors", price: 3000 });
    expect(results.teams[0]).toMatchObject({ captain: "Asha", spent: 4000, remaining: 6000 });
  });

  it("counts queued and passed players as unsold, but not withdrawn players or captains", () => {
    expect(results.unsold).toEqual(["Anu", "Zed"]);
  });
});

describe("paginate", () => {
  it("starts a new page instead of cutting a block", () => {
    const pages = paginate([{ height: 60 }, { height: 30 }, { height: 50 }], 100);
    expect(pages.map(p => p.length)).toEqual([2, 1]);
  });
});

describe("buildPdf", () => {
  it("writes one page per picture with correct object offsets", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = buildPdf([{ jpeg, width: 10, height: 14 }, { jpeg, width: 10, height: 14 }]);
    const content = Array.from(pdf, byte => String.fromCharCode(byte)).join("");

    expect(content.startsWith("%PDF-1.4")).toBe(true);
    expect(content).toContain("/Count 2");
    const xref = Number(content.match(/startxref\n(\d+)/)![1]);
    expect(content.slice(xref, xref + 4)).toBe("xref");
    const offsets = [...content.slice(xref).matchAll(/^(\d{10}) 00000 n /gm)].map(m => Number(m[1]));
    expect(offsets).toHaveLength(8);
    offsets.forEach((offset, i) => expect(content.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
});

describe("teamCsv", () => {
  it("lists name, flat and contact number, and keeps a name from running as a formula", () => {
    const csv = teamCsv({
      title: "Season 1", teamName: "Warriors", color: "#000000",
      members: [
        { name: "Asha", flatNumber: "Block B, Flat 1008", phone: "+91 90000 00001", captain: true },
        { name: "=SUM(A1)", flatNumber: null, phone: null, captain: false },
      ],
    });
    expect(csv.split("\n")).toEqual([
      '"#","Name","Flat No","Contact Number","Role"',
      '"1","Asha","Block B, Flat 1008","+91 90000 00001","Captain"',
      '"2","\'=SUM(A1)","","","Player"',
    ]);
  });
});
