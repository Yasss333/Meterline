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
- "inferred" lists every guessed value, with a short reason. Use a zero-based field path such as "lines.0.avgInputTokens".
- "summary" is one sentence describing what you parsed.
- Never invent providers or models outside the catalog. If unsure between two models, choose the cheaper one and note it in "inferred".`;

export function buildIntakeUserPrompt(text: string): string {
  return `Describe the workload to parse:\n"""\n${text}\n"""`;
}

const INTAKE_MODELS = ["nvidia/nemotron-3.5-super-vl:free", "openrouter/free"] as const;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const ZERO_PRICE = { prompt: 0, completion: 0, request: 0 };

function manualFallback(reason: string): IntakeResult {
  return { workload: null, inferred: [], summary: "", usedLlm: false, fallbackReason: reason };
}

export class OpenRouterIntakeClient {
  constructor(private readonly apiKey = config.openRouterApiKey) {}

  async parse(text: string): Promise<IntakeResult> {
    if (!this.apiKey) {
      return manualFallback("AI intake is not configured. You can enter your workload manually.");
    }

    const deadline = AbortSignal.timeout(36_000);
    for (const [attempt, model] of INTAKE_MODELS.entries()) {
      try {
        const response = await fetch(OPENROUTER_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.any([deadline, AbortSignal.timeout(18_000)]),
          body: JSON.stringify({
            model,
            max_tokens: 2000,
            response_format: { type: "json_object" },
            // Fail closed if a provider charges for tokens or the request.
            provider: { require_parameters: true, max_price: ZERO_PRICE },
            messages: [
              { role: "system", content: INTAKE_SYSTEM_PROMPT },
              { role: "user", content: buildIntakeUserPrompt(text) },
            ],
          }),
        });

        if (response.status === 429) {
          return manualFallback("AI intake is busy or has reached its free quota. You can enter your workload manually.");
        }
        if (!response.ok) {
          console.warn("OpenRouter intake request rejected", { status: response.status, attempt: attempt + 1 });
          if (attempt === 0 && (response.status === 404 || response.status >= 500)) continue;
          return manualFallback("AI intake is temporarily unavailable. You can enter your workload manually.");
        }

        const completion = (await response.json()) as {
          choices?: { message?: { content?: unknown } }[];
        };
        const content = completion.choices?.[0]?.message?.content;
        if (typeof content !== "string") throw new Error("Missing JSON completion");
        const parsed = IntakeOutputSchema.parse(JSON.parse(content));
        for (const line of parsed.lines) {
          if (!MODELS.some((model) => model.id === line.model && model.provider === line.provider)) {
            throw new Error("Model and provider must match the catalog");
          }
        }

        const inferred = parsed.inferred.filter(({ field }) => {
          const match = /^lines\.(\d+)\.([A-Za-z]+)$/.exec(field);
          const line = match ? parsed.lines[Number(match[1])] : undefined;
          return Boolean(line && match?.[2] && Object.hasOwn(line, match[2]));
        });

        return {
          workload: { lines: parsed.lines.map((line, index) => ({ ...line, id: `line-${index + 1}` })) },
          inferred,
          summary: parsed.summary,
          usedLlm: true,
        };
      } catch (error) {
        console.warn("OpenRouter intake fallback", { attempt: attempt + 1, kind: error instanceof Error ? error.name : "UnknownError" });
      }
    }
    return manualFallback("AI intake timed out or returned invalid data. You can enter your workload manually.");
  }
}

const freeSpotCheckModels = ["liquid/lfm-3-1.7b:free", "recursive/flint-v1.1:free"] as const;

export async function runSpotCheck(prompt: string) {
  if (!config.openRouterApiKey) throw new Error("Live comparisons are not configured.");

  return Promise.all(freeSpotCheckModels.map(async (model) => {
    try {
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.openRouterApiKey}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          model, max_tokens: 512,
          provider: { require_parameters: true, max_price: ZERO_PRICE },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!response.ok) throw new Error("Provider unavailable");
      const data = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) throw new Error("No answer");
      return { model, answer: content };
    } catch {
      return { model, answer: null };
    }
  }));
}
