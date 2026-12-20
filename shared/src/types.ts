export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENTS = [
  "frontier",
  "good_enough",
  "cheapest",
] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export interface WorkloadLine {
  id: string;
  provider: string;
  model: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0..1 share of input tokens that are a repeated prefix eligible for prompt caching */
  cacheablePrefixShare: number;
  /** 0..1 share of requests that can tolerate up to 24h latency (batch API) */
  batchableShare: number;
}

export interface Workload {
  lines: WorkloadLine[];
}

export interface InferredField {
  field: string;
  value: string | number;
  reason?: string;
}

export interface IntakeResult {
  /** Parsed + schema-validated workload lines. Null when intake is unavailable. */
  workload: Workload | null;
  /** Per-field notes about values the model inferred vs. the user stated. */
  inferred: InferredField[];
  /** Plain-text summary the user can sanity-check. */
  summary: string;
  /** True when the LLM path produced this result; false => manual fallback. */
  usedLlm: boolean;
  /** Human-readable reason intake was skipped/failed, if any. */
  fallbackReason?: string;
}

export interface ModelOption {
  provider: string;
  model: string;
  label: string;
  /** Quality tier 1 (economy) .. 3 (frontier) for this line's task type */
  tier: number;
  /** USD per 1M tokens */
  inputPer1M: number;
  outputPer1M: number;
  /** USD per 1M cached input tokens read; null when provider has no prompt caching */
  cachedInputPer1M: number | null;
  /** Multiplier applied to token prices for batch-API requests (0.5 = 50% off) */
  batchMultiplier: number;
  effectiveMonthlyCost: number;
  meetsRequirement: boolean;
}

export interface LineResult {
  line: WorkloadLine;
  currentMonthlyCost: number;
  recommended: {
    provider: string;
    model: string;
    label: string;
    tier: number;
    reason: string;
  } | null;
  optimizedMonthlyCost: number;
  savingsMonthly: number;
  savingsPct: number;
  /** Incremental savings contributed by each lever, in application order. Never double-counted. */
  leverSavings: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    /** Hypothetical additional savings, excluded from headline and four self-serve levers. */
    committedCapacity: number;
  };
  topOptions: ModelOption[];
}

export interface CostReport {
  /** Missing on historical reports whose headline included committed capacity. */
  savingsBasis?: "self_serve";
  legacyAdjusted?: boolean;
  generatedAt: string;
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    optimizedMonthly: number;
    savingsMonthly: number;
    savingsAnnual: number;
    savingsPct: number;
  };
  leverTotals: LineResult["leverSavings"];
  verdict: {
    kind: "high_savings" | "moderate" | "low_savings" | "insufficient_data";
    headline: string;
    detail: string;
  };
}

export interface ReportRecord {
  id: string;
  email: string | null;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  workload: Workload;
  results: CostReport;
  createdAt: string;
}

export const SPEND_BANDS = [
  "under_100",
  "100_1k",
  "1k_10k",
  "10k_50k",
  "50k_plus",
  "not_sure",
] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_100: "Under $100/mo",
  "100_1k": "$100 – $1k/mo",
  "1k_10k": "$1k – $10k/mo",
  "10k_50k": "$10k – $50k/mo",
  "50k_plus": "$50k+/mo",
  not_sure: "Not sure",
};

