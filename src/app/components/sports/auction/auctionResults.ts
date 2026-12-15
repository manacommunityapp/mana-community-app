/**
 * The finished auction as one summary, and its export as a picture (PNG) or a PDF.
 * The poster is drawn on a canvas, so it looks the same whatever screen it is exported from.
 */
import type { AuctionPlayer, AuctionTeam } from "../../../../types/api";

export interface ResultsPlayer {
  id: number;
  name: string;
  role: string;
  price: number;
  basePrice: number;
  teamName: string;
}

export interface ResultsTeam {
  id: number;
  name: string;
  captain: string;
  color: string;
  spent: number;
  remaining: number;
  players: ResultsPlayer[];
}

export interface AuctionResults {
  title: string;
  teams: ResultsTeam[];
  /** Every sold player, costliest first. */
  sold: ResultsPlayer[];
  unsold: string[];
  totalSpent: number;
}

export const rupees = (amount: number): string => `₹${Math.round(amount).toLocaleString("en-IN")}`;

const nameOf = (p: AuctionPlayer): string => (p as AuctionPlayer & { playerName?: string }).playerName || p.name || "Player";
const roleOf = (p: AuctionPlayer): string => (p as AuctionPlayer & { playerRole?: string }).playerRole || p.role || p.category || "";
const isCaptainRole = (p: AuctionPlayer): boolean => roleOf(p).trim().toLowerCase() === "captain";

export function buildAuctionResults(title: string, teams: AuctionTeam[], players: AuctionPlayer[]): AuctionResults {
  const teamIdOf = (p: AuctionPlayer) => p.assignedTeam?.id ?? (p as AuctionPlayer & { assignedTeamId?: number }).assignedTeamId;
  const sold: ResultsPlayer[] = [];
  const resultTeams = teams.map((team): ResultsTeam => {
    const teamName = team.teamName || team.name || "Team";
    const squad = players
      .filter(p => p.status === "SOLD" && teamIdOf(p) === team.id)
      .map(p => ({
        id: p.id, name: nameOf(p), role: roleOf(p),
        price: p.soldPrice || 0, basePrice: p.basePrice || 0, teamName,
      }))
      .sort((a, b) => b.price - a.price);
    sold.push(...squad);
    const spent = team.spent || 0;
    return {
      id: team.id,
      name: teamName,
      captain: team.ownerName && team.ownerName !== "Not Assigned" ? team.ownerName : "",
      color: team.colorHex || team.color || "#d4a017",
      spent,
      remaining: (team.budget ?? team.totalBudget ?? 0) - spent,
      players: squad,
    };
  });
  sold.sort((a, b) => b.price - a.price);
  // Under the rotation rule an unsold player stays queued, so both count once the auction is over.
  const unsold = players
    .filter(p => ["PASSED", "QUEUED", "queue", "SELLING"].includes(p.status) && !isCaptainRole(p))
    .map(nameOf)
    .sort((a, b) => a.localeCompare(b));
  return { title, teams: resultTeams, sold, unsold, totalSpent: resultTeams.reduce((sum, t) => sum + t.spent, 0) };
}

// ── Poster drawing ──────────────────────────────────────────────────────────

const WIDTH = 1240;
/** A4 proportions at the poster's width. */
const PAGE_HEIGHT = 1754;
const MARGIN = 40;
const GAP = 24;
const ROW = 36;
const MAX_ROWS = 30;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

interface Block {
  height: number;
  draw: (ctx: CanvasRenderingContext2D, top: number) => void;
}

function text(
  ctx: CanvasRenderingContext2D, value: string, x: number, y: number,
  { size = 20, weight = 400, color = "#0f172a", align = "left" as CanvasTextAlign, max = 0 } = {},
) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  let shown = value;
  if (max > 0 && ctx.measureText(shown).width > max) {
    while (shown.length > 1 && ctx.measureText(`${shown}…`).width > max) shown = shown.slice(0, -1);
    shown = `${shown}…`;
  }
  ctx.fillText(shown, x, y);
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function headerBlock(results: AuctionResults): Block {
  return {
    height: 190,
    draw: (ctx, top) => {
      box(ctx, MARGIN, top, WIDTH - MARGIN * 2, 166, "#0f172a");
      text(ctx, "🏆 AUCTION RESULTS", WIDTH / 2, top + 52, { size: 22, weight: 700, color: "#fbbf24", align: "center" });
      text(ctx, results.title, WIDTH / 2, top + 102, { size: 40, weight: 800, color: "#ffffff", align: "center", max: WIDTH - 140 });
      text(ctx, `${results.teams.length} teams  ·  ${results.sold.length} players sold  ·  ${rupees(results.totalSpent)} spent`,
        WIDTH / 2, top + 140, { size: 21, color: "#cbd5e1", align: "center" });
    },
  };
}

