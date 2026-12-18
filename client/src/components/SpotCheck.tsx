import { useState } from "react";
import { spotCheck } from "../lib/api";
import { Button, Card, Label, Textarea } from "./ui";

export function SpotCheck() {
  const [prompt, setPrompt] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Awaited<ReturnType<typeof spotCheck>>>([]);
  return (
    <Card>
      <h3 className="mb-2 font-semibold">Compare one live prompt</h3>
      <p className="mb-3 text-sm text-muted">Compare LFM 3 and Flint as a live example. OpenRouter receives your prompt. Avoid private data.</p>
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (running || !prompt.trim()) return;
        setRunning(true);
        setError("");
        setAnswers([]);
        try {
          setAnswers(await spotCheck(prompt.trim()));
        } catch (failure) {
          setError(failure instanceof Error ? failure.message : "Could not compare the models.");
        } finally {
          setRunning(false);
        }
      }}>
        <Label htmlFor="spot-check-prompt">Example prompt</Label>
        <Textarea id="spot-check-prompt" required maxLength={1500} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        <Button type="submit" disabled={running} className="mt-2">{running ? "Comparing…" : "Compare answers"}</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2" aria-live="polite">
        {answers.map(({ model, answer }) => (
          <div className="rounded border border-line p-3" key={model}>
            <h4 className="font-semibold">{model}</h4>
            <p className="whitespace-pre-wrap text-sm text-muted">{answer ?? "No answer received. The free endpoint may be busy."}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
