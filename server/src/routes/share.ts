import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getReport } from "../db.js";
import { renderOgImage } from "../og.js";
import { config } from "../config.js";
import { formatReportUsd as fmtUsd, routingExplanation, TASK_QUALITY_CHECKS, METERLINE_CALL_SAVINGS_THRESHOLD, type ReportRecord } from "@meterline/shared";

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
  const title = `${savings}/mo in LLM savings — Calibarate by Meterline`;
  const description = `This LLM workload could save ${savings}/month (${annual}/yr, ${pct}%) with cheaper models, caching, batch and routing. Free analysis by Calibarate, a product by Meterline.`;

  const rows = r.lines
    .map(
      (l) => `<tr>
        <td>${esc(l.line.model)}</td>
        <td>${l.line.requestsPerMonth.toLocaleString()}</td>
        <td class="model-option">${l.recommended ? `
          <strong>${l.recommended.model === l.line.model ? "Keep current model" : "Candidate to test"}</strong>
          <div>${esc(l.recommended.label)}</div>
          ${l.recommended.model === l.line.model ? "" : `<small>Estimated model-switch savings: ${fmtUsd(l.leverSavings.downgrade)}/mo</small>`}
          <small>Quality tiers are catalog estimates. Quality on this workload hasn’t been tested.</small>
          <small><strong>Quality check.</strong> ${esc(TASK_QUALITY_CHECKS[l.line.taskType])}</small>
        ` : "No usage to optimize"}</td>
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
  *{box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;background:#fafaf2;color:#103b46;margin:0;padding:0 24px 48px}
  .wrap{max-width:1100px;margin:0 auto}
  .nav{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #dce0d6;padding:26px 0;margin-bottom:48px}
  .logo{font-size:26px;font-weight:750;letter-spacing:-1.2px;color:#103b46;text-decoration:none}
  .logo{display:inline-flex;align-items:center;gap:9px}
  .logo svg{flex-shrink:0}
  .logo-lockup{display:flex;flex-direction:column;gap:3px;line-height:1.06;white-space:nowrap}
  .logo-lockup small{font-size:14px;font-weight:400;letter-spacing:0;line-height:1.2;color:#536567}
  .eyebrow{font-size:11px;letter-spacing:1.8px;font-weight:700;color:#2366b9;margin:0 0 18px}
  h1{font-size:clamp(32px,5vw,54px);font-weight:500;letter-spacing:-1.5px;line-height:1.12;margin:0 0 12px;overflow-wrap:anywhere}
  h2{font-size:20px;font-weight:600;margin:0 0 18px}
  .sub{color:#536567;font-size:15px;line-height:1.6;margin-bottom:30px}
  .cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:36px}
  .card{background:white;border:1px solid #dce0d6;border-radius:12px;padding:20px;min-width:0}
  .card .k{color:#536567;font-size:12px}
  .card .v{font-size:clamp(20px,2.5vw,30px);font-weight:600;letter-spacing:-.6px;margin-top:10px;overflow-wrap:anywhere}
  .save{color:#276440}
  .table-wrap{overflow-x:auto;background:white;border:1px solid #dce0d6;border-radius:12px;padding:20px}
  table{width:100%;border-collapse:collapse;font-size:14px;min-width:650px}
  th,td{text-align:left;padding:14px 10px;border-bottom:1px solid #dce0d6}
  .model-option{min-width:225px}
  .model-option small{display:block;margin-top:6px;line-height:1.45}
  tbody tr:last-child td{border-bottom:0}
  th{color:#536567;font-weight:600;font-size:12px}
  a.btn{display:inline-flex;align-items:center;justify-content:center;background:#103b46;color:#fff;padding:14px 24px;border-radius:40px;text-decoration:none;font-size:14px;font-weight:700}
  a.btn:hover{background:#2366b9}
  a:focus-visible,.table-wrap:focus-visible{outline:3px solid #2366b9;outline-offset:4px}
  .foot{margin-top:32px;padding-top:20px;border-top:1px solid #dce0d6;color:#536567;font-size:13px;line-height:1.6}
  .cta{margin-top:28px}
  .nav-actions{display:flex;align-items:center;gap:10px}
  .theme-input{position:absolute;width:1px;height:1px;opacity:0}
  .theme-toggle{display:inline-flex;align-items:center;gap:7px;border:1px solid #dce0d6;border-radius:40px;padding:11px 14px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
  .theme-input:focus-visible + main .theme-toggle{outline:3px solid #2366b9;outline-offset:4px}
  .theme-toggle .light-label{display:none}
  body:has(#report-theme:checked){background:#102b33;color:#fafaf2;color-scheme:dark}
  #report-theme:checked + main :is(.card,.table-wrap){background:#183b44;border-color:#36535a}
  #report-theme:checked + main :is(.nav,.foot,th,td,.theme-toggle){border-color:#36535a}
  #report-theme:checked + main :is(.sub,.card .k,th,.foot){color:#b9ced0}
  #report-theme:checked + main .logo{color:#fafaf2}
  #report-theme:checked + main .logo-lockup small{color:#b9ced0}
  #report-theme:checked + main .eyebrow{color:#9ac7ff}
  #report-theme:checked + main .save{color:#91d9ae}
  #report-theme:checked + main .btn{background:#fafaf2;color:#103b46}
  #report-theme:checked + main .btn:hover{background:#dce9f7}
  #report-theme:checked + main .dark-label{display:none}
  #report-theme:checked + main .light-label{display:inline}
  @media(max-width:520px){.nav{flex-wrap:wrap}.nav-actions{flex-wrap:wrap}.theme-toggle{padding:9px 12px}}
  @media(max-width:760px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.nav{margin-bottom:32px}.card{padding:16px}}
  @media(max-width:400px){body{padding-inline:16px}.nav .btn{padding:10px 14px;font-size:12px}.logo{font-size:24px}.logo-lockup small{font-size:13px}.table-wrap{padding:12px}}
</style>
</head>
<body><input class="theme-input" type="checkbox" id="report-theme" aria-label="Dark mode"><main class="wrap">
  <header class="nav"><a class="logo" href="${esc(config.publicBaseUrl)}"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ff3c64" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/></svg><span class="logo-lockup">Calibarate<small>by Meterline</small></span></a><div class="nav-actions"><label class="theme-toggle" for="report-theme"><span class="dark-label" aria-hidden="true">☾ Dark mode</span><span class="light-label" aria-hidden="true">☀ Light mode</span></label><a class="btn" href="${esc(config.publicBaseUrl)}">New analysis</a></div></header>
  <p class="eyebrow">SHARED COST REPORT</p>
  <h1>${esc(r.verdict.headline)}</h1>
  <p class="sub">Calibarate — a product by Meterline · ${esc(new Date(record.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }))}</p>
  <div class="cards">
    <div class="card"><div class="k">Current spend</div><div class="v">${fmtUsd(r.totals.currentMonthly)}/mo</div></div>
    <div class="card"><div class="k">Optimized spend</div><div class="v">${fmtUsd(r.totals.optimizedMonthly)}/mo</div></div>
    <div class="card"><div class="k">Self-serve monthly savings</div><div class="v save">${savings}/mo</div></div>
    <div class="card"><div class="k">Annual savings</div><div class="v save">${annual}/yr</div></div>
  </div>
  <section class="table-wrap" tabindex="0" aria-label="Workload breakdown">
  <h2>Workload breakdown</h2>
  <table>
    <thead><tr><th>Current model</th><th>Requests/mo</th><th>Model option</th><th>Now</th><th>Optimized</th><th>Estimated total savings</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  </section>
  ${r.lines.some((line) => line.recommended) ? `<section class="card" aria-labelledby="routing-heading">
    <h2 id="routing-heading">Routing assumptions</h2>
    <ul>${r.lines.filter((line) => line.recommended).map((line) => `<li><strong>${esc(line.line.model)}.</strong> ${esc(routingExplanation(line))}</li>`).join("")}</ul>
  </section>` : ""}
  <section class="card" aria-labelledby="meterline-offer-heading">
    <h2 id="meterline-offer-heading">Optional Meterline offer estimate</h2>
    <p class="sub">A hypothetical 20% committed-capacity discount on the list price of this workload gives an estimated discount of <strong>${fmtUsd(r.leverTotals.committedCapacity)}/mo</strong> and an estimated Meterline price of <strong>${fmtUsd(r.totals.currentMonthly - r.leverTotals.committedCapacity)}/mo</strong>. This scenario is separate from self-serve savings and subject to contract terms.</p>
    ${r.totals.savingsMonthly > METERLINE_CALL_SAVINGS_THRESHOLD ? `<p class="sub">Want to talk it through? Leave your email and ask Meterline to review your workload.</p>
    <a class="btn" href="${esc(`${config.publicBaseUrl}/r/${id}?talk=1`)}">Request a call</a>` : ""}
  </section>
  ${r.legacyAdjusted ? '<p class="sub">Historical report: the Meterline estimate uses the list prices stored with this report.</p>' : ""}
  <a class="btn cta" href="${esc(config.publicBaseUrl)}">Analyze your own workload — free</a> <a class="btn cta" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(`My estimated AI savings: ${savings}/month with Calibarate.`)}&amp;url=${encodeURIComponent(canonical)}">Share on X</a>
  <p class="foot">Anyone with this link can view the models, usage volumes, and cost and savings estimates. Email, company, and role are excluded. Run your own analysis at ${esc(config.publicBaseUrl.replace(/^https?:\/\//, ""))}.</p>
</main></body></html>`);
});

