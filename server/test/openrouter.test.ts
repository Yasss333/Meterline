import { afterEach, expect, test, vi } from "vitest";
import { MODELS } from "@meterline/shared";
import { OpenRouterIntakeClient } from "../src/openrouter.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("sends a bounded free-model request and returns validated workload lines", async () => {
  const model = MODELS[0]!;
  const line = {
    provider: model.provider, model: model.id, requestsPerMonth: 10_000,
    avgInputTokens: 1_500, avgOutputTokens: 500, taskType: "chat",
    qualityRequirement: "good_enough", cacheablePrefixShare: 0, batchableShare: 0,
  };
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
    Response.json({ choices: [{ message: { content: JSON.stringify({ lines: [line] }) } }] }),
  );
  vi.stubGlobal("fetch", fetchMock);

  const result = await new OpenRouterIntakeClient("test-key").parse("A test support workload.");
  expect(result.usedLlm).toBe(true);
  expect(result.workload?.lines[0]).toMatchObject({ id: "line-1", model: model.id });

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
