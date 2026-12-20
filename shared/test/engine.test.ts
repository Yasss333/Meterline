import { describe, expect, it } from "vitest";
import {
  computeLineResult,
  computeReport,
  separateLegacyReport,
  routingExplanation,
  TASK_TYPES,
  QUALITY_REQUIREMENTS,
  monthlyCost,
  COMMITTED_CAPACITY_DISCOUNT,
  MODELS,
  getModel,
} from "../src/index.js";
import type { WorkloadLine } from "../src/index.js";

const baseLine: WorkloadLine = {
  id: "l1",
  provider: "OpenAI",
  model: "openai/gpt-6.2-sol",
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cacheablePrefixShare: 0.5,
  batchableShare: 0.5,
};

describe("monthlyCost", () => {
  it("computes plain list-price cost correctly", () => {
    const m = getModel("openai/gpt-6.2-sol")!;
    // 100k * (2000*2 + 500*10)/1e6 = $900
    expect(monthlyCost(m, baseLine)).toBeCloseTo(900, 5);
  });

  it("does not claim caching savings without write counts and TTL", () => {
    const m = getModel("openai/gpt-6.2-sol")!;
    expect(monthlyCost(m, baseLine, { useCache: true, useBatch: false }))
      .toBeCloseTo(monthlyCost(m, baseLine), 6);
  });

  it("uses verified cache-hit rate for models without separate write charges", () => {
    const m = getModel("deepseek/deepseek-flash")!;
    const line = { ...baseLine, cacheablePrefixShare: 0.5 };
    const uncached = monthlyCost(m, line);
    const cached = monthlyCost(m, line, { useCache: true, useBatch: false });
    // (2000 * (.3*.5 + .006*.5) + 500*1.2) / 1M * 100k
    expect(uncached).toBeCloseTo(120, 6);
    expect(cached).toBeCloseTo(90.6, 6);
  });

  it("applies batch multiplier to the batchable share", () => {
    const m = getModel("openai/gpt-6.2-sol")!; // batch 0.5
    const batched = monthlyCost(m, baseLine, { useCache: false, useBatch: true });
    // 50% batchable requests * 50% discount => 900 * .75 = $675
    expect(batched).toBeCloseTo(675, 5);
  });

  it("ignores caching when cache pricing is unconfirmed", () => {
    const m = getModel("groq/qwen/qwen3.8-27b")!;
    const line = { ...baseLine, cacheablePrefixShare: 0.9 };
    expect(monthlyCost(m, line, { useCache: true, useBatch: false })).toBeCloseTo(
      monthlyCost(m, line, { useCache: false, useBatch: false }),
      8,
    );
  });
});

describe("new pricing constraints", () => {
  it("switches the entire OpenAI request to long-context rates", () => {
    const m = getModel("openai/gpt-6.2-sol")!;
    const line = { ...baseLine, requestsPerMonth: 1, avgInputTokens: 272001 };
    expect(monthlyCost(m, line)).toBeCloseTo(
      (272001 * 4 + 500 * 15) / 1_000_000, 9,
    );
  });

  it("switches Haiku rate for input requests over 100k", () => {
    const m = getModel("anthropic/claude-haiku-5-5")!;
    const line = { ...baseLine, requestsPerMonth: 1, avgInputTokens: 100001 };
    expect(monthlyCost(m, line)).toBeCloseTo(
      (100001 * .5 + 500 * 2.5) / 1_000_000, 9,
    );
  });

  it("does not apply a time-of-day DeepSeek discount as batch", () => {
    const m = getModel("deepseek/deepseek-v4-pro")!;
    expect(m.batchMultiplier).toBe(1);
    expect(monthlyCost(m, baseLine, { useCache: false, useBatch: true }))
      .toBeCloseTo(monthlyCost(m, baseLine), 8);
  });

  it("does not stack Groq batch discount on cached prices", () => {
    const m = getModel("groq/openai/gpt-oss-120b")!;
    const line = { ...baseLine, requestsPerMonth: 1, batchableShare: 1 };
    const batch = monthlyCost(m, line, { useCache: true, useBatch: true });
    const noCache = monthlyCost(m, line, { useCache: false, useBatch: true });
    expect(batch).toBeCloseTo(noCache, 9);
  });

  it("lists exactly two DeepSeek provider model IDs", () => {
    expect(MODELS.filter((m) => m.provider === "DeepSeek")).toHaveLength(2);
  });

  it("catalog IDs and vendor API IDs are unique and nonempty", () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
    expect(MODELS.every((m) => Boolean(m.apiModelId))).toBe(true);
  });
});

