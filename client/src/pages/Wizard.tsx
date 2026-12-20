import { lazy, Suspense, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Info, RotateCcw } from "lucide-react";
import { type IntakeResult } from "@meterline/shared";
import { calculate } from "../lib/api";
import { newLine, useWizardState } from "../lib/store";
import { IntakeBox } from "../components/IntakeBox";
import { WorkloadForm } from "../components/WorkloadForm";

import { Badge, Button, Card, Input, Label } from "../components/ui";

const Results = lazy(() => import("../components/Results").then(({ Results }) => ({ default: Results })));

type Step = "input" | "results";

export default function Wizard() {
  const { state, update, reset } = useWizardState();
  const [billedSpend, setBilledSpend] = useState(() => state.actualMonthlySpend?.toString() ?? "");
  const [step, setStep] = useState<Step>(state.results ? "results" : "input");
  const [calculating, setCalculating] = useState(false);
  const [celebrateSavings, setCelebrateSavings] = useState(false);
  const [parsing, setParsing] = useState(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [intakeNote, setIntakeNote] = useState<string | null>(null);

  const workload = state.workload ?? { lines: [newLine()] };

  const focusReview = () => requestAnimationFrame(() => reviewHeading.current?.focus());

  const handleParsed = (result: IntakeResult) => {
    setCalcError(null);
    if (result.workload) {
      setBilledSpend("");
      update({ workload: result.workload, actualMonthlySpend: undefined, results: null, inferred: result.inferred, example: false });
      setIntakeNote(
        result.inferred.length > 0
          ? `Parsed ${result.workload.lines.length} line(s). Review the inferred values before calculating.`
          : result.summary || "Parsed successfully — review and calculate.",
      );
    } else {
      setIntakeNote(result.fallbackReason ?? "AI parsing unavailable — fill in the form manually.");
    }
    focusReview();
  };

  const runCalculate = async () => {
    if (parsing || calculating) return;
    const amount = billedSpend.trim();
    if (amount && (!/^\d+(?:\.\d{1,2})?$/.test(amount) || Number(amount) > 1_000_000_000)) {
      setCalcError("Enter billed spend from $0 to $1 billion, with up to two decimal places.");
      return;
    }
    setCalculating(true);
    setCalcError(null);
    try {
      const report = await calculate(workload);
      update({ workload, results: report, actualMonthlySpend: amount === "" ? undefined : Number(amount) });
      setCelebrateSavings(true);
      setStep("results");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : "Calculation failed");
    } finally {
      setCalculating(false);
    }
  };

  const startOver = () => {
    reset();
    setBilledSpend("");
    setCelebrateSavings(false);
    setStep("input");
    setIntakeNote(null);
  };

  if (step === "results" && state.results && state.workload) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button onClick={() => { setCelebrateSavings(false); setStep("input"); }} className="flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Edit workload
          </button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="shrink-0 whitespace-nowrap bg-[#c92e53] font-semibold text-white hover:bg-[#b92345]"
            onClick={startOver}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over
          </Button>
        </div>
        {state.example && <div role="status" className="mb-5 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-muted"><strong className="text-ink">Illustrative sample report.</strong> Edit the workload to use your own figures before saving or sharing.</div>}
        <Suspense fallback={<p role="status">Loading report…</p>}><Results report={state.results} workload={state.workload} readOnly={state.example} celebrateSavings={celebrateSavings} actualMonthlySpend={state.actualMonthlySpend} /></Suspense>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <header className="mb-10 text-center">
        <p className="cal-eyebrow justify-center">A LITTLE CLARITY FOR YOUR LLM BILL</p>
        <h1 className="cal-calculator-title">Big ideas. <em>Smarter spend.</em></h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">
          Describe your workload. See what cheaper models, caching, batch pricing and smart
          routing could save you — in dollars, per month.
        </p>
      </header>

      <div className="space-y-6">
        <IntakeBox onParsed={handleParsed} onLoading={setParsing} disabled={calculating} onExample={(hasDraft) => {
          if ((state.workload || hasDraft) && !window.confirm("Replace your current workload and draft with illustrative sample data?")) return false;
          setBilledSpend("");
          update({ actualMonthlySpend: undefined, workload: { lines: [
            { ...newLine(), requestsPerMonth: 50000, avgInputTokens: 2000, avgOutputTokens: 500, cacheablePrefixShare: 0.5 },
            { ...newLine(), model: "anthropic/claude-sonnet-5-5", provider: "Anthropic", taskType: "classification_extraction", requestsPerMonth: 100000, avgInputTokens: 1000, avgOutputTokens: 100, cacheablePrefixShare: 0, batchableShare: 1 },
          ] }, results: null, inferred: [], example: true });
          setCalcError(null);
          setIntakeNote("Illustrative sample loaded: customer support and overnight classification. Review the values and select See my savings. No AI was called.");
          focusReview();
          return true;
        }} onManual={() => {
          setIntakeNote("Enter or edit your workload below. No AI is needed.");
          focusReview();
        }} onImported={(next) => {
          setBilledSpend("");
          update({ actualMonthlySpend: undefined, workload: next, results: null, inferred: [], example: false });
          setCalcError(null);
          setIntakeNote(`Imported ${next.lines.length} workload line(s). Review the estimates before calculating.`);
          focusReview();
        }} />

        {intakeNote && (
          <div role="status" className="flex items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-ink">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
            <span>{intakeNote}</span>
          </div>
        )}

        {state.workload && state.results && (
          <div className="flex flex-wrap gap-2">
            <Badge>Restored from your last visit</Badge>
          </div>
        )}

        <Card>
          <h2 ref={reviewHeading} tabIndex={-1} className="mb-1 text-lg font-semibold text-ink">Review your workloads</h2>
          <p className="mb-5 text-sm text-muted">
            Check and edit every field, especially values marked Inferred. No savings are calculated until you select See my savings.
          </p>
          <fieldset disabled={parsing || calculating}>
          <WorkloadForm workload={workload} inferred={state.inferred} onChange={(next) => {
            const inferred = state.inferred.flatMap((item) => {
              const { field } = item;
              const [, index, key] = /^lines\.(\d+)\.(\w+)$/.exec(field) ?? [];
              if (index === undefined || key === undefined) return [];
              const oldLine = workload.lines[Number(index)];
              const newIndex = oldLine ? next.lines.findIndex((line) => line.id === oldLine.id) : -1;
              const newLine = next.lines[newIndex];
              if (!oldLine || !newLine) return [];
              const fieldKey = key as keyof typeof oldLine;
              return oldLine[fieldKey] === newLine[fieldKey] ? [{ ...item, field: `lines.${newIndex}.${key}` }] : [];
            });
            update({ workload: next, results: null, inferred, example: false });
          }} />
          <div className="mt-6 max-w-md">
            <Label htmlFor="billed-monthly-spend">Actual monthly spend in USD (optional)</Label>
            <Input id="billed-monthly-spend" inputMode="decimal" maxLength={14} value={billedSpend}
              aria-describedby="billed-spend-help" onChange={(event) => {
                setBilledSpend(event.target.value);
                setCalcError(null);
              }} />
            <p id="billed-spend-help" className="mt-2 text-xs text-muted">Use your bill for the same month and workloads. The amount stays in this browser and is excluded from shared reports.</p>
          </div>
          </fieldset>
        </Card>

        {calcError && <p className="text-sm text-danger">{calcError}</p>}

        <div className="flex justify-center pb-8">
          <Button size="lg" onClick={runCalculate} disabled={parsing || calculating}>
            {calculating ? "Calculating…" : (
              <>
                <Calculator className="h-5 w-5" /> See my savings
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        <footer className="pb-10 text-center text-xs text-muted">
          Calibrate by Meterline · Free to use · No login · Prices from official provider pages · Savings are estimates
        </footer>
      </div>
    </div>
  );
}

