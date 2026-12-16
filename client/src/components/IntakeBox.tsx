import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { parseIntake } from "../lib/api";
import type { IntakeResult } from "@meterline/shared";
import { Button, Textarea } from "./ui";

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export function IntakeBox({
  onParsed,
}: {
  onParsed: (result: IntakeResult) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (text.trim().length < 10) {
      setError("Describe your workload in a sentence or two first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await parseIntake(text.trim());
      onParsed(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-brand-500/30 bg-gradient-to-br from-brand-600/10 to-transparent p-5">
      <div className="mb-3 flex items-center gap-2">
        <Wand2 className="h-5 w-5 text-brand-400" />
        <h3 className="text-sm font-semibold text-slate-200">
          Describe it in plain English (optional)
        </h3>
      </div>
      <p className="mb-3 text-xs text-slate-400">
        We'll fill in the form for you. You review everything before any math happens.
      </p>
      <Textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={EXAMPLE}
        maxLength={4000}
      />
      <div className="mt-3 flex items-center gap-3">
        <Button onClick={submit} disabled={loading} size="sm">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          {loading ? "Parsing…" : "Parse my workload"}
        </Button>
        <button
          type="button"
          className="text-xs text-slate-500 underline hover:text-slate-300"
          onClick={() => setText(EXAMPLE)}
        >
          Try an example
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
