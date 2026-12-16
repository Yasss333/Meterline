import { describe, expect, it } from "vitest";
import { IntakeOutputSchema, WorkloadLineInputSchema } from "../src/index.js";

const validLine = {
  provider: "OpenAI",
  model: "openai/gpt-4.1",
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
      inferred: [{ field: "requestsPerMonth", value: 40000, reason: "from '40k chats'" }],
    });
    expect(parsed.lines).toHaveLength(1);
    expect(parsed.inferred).toHaveLength(1);
  });

  it("rejects output with an invalid task type", () => {
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, taskType: "vibes" }],
      }),
    ).toThrow();
  });

  it("rejects shares outside 0..1 and absurd volumes", () => {
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, cacheablePrefixShare: 1.5 }],
      }),
    ).toThrow();
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, requestsPerMonth: -5 }],
      }),
    ).toThrow();
    expect(() =>
      IntakeOutputSchema.parse({
        lines: [{ ...validLine, requestsPerMonth: 9e9 }],
      }),
    ).toThrow();
  });

  it("rejects empty line arrays and applies defaults", () => {
    expect(() => IntakeOutputSchema.parse({ lines: [] })).toThrow();
    const parsed = IntakeOutputSchema.parse({ lines: [validLine] });
    expect(parsed.summary).toBe("");
    expect(parsed.inferred).toEqual([]);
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
