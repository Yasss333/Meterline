import type { TaskType } from "./types.js";

export interface LongContextPrice { overInputTokens: number; inputPer1M: number; outputPer1M: number; cachedInputPer1M: number | null; cacheWrite30mPer1M?: number; cacheWrite12hPer1M?: number; cacheWrite5mPer1M?: number; cacheWrite1hPer1M?: number; }
export interface ModelSpec {
  /** Meterline catalog ID; provider-prefixed and distinct from API request model ID. */
  id: string;
  apiModelId: string;
  provider: string;
  label: string;
  /** Verified standard USD per 1M tokens; DeepSeek uses conservative peak rates. */
  inputPer1M: number;
  outputPer1M: number;
  /** Verified cache-read price; null means UNCONFIRMED, not necessarily unavailable. */
  cachedInputPer1M: number | null;
  /** Provider-specific cache writes/storage; omitted means [UNCONFIRMED]. */
  cacheWrite30mPer1M?: number;
  cacheWrite12hPer1M?: number;
  cacheWrite5mPer1M?: number;
  cacheWrite1hPer1M?: number;
  cacheStoragePer1MTokensHour?: number;
  /** False disables speculative cache savings when write/storage charges cannot be modeled. */
  cacheSavingsEligible?: boolean;
  /** False means batch tokens use uncached list price before discount. */
  batchCacheStacking?: boolean;
  longContext?: LongContextPrice;
  offPeak?: { inputPer1M: number; outputPer1M: number; cachedInputPer1M: number };
  preview?: boolean;
  /** Batch price multiplier, 1 disables an unconfirmed/not-eligible batch discount. */
  batchMultiplier: number;
  tiers: Partial<Record<TaskType, 1 | 2 | 3>>;
  defaultTier: 1 | 2 | 3;
}

