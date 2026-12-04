import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = Number(process.env.LIGHTHOUSE_PORT || 4178);
const TARGET_URL = `http://localhost:${PORT}/login`;
const REPORT_DIR = path.resolve(process.cwd(), "lighthouse-report");
const REPORT_PATH = path.join(REPORT_DIR, "lhr.json");

const BUDGETS = {
  minPerformanceScore: 0.8,
  maxFcpMs: 3000,
  maxLcpMs: 4000,
  maxCls: 0.1,
  maxTbtMs: 600,
};

async function waitForServer(url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server starting up
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

function runCommand(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const resolvedCmd = process.platform === "win32" ? "cmd.exe" : cmd;
    const resolvedArgs = process.platform === "win32" ? ["/d", "/s", "/c", cmd, ...args] : args;
    const child = spawn(resolvedCmd, resolvedArgs, {
      stdio: "inherit",
      env,
      shell: false,
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
  });
}

async function main() {
  const distIndex = path.resolve(process.cwd(), "dist", "index.html");
  if (!fs.existsSync(distIndex)) {
    throw new Error("dist/index.html not found. Run 'npm run build' first.");
  }

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const viteBin = path.resolve(process.cwd(), "node_modules", "vite", "bin", "vite.js");
  const chromePath = chromium.executablePath();
  if (!fs.existsSync(chromePath)) {
    throw new Error(`Playwright Chromium binary not found at ${chromePath}. Run 'npx playwright install chromium'.`);
  }

  const preview = spawn(
    process.execPath,
    [viteBin, "preview", "--port", String(PORT), "--strictPort", "--host", "localhost"],
    { stdio: "ignore" }
  );

  try {
    await waitForServer(TARGET_URL);

    await runCommand(
      "npx",
      [
        "--yes",
        "lighthouse@13",
        TARGET_URL,
        "--chrome-flags=--headless=new --no-sandbox --disable-gpu",
        "--preset=desktop",
        "--only-categories=performance",
        "--output=json",
        "--output-path=lighthouse-report/lhr.json",
        "--quiet",
      ],
      { ...process.env, CHROME_PATH: chromePath }
    );

    const lhr = JSON.parse(fs.readFileSync(REPORT_PATH, "utf8"));
    const perfScore = lhr.categories?.performance?.score ?? 0;
    const fcpMs = lhr.audits?.["first-contentful-paint"]?.numericValue ?? Infinity;
    const lcpMs = lhr.audits?.["largest-contentful-paint"]?.numericValue ?? Infinity;
    const cls = lhr.audits?.["cumulative-layout-shift"]?.numericValue ?? Infinity;
    const tbtMs = lhr.audits?.["total-blocking-time"]?.numericValue ?? Infinity;

    console.log("=== Mana Community Lighthouse Performance Report ===");
    console.log(`Performance Score : ${Math.round(perfScore * 100)} / 100 (min ${Math.round(BUDGETS.minPerformanceScore * 100)})`);
    console.log(`First Contentful Paint (FCP): ${Math.round(fcpMs)} ms (max ${BUDGETS.maxFcpMs} ms)`);
    console.log(`Largest Contentful Paint (LCP): ${Math.round(lcpMs)} ms (max ${BUDGETS.maxLcpMs} ms)`);
    console.log(`Cumulative Layout Shift (CLS) : ${cls.toFixed(4)} (max ${BUDGETS.maxCls})`);
    console.log(`Total Blocking Time (TBT)     : ${Math.round(tbtMs)} ms (max ${BUDGETS.maxTbtMs} ms)`);

    const failures = [];
    if (perfScore < BUDGETS.minPerformanceScore) {
      failures.push(`Performance score ${Math.round(perfScore * 100)} < ${Math.round(BUDGETS.minPerformanceScore * 100)}`);
    }
    if (fcpMs > BUDGETS.maxFcpMs) {
      failures.push(`FCP ${Math.round(fcpMs)} ms > ${BUDGETS.maxFcpMs} ms`);
    }
    if (lcpMs > BUDGETS.maxLcpMs) {
      failures.push(`LCP ${Math.round(lcpMs)} ms > ${BUDGETS.maxLcpMs} ms`);
    }
    if (cls > BUDGETS.maxCls) {
      failures.push(`CLS ${cls.toFixed(4)} > ${BUDGETS.maxCls}`);
    }
    if (tbtMs > BUDGETS.maxTbtMs) {
      failures.push(`TBT ${Math.round(tbtMs)} ms > ${BUDGETS.maxTbtMs} ms`);
    }

    if (failures.length > 0) {
      console.error("\nLighthouse budget check FAILED:");
      for (const f of failures) console.error(`  - ${f}`);
      process.exitCode = 1;
    } else {
      console.log("\nLighthouse budget check PASSED.");
    }
  } finally {
    preview.kill();
  }
}

main().catch((err) => {
  console.error("Lighthouse check error:", err);
  process.exit(1);
});
