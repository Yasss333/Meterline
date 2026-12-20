import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Copy,
  Check,
  Layers,
  Mail,
  PiggyBank,
  Route,
  Send,
  Share2,
  TrendingDown,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  SPEND_BAND_LABELS,
  SPEND_BANDS,
  formatReportUsd as fmt,
  routingExplanation,
  METERLINE_CALL_SAVINGS_THRESHOLD,
  TASK_TYPE_LABELS,
  TASK_QUALITY_CHECKS,
  type CostReport,
  type Workload,
} from "@meterline/shared";
import { saveReport, type SaveReportResponse } from "../lib/api";
import { Button, Card, Input, Label, Select } from "./ui";

const LEVER_META: { key: keyof CostReport["leverTotals"]; label: string; icon: LucideIcon; color: string }[] = [
  { key: "downgrade", label: "Model downgrade", icon: TrendingDown, color: "var(--color-brand-500)" },
  { key: "caching", label: "Prompt caching", icon: Zap, color: "var(--color-ink)" },
  { key: "batch", label: "Batch API", icon: CalendarClock, color: "var(--cal-coral)" },
  { key: "routing", label: "Smart routing", icon: Route, color: "var(--cal-chart-green)" },
];

export function Results({ report, workload, readOnly = false, celebrateSavings = false, startCallRequest = false, actualMonthlySpend }: { report: CostReport; workload: Workload; readOnly?: boolean; celebrateSavings?: boolean; startCallRequest?: boolean; actualMonthlySpend?: number }) {
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [priceAlerts, setPriceAlerts] = useState(false);
  const [requestCall, setRequestCall] = useState(startCallRequest);
  const emailField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (startCallRequest) emailField.current?.focus();
  }, [startCallRequest]);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [shareOptions, setShareOptions] = useState(false);
  const [saved, setSaved] = useState<SaveReportResponse | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const chartData = useMemo(
    () =>
      LEVER_META.map((l) => ({
        name: l.label,
        value: report.leverTotals[l.key],
        color: l.color,
      })).filter((d) => d.value > 0),
    [report],
  );

  const highSavings = report.totals.savingsMonthly > METERLINE_CALL_SAVINGS_THRESHOLD;
  const showConfetti = celebrateSavings && !readOnly && Math.round(report.totals.savingsMonthly) > 0;

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setSaveError("Enter a valid email to save your report.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await saveReport({
        email,
        website,
        priceAlerts,
        requestCall: highSavings && requestCall,
        company,
        role,
        spendBand: spendBand || undefined,
        workload,
        results: report,
      });
      setSaved(res);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save report");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 cal-results">
      <header className="cal-report-heading"><p className="cal-eyebrow">YOUR COST CHECKUP</p><h1>Your budget.<br /><em>A clearer picture.</em></h1><p>Explore your options, understand the trade-offs, and make every token count.</p></header>
      {/* Headline */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="col-span-2">
          <div className="text-xs uppercase tracking-wide text-muted">You spend today</div>
          <div className="mt-1 text-4xl font-bold text-ink">{fmt(report.totals.currentMonthly)}<span className="text-lg text-muted">/mo</span></div>
        </Card>
        <Card>
          <div className="text-xs uppercase tracking-wide text-muted">Self-serve optimized</div>
          <div className="mt-1 text-3xl font-bold text-positive">{fmt(report.totals.optimizedMonthly)}<span className="text-base text-muted">/mo</span></div>
        </Card>
        <Card className="relative overflow-hidden border-line bg-positive/5">
          {showConfetti && (
            <span className="cal-savings-confetti" aria-hidden="true">
              {Array.from({ length: 9 }, (_, index) => <span key={index} />)}
            </span>
          )}
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-positive">
              <PiggyBank className="h-3.5 w-3.5" /> Savings
            </div>
            <div className="mt-1 text-3xl font-bold text-positive">{fmt(report.totals.savingsMonthly)}<span className="text-base text-muted">/mo</span></div>
            <div className="text-xs text-muted">{fmt(report.totals.savingsAnnual)}/yr · {Math.round(report.totals.savingsPct)}%</div>
          </div>
        </Card>
      </div>

      {actualMonthlySpend !== undefined && (
        <Card>
          <h2 className="text-lg font-semibold text-ink">Billed vs. estimated monthly cost</h2>
          <dl className="mt-3 grid grid-cols-2 gap-4 tabular-nums">
            <div><dt className="text-sm text-muted">Billed spend you entered</dt><dd className="text-xl font-semibold text-ink">{fmt(actualMonthlySpend)}</dd></div>
            <div><dt className="text-sm text-muted">Estimated list-price spend</dt><dd className="text-xl font-semibold text-ink">{fmt(report.totals.currentMonthly)}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-muted">Your bill may include credits, contracted prices, or other charges. Savings above use the list-price estimate. Your billed amount stays in this browser.</p>
        </Card>
      )}

      <Card className={highSavings ? "border-brand-500/40 bg-brand-600/10" : undefined}>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink"><Layers className="h-4 w-4" /> Optional Meterline offer estimate</h2>
        <p className="mt-2 text-sm text-muted">Assumes a 20% committed-capacity discount on the list price of your current workload. This estimate is subject to contract terms and is separate from self-serve savings.</p>
        <dl className="mt-3 grid grid-cols-2 gap-4">
          <div><dt className="text-xs text-muted">Estimated discount</dt><dd className="text-lg font-semibold text-positive">{fmt(report.leverTotals.committedCapacity)}/mo</dd></div>
          <div><dt className="text-xs text-muted">Estimated Meterline price</dt><dd className="text-lg font-semibold text-ink">{fmt(report.totals.currentMonthly - report.leverTotals.committedCapacity)}/mo</dd></div>
        </dl>
        {highSavings && !readOnly && !saved && (
          <>
            <p className="mt-3 text-sm text-muted">Want to talk it through? Leave your email so Meterline can review the workload with you and discuss pricing.</p>
            <Button type="button" className="mt-4" onClick={() => {
              setRequestCall(true);
              emailField.current?.focus();
            }}>Request a call <ArrowRight className="h-4 w-4" /></Button>
          </>
        )}
      </Card>
      <p className="text-lg text-ink">{report.verdict.headline}</p>
      <p className="-mt-4 text-sm text-muted">{report.verdict.detail}</p>

      <Card>
        <h3 className="text-lg font-semibold text-ink">How your savings are calculated</h3>
        <p className="mt-2 text-sm text-muted">We start with your estimated list-price bill, then subtract each saving once. These are monthly USD estimates, not a quote or a guarantee.</p>
        <dl className="mt-4 space-y-2 text-sm tabular-nums">
          <div className="flex flex-wrap justify-between gap-2"><dt>Current estimated spend</dt><dd className="font-semibold">{fmt(report.totals.currentMonthly)}</dd></div>
          {LEVER_META.map(({ key, label }) => <div key={key} className="flex flex-wrap justify-between gap-2 text-muted"><dt>{label}</dt><dd className={report.leverTotals[key] > 0 ? "text-positive" : ""}>{report.leverTotals[key] > 0 ? "−" : ""}{fmt(report.leverTotals[key])}</dd></div>)}
          <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-3"><dt className="font-semibold">Optimized spend</dt><dd className="font-semibold">{fmt(report.totals.optimizedMonthly)}</dd></div>
          <div className="flex flex-wrap justify-between gap-2 font-semibold text-positive"><dt>Independent savings</dt><dd>{fmt(report.totals.savingsMonthly)}</dd></div>
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-muted">Prices use your request volume and average input/output tokens. Cache hits and batch eligibility must be confirmed on your workload; model quality may vary. The optional Meterline commitment is excluded. Rounded amounts may differ by a cent. <a className="underline underline-offset-4" href="https://github.com/Yasss333/Meterline/blob/main/COST_ENGINE_AUDIT.md" target="_blank" rel="noopener noreferrer">Calculation methodology</a>.</p>
      </Card>

      {/* Per-line breakdown */}
      <Card>
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b92345]">Model analysis</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Model candidates by workload</h3>
          <p className="mt-2 text-base text-muted">Compare estimated costs and quality tiers for each workload.</p>
        </header>
        <div className="space-y-6">
          {report.lines.map((l) => (
            !l.recommended ? (
              <article key={l.line.id} className="rounded-2xl border border-line bg-paper p-5">
                <p className="break-all font-medium text-ink">{l.line.model}</p>
                <p className="mt-1 text-sm text-muted">No usage to optimize. Estimated cost is {fmt(0)}/mo.</p>
              </article>
            ) : <article key={l.line.id} className="overflow-hidden rounded-2xl border border-line">
              <div className="bg-paper p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{TASK_TYPE_LABELS[l.line.taskType]}</p>
                    <p className="mt-2 break-all text-base text-muted">{l.line.model}</p>
                    <p className="mt-3 text-sm font-semibold text-ink">{l.recommended.model === l.line.model ? "Keep current model" : "Candidate to test"}</p>
                    <div className="mt-1 flex items-center gap-2 text-xl font-semibold text-ink">{l.recommended.label}</div>
                    {l.recommended.model !== l.line.model && <p className="mt-1 text-sm text-positive">Estimated model-switch savings: {fmt(l.leverSavings.downgrade)}/mo</p>}
                  </div>
                  <div className="min-w-[150px]">
                    <p className="text-sm text-muted">Estimated monthly cost</p>
                    <div className="mt-1 flex items-center gap-2 text-xl tabular-nums"><span className="text-muted line-through">{fmt(l.currentMonthlyCost)}</span><ArrowRight className="h-4 w-4 text-muted"/><strong className="text-positive">{fmt(l.optimizedMonthlyCost)}</strong></div>
                    <p className="mt-1 text-sm font-medium text-positive">Estimated total savings: {fmt(l.savingsMonthly)}/mo</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-muted">{l.line.requestsPerMonth.toLocaleString()} requests/mo · {l.line.avgInputTokens.toLocaleString()} input / {l.line.avgOutputTokens.toLocaleString()} output tokens per request</p>
                {l.recommended.model === l.line.model && <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">{l.recommended.reason.split(" Quality tiers are provisional estimates")[0]}</p>}
                <p className="mt-3 text-sm text-muted">Quality tiers are catalog estimates. Quality on your workload hasn’t been tested.</p>
                <p className="mt-2 text-sm text-muted"><strong>Quality check.</strong> {TASK_QUALITY_CHECKS[l.line.taskType]}</p>
                <p className="mt-2 text-sm text-muted"><strong>Routing.</strong> {routingExplanation(l)}</p>
              </div>
              <div className="p-5 sm:p-6">
                <h4 className="mb-4 text-lg font-semibold text-ink">Compare model options</h4>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-sm">
                    <thead><tr className="border-b border-line text-left text-muted">
                      <th className="pb-3 pr-5 font-medium">Model</th>
                      <th className="pb-3 pr-5 font-medium">Quality tier</th>
                      <th className="pb-3 pr-5 font-medium">Input / output per 1M</th>
                      <th className="pb-3 text-right font-medium">Est. monthly</th>
                    </tr></thead>
                    <tbody>
                      {l.topOptions.map((o) => (
                        <tr key={o.model} className="border-b border-line last:border-0">
                          <td className="py-5 pr-5">
                            <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink">{o.label}{o.model === l.recommended?.model && <span className="rounded-full bg-positive/10 px-2 py-1 text-xs font-medium text-positive">{o.model === l.line.model ? "Keep current model" : "Candidate to test"}</span>}</div>
                            <p className="mt-1 text-sm text-muted">{o.meetsRequirement ? "Matches estimated quality tier" : "Below requested quality tier"}</p>
                          </td>
                          <td className="py-5 pr-5">
                            <span className="whitespace-nowrap text-xl tracking-wider text-[#ff3c64]" aria-label={`Tier ${o.tier} of 3`}>{"★".repeat(o.tier)}<span className="text-[#b92345]">{"☆".repeat(3 - o.tier)}</span></span>
                            <p className="mt-1 text-xs text-muted">{["", "Economy", "Mid-tier", "Frontier"][o.tier]}</p>
                          </td>
                          <td className="py-5 pr-5 text-base tabular-nums text-ink">${o.inputPer1M} / ${o.outputPer1M}</td>
                          <td className="py-5 text-right text-lg font-semibold tabular-nums text-ink">{fmt(o.effectiveMonthlyCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">Model option costs include eligible caching and batching, before routing and committed-capacity discounts.</p>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-6 border-t border-line pt-4 text-sm leading-relaxed text-muted">
          <div className="mt-2 flex flex-wrap gap-4">
            <a className="font-medium text-brand-700 underline underline-offset-4" href="https://github.com/Yasss333/Meterline/blob/main/MODEL_TIERS.md" target="_blank" rel="noopener noreferrer">Quality methodology</a>
            <a className="font-medium text-brand-700 underline underline-offset-4" href="https://github.com/Yasss333/Meterline/blob/main/PRICING_SOURCES.md" target="_blank" rel="noopener noreferrer">Pricing sources</a>
          </div>
        </div>
      </Card>

      {/* Lever chart */}
      {chartData.length > 0 && (
        <Card>
          <h3 className="mb-4 text-sm font-semibold text-ink">Where the savings come from</h3>
          <ul className="space-y-4">
            {chartData.map(({ name, value, color }) => (
              <li key={name}>
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span>{name}</span>
                  <strong>{fmt(value)}/mo</strong>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-canvas">
                  <div className="h-full rounded-full" style={{
                    width: `${100 * value / Math.max(...chartData.map((item) => item.value))}%`,
                    backgroundColor: color,
                  }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">
            Levers apply in order — downgrade → caching → batch → routing — so no saving is counted twice. Routing adds no savings if the cheapest qualifying model is already selected.
          </p>
        </Card>
      )}

      {report.legacyAdjusted && <p className="text-xs text-muted">Historical report: the Meterline estimate uses the list prices stored with this report.</p>}
      <Card>
        <h3 className="text-lg font-semibold text-ink">Live model comparisons <span className="ml-2 text-xs font-medium text-muted">Upcoming</span></h3>
        <p className="mt-1 text-sm text-muted">Running the same prompt on two models requires provider access. You can already compare estimated costs, quality tiers, and trade-offs above.</p>
      </Card>
      {!readOnly && <Card>
        {saved ? (
          <div className="text-center">
            <BadgeCheck className="mx-auto h-10 w-10 text-positive" />
            <h3 className="mt-2 text-lg font-semibold text-ink">Report saved</h3>
            <p className="mt-1 text-sm text-muted">
              {saved.emailSent
                ? "Your report email was accepted for sending."
                : saved.emailNote ?? "Email isn't configured on this deployment — copy your link below."}
            </p>
            {highSavings && requestCall && <p className="mt-2 text-sm text-ink">Your request for a Meterline call was recorded.</p>}
            <div className="mx-auto mt-5 max-w-xl rounded-2xl border border-line bg-paper p-4 text-left sm:p-5">
              <Label htmlFor="public-report-link">Public report link</Label>
              <div className="flex min-w-0 items-center gap-2">
                <Input id="public-report-link" readOnly value={saved.publicUrl} className="min-w-0 flex-1 border-line bg-white" onFocus={(e) => e.target.select()} />
                <Button
                  type="button"
                  className="shrink-0 whitespace-nowrap"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(saved.publicUrl);
                      setCopyStatus("copied");
                    } catch {
                      setCopyStatus("failed");
                    }
                  }}
                >
                  {copyStatus === "copied" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copyStatus === "copied" ? "Copied" : "Copy"}
                </Button>
              </div>
              <p role="status" className="mt-2 text-xs text-muted">{copyStatus === "failed" ? "Select the link and copy it manually." : copyStatus === "copied" ? "Link copied to clipboard." : ""}</p>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#ff3c64] px-4 py-3 text-sm font-bold text-[#103b46] transition hover:bg-[#ff7894] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366b9]" href={saved.publicUrl} target="_blank" rel="noopener noreferrer">View your report <ArrowRight className="h-4 w-4" /></a>
                <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#103b46] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2366b9] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366b9]" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("I checked my potential AI cost savings with Calibrate. Explore my report:")}&url=${encodeURIComponent(saved.publicUrl)}`} target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l7.3-8.4L1.8 2h6.5l4.4 6.7L18.9 2ZM17.8 20h1.7L7.4 4H5.6L17.8 20Z"/></svg> Share on X</a>
                <button type="button" aria-label="More sharing options" title="Share report" aria-expanded={shareOptions} className="inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full border border-[#103b46]/30 bg-white px-4 text-[#103b46] transition hover:bg-[#e8efed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366b9]" onClick={async () => {
                  if (typeof navigator.share === "function") {
                    try { await navigator.share({ title: "Calibrate cost report", text: "Explore my estimated AI cost savings.", url: saved.publicUrl }); return; }
                    catch (err) { if (err instanceof Error && err.name === "AbortError") return; }
                  }
                  setShareOptions(v => !v);
                }}><Share2 className="h-5 w-5" /><span className="text-sm font-semibold sm:hidden">More sharing options</span></button>
              </div>
              {shareOptions && <div className="mt-3 flex flex-wrap gap-2 rounded-xl border border-line bg-white p-3" aria-label="Sharing options">
                <a className="rounded-full border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas" href={`https://wa.me/?text=${encodeURIComponent(saved.publicUrl)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a className="rounded-full border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas" href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(saved.publicUrl)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
                <a className="rounded-full border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas" href={`mailto:?subject=${encodeURIComponent("Calibrate cost report")}&body=${encodeURIComponent(saved.publicUrl)}`}>Email</a>
                <button type="button" className="rounded-full border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas" onClick={async () => { try { await navigator.clipboard.writeText(saved.publicUrl); setCopyStatus("copied"); } catch { setCopyStatus("failed"); } }}>Copy link</button>
              </div>}
            </div>
            <p className="mt-3 text-xs text-muted">
              Anyone with the link can see your model names, usage volumes, and cost and savings estimates. Your email, company, and role are excluded.
            </p>
          </div>
        ) : (
          <form onSubmit={submitLead} className="space-y-4">
            <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></div>
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold text-ink">
                <Mail className="h-5 w-5 text-brand-400" /> Save this report
              </h3>
              <p className="mt-1 text-sm text-muted">
                {highSavings && requestCall
                  ? "Enter your email to save the report and record your call request with Meterline."
                  : "Save a shareable report link and receive it by email when email delivery is available."}
              </p>
            </div>
            <p className="text-sm text-muted">Anyone with the report link can see your models, usage volumes, and cost and savings estimates. Your email, company, and role are excluded. Share only if you’re comfortable with those workload details being public.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input ref={emailField} id="email" type="email" maxLength={254} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
              </div>
              <div>
                <Label htmlFor="company">Company (optional)</Label>
                <Input id="company" maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc" />
              </div>
              <div>
                <Label htmlFor="role">Role (optional)</Label>
                <Input id="role" maxLength={120} value={role} onChange={(e) => setRole(e.target.value)} placeholder="Founding engineer" />
              </div>
              <div>
                <Label htmlFor="spend">Monthly LLM spend</Label>
                <Select id="spend" value={spendBand} onChange={(e) => setSpendBand(e.target.value)}>
                  <option value="">Select…</option>
                  {SPEND_BANDS.map((b) => (
                    <option key={b} value={b}>{SPEND_BAND_LABELS[b]}</option>
                  ))}
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={priceAlerts} onChange={(event) => setPriceAlerts(event.target.checked)} />
              Email me when the catalog changes my estimated savings.
            </label>
            {highSavings && <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={requestCall} onChange={(event) => setRequestCall(event.target.checked)} />
              Request a call with Meterline about this workload.
            </label>}
            {saveError && <p className="text-sm text-danger">{saveError}</p>}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : <><Send className="h-4 w-4" /> {highSavings && requestCall ? "Save report and request a call" : "Email me my report"}</>}
            </Button>
          </form>
        )}
      </Card>}
    </div>
  );
}