/** Official pricing verified 2026-12-18; provisional task tiers [UNCONFIRMED]. See docs. */
export const MODELS: ModelSpec[] = [
  {
    "id": "openai/gpt-6.3-astra",
    "apiModelId": "gpt-6.3-astra",
    "provider": "OpenAI",
    "label": "GPT-6.3 Astra",
    "inputPer1M": 8,
    "outputPer1M": 40,
    "cachedInputPer1M": 0.4,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 3,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "cacheWrite30mPer1M": 10,
    "cacheWrite12hPer1M": 20,
    "cacheSavingsEligible": false,
    "longContext": {
      "overInputTokens": 272000,
      "inputPer1M": 16,
      "outputPer1M": 60,
      "cachedInputPer1M": 0.8,
      "cacheWrite30mPer1M": 20,
      "cacheWrite12hPer1M": 40
    }
  },
  {
    "id": "openai/gpt-6.2-sol",
    "apiModelId": "gpt-6.2-sol",
    "provider": "OpenAI",
    "label": "GPT-6.2 Sol",
    "inputPer1M": 2,
    "outputPer1M": 10,
    "cachedInputPer1M": 0.1,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 2,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "cacheWrite30mPer1M": 2.5,
    "cacheWrite12hPer1M": 5,
    "cacheSavingsEligible": false,
    "longContext": {
      "overInputTokens": 272000,
      "inputPer1M": 4,
      "outputPer1M": 15,
      "cachedInputPer1M": 0.2,
      "cacheWrite30mPer1M": 5,
      "cacheWrite12hPer1M": 10
    }
  },
  {
    "id": "openai/gpt-6-luna",
    "apiModelId": "gpt-6-luna",
    "provider": "OpenAI",
    "label": "GPT-6 Luna",
    "inputPer1M": 0.1,
    "outputPer1M": 0.5,
    "cachedInputPer1M": 0.01,
    "batchMultiplier": 0.5,
    "defaultTier": 1,
    "tiers": {
      "chat": 1,
      "classification_extraction": 1,
      "summarisation": 1,
      "code_generation": 1,
      "rag_qa": 1,
      "agentic": 1
    },
    "cacheWrite30mPer1M": 0.125,
    "cacheWrite12hPer1M": 0.25,
    "cacheSavingsEligible": false,
    "longContext": {
      "overInputTokens": 272000,
      "inputPer1M": 0.2,
      "outputPer1M": 0.75,
      "cachedInputPer1M": 0.02,
      "cacheWrite30mPer1M": 0.25,
      "cacheWrite12hPer1M": 0.5
    }
  },
  {
    "id": "anthropic/claude-opus-5-5",
    "apiModelId": "claude-opus-5-5",
    "provider": "Anthropic",
    "label": "Claude Opus 5.5",
    "inputPer1M": 4,
    "outputPer1M": 20,
    "cachedInputPer1M": 0.2,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 3,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "cacheWrite5mPer1M": 5,
    "cacheWrite1hPer1M": 8,
    "cacheSavingsEligible": false
  },
  {
    "id": "anthropic/claude-sonnet-5-5",
    "apiModelId": "claude-sonnet-5-5",
    "provider": "Anthropic",
    "label": "Claude Sonnet 5.5",
    "inputPer1M": 2,
    "outputPer1M": 10,
    "cachedInputPer1M": 0.1,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 3,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "cacheWrite5mPer1M": 2.5,
    "cacheWrite1hPer1M": 4,
    "cacheSavingsEligible": false
  },
  {
    "id": "anthropic/claude-haiku-5-5",
    "apiModelId": "claude-haiku-5-5",
    "provider": "Anthropic",
    "label": "Claude Haiku 5.5",
    "inputPer1M": 0.1,
    "outputPer1M": 0.5,
    "cachedInputPer1M": 0.01,
    "batchMultiplier": 0.5,
    "defaultTier": 1,
    "tiers": {
      "chat": 2,
      "classification_extraction": 1,
      "summarisation": 2,
      "code_generation": 1,
      "rag_qa": 2,
      "agentic": 1
    },
    "cacheWrite5mPer1M": 0.125,
    "cacheWrite1hPer1M": 0.2,
    "cacheSavingsEligible": false,
    "longContext": {
      "overInputTokens": 100000,
      "inputPer1M": 0.5,
      "outputPer1M": 2.5,
      "cachedInputPer1M": 0.05,
      "cacheWrite5mPer1M": 0.625,
      "cacheWrite1hPer1M": 1
    }
  },
  {
    "id": "google/gemini-4-carbon",
    "apiModelId": "gemini-4-carbon",
    "provider": "Google",
    "label": "Gemini 4 Carbon",
    "inputPer1M": 4,
    "outputPer1M": 20,
    "cachedInputPer1M": 0.2,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 3,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "cacheSavingsEligible": false
  },
  {
    "id": "google/gemini-4-hydrogen",
    "apiModelId": "gemini-4-hydrogen",
    "provider": "Google",
    "label": "Gemini 4 Hydrogen",
    "inputPer1M": 1.5,
    "outputPer1M": 7.5,
    "cachedInputPer1M": 0.075,
    "batchMultiplier": 0.5,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 2,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 2
    },
    "cacheSavingsEligible": false
  },
  {
    "id": "google/gemini-3.5-flash-lite",
    "apiModelId": "gemini-3.5-flash-lite",
    "provider": "Google",
    "label": "Gemini 3.5 Flash-Lite",
    "inputPer1M": 0.3,
    "outputPer1M": 2.5,
    "cachedInputPer1M": 0.03,
    "batchMultiplier": 0.5,
    "defaultTier": 1,
    "tiers": {
      "chat": 1,
      "classification_extraction": 1,
      "summarisation": 1,
      "code_generation": 1,
      "rag_qa": 1,
      "agentic": 1
    },
    "cacheSavingsEligible": false,
    "cacheStoragePer1MTokensHour": 1
  },
  {
    "id": "mistral/mistral-large-4-0",
    "apiModelId": "mistral-large-4-0",
    "provider": "Mistral",
    "label": "Mistral Large 4",
    "inputPer1M": 0.7,
    "outputPer1M": 2.1,
    "cachedInputPer1M": 0.07,
    "batchMultiplier": 0.5,
    "defaultTier": 2,
    "tiers": {
      "chat": 2,
      "classification_extraction": 2,
      "summarisation": 2,
      "code_generation": 2,
      "rag_qa": 2,
      "agentic": 2
    },
    "cacheSavingsEligible": false
  },
  {
    "id": "mistral/mistral-5-flash",
    "apiModelId": "mistral-5-flash",
    "provider": "Mistral",
    "label": "Mistral 5 Flash (preview)",
    "inputPer1M": 0.21,
    "outputPer1M": 0.6,
    "cachedInputPer1M": 0.025,
    "batchMultiplier": 0.5,
    "defaultTier": 2,
    "tiers": {
      "chat": 2,
      "classification_extraction": 2,
      "summarisation": 2,
      "code_generation": 2,
      "rag_qa": 2,
      "agentic": 2
    },
    "preview": true,
    "cacheSavingsEligible": false
  },
  {
    "id": "mistral/mistral-5-nano",
    "apiModelId": "mistral-5-nano",
    "provider": "Mistral",
    "label": "Mistral 5 Nano (preview)",
    "inputPer1M": 0.105,
    "outputPer1M": 0.3,
    "cachedInputPer1M": 0.0125,
    "batchMultiplier": 0.5,
    "defaultTier": 1,
    "tiers": {
      "chat": 1,
      "classification_extraction": 1,
      "summarisation": 1,
      "code_generation": 1,
      "rag_qa": 1,
      "agentic": 1
    },
    "preview": true,
    "cacheSavingsEligible": false
  },
  {
    "id": "deepseek/deepseek-v4-pro",
    "apiModelId": "deepseek-v4-pro",
    "provider": "DeepSeek",
    "label": "DeepSeek V4 Pro",
    "inputPer1M": 1.32,
    "outputPer1M": 3.96,
    "cachedInputPer1M": 0.044,
    "batchMultiplier": 1,
    "defaultTier": 3,
    "tiers": {
      "chat": 3,
      "classification_extraction": 2,
      "summarisation": 3,
      "code_generation": 3,
      "rag_qa": 3,
      "agentic": 3
    },
    "offPeak": {
      "inputPer1M": 0.66,
      "outputPer1M": 1.98,
      "cachedInputPer1M": 0.022
    },
    "cacheSavingsEligible": true
  },
  {
    "id": "deepseek/deepseek-flash",
    "apiModelId": "deepseek-flash",
    "provider": "DeepSeek",
    "label": "DeepSeek V4.1 Flash",
    "inputPer1M": 0.3,
    "outputPer1M": 1.2,
    "cachedInputPer1M": 0.006,
    "batchMultiplier": 1,
    "defaultTier": 2,
    "tiers": {
      "chat": 2,
      "classification_extraction": 2,
      "summarisation": 2,
      "code_generation": 2,
      "rag_qa": 2,
      "agentic": 2
    },
    "offPeak": {
      "inputPer1M": 0.15,
      "outputPer1M": 0.6,
      "cachedInputPer1M": 0.003
    },
    "cacheSavingsEligible": true
  },
  {
    "id": "groq/openai/gpt-oss-120b",
    "apiModelId": "openai/gpt-oss-120b",
    "provider": "Groq",
    "label": "GPT-OSS 120B on Groq",
    "inputPer1M": 0.33,
    "outputPer1M": 0.71,
    "cachedInputPer1M": 0.17,
    "batchMultiplier": 0.5,
    "defaultTier": 2,
    "tiers": {
      "chat": 2,
      "classification_extraction": 2,
      "summarisation": 2,
      "code_generation": 2,
      "rag_qa": 2,
      "agentic": 2
    },
    "batchCacheStacking": false,
    "cacheSavingsEligible": false
  },
  {
    "id": "groq/openai/gpt-oss-20b",
    "apiModelId": "openai/gpt-oss-20b",
    "provider": "Groq",
    "label": "GPT-OSS 20B on Groq",
    "inputPer1M": 0.17,
    "outputPer1M": 0.36,
    "cachedInputPer1M": 0.09,
    "batchMultiplier": 0.5,
    "defaultTier": 1,
    "tiers": {
      "chat": 1,
      "classification_extraction": 1,
      "summarisation": 1,
      "code_generation": 1,
      "rag_qa": 1,
      "agentic": 1
    },
    "batchCacheStacking": false,
    "cacheSavingsEligible": false
  },
  {
    "id": "groq/qwen/qwen3.8-27b",
    "apiModelId": "qwen/qwen3.8-27b",
    "provider": "Groq",
    "label": "Qwen 3.8 27B on Groq (preview)",
    "inputPer1M": 0.8,
    "outputPer1M": 4,
    "cachedInputPer1M": null,
    "batchMultiplier": 1,
    "defaultTier": 2,
    "tiers": {
      "chat": 2,
      "classification_extraction": 2,
      "summarisation": 2,
      "code_generation": 3,
      "rag_qa": 2,
      "agentic": 2
    },
    "preview": true,
    "cacheSavingsEligible": false
  }
];

export function getModel(id: string): ModelSpec | undefined { return MODELS.find((m) => m.id === id); }
export function tierForTask(model: ModelSpec, taskType: TaskType): number { return model.tiers[taskType] ?? model.defaultTier; }
export function requiredTier(requirement: "frontier" | "good_enough" | "cheapest"): number {
  switch (requirement) { case "frontier": return 3; case "good_enough": return 2; case "cheapest": return 1; }
}
