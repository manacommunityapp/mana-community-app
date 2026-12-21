import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIST_DIR = path.resolve(process.cwd(), "dist");
const INDEX_HTML_PATH = path.join(DIST_DIR, "index.html");

// Budgets match Vite's decimal kB reporting (bytes / 1000).
// Baseline before route splitting was 16,358.93 kB raw (3,505.89 kB gzip) for entry JS alone.
const BUDGETS = {
  entryJsRawKb: 500,
  entryJsGzipKb: 140,
  initialJsTotalRawKb: 1500,
  initialJsTotalGzipKb: 450,
  // Latest develop baseline measured 851.64 kB raw; keep a small margin above it.
  initialCssRawKb: 855,
  initialCssGzipKb: 110,
};

// Heavy route/vendor chunks that must stay lazy-loaded and never appear in initial index.html preloads.
const FORBIDDEN_INITIAL_CHUNKS = [
  "vendor-grapes",
  "AppFlowChatbot",
  "AdminHub",
  "LedgerFinance",
  "SportsAdmin",
  "HealthPortal",
  "CategoricalChart",
];

function kb(bytes) {
  return bytes / 1000;
}

function measureFile(relPath) {
  const fullPath = path.join(DIST_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Referenced build asset missing: ${relPath}`);
  }
  const content = fs.readFileSync(fullPath);
  const gzipBytes = zlib.gzipSync(content, { level: 9 }).length;
  return {
    relPath,
    rawKb: kb(content.length),
    gzipKb: kb(gzipBytes),
  };
}

function main() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    console.error(`ERROR: ${INDEX_HTML_PATH} not found. Run 'npm run build' first.`);
    process.exit(1);
  }

  const html = fs.readFileSync(INDEX_HTML_PATH, "utf8");

  const entryMatch = html.match(/<script\s+type="module"[^>]*src="\/(assets\/[^"]+\.js)"/);
  if (!entryMatch) {
    console.error("ERROR: Could not find entry module script in dist/index.html");
    process.exit(1);
  }
  const entryPath = entryMatch[1];

  const preloadMatches = [...html.matchAll(/<link\s+rel="modulepreload"[^>]*href="\/(assets\/[^"]+\.js)"/g)].map(
    (m) => m[1]
  );
  const cssMatches = [...html.matchAll(/<link\s+rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"/g)].map(
    (m) => m[1]
  );

  const initialJsPaths = Array.from(new Set([entryPath, ...preloadMatches]));
  const initialCssPaths = Array.from(new Set(cssMatches));

  const entryMetrics = measureFile(entryPath);
  const jsMetrics = initialJsPaths.map(measureFile);
  const cssMetrics = initialCssPaths.map(measureFile);

  const totalJsRawKb = jsMetrics.reduce((sum, m) => sum + m.rawKb, 0);
  const totalJsGzipKb = jsMetrics.reduce((sum, m) => sum + m.gzipKb, 0);
  const totalCssRawKb = cssMetrics.reduce((sum, m) => sum + m.rawKb, 0);
  const totalCssGzipKb = cssMetrics.reduce((sum, m) => sum + m.gzipKb, 0);

  console.log("=== Mana Community Bundle Performance Budget Report ===");
  console.log(
    `Entry JS (${entryMetrics.relPath}): ${entryMetrics.rawKb.toFixed(2)} kB raw (limit ${BUDGETS.entryJsRawKb} kB) | ${entryMetrics.gzipKb.toFixed(2)} kB gzip (limit ${BUDGETS.entryJsGzipKb} kB)`
  );
  console.log(
    `Initial Preloaded JS (${jsMetrics.length} files): ${totalJsRawKb.toFixed(2)} kB raw (limit ${BUDGETS.initialJsTotalRawKb} kB) | ${totalJsGzipKb.toFixed(2)} kB gzip (limit ${BUDGETS.initialJsTotalGzipKb} kB)`
  );
  console.log(
    `Initial CSS (${cssMetrics.length} files): ${totalCssRawKb.toFixed(2)} kB raw (limit ${BUDGETS.initialCssRawKb} kB) | ${totalCssGzipKb.toFixed(2)} kB gzip (limit ${BUDGETS.initialCssGzipKb} kB)`
  );

  const failures = [];

  if (entryMetrics.rawKb > BUDGETS.entryJsRawKb) {
    failures.push(`Entry JS raw size ${entryMetrics.rawKb.toFixed(2)} kB exceeds ${BUDGETS.entryJsRawKb} kB`);
  }
  if (entryMetrics.gzipKb > BUDGETS.entryJsGzipKb) {
    failures.push(`Entry JS gzip size ${entryMetrics.gzipKb.toFixed(2)} kB exceeds ${BUDGETS.entryJsGzipKb} kB`);
  }
  if (totalJsRawKb > BUDGETS.initialJsTotalRawKb) {
    failures.push(`Initial JS total raw size ${totalJsRawKb.toFixed(2)} kB exceeds ${BUDGETS.initialJsTotalRawKb} kB`);
  }
  if (totalJsGzipKb > BUDGETS.initialJsTotalGzipKb) {
    failures.push(`Initial JS total gzip size ${totalJsGzipKb.toFixed(2)} kB exceeds ${BUDGETS.initialJsTotalGzipKb} kB`);
  }
  if (totalCssRawKb > BUDGETS.initialCssRawKb) {
    failures.push(`Initial CSS raw size ${totalCssRawKb.toFixed(2)} kB exceeds ${BUDGETS.initialCssRawKb} kB`);
  }
  if (totalCssGzipKb > BUDGETS.initialCssGzipKb) {
    failures.push(`Initial CSS gzip size ${totalCssGzipKb.toFixed(2)} kB exceeds ${BUDGETS.initialCssGzipKb} kB`);
  }

  for (const forbidden of FORBIDDEN_INITIAL_CHUNKS) {
    const leaked = initialJsPaths.find((p) => p.includes(forbidden));
    if (leaked) {
      failures.push(`Heavy lazy chunk "${forbidden}" leaked into initial index.html preloads (${leaked})`);
    }
  }

  if (failures.length > 0) {
    console.error("\nBundle budget check FAILED:");
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }

  console.log("\nBundle budget check PASSED.");
}

main();
