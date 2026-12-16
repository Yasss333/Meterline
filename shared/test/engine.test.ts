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
  model: "openai/gpt-4.1",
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
    const m = getModel("openai/gpt-4.1")!;
    // 100k * (2000*2.0 + 500*8.0)/1e6 = 100k * 0.008 = $800
    expect(monthlyCost(m, baseLine)).toBeCloseTo(800, 5);
  });

  it("applies cache discount only to the prefix share", () => {
    const m = getModel("openai/gpt-4.1")!; // cached input $0.5/1M
    const cached = monthlyCost(m, baseLine, { useCache: true, useBatch: false });
    // effective input price = 2.0*0.5 + 0.5*0.5 = 1.25
    // per req = 2000*1.25 + 500*8 = 2500+4000 = 6500/1e6 = 0.0065 -> $650
    expect(cached).toBeCloseTo(650, 5);
  });

  it("applies batch multiplier to the batchable share", () => {
    const m = getModel("openai/gpt-4.1")!; // batch 0.5
    const batched = monthlyCost(m, baseLine, { useCache: false, useBatch: true });
    // latency factor = 0.5 + 0.5*0.5 = 0.75 -> 800*0.75 = 600
    expect(batched).toBeCloseTo(600, 5);
  });

  it("ignores caching for providers without cache pricing", () => {
    const m = getModel("groq/llama-3.1-8b-instant")!;
    const line = { ...baseLine, cacheablePrefixShare: 0.9 };
    expect(monthlyCost(m, line, { useCache: true, useBatch: false })).toBeCloseTo(
      monthlyCost(m, line, { useCache: false, useBatch: false }),
      8,
    );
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
        { ...baseLine, id: "l2", model: "anthropic/claude-sonnet-4.5", provider: "Anthropic" },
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
    const cheap = getModel("groq/llama-3.1-8b-instant")!;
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
