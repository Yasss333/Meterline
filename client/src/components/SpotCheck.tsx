import { useState } from "react";
import { spotCheck } from "../lib/api";
import { Button, Card, Label, Textarea } from "./ui";

export function SpotCheck({ pairs }: { pairs: { current: string; recommended: string; label: string }[] }) {
  const [selected, setSelected] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Awaited<ReturnType<typeof spotCheck>>>([]);
  const pair = pairs[selected];
  if (!pair) return null;
  return (
    <Card>
      <details>
        <summary className="cursor-pointer text-lg font-semibold text-ink">Test before switching <span className="ml-2 text-sm font-normal text-muted">Optional</span></summary>
        <p className="my-3 text-sm text-muted">Compare your current and recommended models using one prompt. OpenRouter receives your prompt. Avoid private data. Free endpoints only; some models may be unavailable.</p>
        <form onSubmit={async (event) => {
          event.preventDefault();
          if (running || !prompt.trim()) return;
          setRunning(true); setError(""); setAnswers([]);
          try { setAnswers(await spotCheck(prompt.trim(), pair.current, pair.recommended)); }
          catch (failure) { setError(failure instanceof Error ? failure.message : "Could not compare the models."); }
          finally { setRunning(false); }
        }}>
          <Label htmlFor="spot-pair">Workload</Label>
          <select id="spot-pair" value={selected} disabled={running} onChange={e => { setSelected(Number(e.target.value)); setAnswers([]); setError(""); }} className="mb-4 w-full rounded-lg border border-line bg-paper p-3 text-sm">
            {pairs.map((p,i) => <option key={i} value={i}>{p.label}</option>)}
          </select>
          <Label htmlFor="spot-check-prompt">Example prompt</Label>
          <Textarea id="spot-check-prompt" required maxLength={1500} value={prompt} onChange={event => setPrompt(event.target.value)} />
          <Button type="submit" disabled={running || !prompt.trim()} className="mt-3">{running ? "Comparing…" : "Compare answers"}</Button>
          <p className="mt-2 text-xs text-muted">Two comparisons per hour. Up to 512 output tokens per model.</p>
        </form>
        {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2" aria-live="polite">
          {answers.map(({ model, answer }, i) => <div className="min-w-0 rounded-xl border border-line p-4" key={i}>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#b92345]">{i === 0 ? "Current model" : "Recommended model"}</p>
            <h4 className="my-2 break-words font-semibold">{model}</h4>
            <p className="whitespace-pre-wrap break-words text-sm text-muted">{answer ?? "This exact model is unavailable at zero cost. No substitute was used."}</p>
          </div>)}
        </div>
      </details>
    </Card>
  );
}
