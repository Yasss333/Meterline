import { describe, expect, it } from "vitest";
import {
  computeLineResult,
  computeReport,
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
    expect(r.recommended.tier).toBeGreaterThanOrEqual(2); // good_enough bar
  });

  it("never double-counts levers: lever savings sum <= total savings", () => {
    const r = computeLineResult(baseLine);
    const leverSum =
      r.leverSavings.downgrade +
      r.leverSavings.caching +
      r.leverSavings.batch +
      r.leverSavings.routing +
      r.leverSavings.committedCapacity;
    // Each lever is an incremental delta, so the sum equals stage0 - stage4*(1-committed)
    // which must be >= reported savings (clamps only remove savings, never add).
    expect(leverSum).toBeGreaterThanOrEqual(r.savingsMonthly - 0.01);
    expect(leverSum).toBeLessThanOrEqual(r.currentMonthlyCost + 0.01);
    // And no single lever exceeds the total savings.
    for (const v of Object.values(r.leverSavings)) {
      expect(v).toBeLessThanOrEqual(r.savingsMonthly + 0.01);
    }
  });

  it("respects the frontier quality bar — never recommends below tier 3", () => {
    const r = computeLineResult({ ...baseLine, qualityRequirement: "frontier" });
    expect(r.recommended.tier).toBe(3);
    expect(r.leverSavings.routing).toBe(0); // no easy-traffic routing at frontier bar
  });

  it("returns top 3 options all from the qualifying pool first", () => {
    const r = computeLineResult({ ...baseLine, qualityRequirement: "cheapest" });
    expect(r.topOptions.length).toBe(3);
    expect(r.topOptions[0]!.meetsRequirement).toBe(true);
  });

  it("committed capacity is exactly 20% of pre-commit spend", () => {
    const r = computeLineResult(baseLine);
    const preCommit = r.optimizedMonthlyCost / (1 - COMMITTED_CAPACITY_DISCOUNT);
    expect(r.leverSavings.committedCapacity).toBeCloseTo(
      preCommit * COMMITTED_CAPACITY_DISCOUNT,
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
    expect(report.verdict.kind).toBe("already_efficient");
  });
});