describe("computeLineResult", () => {
  it("recommends a cheaper qualifying model and reports positive savings", () => {
    const r = computeLineResult(baseLine);
    expect(r.savingsMonthly).toBeGreaterThan(0);
    expect(r.optimizedMonthlyCost).toBeLessThan(r.currentMonthlyCost);
    expect(r.recommended?.tier).toBeGreaterThanOrEqual(2); // good_enough bar
  });

  it("reconciles all self-serve levers and the separate commitment exactly", () => {
    for (const model of MODELS) for (const taskType of TASK_TYPES) for (const qualityRequirement of QUALITY_REQUIREMENTS) {
      for (const share of [0, 0.5, 1]) {
        const r = computeLineResult({ ...baseLine, model: model.id, provider: model.provider, taskType, qualityRequirement, cacheablePrefixShare: share, batchableShare: share });
        const { committedCapacity, ...selfServe } = r.leverSavings;
        expect(Object.values(selfServe).reduce((sum, value) => sum + value, 0)).toBeCloseTo(r.savingsMonthly, 6);
        expect(r.optimizedMonthlyCost + r.savingsMonthly).toBeCloseTo(r.currentMonthlyCost, 6);
        expect(committedCapacity).toBeCloseTo(r.currentMonthlyCost * COMMITTED_CAPACITY_DISCOUNT, 6);
        expect(r.currentMonthlyCost - committedCapacity).toBeCloseTo(r.currentMonthlyCost * 0.8, 6);
        expect(r.leverSavings.routing).toBeCloseTo(0, 6); // cheapest qualifying model already selected; never relax the quality bar
      }
    }
  });

  it("zero-token workload has zero cost and no artificial savings", () => {
    const r = computeLineResult({ ...baseLine, avgInputTokens: 0, avgOutputTokens: 0 });
    expect(r.currentMonthlyCost).toBe(0);
    expect(r.savingsMonthly).toBe(0);
    expect(r.leverSavings.committedCapacity).toBe(0);
    expect(r.recommended).toBeNull();
    expect(r.topOptions).toEqual([]);
    const zeroRequests = computeReport({ lines: [{ ...baseLine, requestsPerMonth: 0 }] });
    expect(zeroRequests.lines[0]?.recommended).toBeNull();
    expect(zeroRequests.verdict.headline).toBe("No usage to optimize");
  });

  it("explains the routing split and why some workloads have no routing estimate", () => {
    expect(routingExplanation(computeLineResult({ ...baseLine, taskType: "chat", qualityRequirement: "cheapest" }))).toContain("10% of requests");
    expect(routingExplanation(computeLineResult({ ...baseLine, qualityRequirement: "frontier" }))).toContain("frontier-quality");
    expect(routingExplanation(computeLineResult({ ...baseLine, taskType: "agentic", qualityRequirement: "cheapest" }))).toContain("not modeled");
  });

  it("respects the frontier quality bar — never recommends below tier 3", () => {
    const r = computeLineResult({ ...baseLine, qualityRequirement: "frontier" });
    expect(r.recommended?.tier).toBe(3);
    expect(r.leverSavings.routing).toBe(0); // no easy-traffic routing at frontier bar
  });

  it("returns top 3 options all from the qualifying pool first", () => {
    const r = computeLineResult({ ...baseLine, qualityRequirement: "cheapest" });
    expect(r.topOptions.length).toBe(3);
    expect(r.topOptions[0]!.meetsRequirement).toBe(true);
  });

  it("committed capacity is exactly 20% of current list-price spend", () => {
    const r = computeLineResult(baseLine);
    const listPrice = r.currentMonthlyCost;
    expect(r.leverSavings.committedCapacity).toBeCloseTo(
      listPrice * COMMITTED_CAPACITY_DISCOUNT,
      4,
    );
  });
});

describe("computeReport", () => {
  it("aggregates multiple lines without cross-line interference", () => {
    const report = computeReport({
      lines: [
        baseLine,
        { ...baseLine, id: "l2", model: "anthropic/claude-sonnet-5-5", provider: "Anthropic" },
      ],
    });
    expect(report.lines).toHaveLength(2);
    expect(report.totals.currentMonthly).toBeCloseTo(
      report.lines[0]!.currentMonthlyCost + report.lines[1]!.currentMonthlyCost,
      6,
    );
    expect(report.totals.savingsAnnual).toBeCloseTo(
      report.totals.savingsMonthly * 12,
      6,
    );
  });

  it("flags already-efficient workloads honestly", () => {
    const cheap = getModel("groq/qwen/qwen3.8-27b")!;
    const report = computeReport({
      lines: [
        {
          ...baseLine,
          requestsPerMonth: 100,
          model: cheap.id,
          provider: cheap.provider,
          qualityRequirement: "cheapest",
          cacheablePrefixShare: 0,
          batchableShare: 0,
        },
      ],
    });
    expect(report.totals.savingsMonthly).toBeLessThan(50);
    expect(report.verdict.kind).toBe("low_savings");
    expect(report.verdict.detail).toContain("percentage");
  });
});



describe("historic report compatibility", () => {
  it("separates old committed savings without repricing and is idempotent", () => {
    const current = computeReport({ lines: [baseLine] });
    const oldDiscount = current.totals.optimizedMonthly * COMMITTED_CAPACITY_DISCOUNT;
    const old = { ...current, savingsBasis: undefined, lines: current.lines.map(line => ({
      ...line,
      leverSavings: { ...line.leverSavings, committedCapacity: oldDiscount },
      optimizedMonthlyCost: line.optimizedMonthlyCost - oldDiscount,
      savingsMonthly: line.savingsMonthly + oldDiscount,
    })),
      totals: { ...current.totals, optimizedMonthly: current.totals.optimizedMonthly - oldDiscount,
        savingsMonthly: current.totals.savingsMonthly + oldDiscount } };
    const result = separateLegacyReport(old);
    expect(result.totals.savingsMonthly).toBeCloseTo(current.totals.savingsMonthly, 6);
    expect(result.leverTotals.committedCapacity).toBeCloseTo(current.totals.currentMonthly * COMMITTED_CAPACITY_DISCOUNT, 6);
    expect(result.generatedAt).toBe(current.generatedAt);
    expect(result.legacyAdjusted).toBe(true);
    expect(separateLegacyReport(result)).toBe(result);
  });
});
