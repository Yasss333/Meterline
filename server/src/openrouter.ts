import {
  IntakeOutputSchema,
  MODELS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type IntakeResult,
} from "@meterline/shared";
import { config } from "./config.js";
import { reserveLlm } from "./abuse.js";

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
- "inferred" is required (use [] only if nothing was guessed). List every default, estimate, interpreted task or quality level, substituted model/provider, and unstated share; include the exact extracted value and a short reason. Use unique zero-based field paths such as "lines.0.avgInputTokens". Never treat an unstated value as user-provided.
- "summary" is one sentence describing what you parsed.
- Never invent providers or models outside the catalog. If unsure between two models, choose the cheaper one and note it in "inferred".`;

export function buildIntakeUserPrompt(text: string): string {
  return `Describe the workload to parse:\n"""\n${text}\n"""`;
}

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const ZERO_PRICE = { prompt: 0, completion: 0, request: 0 };
const LLAMA_MODEL = "meta-llama/llama-3.1-8b-instruct";
const LLAMA_MAX_PRICE = { prompt: 0.10, completion: 0.20, request: 0 };

const stringField = { type: "string" };
const numberField = { type: "number" };
const integerField = { type: "integer" };

function requiredObject(properties: Record<string, object>) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

const GROQ_INTAKE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "workload_intake",
    strict: true,
    schema: requiredObject({
      lines: {
        type: "array",
        items: requiredObject({
          provider: stringField,
          model: { type: "string", enum: MODELS.map(({ id }) => id) },
          requestsPerMonth: integerField,
          avgInputTokens: integerField,
          avgOutputTokens: integerField,
          taskType: { type: "string", enum: TASK_TYPES },
          qualityRequirement: { type: "string", enum: QUALITY_REQUIREMENTS },
          cacheablePrefixShare: numberField,
          batchableShare: numberField,
        }),
      },
      summary: stringField,
      inferred: {
        type: "array",
        items: requiredObject({
          field: stringField,
          value: { anyOf: [stringField, numberField] },
          reason: stringField,
        }),
      },
    }),
  },
};

function manualFallback(reason: string): IntakeResult {
  return { workload: null, inferred: [], summary: "", usedLlm: false, fallbackReason: reason };
}

export class OpenRouterIntakeClient {
  constructor(
    private readonly openRouterKey = config.openRouterApiKey,
    private readonly groqKey = "",
  ) {}

  async parse(text: string): Promise<IntakeResult> {
    const candidates = [
      { url: GROQ_URL, key: this.groqKey, model: "openai/gpt-oss-20b" },
      { url: OPENROUTER_URL, key: this.openRouterKey, model: "openrouter/free" },
      { url: OPENROUTER_URL, key: this.openRouterKey, model: LLAMA_MODEL },
    ].filter(({ key }) => key);
    if (!candidates.length) {
      return manualFallback("AI intake is not configured. You can enter your workload manually.");
    }

    const deadline = AbortSignal.timeout(36_000);
    let quotaReached = false;
    for (const { url, key, model } of candidates) {
      if (deadline.aborted) break;
      try { if (!await reserveLlm()) return manualFallback("Daily AI limit reached. Enter your workload manually or import CSV."); } catch { return manualFallback("AI usage protection unavailable. Enter your workload manually."); }
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.any([deadline, AbortSignal.timeout(11_000)]),
          body: JSON.stringify({
            model,
            ...(url === GROQ_URL
              ? { max_completion_tokens: 2000, reasoning_effort: "low" }
              : { max_tokens: 2000, provider: { require_parameters: true, max_price: model === LLAMA_MODEL ? LLAMA_MAX_PRICE : ZERO_PRICE } }),
            response_format: url === GROQ_URL ? GROQ_INTAKE_FORMAT : { type: "json_object" },
            messages: [
              { role: "system", content: INTAKE_SYSTEM_PROMPT },
              { role: "user", content: buildIntakeUserPrompt(text) },
            ],
          }),
        });

        if (!response.ok) {
          quotaReached ||= response.status === 429;
          console.warn("AI intake request rejected", { model, status: response.status });
          continue;
        }

        const completion = (await response.json()) as {
          choices?: { message?: { content?: unknown } }[];
        };
        const content = completion.choices?.[0]?.message?.content;
        if (typeof content !== "string") throw new Error("Missing JSON completion");
        const raw = JSON.parse(content) as {
          lines?: { model?: string; provider?: string }[];
          inferred?: { field: string; value: unknown }[];
        } | null;
        if (raw && Array.isArray(raw.lines)) {
          for (const line of raw.lines) {
            if (!line || typeof line !== "object") continue;
            const entry = MODELS.find((candidate) => candidate.id === line.model);
            if (entry) line.provider = entry.provider;
          }
          if (Array.isArray(raw.inferred)) {
            const seen = new Set<string>();
            raw.inferred = raw.inferred.filter((note) => {
              if (typeof note?.field !== "string" || seen.has(note.field)) return false;
              const match = /^lines\.(0|[1-9]\d*)\.([A-Za-z]+)$/.exec(note.field);
              const line = match ? raw.lines?.[Number(match[1])] : undefined;
              if (!line || !match?.[2] || !Object.hasOwn(line, match[2])) return false;
              note.value = line[match[2] as keyof typeof line];
              seen.add(note.field);
              return true;
            });
          }
        }
        const output = IntakeOutputSchema.safeParse(raw);
        if (!output.success) {
          console.warn("AI intake schema rejected", { model, codes: [...new Set(output.error.issues.map(({ code }) => code))] });
          continue;
        }
        const parsed = output.data;
        const lines = parsed.lines.map((line, index) => ({ ...line, id: `line-${index + 1}` }));

        console.info("AI intake succeeded", { model });
        return {
          workload: { lines },
          inferred: parsed.inferred,
          summary: parsed.summary,
          usedLlm: true,
        };
      } catch (error) {
        console.warn("AI intake fallback", { model, kind: error instanceof Error ? error.name : "UnknownError" });
      }
    }
    return manualFallback(quotaReached
      ? "AI intake is busy or has reached its free quota. You can enter your workload manually."
      : "AI intake is temporarily unavailable, timed out, or returned invalid data. You can enter your workload manually.");
  }
}

export async function runSpotCheck(prompt: string, current: string, recommended: string) {
  if (!config.openRouterApiKey) throw new Error("Live comparisons are not configured.");

  const specs = [current, recommended].map(id => MODELS.find(m => m.id === id));
  if (specs.some(m => !m || m.preview) || current === recommended) throw new Error("Invalid model pair");
  return Promise.all(specs.map(async (spec) => {
    if (!spec) throw new Error("Unknown model");
    const model = spec.id;
    // Use the exact catalog ID, not a free-model substitute. Groq is a host, not an OpenRouter model namespace.
    const routerId = spec.provider === "Groq" ? spec.apiModelId : spec.id;
    if (spec.provider === "Groq") return { model, answer: null }; // Cannot guarantee the same hosting provider.

    try {
      if (!await reserveLlm()) return { model, answer: null, limitReached: true };
      const response = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.openRouterApiKey}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          model: routerId, max_tokens: 512,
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

