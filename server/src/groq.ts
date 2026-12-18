import Groq from "groq-sdk";
import {
  IntakeOutputSchema,
  MODELS,
  type IntakeResult,
} from "@meterline/shared";
import { config } from "./config.js";

/**
 * Plain-English intake. The ONLY place an LLM is used in this product.
 * Everything downstream — cost math, recommendations — is deterministic.
 */

const MODEL_CATALOG_FOR_PROMPT = MODELS.map(
  (m) => `${m.id} (${m.provider}, ${m.label})`,
).join("\n");

export const INTAKE_SYSTEM_PROMPT = `You convert a user's plain-English description of their LLM usage into structured workload lines for a cost-optimization tool.

Return a JSON object with exactly these top-level keys: "lines" (array), "summary" (string), and "inferred" (array of objects with "field", "value", and optional "reason"). Do not wrap JSON in Markdown.

Rules:
- Extract 1-5 workload "lines". Each line is one distinct model+task combination (e.g. "support bot on GPT-4" and "nightly ticket tagging" are two lines).
- For each line fill: provider, model, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, cacheablePrefixShare, batchableShare.
- provider/model MUST be chosen from this catalog (use the exact id):
${MODEL_CATALOG_FOR_PROMPT}
- If the user names a model not in the catalog, pick the closest catalog equivalent and record it in "inferred".
- taskType must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic.
- qualityRequirement: "frontier" if they stress quality/accuracy/chat UX, "good_enough" for most business tasks, "cheapest" if they explicitly want cheapest.
- cacheablePrefixShare: fraction of input tokens that are a repeated prefix (system prompt, shared docs). 0 if unknown/none, up to 0.9 for heavy system prompts. Default 0.3 when a system prompt is mentioned but no fraction given.
- batchableShare: fraction of requests that can tolerate 24h latency (nightly jobs, backfills). 0 for real-time chat. Default 0 unless offline/batch work is implied.
- requestsPerMonth: convert "40k chats a month" -> 40000. If volume is ambiguous, make a conservative estimate and record it in "inferred".
- avgInputTokens / avgOutputTokens: estimate from prompt length hints; typical chat ~1500 in / 500 out; extraction ~3000 in / 150 out; summarisation ~8000 in / 600 out.
- "inferred" lists every value you guessed rather than read directly, with a short reason.
- "summary" is one sentence describing what you parsed.
- Never invent providers or models outside the catalog. If unsure between two models, choose the cheaper one and note it in "inferred".`;

export function buildIntakeUserPrompt(text: string): string {
  return `Describe the workload to parse:\n"""\n${text}\n"""`;
}

// ---------- Daily spend cap ----------
// We estimate ~$0.001 per intake call and stop at the configured daily cap.
const ESTIMATED_COST_PER_CALL_USD = 0.001;

const spendByDay = new Map<string, number>();

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function dailySpendUsd(): number {
  return spendByDay.get(todayKey()) ?? 0;
}

export function recordSpend(usd: number): void {
  const key = todayKey();
  spendByDay.set(key, (spendByDay.get(key) ?? 0) + usd);
  // opportunistic cleanup of old days
  for (const k of spendByDay.keys()) {
    if (k !== key) spendByDay.delete(k);
  }
}

export class SpendCapExceededError extends Error {
  constructor() {
    super("Daily LLM spend cap reached");
    this.name = "SpendCapExceededError";
  }
}

export function checkSpendCap(): void {
  if (dailySpendUsd() >= config.llmDailySpendCapUsd) {
    throw new SpendCapExceededError();
  }
}

export interface IntakeClient {
  parse(text: string): Promise<IntakeResult>;
}

/** Real Groq-backed client. Returns fallback IntakeResult on any failure. */
export class GroqIntakeClient implements IntakeClient {
  private client: Groq | null = null;

  constructor(private apiKey: string = config.groqApiKey) {
    if (apiKey) this.client = new Groq({ apiKey, timeout: 10_000, maxRetries: 0 });
  }

  async parse(text: string): Promise<IntakeResult> {
    if (!this.client) {
      return {
        workload: null,
        inferred: [],
        summary: "",
        usedLlm: false,
        fallbackReason: "LLM intake is not configured on this deployment.",
      };
    }

    try {
      checkSpendCap();
      const completion = await this.client.chat.completions.create({
        model: "openai/gpt-oss-20b",
        temperature: 0,
        max_tokens: 2000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: INTAKE_SYSTEM_PROMPT },
          { role: "user", content: buildIntakeUserPrompt(text) },
        ],
      });
      recordSpend(ESTIMATED_COST_PER_CALL_USD);

      const content = completion.choices[0]?.message?.content;
      if (!content) throw new Error("Empty completion");

      const parsed = IntakeOutputSchema.parse(JSON.parse(content));
      return {
        workload: {
          lines: parsed.lines.map((line, i) => ({ ...line, id: `line-${i + 1}` })),
        },
        inferred: parsed.inferred,
        summary: parsed.summary,
        usedLlm: true,
      };
    } catch (err) {
      if (err instanceof SpendCapExceededError) {
        return {
          workload: null,
          inferred: [],
          summary: "",
          usedLlm: false,
          fallbackReason:
            "Daily AI intake budget reached — please fill in the form manually.",
        };
      }
      return {
        workload: null,
        inferred: [],
        summary: "",
        usedLlm: false,
        fallbackReason:
          "AI parsing failed or returned invalid data — please fill in the form manually.",
      };
    }
  }
}

