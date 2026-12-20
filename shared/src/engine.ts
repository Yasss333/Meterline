import {
  MODELS,
  getModel,
  requiredTier,
  tierForTask,
  type ModelSpec,
} from "./models.js";
import type {
  CostReport,
  LineResult,
  ModelOption,
  TaskType,
  Workload,
  WorkloadLine,
} from "./types.js";

/** Hypothetical Meterline discount, excluded from self-serve savings. */
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;
export const METERLINE_CALL_SAVINGS_THRESHOLD = 1000;

/**
 * Assumed share of traffic that is "easy" enough to route to an economy model,
 * per task type. Chosen conservatively: only high-volume, low-judgment tasks
 * get a nonzero split. See MODEL_TIERS.md for justification.
 */
export const EASY_ROUTE_SHARE: Record<TaskType, number> = {
  classification_extraction: 0.4,
  summarisation: 0.3,
  rag_qa: 0.2,
  chat: 0.1,
  code_generation: 0,
  agentic: 0,
};

const reportCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatReportUsd(amount: number): string {
  return reportCurrency.format(amount);
}

export function hasTokenUsage(line: WorkloadLine): boolean {
  return line.requestsPerMonth > 0 && (line.avgInputTokens > 0 || line.avgOutputTokens > 0);
}

export function routingExplanation(result: LineResult): string {
  const { line } = result;
  if (!hasTokenUsage(line)) return "No routing estimate for a workload with zero usage.";
  if (line.qualityRequirement === "frontier") return "Routing is excluded for frontier-quality workloads.";
  const share = EASY_ROUTE_SHARE[line.taskType];
  if (share === 0) return "Routing is not modeled for this task type.";
  if (line.qualityRequirement === "good_enough") {
    return "Routing is excluded here because the modeled lower-tier route would fall below your quality requirement.";
  }
  const assumption = `The estimate assumes ${Math.round(share * 100)}% of requests are routine enough for an economy model. That split is a task-level assumption.`;
  return result.leverSavings.routing > 0
    ? `${assumption} Validate the split and model quality on real requests before switching.`
    : `${assumption} Within the qualifying options, the modeled split adds no savings after the other changes.`;
}

interface PriceContext {
  useCache: boolean;
  useBatch: boolean;
}

/**
 * Select the entire-request price band from the provider's input threshold.
 * Do not price the first N input tokens at the cheaper tier: the official
 * long-context rule changes the price for the full request.
 */
export function priceForRequest(model: ModelSpec, inputTokens: number) {
  const long = model.longContext;
  if (long && inputTokens > long.overInputTokens) {
    return {
      inputPer1M: long.inputPer1M,
      outputPer1M: long.outputPer1M,
      cachedInputPer1M: long.cachedInputPer1M,
    };
  }
  return {
    inputPer1M: model.inputPer1M,
    outputPer1M: model.outputPer1M,
    cachedInputPer1M: model.cachedInputPer1M,
  };
}

/**
 * Deterministic standard-price estimate for one workload line.
 *
 * Cacheable prefix share does NOT establish a hit ratio or the number/TTL of
 * cache writes. Where those charges cannot be measured, useCache is disabled
 * (cacheSavingsEligible=false) rather than treating cache writes as free.
 * For eligible models, it is a best-case repeated-prefix-hit estimate.
 *
 * Groq batch discount does not stack with cached input prices: on the batched
 * portion, discount applies to uncached list-price tokens only.
 */
export function monthlyCost(
  model: ModelSpec,
  line: WorkloadLine,
  ctx: PriceContext = { useCache: false, useBatch: false },
): number {
  const price = priceForRequest(model, line.avgInputTokens);
  const validCache = ctx.useCache &&
    model.cacheSavingsEligible !== false &&
    price.cachedInputPer1M !== null;
  const cacheable = validCache ? line.cacheablePrefixShare : 0;
  const effectiveInputPer1M = price.inputPer1M * (1 - cacheable) +
    (price.cachedInputPer1M ?? price.inputPer1M) * cacheable;

  const standardPerRequest = (
    line.avgInputTokens * effectiveInputPer1M +
    line.avgOutputTokens * price.outputPer1M
  ) / 1_000_000;

  const batchShare = ctx.useBatch ? line.batchableShare : 0;
  if (batchShare <= 0 || model.batchMultiplier >= 1) {
    return line.requestsPerMonth * standardPerRequest;
  }

  const batchPerRequest = model.batchCacheStacking === false
    ? (line.avgInputTokens * price.inputPer1M +
       line.avgOutputTokens * price.outputPer1M) / 1_000_000 * model.batchMultiplier
    : standardPerRequest * model.batchMultiplier;

  // Non-stacking discounts must never make eligible batch work more expensive.
  return line.requestsPerMonth * (
    (1 - batchShare) * standardPerRequest + batchShare * Math.min(standardPerRequest, batchPerRequest)
  );
}