function notFoundPage(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Report not found — Calibrate</title></head>
<body style="font-family:system-ui;background:#fafaf2;color:#103b46;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
<div style="text-align:center"><h1>Report not found</h1><p>This link may have expired or never existed.</p>
<a href="${esc(config.publicBaseUrl)}" style="color:#2366b9">Run a new analysis →</a></div></body></html>`;
}

shareRouter.get("/widget.js", (_req, res) => {
  res.type("application/javascript").set("Cache-Control", "public, max-age=3600").send(`
(function(){
  var script = document.currentScript;
  if (!script) return;
  var frame = document.createElement("iframe");
  frame.title = "Calibrate AI cost savings calculator";
  frame.src = new URL("/widget", script.src).href;
  frame.style.cssText = "width:100%;max-width:480px;height:470px;border:0;display:block";
  frame.loading = "lazy";
  script.insertAdjacentElement("afterend", frame);
})();
`);
});

shareRouter.get("/widget", (_req, res) => {
  res.type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Calibrate savings calculator</title><style>
  *{box-sizing:border-box}body{margin:0;font:15px system-ui;color:#103b46}main{background:#fafaf2;border:1px solid #dce0d6;border-radius:18px;padding:20px}h1{font-size:23px;margin:12px 0}label{display:block;margin:12px 0 5px}input{width:100%;accent-color:#ff3c64}input[type=number]{padding:9px;border:1px solid #aab9b9;border-radius:8px;font:inherit}output{display:block;font-size:30px;font-weight:700;color:#276440}a{display:block;background:#103b46;color:white;text-align:center;padding:12px;border-radius:30px;text-decoration:none;margin-top:12px}small{display:block;color:#536567;margin-top:8px}
  </style></head><body><main><strong>Calibrate</strong><h1>How much could you save on AI?</h1><label for="spend">Monthly AI spend (USD)</label><input id="spend" type="number" min="0" max="1000000000" value="1000"><label for="rate">Assumed reduction: <span id="pct">35</span>%</label><input id="rate" type="range" min="0" max="80" step="5" value="35"><small>Illustrative annual savings</small><output id="savings" aria-live="polite">$4,200</output><a href="${esc(config.publicBaseUrl)}" target="_blank" rel="noopener noreferrer">Run a detailed analysis</a><small>Scenario estimate, not a model recommendation. Powered by Calibrate, a product by Meterline.</small></main><script>
  const spend=document.getElementById("spend"),rate=document.getElementById("rate");function update(){document.getElementById("pct").textContent=rate.value;document.getElementById("savings").textContent=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(Math.min(1e9,Math.max(0,Number(spend.value)||0))*Number(rate.value)*0.12)}spend.addEventListener("input",update);rate.addEventListener("input",update);update();
  </script></body></html>`);
});

