import { describe, expect, it } from "vitest";
import { IntakeOutputSchema, IntakeResultSchema, MODELS, WorkloadLineInputSchema } from "../src/index.js";

const validLine = {
  provider: MODELS[0]!.provider,
  model: MODELS[0]!.id,
  requestsPerMonth: 40_000,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  cacheablePrefixShare: 0.4,
  batchableShare: 0.2,
};

describe("IntakeOutputSchema (LLM output validation)", () => {
  it("accepts a well-formed intake result", () => {
    const parsed = IntakeOutputSchema.parse({
      lines: [validLine],
      summary: "Support bot + ticket tagging",
      inferred: [{ field: "lines.0.requestsPerMonth", value: 40000, reason: "estimated from description" }],
    });
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.inferred).toHaveLength(1);
  });

  it("rejects output with an invalid task type", () => {
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, taskType: "vibes" }], summary: "", inferred: [],
      }),
    ).toThrow();
  });

  it("rejects shares outside 0..1 and absurd volumes", () => {
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, cacheablePrefixShare: 1.5 }], summary: "", inferred: [],
      }),
    ).toThrow();
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, requestsPerMonth: -5 }], summary: "", inferred: [],
      }),
    ).toThrow();
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, requestsPerMonth: 9e9 }], summary: "", inferred: [],
      }),
    ).toThrow();
  });

  it("rejects empty workloads and requires explicit inference metadata", () => {
    expect(IntakeOutputSchema.safeParse({ lines: [], summary: "", inferred: [] }).success).toBe(false);
    expect(IntakeOutputSchema.safeParse({ lines: [validLine], summary: "" }).success).toBe(false);
    expect(IntakeOutputSchema.safeParse({ lines: [validLine], summary: "", inferred: [] }).success).toBe(true);
  });

  it("rejects unknown model IDs, incorrect providers, and invalid inference paths or values", () => {
    const valid = { lines: [validLine], summary: "", inferred: [] };
    expect(IntakeOutputSchema.safeParse({ ...valid, lines: [{ ...validLine, model: "unknown/model" }] }).success).toBe(false);
    expect(IntakeOutputSchema.safeParse({ ...valid, lines: [{ ...validLine, provider: "Wrong provider" }] }).success).toBe(false);
    for (const field of ["requestsPerMonth", "lines.1.requestsPerMonth", "lines.0.fake"]) {
      expect(IntakeOutputSchema.safeParse({ ...valid, inferred: [{ field, value: 40000 }] }).success).toBe(false);
    }
    expect(IntakeOutputSchema.safeParse({ ...valid, inferred: [{ field: "lines.0.requestsPerMonth", value: 2 }] }).success).toBe(false);
  });

  it("validates the HTTP result and permits manual fallback without workload data", () => {
    const base = { workload: null, inferred: [], summary: "", usedLlm: false };
    expect(IntakeResultSchema.safeParse(base).success).toBe(true);
    expect(IntakeResultSchema.safeParse({ ...base, usedLlm: true }).success).toBe(false);
    expect(IntakeResultSchema.safeParse({ ...base, usedLlm: true, workload: { lines: [{ ...validLine, id: "line-1" }] } }).success).toBe(true);
  });
});

describe("WorkloadLineInputSchema", () => {
  it("accepts boundary values", () => {
    expect(
      WorkloadLineInputSchema.parse({
        ...validLine,
        cacheablePrefixShare: 0,
        batchableShare: 1,
        requestsPerMonth: 0,
      }).batchableShare,
    ).toBe(1);
  });
});
