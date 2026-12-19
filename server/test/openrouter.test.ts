import { afterEach, expect, test, vi } from "vitest";
import { MODELS } from "@meterline/shared";
import { OpenRouterIntakeClient } from "../src/openrouter.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("sends a bounded free-model request and returns validated workload lines", async () => {
  const model = MODELS[0]!;
  const line = {
    provider: model.provider.toLowerCase(), model: model.id, requestsPerMonth: 10_000,
    avgInputTokens: 1_500, avgOutputTokens: 500, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0, batchableShare: 0,
  };
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({ choices: [{ message: { content: JSON.stringify({ lines: [line], summary: "Support workload", inferred: [{ field: "lines.0.avgInputTokens", value: 1500, reason: "Estimated" }] }) } }] }),
  );
  vi.stubGlobal("fetch", fetchMock);

  const result = await new OpenRouterIntakeClient("test-key").parse("A test support workload.");
  expect(result.usedLlm).toBe(true);
  expect(result.inferred).toEqual([{ field: "lines.0.avgInputTokens", value: 1500, reason: "Estimated" }]);
  expect(result.workload?.lines[0]).toMatchObject({ id: "line-1", model: model.id, provider: model.provider });

  const [url, request] = fetchMock.mock.calls[0]!;
  expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
  expect(JSON.parse(String(request?.body))).toMatchObject({
    model: "openrouter/free",
    max_tokens: 2000,
    provider: { max_price: { prompt: 0, completion: 0, request: 0 } },
  });
});

test("returns manual fallback when OpenRouter reports quota exhaustion", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
  const result = await new OpenRouterIntakeClient("test-key").parse("A test support workload.");
  expect(result).toMatchObject({ usedLlm: false, workload: null, fallbackReason: expect.stringContaining("free quota") });
});

test("rejects an invalid completion and keeps the manual fallback", async () => {
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: "invalid JSON" } }] }),
  );
  vi.stubGlobal("fetch", fetchMock);
  const result = await new OpenRouterIntakeClient("test-key").parse("A test support workload.");
  expect(result.usedLlm).toBe(false);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("disabled AI returns manual fallback without calling a provider", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  const result = await new OpenRouterIntakeClient("").parse("A test support workload.");
  expect(result).toMatchObject({ usedLlm: false, workload: null, fallbackReason: expect.stringContaining("manually") });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("provider timeout never returns a partial workload", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Timed out", "TimeoutError")));
  const result = await new OpenRouterIntakeClient("test-key").parse("A test support workload.");
  expect(result).toMatchObject({ usedLlm: false, workload: null, fallbackReason: expect.stringContaining("timed out") });
});


test("tries Groq first, then the free router, then the pinned Llama model", async () => {
  const model = MODELS[0]!;
  const line = {
    provider: model.provider, model: model.id, requestsPerMonth: 1000,
    avgInputTokens: 100, avgOutputTokens: 50, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0, batchableShare: 0,
  };
  const fetchMock = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: "{}" } }] }))
    .mockResolvedValueOnce(Response.json({
      choices: [{ message: { content: JSON.stringify({ lines: [line], summary: "Support workload", inferred: [] }) } }],
    }));
  vi.stubGlobal("fetch", fetchMock);
  const result = await new OpenRouterIntakeClient("router-key", "groq-key").parse("A test support workload.");
  expect(result.usedLlm).toBe(true);
  expect(fetchMock.mock.calls.map(([url, request]) => [
    String(url),
    JSON.parse(String(request?.body)).model,
    new Headers(request?.headers).get("Authorization"),
  ])).toEqual([
    ["https://api.groq.com/openai/v1/chat/completions", "openai/gpt-oss-20b", "Bearer groq-key"],
    ["https://openrouter.ai/api/v1/chat/completions", "openrouter/free", "Bearer router-key"],
    ["https://openrouter.ai/api/v1/chat/completions", "meta-llama/llama-3.3-70b-instruct:free", "Bearer router-key"],
  ]);
});
