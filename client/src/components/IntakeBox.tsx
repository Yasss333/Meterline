import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Paperclip, X } from "lucide-react";
import { notify } from "./Toasts";
import { parseIntake } from "../lib/api";
import { importUsageCsv, type IntakeResult, type Workload } from "@meterline/shared";

const EXAMPLE = "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function IntakeBox({ onParsed, onImported, onLoading, onManual, onExample, disabled = false }: {
  onParsed: (result: IntakeResult) => void;
  onImported: (workload: Workload) => void;
  onLoading: (loading: boolean) => void;
  onManual: () => void;
  onExample: (hasDraft: boolean) => boolean;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const enterManually = () => {
    active.current?.abort();
    active.current = null;
    setLoading(false);
    setError(null);
    onLoading(false);
    onManual();
  };
  const submit = async () => {
    if (active.current || disabled) return;
    if (!file && text.trim().length < 10) {
      setError("Describe your workload in a sentence or two first.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    onLoading(true);
    setError(null);
    try {
      if (file) {
        const imported = importUsageCsv(await file.text());
        if (active.current !== controller || controller.signal.aborted) return;
        onImported(imported);
        setFile(null);
      } else {
        const result = await parseIntake(text.trim(), controller.signal);
        if (active.current === controller && !controller.signal.aborted) {
          if (!result.usedLlm && result.fallbackReason) notify("AI assistance unavailable", result.fallbackReason);
          onParsed(result);
        }
      }
    } catch (err) {
      if (active.current !== controller || controller.signal.aborted) return;
      if (file) {
        setError(err instanceof Error ? err.message : "Could not import the CSV. Enter manually instead.");
      } else {
        const reason = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")
          ? "AI intake timed out."
          : "AI intake failed or returned invalid data.";
        onParsed({ workload: null, inferred: [], summary: "", usedLlm: false,
          fallbackReason: `${reason} Enter or edit your workload manually below.` });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
        onLoading(false);
      }
    }
  };

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold text-ink">Describe your workload</h3>
        <p className="mt-1 text-sm text-muted">Enter a description or attach a monthly usage CSV. Review the details before calculating.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="rounded-2xl border border-line bg-white p-4 shadow-sm transition focus-within:border-brand-500 focus-within:ring-1 focus-within:ring-brand-500">
        {file && <div className="mb-3 flex w-fit max-w-full items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{file.name}</span>
          <button type="button" disabled={loading || disabled} aria-label="Remove CSV attachment" onClick={() => setFile(null)} className="shrink-0 rounded-full p-1 hover:bg-white"><X className="h-4 w-4" /></button>
        </div>}
        <textarea rows={4} aria-label="Describe your workload" value={text} disabled={loading || disabled || !!file} onChange={(e) => setText(e.target.value)} placeholder={file ? "CSV ready to import. Remove the attachment to use a text description." : "Tell us how you use AI models, your monthly requests, and typical token usage…"} maxLength={4000} style={{ outline: "none", boxShadow: "none", border: "none" }} className="block w-full resize-none border-0 bg-transparent px-1 py-2 text-base leading-relaxed text-ink placeholder:text-muted focus:outline-none focus:ring-0 disabled:opacity-70" />
        <input ref={picker} type="file" accept=".csv,text/csv" className="hidden" disabled={loading || disabled} onChange={(e) => {
          const selected = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (!selected) return;
          if (!selected.name.toLowerCase().endsWith(".csv") || selected.size > 5_000_000) {
            setError("Choose a CSV file up to 5 MB.");
            return;
          }
          setFile(selected);
          setError(null);
        }} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={loading || disabled} onClick={() => picker.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-canvas disabled:opacity-50"><Paperclip className="h-4 w-4" /> Attach CSV</button>
            <button type="button" disabled={loading || disabled || !!file} onClick={() => setText(EXAMPLE)} className="text-sm text-muted hover:text-ink disabled:opacity-50">Use sample text</button>
            <button type="button" disabled={disabled} onClick={enterManually} className="text-sm font-medium text-ink underline underline-offset-4 disabled:opacity-50">{loading ? "Cancel and enter manually" : "Enter manually"}</button>
          </div>
          <button type="submit" disabled={loading || disabled || (!file && text.trim().length < 10)} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#103b46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2366b9] disabled:opacity-50">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            {loading ? "Processing…" : file ? "Import CSV" : "Parse workload"}
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      </form>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-paper px-4 py-3">
        <button type="button" disabled={loading || disabled} onClick={() => {
          if (onExample(Boolean(text.trim() || file))) { setText(""); setFile(null); setError(null); }
        }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-50">Load sample workload</button>
        <p className="text-xs text-muted">Explore sample numbers without AI. Replaces current inputs; review before calculating.</p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <a className="text-ink underline underline-offset-4" href="/samples/cloud-usage.csv" download>Download sample CSV</a>
        <a className="text-ink underline underline-offset-4" href="https://github.com/Yasss333/Meterline/blob/main/CLOUD_USAGE_IMPORT.md" target="_blank" rel="noopener noreferrer">AWS and GCP export guide</a>
      </div>
      <p className="text-xs text-muted">{file ? "Import replaces the current workload. CSV processing happens locally in your browser." : "CSV files should contain model, request count, input tokens and output tokens. Avoid including sensitive data."}</p>
    </section>
  );
}