function plainCost(model: ModelSpec, line: WorkloadLine): number {
  return monthlyCost(model, line, { useCache: false, useBatch: false });
}

function effectiveCost(model: ModelSpec, line: WorkloadLine): number {
  return monthlyCost(model, line, { useCache: true, useBatch: true });
}

function qualifies(model: ModelSpec, line: WorkloadLine): boolean {
  return tierForTask(model, line.taskType) >= requiredTier(line.qualityRequirement);
}

function toOption(model: ModelSpec, line: WorkloadLine): ModelOption {
  return {
    provider: model.provider,
    model: model.id,
    label: model.label,
    tier: tierForTask(model, line.taskType),
    ...priceForRequest(model, line.avgInputTokens),
    batchMultiplier: model.batchMultiplier,
    effectiveMonthlyCost: effectiveCost(model, line),
    meetsRequirement: qualifies(model, line),
  };
}

function cheapestEffective(qualifying: ModelSpec[], line: WorkloadLine): ModelSpec {
  return [...qualifying].sort(
    (a, b) => effectiveCost(a, line) - effectiveCost(b, line),
  )[0]!;
}

/** Cheapest tier-1 model for this task type — the routing target for "easy" traffic. */
function economyModel(line: WorkloadLine): ModelSpec | undefined {
  return MODELS.filter((m) => !m.preview && tierForTask(m, line.taskType) >= requiredTier(line.qualityRequirement) && tierForTask(m, line.taskType) === 1).sort(
    (a, b) => effectiveCost(a, line) - effectiveCost(b, line),
  )[0];
}

/**
 * Cost of a line when `easyShare` of requests go to `easyModel` and the rest
 * stay on `baseModel`, both priced with cache+batch levers applied.
 */
function routedCost(
  baseModel: ModelSpec,
  easyModel: ModelSpec | undefined,
  line: WorkloadLine,
  easyShare: number,
): number {
  if (!easyModel || easyShare <= 0 || easyModel.id === baseModel.id) {
    return effectiveCost(baseModel, line);
  }
  const base = effectiveCost(baseModel, line);
  const easy = effectiveCost(easyModel, line);
  return base * (1 - easyShare) + easy * easyShare;
}

function recommendationReason(
  line: WorkloadLine,
  current: ModelSpec | undefined,
  chosen: ModelSpec,
): string {
  const reqLabel =
    line.qualityRequirement === "frontier"
      ? "frontier-tier"
      : line.qualityRequirement === "good_enough"
        ? "mid-tier or better"
        : "any tier";
  if (!current) {
    return `Cheapest ${reqLabel} option for ${line.taskType.replace(/_/g, " ")} at your volume.`;
  }
  if (chosen.id === current.id) {
    return "Keeping your current model is the lowest estimated cost among eligible options; any savings come from caching, batch, and routing.";
  }
  return `Meets your "${line.qualityRequirement.replace(/_/g, " ")}" bar (${reqLabel}) for ${line.taskType.replace(/_/g, " ")} while reducing estimated workload cost versus ${current.label}.`;
}

/**
 * Deterministic cost engine. Levers are applied strictly in sequence so each
 * lever's savings is the incremental delta over the previous stage — caching
 * savings are never counted on a model that was already replaced, etc.
 *
 * Order: downgrade -> caching -> batch -> routing. Committed capacity is a separate scenario.
 */
