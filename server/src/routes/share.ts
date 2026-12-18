import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getReport } from "../db.js";
import { renderOgImage } from "../og.js";
import { config } from "../config.js";
import type { ReportRecord } from "@meterline/shared";

export const shareRouter = Router();

const shareLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

const ID_RE = /^[0-9a-f-]{36}$/i;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

/** Public, sanitized payload — email/company/role are never exposed. */
function publicJson(record: ReportRecord) {
  return {
    id: record.id,
    createdAt: record.createdAt,
    workload: record.workload,
    results: record.results,
  };
}

shareRouter.get("/api/reports/:id", shareLimiter, async (req, res) => {
  if (!ID_RE.test(req.params.id ?? "")) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const record = await getReport(req.params.id ?? "");
  if (!record) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(publicJson(record));
});

shareRouter.get("/api/og/:id", shareLimiter, async (req, res) => {
  if (!ID_RE.test(req.params.id ?? "")) {
    res.status(404).end();
    return;
  }
  const record = await getReport(req.params.id ?? "");
  if (!record) {
    res.status(404).end();
    return;
  }
  try {
    const png = await renderOgImage(record.results);
    res.set({
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400, immutable",
    });
    res.send(png);
  } catch (err) {
    console.error("OG render failed:", err);
    res.status(500).end();
  }
});

/**
 * SSR landing page for shared reports. Injects dynamic Open Graph + Twitter
 * card tags. Email/company are stripped — the page renders workload models,
 * volumes and savings only.
 */
shareRouter.get("/report/:id", shareLimiter, async (req, res) => {
  const id = req.params.id ?? "";
  if (!ID_RE.test(id)) {
    res.status(404).send(notFoundPage());
    return;
  }
  const record = await getReport(id);
  if (!record) {
    res.status(404).send(notFoundPage());
    return;
  }

  const r = record.results;
  const savings = fmtUsd(r.totals.savingsMonthly);
  const annual = fmtUsd(r.totals.savingsAnnual);
  const pct = Math.round(r.totals.savingsPct);
  const canonical = `${config.serverPublicUrl}/report/${id}`;
  const ogImage = `${config.serverPublicUrl}/api/og/${id}`;
  const title = `${savings}/mo in LLM savings — Meterline`;
  const description = `This LLM workload could save ${savings}/month (${annual}/yr, ${pct}%) with cheaper models, caching, batch and routing. Free analysis by Meterline.`;

  const rows = r.lines
    .map(
      (l) => `<tr>
        <td>${esc(l.line.model)}</td>
        <td>${l.line.requestsPerMonth.toLocaleString()}</td>
        <td>${esc(l.recommended.label)}</td>
        <td>${fmtUsd(l.currentMonthlyCost)}</td>
        <td>${fmtUsd(l.optimizedMonthlyCost)}</td>
        <td><strong>${fmtUsd(l.savingsMonthly)}/mo</strong></td>
      </tr>`,
    )
    .join("");

  res.set({ "Content-Type": "text/html; charset=utf-8" });
  res.send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${esc(canonical)}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${esc(canonical)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(ogImage)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(ogImage)}" />
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#e2e8f0;margin:0;padding:48px 20px}
  .wrap{max-width:820px;margin:0 auto}
  h1{font-size:40px;margin:0 0 8px}
  .sub{color:#94a3b8;font-size:18px;margin-bottom:32px}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:32px}
  .card{background:#1e293b;border-radius:12px;padding:20px}
  .card .k{color:#94a3b8;font-size:14px;text-transform:uppercase;letter-spacing:.05em}
  .card .v{font-size:28px;font-weight:700;margin-top:6px}
  .save{color:#34d399}
  table{width:100%;border-collapse:collapse;font-size:15px}
  th,td{text-align:left;padding:10px 12px;border-bottom:1px solid #334155}
  th{color:#94a3b8;font-weight:600;font-size:13px;text-transform:uppercase}
  a.btn{display:inline-block;margin-top:32px;background:#6366f1;color:#fff;padding:14px 24px;border-radius:10px;text-decoration:none;font-weight:600}
  .foot{margin-top:40px;color:#64748b;font-size:14px}
</style>
</head>
<body><div class="wrap">
  <h1>${esc(r.verdict.headline)}</h1>
  <p class="sub">LLM cost analysis by Meterline · ${esc(new Date(record.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }))}</p>
  <div class="cards">
    <div class="card"><div class="k">Current spend</div><div class="v">${fmtUsd(r.totals.currentMonthly)}/mo</div></div>
    <div class="card"><div class="k">Optimized spend</div><div class="v">${fmtUsd(r.totals.optimizedMonthly)}/mo</div></div>
    <div class="card"><div class="k">Monthly savings</div><div class="v save">${savings}/mo</div></div>
    <div class="card"><div class="k">Annual savings</div><div class="v save">${annual}/yr</div></div>
  </div>
  <table>
    <thead><tr><th>Current model</th><th>Requests/mo</th><th>Recommended</th><th>Now</th><th>Optimized</th><th>Savings</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <a class="btn" href="${esc(config.publicBaseUrl)}">Analyze your own workload — free</a>
  <p class="foot">Public report — no personal data shown. Run your own analysis at ${esc(config.publicBaseUrl.replace(/^https?:\/\//, ""))}.</p>
</div></body></html>`);
});

function notFoundPage(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Report not found — Meterline</title></head>
<body style="font-family:system-ui;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
<div style="text-align:center"><h1>Report not found</h1><p>This link may have expired or never existed.</p>
<a href="/" style="color:#818cf8">Run a new analysis →</a></div></body></html>`;
}
