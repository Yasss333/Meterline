import { useCallback, useEffect, useState } from "react";
import type { CostReport, Workload, WorkloadLine } from "@meterline/shared";

const KEY = "meterline:wizard:v1";

export interface WizardState {
  workload: Workload | null;
  results: CostReport | null;
  /** Fields the LLM inferred, shown as badges in the review step. */
  inferredNote: string | null;
}

const EMPTY: WizardState = { workload: null, results: null, inferredNote: null };

export function loadState(): WizardState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    return { ...EMPTY, ...(JSON.parse(raw) as WizardState) };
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
    model: "openai/gpt-4.1",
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