export function computeLineResult(line: WorkloadLine): LineResult {
  if (!hasTokenUsage(line)) {
    return {
      line,
      currentMonthlyCost: 0,
      recommended: null,
      optimizedMonthlyCost: 0,
      savingsMonthly: 0,
      savingsPct: 0,
      leverSavings: { downgrade: 0, caching: 0, batch: 0, routing: 0, committedCapacity: 0 },
      topOptions: [],
    };
  }
  const current = getModel(line.model);

  const qualifying = MODELS.filter((m) => !m.preview && qualifies(m, line));
  const stage0 = current ? plainCost(current, line) : 0;
  const affordable = current ? qualifying.filter((model) => plainCost(model, line) <= stage0) : qualifying;

  // The pipeline model is the qualifying model with the lowest cost once
  // caching + batch are applied — all lever stages below run on this same
  // model so lever savings compose without double-counting.
  const pipelinePick = affordable.length > 0 ? cheapestEffective(affordable, line) : current ?? MODELS[0]!;
  const retainingBelowTarget = current?.id === pipelinePick.id && !qualifies(pipelinePick, line);

  // Lever 1 — model downgrade: list price of the pipeline pick vs. today.
  const stage1 = plainCost(pipelinePick, line);
  const downgradeSavings = Math.max(0, stage0 - stage1);

  // Lever 2 — prompt caching on the pipeline pick.
  const stage2 = monthlyCost(pipelinePick, line, {
    useCache: true,
    useBatch: false,
  });
  const cachingSavings = Math.max(0, stage1 - stage2);

  // Lever 3 — batch API on the share of traffic that can wait 24h.
  const stage3 = monthlyCost(pipelinePick, line, {
    useCache: true,
    useBatch: true,
  });
  const batchSavings = Math.max(0, stage2 - stage3);

  // Lever 4 — routing: a task-dependent share of "easy" requests goes to the
  // cheapest tier-1 model. Never applied when the user requires frontier
  // quality, and it produces zero savings when the pick is already tier-1.
  const easyShare =
    line.qualityRequirement === "frontier" ? 0 : EASY_ROUTE_SHARE[line.taskType];
  const easy = economyModel(line);
  const stage4 = Math.min(stage3, routedCost(pipelinePick, easy, line, easyShare));
  const routingSavings = Math.max(0, stage3 - stage4);

  // Separate Meterline scenario using the original list-price workload.
  const committedSavings = stage0 * COMMITTED_CAPACITY_DISCOUNT;
  const optimized = stage4;

  // Top options: qualifying models by effective (cache+batch) cost.
  const ranked = [...qualifying]
    .sort((a, b) => effectiveCost(a, line) - effectiveCost(b, line))
    .slice(0, 3)
    .map((m) => toOption(m, line));
  if (ranked.length < 3) {
    const extras = MODELS.filter((m) => !m.preview && !qualifying.includes(m))
      .sort((a, b) => effectiveCost(a, line) - effectiveCost(b, line))
      .slice(0, 3 - ranked.length)
      .map((m) => toOption(m, line));
    ranked.push(...extras);
  }

  const savingsMonthly = Math.max(0, stage0 - optimized);
  const savingsPct = stage0 > 0 ? (savingsMonthly / stage0) * 100 : 0;

  const recommendedModel = pipelinePick;

  return {
    line,
    currentMonthlyCost: stage0,
    recommended: {
      provider: recommendedModel.provider,
      model: recommendedModel.id,
      label: recommendedModel.label,
      tier: tierForTask(recommendedModel, line.taskType),
      reason: (retainingBelowTarget
        ? "No cheaper model meets this quality target. These estimates keep the current model, which is below the requested tier."
        : recommendationReason(line, current, recommendedModel)) + " Quality tiers are provisional estimates, not validated equivalence. Evaluate on representative tasks before switching. See MODEL_TIERS.md and PRICING_SOURCES.md.",
    },
    optimizedMonthlyCost: optimized,
    savingsMonthly,
    savingsPct,
    leverSavings: {
      downgrade: downgradeSavings,
      caching: cachingSavings,
      batch: batchSavings,
      routing: routingSavings,
      committedCapacity: committedSavings,
    },
    topOptions: ranked,
  };
}

export function computeReport(workload: Workload): CostReport {
  const lines = workload.lines.map(computeLineResult);

  const totals = lines.reduce(
    (acc, l) => ({
      currentMonthly: acc.currentMonthly + l.currentMonthlyCost,
      optimizedMonthly: acc.optimizedMonthly + l.optimizedMonthlyCost,
      savingsMonthly: acc.savingsMonthly + l.savingsMonthly,
    }),
    { currentMonthly: 0, optimizedMonthly: 0, savingsMonthly: 0 },
  );

  const leverTotals = lines.reduce(
    (acc, l) => ({
      downgrade: acc.downgrade + l.leverSavings.downgrade,
      caching: acc.caching + l.leverSavings.caching,
      batch: acc.batch + l.leverSavings.batch,
      routing: acc.routing + l.leverSavings.routing,
    }),
    { downgrade: 0, caching: 0, batch: 0, routing: 0 },
  );

  const savingsPct =
    totals.currentMonthly > 0
      ? (totals.savingsMonthly / totals.currentMonthly) * 100
      : 0;

  return {
    savingsBasis: "self_serve",
    generatedAt: new Date().toISOString(),
    lines,
    totals: { ...totals, savingsAnnual: totals.savingsMonthly * 12, savingsPct },
    leverTotals: { ...leverTotals, committedCapacity: totals.currentMonthly * COMMITTED_CAPACITY_DISCOUNT },
    verdict: reportVerdict(workload.lines.some(hasTokenUsage), totals.savingsMonthly),
  };
}

