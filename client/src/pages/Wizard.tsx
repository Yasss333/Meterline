import { useState } from "react";
import { ArrowLeft, ArrowRight, Calculator, Info, RotateCcw } from "lucide-react";
import { importUsageCsv, type IntakeResult } from "@meterline/shared";
import { calculate } from "../lib/api";
import { newLine, useWizardState } from "../lib/store";
import { IntakeBox } from "../components/IntakeBox";
import { WorkloadForm } from "../components/WorkloadForm";
import { Results } from "../components/Results";
import { Badge, Button, Card } from "../components/ui";

type Step = "input" | "results";

export default function Wizard() {
  const { state, update, reset } = useWizardState();
  const [step, setStep] = useState<Step>(state.results ? "results" : "input");
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [intakeNote, setIntakeNote] = useState<string | null>(null);

  const workload = state.workload ?? { lines: [newLine()] };

  const handleParsed = (result: IntakeResult) => {
    if (result.workload) {
      update({ workload: result.workload, results: null, inferred: result.inferred });
      setIntakeNote(
        result.inferred.length > 0
          ? `Parsed ${result.workload.lines.length} line(s). Review the inferred values before calculating.`
          : result.summary || "Parsed successfully — review and calculate.",
      );
    } else {
      setIntakeNote(result.fallbackReason ?? "AI parsing unavailable — fill in the form manually.");
    }
  };

  const runCalculate = async () => {
    setCalculating(true);
    setCalcError(null);
    try {
      const report = await calculate(workload);
      update({ workload, results: report });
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
    setStep("input");
    setIntakeNote(null);
  };

  if (step === "results" && state.results && state.workload) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button onClick={() => setStep("input")} className="flex items-center gap-1 text-sm text-muted hover:text-ink">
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
        <Results report={state.results} workload={state.workload} />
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
        <IntakeBox onParsed={handleParsed} />
        <details className="rounded-xl border border-line bg-white p-5">
          <summary className="font-semibold">Import monthly usage CSV</summary>
          <p className="my-3 text-sm text-muted">Use one month of usage with model, request count, input tokens, and output tokens columns. Import replaces the current workload. Review task and quality settings afterward.</p>
          <input type="file" accept=".csv,text/csv" aria-label="Monthly usage CSV" onChange={async (event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            try {
              if (file.size > 256_000) throw new Error("Choose a CSV under 256 KB.");
              const next = importUsageCsv(await file.text());
              update({ workload: next, results: null, inferred: [] });
              setCalcError(null);
              setIntakeNote(`Imported ${next.lines.length} workload line(s). Review the estimates before calculating.`);
            } catch (error) {
              setIntakeNote(error instanceof Error ? error.message : "Could not import this CSV.");
            }
          }} />
        </details>

        {intakeNote && (
          <div className="flex items-start gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink">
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
          <h2 className="mb-1 text-lg font-semibold text-ink">Your workloads</h2>
          <p className="mb-5 text-sm text-muted">
            One line per model+task combination. Everything persists across reloads.
          </p>
          <WorkloadForm workload={workload} inferred={state.inferred} onChange={(next) => {
            const inferred = state.inferred.filter(({ field }) => {
              const [, index, key] = /^lines\.(\d+)\.(\w+)$/.exec(field) ?? [];
              if (index === undefined || key === undefined) return false;
              const oldLine = workload.lines[Number(index)];
              const newLine = next.lines[Number(index)];
              if (!oldLine || !newLine || oldLine.id !== newLine.id) return false;
              const fieldKey = key as keyof typeof oldLine;
              return oldLine[fieldKey] === newLine[fieldKey];
            });
            update({ workload: next, results: null, inferred });
          }} />
        </Card>

        {calcError && <p className="text-sm text-danger">{calcError}</p>}

        <div className="flex justify-center pb-8">
          <Button size="lg" onClick={runCalculate} disabled={calculating}>
            {calculating ? "Calculating…" : (
              <>
                <Calculator className="h-5 w-5" /> See my savings
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        <footer className="pb-10 text-center text-xs text-muted">
          Calibarate · Free to use · No login · Prices from official provider pages · Savings are estimates
        </footer>
      </div>
    </div>
  );
}
