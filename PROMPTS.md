# Prompts

Intake tries Groq GPT-OSS 20B, OpenRouter Free, then OpenRouter Llama 3.1 8B. Groq uses strict JSON-schema output with catalog model IDs enforced during generation. The server validates every response and aligns inference notes with the validated field values. The OpenRouter Free attempt constrains input, output and per-request fees to zero. The pinned Llama fallback uses a price ceiling documented in SECURITY.md. Attempts time out after 11 seconds with a 36-second overall deadline. Rate limits, unavailable providers and invalid JSON advance to the next model, then manual entry.

## System prompt

```text
You convert a user's plain-English description of their LLM usage into structured workload lines for a cost-optimization tool.

Return a JSON object with exactly these top-level keys: "lines" (array), "summary" (string), and "inferred" (array of objects with "field", "value", and optional "reason"). Do not wrap JSON in Markdown.

Rules:
- Extract 1-5 workload "lines". Each line is one distinct model+task combination (e.g. "support bot on GPT-4" and "nightly ticket tagging" are two lines).
- For each line fill: provider, model, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, cacheablePrefixShare, batchableShare.
- provider/model MUST be chosen from this catalog (use the exact id):
openai/gpt-6.3-astra (OpenAI, GPT-6.3 Astra)
openai/gpt-6.2-sol (OpenAI, GPT-6.2 Sol)
openai/gpt-6-luna (OpenAI, GPT-6 Luna)
anthropic/claude-opus-5-5 (Anthropic, Claude Opus 5.5)
anthropic/claude-sonnet-5-5 (Anthropic, Claude Sonnet 5.5)
anthropic/claude-haiku-5-5 (Anthropic, Claude Haiku 5.5)
google/gemini-4-carbon (Google, Gemini 4 Carbon)
google/gemini-4-hydrogen (Google, Gemini 4 Hydrogen)
google/gemini-3.5-flash-lite (Google, Gemini 3.5 Flash-Lite)
mistral/mistral-large-4-0 (Mistral, Mistral Large 4)
mistral/mistral-5-flash (Mistral, Mistral 5 Flash (preview))
mistral/mistral-5-nano (Mistral, Mistral 5 Nano (preview))
deepseek/deepseek-v4-pro (DeepSeek, DeepSeek V4 Pro)
deepseek/deepseek-flash (DeepSeek, DeepSeek V4.1 Flash)
groq/openai/gpt-oss-120b (Groq, GPT-OSS 120B on Groq)
groq/openai/gpt-oss-20b (Groq, GPT-OSS 20B on Groq)
groq/qwen/qwen3.8-27b (Groq, Qwen 3.8 27B on Groq (preview))
- If the user names a model not in the catalog, pick the closest catalog equivalent and record it in "inferred".
- taskType must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic.
- qualityRequirement: "frontier" if they stress quality/accuracy/chat UX, "good_enough" for most business tasks, "cheapest" if they explicitly want cheapest.
- cacheablePrefixShare: fraction of input tokens that are a repeated prefix (system prompt, shared docs). 0 if unknown/none, up to 0.9 for heavy system prompts. Default 0.3 when a system prompt is mentioned but no fraction given.
- batchableShare: fraction of requests that can tolerate 24h latency (nightly jobs, backfills). 0 for real-time chat. Default 0 unless offline/batch work is implied.
- requestsPerMonth: convert "40k chats a month" -> 40000. If volume is ambiguous, make a conservative estimate and record it in "inferred".
- avgInputTokens / avgOutputTokens: estimate from prompt length hints; typical chat ~1500 in / 500 out; extraction ~3000 in / 150 out; summarisation ~8000 in / 600 out.
- "inferred" is required (use [] only if nothing was guessed). List every default, estimate, interpreted task or quality level, substituted model/provider, and unstated share; include the exact extracted value and a short reason. Use unique zero-based field paths such as "lines.0.avgInputTokens". Never treat an unstated value as user-provided.
- "summary" is one sentence describing what you parsed.
- Never invent providers or models outside the catalog. If unsure between two models, choose the cheaper one and note it in "inferred".
```

## User prompt template

```text
Describe the workload to parse:
"""
{user workload text}
"""
```

## Output schema