function reportVerdict(hasVolume: boolean, savingsMonthly: number): CostReport["verdict"] {
  let verdict: CostReport["verdict"];
  if (!hasVolume) {
    verdict = {
      kind: "insufficient_data",
      headline: "No usage to optimize",
      detail:
        "The workload has no requests or token usage. Add nonzero volume and token counts to compare model costs.",
    };
  } else if (savingsMonthly > METERLINE_CALL_SAVINGS_THRESHOLD) {
    verdict = {
      kind: "high_savings",
      headline: `${formatReportUsd(savingsMonthly)}/mo in estimated savings`,
      detail:
        "At this scale, Meterline's committed-use capacity and routing gateway may capture additional savings, subject to contract terms and workload validation. Worth a conversation.",
    };
  } else if (savingsMonthly >= 50) {
    verdict = {
      kind: "moderate",
      headline: `${formatReportUsd(savingsMonthly)}/mo in estimated savings`,
      detail:
        "Estimated opportunity. Validate model quality before switching and confirm caching and batch eligibility.",
    };
  } else {
    verdict = {
      kind: "low_savings",
      headline: savingsMonthly > 0 ? `${formatReportUsd(savingsMonthly)}/mo in estimated savings` : "No savings found in this estimate",
      detail:
        "Savings are under $50/month. Use the percentage and the effort of switching to decide whether a change is worthwhile.",
    };
  }

  return verdict;
}

/** Convert historical snapshots without repricing them against today's catalog. */
export function separateLegacyReport(report: CostReport): CostReport {
  const commitment = report.totals.currentMonthly * COMMITTED_CAPACITY_DISCOUNT;
  if (report.savingsBasis === "self_serve") {
    const verdict = reportVerdict(report.lines.some(({ line }) => hasTokenUsage(line)), report.totals.savingsMonthly);
    if (report.verdict.headline === verdict.headline && report.verdict.detail === verdict.detail &&
      report.verdict.kind === verdict.kind && report.leverTotals.committedCapacity === commitment && report.lines.every(
      (line) => line.leverSavings.committedCapacity === line.currentMonthlyCost * COMMITTED_CAPACITY_DISCOUNT &&
        (hasTokenUsage(line.line) || (line.recommended === null && line.topOptions.length === 0)),
    )) return report;
    return {
      ...report,
      verdict,
      lines: report.lines.map((line) => ({
        ...line,
        ...(hasTokenUsage(line.line) ? {} : { recommended: null, topOptions: [] }),
        leverSavings: {
        ...line.leverSavings, committedCapacity: line.currentMonthlyCost * COMMITTED_CAPACITY_DISCOUNT,
      } })),
      leverTotals: { ...report.leverTotals, committedCapacity: commitment },
    };
  }
  const lines = report.lines.map(line => {
    const optimizedMonthlyCost = line.optimizedMonthlyCost + line.leverSavings.committedCapacity;
    const savingsMonthly = Math.max(0, line.currentMonthlyCost - optimizedMonthlyCost);
    return { ...line, optimizedMonthlyCost, savingsMonthly,
      savingsPct: line.currentMonthlyCost > 0 ? 100 * savingsMonthly / line.currentMonthlyCost : 0 };
  });
  const optimizedMonthly = lines.reduce((sum, line) => sum + line.optimizedMonthlyCost, 0);
  const currentMonthly = report.totals.currentMonthly;
  const savingsMonthly = Math.max(0, currentMonthly - optimizedMonthly);
  return separateLegacyReport({ ...report, savingsBasis: "self_serve", legacyAdjusted: true, lines,
    totals: { currentMonthly, optimizedMonthly, savingsMonthly, savingsAnnual: savingsMonthly * 12,
      savingsPct: currentMonthly > 0 ? 100 * savingsMonthly / currentMonthly : 0 },
    verdict: reportVerdict(lines.some(({ line }) => hasTokenUsage(line)), savingsMonthly) });
}
