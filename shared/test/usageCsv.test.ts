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