function topBuysBlock(results: AuctionResults): Block | null {
  const top = results.sold.slice(0, 5);
  if (top.length === 0) return null;
  const height = top.length === 1 ? 140 : 160 + (top.length - 2) * ROW + 28;
  return {
    height: height + GAP,
    draw: (ctx, y) => {
      box(ctx, MARGIN, y, WIDTH - MARGIN * 2, height, "#fffbeb", "#f59e0b");
      const [best, ...rest] = top;
      text(ctx, "⭐ TOP BUY", MARGIN + 28, y + 38, { size: 18, weight: 800, color: "#b45309" });
      text(ctx, best.name, MARGIN + 28, y + 84, { size: 38, weight: 800, max: 700 });
      text(ctx, `${best.role ? `${best.role}  ·  ` : ""}${best.teamName}`, MARGIN + 28, y + 116, { size: 20, color: "#475569", max: 700 });
      text(ctx, rupees(best.price), WIDTH - MARGIN - 28, y + 92, { size: 46, weight: 800, color: "#b45309", align: "right" });
      rest.forEach((p, i) => {
        const rowY = y + 160 + i * ROW;
        text(ctx, `#${i + 2}`, MARGIN + 28, rowY, { size: 19, weight: 700, color: "#94a3b8" });
        text(ctx, p.name, MARGIN + 80, rowY, { size: 21, weight: 600, max: 440 });
        text(ctx, p.teamName, MARGIN + 540, rowY, { size: 19, color: "#64748b", max: 380 });
        text(ctx, rupees(p.price), WIDTH - MARGIN - 28, rowY, { size: 21, weight: 700, align: "right" });
      });
    },
  };
}

interface SquadCard { team: ResultsTeam; players: ResultsPlayer[]; continued: boolean }

/** Splits a very large squad so no card is taller than a page. */
function squadCards(teams: ResultsTeam[]): SquadCard[] {
  return teams.flatMap(team => {
    const parts = Math.max(1, Math.ceil(team.players.length / MAX_ROWS));
    return Array.from({ length: parts }, (_, i) => ({
      team, players: team.players.slice(i * MAX_ROWS, (i + 1) * MAX_ROWS), continued: i > 0,
    }));
  });
}

const cardHeight = (card: SquadCard) => 118 + Math.max(1, card.players.length) * ROW + 14;

function drawSquad(ctx: CanvasRenderingContext2D, card: SquadCard, x: number, y: number, w: number, h: number) {
  const { team, players, continued } = card;
  box(ctx, x, y, w, h, "#ffffff", "#e2e8f0");
  ctx.fillStyle = team.color;
  ctx.fillRect(x + 2, y + 16, 8, 72);
  text(ctx, continued ? `${team.name} (cont.)` : team.name, x + 24, y + 40, { size: 25, weight: 800, max: w - 48 });
  text(ctx, team.captain ? `Captain: ${team.captain}` : "Captain: —", x + 24, y + 68, { size: 18, color: "#475569", max: w - 48 });
  text(ctx, `${team.players.length} players  ·  Spent ${rupees(team.spent)}  ·  Left ${rupees(team.remaining)}`,
    x + 24, y + 94, { size: 16, color: "#64748b", max: w - 48 });
  if (players.length === 0) {
    text(ctx, "No players bought", x + 24, y + 140, { size: 18, color: "#94a3b8" });
  }
  players.forEach((p, i) => {
    const rowY = y + 118 + i * ROW;
    const best = i === 0 && !continued;
    if (i % 2 === 0) {
      ctx.fillStyle = best ? "#fef3c7" : "#f8fafc";
      ctx.fillRect(x + 12, rowY, w - 24, ROW);
    }
    text(ctx, `${best ? "⭐ " : ""}${p.name}`, x + 24, rowY + 24, { size: 19, weight: best ? 800 : 500, max: w - 210 });
    text(ctx, rupees(p.price), x + w - 24, rowY + 24, { size: 19, weight: 700, align: "right" });
  });
}