function resourcePage(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} — Calibrate</title><style> *{box-sizing:border-box}body{margin:0;background:#fafaf2;color:#103b46;font:16px/1.65 system-ui}main{max-width:760px;margin:auto;padding:32px 20px}h1{font-size:clamp(30px,5vw,48px);line-height:1.15}a{color:#103b46}textarea{width:100%;padding:14px;border:1px solid #aab9b9;border-radius:10px;background:white;color:#103b46;font:14px monospace}button,.button{display:inline-block;background:#103b46;color:white;padding:12px 20px;border:0;border-radius:30px;text-decoration:none;font:inherit;cursor:pointer}iframe{width:100%;max-width:480px;height:470px;border:0}small{color:#536567}</style></head><body><main><a href="${esc(config.publicBaseUrl)}">Calibrate by Meterline · Home</a>${body}</main></body></html>`;
}
shareRouter.get("/embed", (_req,res) => {
  const snippet = '<script async src="' + config.serverPublicUrl + '/widget.js"></script>';
  res.type("html").send(resourcePage("Embed Calibrate", `<h1>Bring Calibrate to your blog.</h1><p>Give readers a free interactive AI savings estimator. Copy this snippet into a custom HTML block that permits scripts.</p><label for="snippet">Embed code</label><textarea id="snippet" readonly rows="3">${esc(snippet)}</textarea><button id="copy">Copy embed code</button><p id="status" role="status"></p><h2>Live preview</h2><iframe title="Calibrate calculator preview" src="/widget" loading="lazy"></iframe><p><small>Calculations run locally, without LLM calls. Savings are illustrative. Your publishing platform must permit scripts or iframes.</small></p><p>Iframe-only alternative: <a href="/widget">Open standalone widget</a>.</p><script>document.getElementById("copy").onclick=async()=>{const field=document.getElementById("snippet");try{await navigator.clipboard.writeText(field.value);document.getElementById("status").textContent="Copied!";}catch{field.select();document.getElementById("status").textContent="Copy the selected code manually.";}};</script>`));
});
shareRouter.get("/launch", (_req,res) => {
  const share = "https://twitter.com/intent/tweet?text=" + encodeURIComponent("Introducing Calibrate — a free LLM cost optimizer. Big ideas. Smaller AI bills.") + "&url=" + encodeURIComponent(config.publicBaseUrl);
  res.type("html").send(resourcePage("Introducing Calibrate", `<p>PRODUCT LAUNCH</p><h1>Your AI spend. Recalibrated.</h1><p>Introducing Calibrate, a free LLM cost optimizer for developers and teams by Meterline. Describe your workload, import usage CSV data or enter your numbers manually to explore potential savings.</p><p>Compare model choices and cost-saving strategies, review assumptions and share a public report without exposing your email or company name. Estimates are not guarantees; validate quality before switching models.</p><p>Bloggers can also <a href="/embed">embed our lightweight calculator</a> in their articles.</p><p><a class="button" href="${esc(config.publicBaseUrl)}/calculator">Try Calibrate</a> <a class="button" href="${esc(share)}" target="_blank" rel="noopener noreferrer">Share on X</a></p>`));
});

