import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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
  TrendingDown,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  SPEND_BAND_LABELS,
  SPEND_BANDS,
  TASK_TYPE_LABELS,
  type CostReport,
  type Workload,
} from "@meterline/shared";
import { saveReport, type SaveReportResponse } from "../lib/api";
import { SpotCheck } from "./SpotCheck";
import { Button, Card, Input, Label, Select } from "./ui";

const fmt = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n).toLocaleString()}`;

const LEVER_META: { key: keyof CostReport["leverTotals"]; label: string; icon: LucideIcon; color: string }[] = [
  { key: "downgrade", label: "Model downgrade", icon: TrendingDown, color: "#2366b9" },
  { key: "caching", label: "Prompt caching", icon: Zap, color: "#103b46" },
  { key: "batch", label: "Batch API", icon: CalendarClock, color: "#ff3c64" },
  { key: "routing", label: "Smart routing", icon: Route, color: "#39866b" },
  { key: "committedCapacity", label: "Committed capacity (−20%)", icon: Layers, color: "#b57c25" },
];

export function Results({ report, workload, readOnly = false, celebrateSavings = false }: { report: CostReport; workload: Workload; readOnly?: boolean; celebrateSavings?: boolean }) {
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");
  const [priceAlerts, setPriceAlerts] = useState(false);
  const [requestCall, setRequestCall] = useState(false);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [saved, setSaved] = useState<SaveReportResponse | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const chartData = useMemo(
    () =>
      LEVER_META.map((l) => ({
        name: l.label,
        value: Math.round(report.leverTotals[l.key]),
        color: l.color,
      })).filter((d) => d.value > 0),
    [report],
  );

  const highSavings = report.totals.savingsMonthly > 1000;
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
        requestCall,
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
          <div className="text-xs uppercase tracking-wide text-muted">Optimized</div>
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

      <p className="text-lg text-ink">{report.verdict.headline}</p>
      <p className="-mt-4 text-sm text-muted">{report.verdict.detail}</p>

      {/* Per-line breakdown */}
      <Card>
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b92345]">Model analysis</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Workload recommendations</h3>
          <p className="mt-2 text-base text-muted">Compare estimated costs and quality tiers for each workload.</p>
        </header>
        <div className="space-y-6">
          {report.lines.map((l) => (
            <article key={l.line.id} className="overflow-hidden rounded-2xl border border-line">
              <div className="bg-paper p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{TASK_TYPE_LABELS[l.line.taskType]}</p>
                    <p className="mt-2 break-all text-base text-muted">{l.line.model}</p>
                    <div className="mt-2 flex items-center gap-2 text-xl font-semibold text-ink"><ArrowRight className="h-5 w-5 shrink-0 text-[#ff3c64]" />{l.recommended.label}</div>
                  </div>
                  <div className="min-w-[150px]">
                    <p className="text-sm text-muted">Estimated monthly cost</p>
                    <div className="mt-1 flex items-center gap-2 text-xl tabular-nums"><span className="text-muted line-through">{fmt(l.currentMonthlyCost)}</span><ArrowRight className="h-4 w-4 text-muted"/><strong className="text-positive">{fmt(l.optimizedMonthlyCost)}</strong></div>
                    <p className="mt-1 text-sm font-medium text-positive">Save {fmt(l.savingsMonthly)}/mo</p>
                  </div>
                </div>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">{l.recommended.reason.split(" Quality tiers are provisional estimates")[0]}</p>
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
                            <div className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink">{o.label}{o.model === l.recommended.model && <span className="rounded-full bg-positive/10 px-2 py-1 text-xs font-medium text-positive">Recommended</span>}</div>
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
          Quality tiers are provisional estimates, not validated equivalence. Evaluate representative tasks before switching.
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
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 24, right: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dce0d6" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `$${v}`} stroke="#5e6b6b" fontSize={12} />
                <YAxis type="category" dataKey="name" width={150} stroke="#5e6b6b" fontSize={12} />
                <Tooltip
                  formatter={(v) => [`$${Number(v).toLocaleString()}/mo`, "Savings"]}
                  contentStyle={{ background: "#ffffff", border: "1px solid #dce0d6", borderRadius: 8, color: "#103b46" }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {chartData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted">
            Levers apply in order — downgrade → caching → batch → routing → committed capacity — so no saving is counted twice.
          </p>
        </Card>
      )}

      {/* Meterline CTA / honest low-savings note */}
      {highSavings ? (
        <Card className="border-brand-500/40 bg-brand-600/10">
          <h3 className="text-lg font-semibold text-ink">Savings at this scale? Let's talk.</h3>
          <p className="mt-1 text-sm text-ink">
            Meterline's routing gateway and committed-use capacity can capture savings beyond what
            self-serve changes reach. You can request a call when saving your report.
          </p>
        </Card>
      ) : (
        <Card>
          <h3 className="text-sm font-semibold text-ink">Honest take</h3>
          <p className="mt-1 text-sm text-muted">
            {report.totals.savingsMonthly < 50
              ? "Your setup is already close to optimal — savings under $50/mo aren't worth churn. Save your report to revisit your estimates later."
              : "Solid savings available. The model swaps above are the fastest win; caching and batch come next."}
          </p>
        </Card>
      )}

      {!readOnly && <SpotCheck pairs={report.lines.filter(l => l.line.model !== l.recommended.model).map(l => ({ current: l.line.model, recommended: l.recommended.model, label: l.line.model + " → " + l.recommended.label }))} />}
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
            <div className="mx-auto mt-5 max-w-lg rounded-lg border border-line bg-paper p-3 text-left">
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
              <a className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-brand-700 underline underline-offset-4" href={saved.publicUrl} target="_blank" rel="noopener noreferrer">Open report <ArrowRight className="h-4 w-4" /></a>
              <a className="ml-4 mt-2 inline-flex items-center gap-2 text-sm font-medium text-brand-700 underline underline-offset-4" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("I checked my potential AI cost savings with Calibrate. Explore my report:")}&url=${encodeURIComponent(saved.publicUrl)}`} target="_blank" rel="noopener noreferrer">Share on X</a>
            </div>
            <p className="mt-3 text-xs text-muted">
              The public link omits your email and company, but shows your workload and savings.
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
                Save a shareable report link and receive it by email when email delivery is available.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input id="email" type="email" maxLength={254} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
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
              {saving ? "Saving…" : <><Send className="h-4 w-4" /> Email me my report</>}
            </Button>
          </form>
        )}
      </Card>}
    </div>
  );
}
