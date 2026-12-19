import { expect, test } from "vitest";
import { MODELS } from "../src/models.js";
import { CalculateRequestSchema } from "../src/schemas.js";
import { importUsageCsv } from "../src/usageCsv.js";

const model = MODELS[0]!;
const header = "model,num_model_requests,input_tokens,output_tokens";

test("imports summarized rows and weights token averages by requests", () => {
  const workload = importUsageCsv(`${header}\r\n"${model.id}",2,900,300\r\n${model.id},3,1600,700`);
  expect(workload.lines).toEqual([expect.objectContaining({
    provider: model.provider, model: model.id, requestsPerMonth: 5, avgInputTokens: 500, avgOutputTokens: 200,
  })]);
});

test("rejects unknown models in a CSV and on the calculation API", () => {
  expect(() => importUsageCsv(`${header}\nretired-model,1,10,10`)).toThrow(/outside the calculator catalog/);
  const { lines } = importUsageCsv(`${header}\n${model.id},1,10,10`);
  expect(CalculateRequestSchema.safeParse({ workload: { lines: [{ ...lines[0], model: "retired-model" }] } }).success).toBe(false);
});

test("preserves zero token averages", () => {
  const workload = importUsageCsv(`${header}\n${model.id},10,0,0`);
  expect(workload.lines[0]).toMatchObject({ avgInputTokens: 0, avgOutputTokens: 0 });
  expect(CalculateRequestSchema.safeParse({ workload }).success).toBe(true);
});
test("rejects malformed quotes and inconsistent rows", () => {
  for (const row of [`${model.id},1"0",100,20`, `${model.id},"10"x,100,20`, `${model.id},10,100,20,extra`]) {
    expect(() => importUsageCsv(`${header}\n${row}`)).toThrow();
  }
});
test("imports 100,000 rows above the previous upload limit", () => {
  const csv = header + "\n" + Array(100_000).fill(`${model.id},10,1000,200`).join("\n");
  expect(csv.length).toBeGreaterThan(256_000);
  expect(importUsageCsv(csv).lines[0]).toMatchObject({ requestsPerMonth: 1_000_000, avgInputTokens: 100, avgOutputTokens: 20 });
});
test("rejects oversized files and unsafe aggregates", () => {
  expect(() => importUsageCsv("x".repeat(5_000_001))).toThrow(/5 MB/);
  expect(() => importUsageCsv(`${header}\n${model.id},1,9007199254740991,0\n${model.id},1,1,0`)).toThrow(/safe integer/);
});