function squadBlocks(results: AuctionResults): Block[] {
  const cards = squadCards(results.teams);
  const width = (WIDTH - MARGIN * 2 - GAP) / 2;
  const blocks: Block[] = [];
  for (let i = 0; i < cards.length; i += 2) {
    const pair = cards.slice(i, i + 2);
    const height = Math.max(...pair.map(cardHeight));
    blocks.push({
      height: height + GAP,
      draw: (ctx, y) => pair.forEach((card, col) => drawSquad(ctx, card, MARGIN + col * (width + GAP), y, width, height)),
    });
  }
  return blocks;
}

function unsoldBlocks(results: AuctionResults): Block[] {
  const perRow = 4;
  const rows: string[][] = [];
  for (let i = 0; i < results.unsold.length; i += perRow) rows.push(results.unsold.slice(i, i + perRow));
  if (rows.length === 0) return [];
  const column = (WIDTH - MARGIN * 2) / perRow;
  return [
    {
      height: 52,
      draw: (ctx, y) => text(ctx, `Unsold players (${results.unsold.length})`, MARGIN, y + 30, { size: 24, weight: 800 }),
    },
    ...rows.map((names): Block => ({
      height: ROW,
      draw: (ctx, y) => names.forEach((name, i) =>
        text(ctx, name, MARGIN + i * column, y + 24, { size: 18, color: "#475569", max: column - 16 })),
    })),
  ];
}

export function resultsBlocks(results: AuctionResults): Block[] {
  return [headerBlock(results), topBuysBlock(results), ...squadBlocks(results), ...unsoldBlocks(results)]
    .filter((b): b is Block => b !== null);
}

/** Groups blocks into pages without cutting one in half. */
export function paginate<T extends { height: number }>(blocks: T[], pageHeight: number): T[][] {
  const pages: T[][] = [];
  let used = 0;
  for (const block of blocks) {
    if (pages.length === 0 || used + block.height > pageHeight) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1].push(block);
    used += block.height;
  }
  return pages;
}

function render(blocks: Block[], height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the results picture");
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let top = MARGIN;
  for (const block of blocks) {
    block.draw(ctx, top);
    top += block.height;
  }
  return canvas;
}

// ── PDF ─────────────────────────────────────────────────────────────────────

/** A PDF with one full-page JPEG per page. */
export function buildPdf(pages: Array<{ jpeg: Uint8Array; width: number; height: number }>): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, ...parts: Array<string | Uint8Array>) => {
    offsets[id] = length;
    write(`${id} 0 obj\n`);
    parts.forEach(write);
    write("\nendobj\n");
  };

  const A4 = { width: 595.28, height: 841.89 };
  write("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((page, i) => {
    const [pageId, contentId, imageId] = [3 + i * 3, 4 + i * 3, 5 + i * 3];
    // Fitted to the page width, from the top.
    const drawnHeight = A4.width * (page.height / page.width);
    const content = `q ${A4.width} 0 0 ${drawnHeight.toFixed(2)} 0 ${(A4.height - drawnHeight).toFixed(2)} cm /Im0 Do Q`;
    object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    object(contentId, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    object(imageId,
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      page.jpeg, "\nendstream");
  });

  const size = 3 + pages.length * 3;
  const xref = length;
  write(`xref\n0 ${size}\n0000000000 65535 f \n`);
  for (let id = 1; id < size; id++) write(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  write(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);

  const pdf = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    pdf.set(chunk, at);
    at += chunk.length;
  }
  return pdf;
}

// ── Downloads ───────────────────────────────────────────────────────────────

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fileName = (title: string, extension: string, prefix = "auction-results") =>
  `${prefix}-${title.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "auction"}.${extension}`;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => (blob ? resolve(blob) : reject(new Error("Could not create the file"))), type, quality));

export async function exportResultsImage(results: AuctionResults): Promise<void> {
  const blocks = resultsBlocks(results);
  const height = MARGIN * 2 + blocks.reduce((sum, b) => sum + b.height, 0);
  download(await toBlob(render(blocks, height), "image/png"), fileName(results.title, "png"));
}

export async function exportResultsPdf(results: AuctionResults): Promise<void> {
  const pages = [];
  for (const blocks of paginate(resultsBlocks(results), PAGE_HEIGHT - MARGIN * 2)) {
    const canvas = render(blocks, PAGE_HEIGHT);
    const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
    pages.push({ jpeg, width: canvas.width, height: canvas.height });
  }
  download(new Blob([buildPdf(pages) as BlobPart], { type: "application/pdf" }), fileName(results.title, "pdf"));
}

// ── One team's contact sheet ────────────────────────────────────────────────

