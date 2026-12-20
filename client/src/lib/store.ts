import { useCallback, useEffect, useState } from "react";
import { separateLegacyReport, MODELS, type CostReport, type InferredField, type Workload, type WorkloadLine } from "@meterline/shared";

const KEY = "meterline:wizard:v1";

export interface WizardState {
  workload: Workload | null;
  results: CostReport | null;
  inferred: InferredField[];
  example?: boolean;
  actualMonthlySpend?: number;
}

const EMPTY: WizardState = { workload: null, results: null, inferred: [], example: false };

export function loadState(): WizardState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const state = { ...EMPTY, ...(JSON.parse(raw) as WizardState) };
    if (state.workload) {
      const previousIds = state.workload.lines.map((line) => line.model).join("|");
      state.workload.lines = state.workload.lines.map((line) => {
        const matched = MODELS.find((m) => m.id === line.model);
        if (matched) return line;
        // Previously saved model IDs have retired; don't silently price old IDs as $0.
        const replacement = MODELS.find((m) => m.provider === line.provider) ?? MODELS[0]!;
        return { ...line, provider: replacement.provider, model: replacement.id };
      });
      // Clear only results from workloads actually remapped from a retired model.
      if (state.workload.lines.map((line) => line.model).join("|") !== previousIds) {
        state.results = null;
        state.actualMonthlySpend = undefined;
        state.inferred = [];
      }
    }
    if (state.results) state.results = separateLegacyReport(state.results);
    return state;
  } catch {
    return EMPTY;
  }
}

export function saveState(state: WizardState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable — non-fatal
  }
}

export function clearState(): void {
  localStorage.removeItem(KEY);
}

export function newLine(): WorkloadLine {
  return {
    id: `line-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    provider: "OpenAI",
    model: "openai/gpt-6.2-sol",
    requestsPerMonth: 10000,
    avgInputTokens: 1500,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    cacheablePrefixShare: 0.2,
    batchableShare: 0,
  };
}

/** Persisted wizard state hook. */
export function useWizardState() {
  const [state, setState] = useState<WizardState>(loadState);
  useEffect(() => saveState(state), [state]);
  const update = useCallback(
    (patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })),
    [],
  );
  return { state, update, reset: () => setState(EMPTY) };
}

