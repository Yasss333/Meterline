import type { TaskType } from "./types.js";

export interface ModelSpec {
  id: string;
  provider: string;
  label: string;
  /** USD per 1M tokens, standard (non-batch) API */
  inputPer1M: number;
  outputPer1M: number;
  /** USD per 1M cached-input tokens read; null = provider has no prompt caching */
  cachedInputPer1M: number | null;
  /** Batch API price multiplier (1 = no batch discount) */
  batchMultiplier: number;
  /** Quality tier 1 (economy) .. 3 (frontier) per task type. Missing task types fall back to defaultTier. */
  tiers: Partial<Record<TaskType, 1 | 2 | 3>>;
  defaultTier: 1 | 2 | 3;
}

/**
 * Model catalog. Prices are USD per 1M tokens, checked against the official
 * pricing pages listed in PRICING_SOURCES.md (checked 2026-12-16).
 */
export const MODELS: ModelSpec[] = [
  // ---------- OpenAI ----------
  {
    id: "openai/gpt-4.1",
    provider: "OpenAI",
    label: "GPT-4.1",
    inputPer1M: 2.0,
    outputPer1M: 8.0,
    cachedInputPer1M: 0.5, // automatic prompt caching, ~75% off cached input
    batchMultiplier: 0.5,
    defaultTier: 3,
    tiers: { classification_extraction: 2, summarisation: 3 },
  },
  {
    id: "openai/gpt-4.1-mini",
    provider: "OpenAI",
    label: "GPT-4.1 mini",
    inputPer1M: 0.4,
    outputPer1M: 1.6,
    cachedInputPer1M: 0.1,
    batchMultiplier: 0.5,
    defaultTier: 2,
    tiers: { chat: 2, rag_qa: 2, summarisation: 2 },
  },
  {
    id: "openai/gpt-4.1-nano",
    provider: "OpenAI",
    label: "GPT-4.1 nano",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cachedInputPer1M: 0.025,
    batchMultiplier: 0.5,
    defaultTier: 1,
    tiers: { chat: 1, classification_extraction: 1, summarisation: 1, rag_qa: 1 },
  },
  // ---------- Anthropic ----------
  {
    id: "anthropic/claude-sonnet-4.5",
    provider: "Anthropic",
    label: "Claude Sonnet 4.5",
    inputPer1M: 3.0,
    outputPer1M: 15.0,
    cachedInputPer1M: 0.3, // cache read = 0.1x input; write surcharge ignored (see engine notes)
    batchMultiplier: 0.5,
    defaultTier: 3,
    tiers: { classification_extraction: 2, summarisation: 2 },
  },
  {
    id: "anthropic/claude-haiku-4.5",
    provider: "Anthropic",
    label: "Claude Haiku 4.5",
    inputPer1M: 1.0,
    outputPer1M: 5.0,
    cachedInputPer1M: 0.1,
    batchMultiplier: 0.5,
    defaultTier: 2,
    tiers: { chat: 2, classification_extraction: 1, summarisation: 2, rag_qa: 2 },
  },
  // ---------- Google ----------
  {
    id: "google/gemini-2.5-pro",
    provider: "Google",
    label: "Gemini 2.5 Pro",
    inputPer1M: 1.25,
    outputPer1M: 10.0,
    cachedInputPer1M: 0.31, // implicit caching ~75% off
    batchMultiplier: 0.5,
    defaultTier: 3,
    tiers: { classification_extraction: 2, summarisation: 2 },
  },
  {
    id: "google/gemini-2.5-flash",
    provider: "Google",
    label: "Gemini 2.5 Flash",
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cachedInputPer1M: 0.075,
    batchMultiplier: 0.5,
    defaultTier: 2,
    tiers: { chat: 2, classification_extraction: 1, summarisation: 2, rag_qa: 2 },
  },
  {
    id: "google/gemini-2.5-flash-lite",
    provider: "Google",
    label: "Gemini 2.5 Flash-Lite",
    inputPer1M: 0.1,
    outputPer1M: 0.4,
    cachedInputPer1M: 0.025,
    batchMultiplier: 0.5,
    defaultTier: 1,
    tiers: { chat: 1, classification_extraction: 1, summarisation: 1, rag_qa: 1 },
  },
  // ---------- Mistral ----------
  {
    id: "mistral/mistral-large-3",
    provider: "Mistral",
    label: "Mistral Large 3",
    inputPer1M: 2.0,
    outputPer1M: 6.0,
    cachedInputPer1M: null, // Mistral prompt caching not generally available/priced per-token
    batchMultiplier: 1, // no public batch API discount
    defaultTier: 3,
    tiers: { classification_extraction: 2, summarisation: 2 },
  },
  {
    id: "mistral/mistral-medium-3.1",
    provider: "Mistral",
    label: "Mistral Medium 3.1",
    inputPer1M: 0.4,
    outputPer1M: 2.0,
    cachedInputPer1M: null,
    batchMultiplier: 1,
    defaultTier: 2,
    tiers: { chat: 2, classification_extraction: 1, summarisation: 2, rag_qa: 2 },
  },
  {
    id: "mistral/mistral-small-4",
    provider: "Mistral",
    label: "Mistral Small 4",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: null,
    batchMultiplier: 1,
    defaultTier: 1,
    tiers: { chat: 1, classification_extraction: 1, summarisation: 1, rag_qa: 1 },
  },
  // ---------- DeepSeek ----------
  {
    id: "deepseek/deepseek-chat",
    provider: "DeepSeek",
    label: "DeepSeek Chat (V3)",
    inputPer1M: 0.27, // cache-miss price; cache-hit is $0.07
    outputPer1M: 1.1,
    cachedInputPer1M: 0.07,
    batchMultiplier: 1, // off-peak discount exists but is time-based, not a batch API
    defaultTier: 2,
    tiers: { chat: 2, classification_extraction: 1, summarisation: 2, rag_qa: 2 },
  },
  {
    id: "deepseek/deepseek-reasoner",
    provider: "DeepSeek",
    label: "DeepSeek Reasoner (R1)",
    inputPer1M: 0.55,
    outputPer1M: 2.19,
    cachedInputPer1M: 0.14,
    batchMultiplier: 1,
    defaultTier: 3,
    tiers: { agentic: 3, code_generation: 3, chat: 2 },
  },
  // ---------- Open-weight via hosted providers ----------
  {
    id: "groq/llama-3.3-70b-versatile",
    provider: "Groq",
    label: "Llama 3.3 70B (Groq)",
    inputPer1M: 0.59,
    outputPer1M: 0.79,
    cachedInputPer1M: null, // Groq has no prompt-caching pricing
    batchMultiplier: 1,
    defaultTier: 2,
    tiers: { chat: 2, classification_extraction: 1, summarisation: 1, rag_qa: 1 },
  },
  {
    id: "groq/llama-3.1-8b-instant",
    provider: "Groq",
    label: "Llama 3.1 8B (Groq)",
    inputPer1M: 0.05,
    outputPer1M: 0.08,
    cachedInputPer1M: null,
    batchMultiplier: 1,
    defaultTier: 1,
    tiers: { chat: 1, classification_extraction: 1, summarisation: 1, rag_qa: 1 },
  },
];

export function getModel(id: string): ModelSpec | undefined {
  return MODELS.find((m) => m.id === id);
}

export function tierForTask(model: ModelSpec, taskType: TaskType): number {
  return model.tiers[taskType] ?? model.defaultTier;
}

/** Minimum quality tier a requirement allows, per task type. */
export function requiredTier(
  requirement: "frontier" | "good_enough" | "cheapest",
): number {
  switch (requirement) {
    case "frontier":
      return 3;
    case "good_enough":
      return 2;
    case "cheapest":
      return 1;
  }
}