export interface TeamSheet {
  title: string;
  teamName: string;
  color: string;
  members: Array<{ name: string; flatNumber?: string | null; phone?: string | null; captain: boolean }>;
}

const SHEET_ROW = 52;
const SHEET_ROWS_PER_PAGE = 27;
const COLUMNS = { index: MARGIN + 20, name: MARGIN + 90, flat: MARGIN + 610, phone: WIDTH - MARGIN - 20 };

function sheetBlocks(sheet: TeamSheet, from: number, to: number): Block[] {
  const header: Block = {
    height: 160,
    draw: (ctx, top) => {
      box(ctx, MARGIN, top, WIDTH - MARGIN * 2, 136, "#0f172a");
      ctx.fillStyle = sheet.color;
      ctx.fillRect(MARGIN + 18, top + 26, 10, 84);
      text(ctx, sheet.teamName, MARGIN + 48, top + 66, { size: 38, weight: 800, color: "#ffffff", max: WIDTH - 180 });
      text(ctx, `${sheet.title}  ·  ${sheet.members.length} members`, MARGIN + 48, top + 104,
        { size: 20, color: "#cbd5e1", max: WIDTH - 180 });
    },
  };
  const columns: Block = {
    height: SHEET_ROW,
    draw: (ctx, top) => {
      const style = { size: 18, weight: 800, color: "#475569" };
      text(ctx, "#", COLUMNS.index, top + 34, style);
      text(ctx, "NAME", COLUMNS.name, top + 34, style);
      text(ctx, "FLAT NO", COLUMNS.flat, top + 34, style);
      text(ctx, "CONTACT NUMBER", COLUMNS.phone, top + 34, { ...style, align: "right" });
    },
  };
  const rows = sheet.members.slice(from, to).map((member, i): Block => {
    const index = from + i;
    return {
      height: SHEET_ROW,
      draw: (ctx, top) => {
        ctx.fillStyle = member.captain ? "#fef3c7" : index % 2 === 0 ? "#ffffff" : "#f8fafc";
        ctx.fillRect(MARGIN, top, WIDTH - MARGIN * 2, SHEET_ROW);
        const base = top + 34;
        text(ctx, String(index + 1), COLUMNS.index, base, { color: "#94a3b8", weight: 700 });
        text(ctx, member.captain ? `${member.name}  (Captain)` : member.name, COLUMNS.name, base,
          { size: 22, weight: member.captain ? 800 : 600, max: 500 });
        text(ctx, member.flatNumber || "—", COLUMNS.flat, base, { size: 20, color: "#334155", max: 360 });
        text(ctx, member.phone || "—", COLUMNS.phone, base, { size: 21, weight: 600, align: "right" });
      },
    };
  });
  return [header, columns, ...rows];
}

const heightOf = (blocks: Block[]) => MARGIN * 2 + blocks.reduce((sum, b) => sum + b.height, 0);

export async function exportTeamImage(sheet: TeamSheet): Promise<void> {
  const blocks = sheetBlocks(sheet, 0, sheet.members.length);
  download(await toBlob(render(blocks, heightOf(blocks)), "image/png"), fileName(sheet.teamName, "png", "team"));
}

export async function exportTeamPdf(sheet: TeamSheet): Promise<void> {
  const pages = [];
  for (let from = 0; from === 0 || from < sheet.members.length; from += SHEET_ROWS_PER_PAGE) {
    const canvas = render(sheetBlocks(sheet, from, from + SHEET_ROWS_PER_PAGE), PAGE_HEIGHT);
    const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
    pages.push({ jpeg, width: canvas.width, height: canvas.height });
  }
  download(new Blob([buildPdf(pages) as BlobPart], { type: "application/pdf" }), fileName(sheet.teamName, "pdf", "team"));
}

export function teamCsv(sheet: TeamSheet): string {
  const cell = (value: string) => {
    // A spreadsheet would run a name starting with = or @ as a formula.
    const safe = /^[=@\t\r]|^[+-](?![\d\s]+$)/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = sheet.members.map((m, i) =>
    [String(i + 1), m.name, m.flatNumber || "", m.phone || "", m.captain ? "Captain" : "Player"]);
  return [["#", "Name", "Flat No", "Contact Number", "Role"], ...rows].map(r => r.map(cell).join(",")).join("\n");
}

export function exportTeamCsv(sheet: TeamSheet): void {
  // The byte order mark makes Excel read the file as UTF-8.
  download(new Blob(["\uFEFF", teamCsv(sheet)], { type: "text/csv;charset=utf-8" }), fileName(sheet.teamName, "csv", "team"));
}

