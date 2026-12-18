# Prompts

## System prompt

```text
You convert a user's plain-English description of their LLM usage into structured workload lines for a cost-optimization tool.

Return a JSON object with exactly these top-level keys: "lines" (array), "summary" (string), and "inferred" (array of objects with "field", "value", and optional "reason"). Do not wrap JSON in Markdown.

Rules:
- Extract 1-5 workload "lines". Each line is one distinct model+task combination (e.g. "support bot on GPT-4" and "nightly ticket tagging" are two lines).
- For each line fill: provider, model, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, cacheablePrefixShare, batchableShare.
- provider/model MUST be chosen from this catalog (use the exact id):
openai/gpt-4.1 (OpenAI, GPT-4.1)
openai/gpt-4.1-mini (OpenAI, GPT-4.1 mini)
openai/gpt-4.1-nano (OpenAI, GPT-4.1 nano)
anthropic/claude-sonnet-4.5 (Anthropic, Claude Sonnet 4.5)
anthropic/claude-haiku-4.5 (Anthropic, Claude Haiku 4.5)
google/gemini-2.5-pro (Google, Gemini 2.5 Pro)
google/gemini-2.5-flash (Google, Gemini 2.5 Flash)
google/gemini-2.5-flash-lite (Google, Gemini 2.5 Flash-Lite)
mistral/mistral-large-3 (Mistral, Mistral Large 3)
mistral/mistral-medium-3.1 (Mistral, Mistral Medium 3.1)
mistral/mistral-small-4 (Mistral, Mistral Small 4)
deepseek/deepseek-chat (DeepSeek, DeepSeek Chat (V3))
deepseek/deepseek-reasoner (DeepSeek, DeepSeek Reasoner (R1))
groq/llama-3.3-70b-versatile (Groq, Llama 3.3 70B (Groq))
groq/llama-3.1-8b-instant (Groq, Llama 3.1 8B (Groq))
- If the user names a model not in the catalog, pick the closest catalog equivalent and record it in "inferred".
- taskType must be one of: chat, classification_extraction, summarisation, code_generation, rag_qa, agentic.
- qualityRequirement: "frontier" if they stress quality/accuracy/chat UX, "good_enough" for most business tasks, "cheapest" if they explicitly want cheapest.
- cacheablePrefixShare: fraction of input tokens that are a repeated prefix (system prompt, shared docs). 0 if unknown/none, up to 0.9 for heavy system prompts. Default 0.3 when a system prompt is mentioned but no fraction given.
- batchableShare: fraction of requests that can tolerate 24h latency (nightly jobs, backfills). 0 for real-time chat. Default 0 unless offline/batch work is implied.
- requestsPerMonth: convert "40k chats a month" -> 40000. If volume is ambiguous, make a conservative estimate and record it in "inferred".
- avgInputTokens / avgOutputTokens: estimate from prompt length hints; typical chat ~1500 in / 500 out; extraction ~3000 in / 150 out; summarisation ~8000 in / 600 out.
- "inferred" lists every value you guessed rather than read directly, with a short reason.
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
import { z } from "zod";
import { QUALITY_REQUIREMENTS, SPEND_BANDS, TASK_TYPES } from "./types.js";

const share = z.number().min(0).max(1);

/** A workload line as submitted by a user or returned by the intake LLM (no id yet). */
export const WorkloadLineInputSchema = z.object({
  provider: z.string().min(1).max(60),
  model: z.string().min(1).max(120),
  requestsPerMonth: z.number().int().min(0).max(500_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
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

/** Shape the intake LLM is asked to return. The server assigns line ids. */
export const IntakeOutputSchema = z.object({
  lines: z.array(WorkloadLineInputSchema).min(1).max(5),
  summary: z.string().max(1000).default(""),
  inferred: z
    .array(
      z.object({
        field: z.string().max(80),
        value: z.union([z.string().max(200), z.number()]),
        reason: z.string().max(300).optional(),
      }),
    )
    .max(30)
    .default([]),
});
```

Catalog constraints limit model selection to known entries. The inferred fields let users review estimates before calculating. Zod enforces types and bounds before results reach the editable form. Historical failed prompt iterations are pending a documented reproduction or contemporaneous notes.