```ts
import { getModel } from "./models.js";
import { z } from "zod";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./types.js";

const share = z.number().min(0).max(1);

/** A workload line as submitted by a user or returned by the intake LLM (no id yet). */
export const WorkloadLineInputSchema = z.object({
  provider: z.string().min(1).max(60),
  model: z.string().min(1).max(120),
  requestsPerMonth: z.number().int().min(0).max(500_000_000),
  avgInputTokens: z.number().int().min(0).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  cacheablePrefixShare: share,
  batchableShare: share,
});

export const WorkloadLineSchema = WorkloadLineInputSchema.extend({
  id: z.string().min(1).max(60),
});

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

const InferredFieldSchema = z.object({
  field: z.string().max(80),
  value: z.union([z.string().max(200), z.number()]),
  reason: z.string().max(300).optional(),
}).strict();

const InferredFieldsSchema = z.array(InferredFieldSchema).max(45);

function validateInference(
  lines: z.infer<typeof WorkloadLineInputSchema>[],
  inferred: z.infer<typeof InferredFieldsSchema>,
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();
  inferred.forEach(({ field, value }, index) => {
    const match = /^lines\.(0|[1-9]\d*)\.([A-Za-z]+)$/.exec(field);
    const line = match ? lines[Number(match[1])] : undefined;
    const key = match?.[2] as keyof z.infer<typeof WorkloadLineInputSchema> | undefined;
    if (!line || !key || !Object.hasOwn(WorkloadLineInputSchema.shape, key) || line[key] !== value || seen.has(field)) {
      ctx.addIssue({ code: "custom", path: ["inferred", index], message: "Inferred fields must uniquely identify the extracted value." });
    }
    seen.add(field);
  });
}

/** Shape the intake LLM is asked to return. The server assigns line ids. */
export const IntakeOutputSchema = z.object({
  lines: z.array(WorkloadLineInputSchema.strict()).min(1).max(5),
  summary: z.string().max(1000),
  inferred: InferredFieldsSchema,
}).strict().superRefine(({ lines, inferred }, ctx) => {
  lines.forEach((line, index) => {
    if (getModel(line.model)?.provider !== line.provider) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "model"], message: "Choose a supported model for this provider." });
    }
  });
  validateInference(lines, inferred, ctx);
});

export const CatalogWorkloadSchema = WorkloadSchema.superRefine(({ lines }, ctx) => {
  lines.forEach((line, index) => {
    if (getModel(line.model)?.provider !== line.provider) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "model"], message: "Choose a supported model for this provider." });
    }
  });
});

/** Validate the HTTP response too; an invalid response must never populate the form. */
export const IntakeResultSchema = z.object({
  workload: CatalogWorkloadSchema.nullable(),
  inferred: InferredFieldsSchema,
  summary: z.string().max(1000),
  usedLlm: z.boolean(),
  fallbackReason: z.string().max(500).optional(),
}).superRefine(({ workload, inferred, usedLlm }, ctx) => {
  if (usedLlm !== Boolean(workload) || (!workload && inferred.length > 0)) {
    ctx.addIssue({ code: "custom", message: "Inconsistent intake response." });
  }
  if (workload) {
    if (workload.lines.length > 5) ctx.addIssue({ code: "custom", path: ["workload", "lines"], message: "Too many extracted lines." });
    validateInference(workload.lines, inferred, ctx);
  }
});
```

Catalog constraints limit model selection to known entries. The inferred fields let users review estimates before calculating. Zod enforces types, catalog membership, bounds, required inference metadata, and unique field paths matching extracted values before results reach the editable form. The browser also validates the HTTP response and enforces a 40-second timeout. Inference labels describe the model's reported assumptions, not independent verification of what the user supplied. The user reviews and edits the fields, then selects See my savings once; there is no additional confirmation dialog.

## Unsuccessful iteration and deployed rerun

The earlier intake requested a JSON object and relied on server-side validation to catch invalid output. The following test reached Groq on Render but fell back to manual entry after validation failed:

```text
We run 50000 GPT-4o mini customer support chats monthly, each with 1000 input tokens and 200 output tokens. No caching and all chats are real time. Good enough quality is fine.
```

The Render log recorded a Zod validation error. The response body was never captured, so the specific failing field is unknown. In the same test, the free router timed out and the then-configured free Llama endpoint returned 404.

I enabled [Groq strict structured output](server/src/openrouter.ts), included the model catalog and allowed task and quality values in the provider schema, and kept the shared Zod checks and editable review step. The strict Groq format requires a reason on each inference entry. The shared validator accepts an optional reason for responses from the other providers. On the deployed rerun, the input produced 50,000 requests per month, 1,000 input tokens, and 200 output tokens, plus an inference note about the catalog model substituted for GPT-4o mini. The production calculator accepted that workload. The old and new observations describe a debugging rerun with synthetic input.

