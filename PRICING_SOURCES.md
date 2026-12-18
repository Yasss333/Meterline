# API pricing sources — verified 2026-12-18

Prices in USD per **1 million tokens** for the stated standard service tier. Figures below were cross-checked against current official provider pricing pages and indexed official excerpts on 2026-12-18; **independent interactive rendered-table confirmation for every row was not possible**. Treat unsupported service eligibility, cache writes and task-specific claims as [UNCONFIRMED]. A model’s catalog ID prefixes the provider; `apiModelId` is the literal vendor-side identifier. **Do not silently substitute a future price, a preview model, or an assumed cache/write/batch rate.**

| Provider | API model ID | Input | Output | Cache read | Batch price factor | Source |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| OpenAI | `gpt-6.3-astra` | $8 | $40 | $0.4 | 0.5 (50% off) | [Official](https://developers.openai.com/api/docs/pricing) |
| OpenAI | `gpt-6.2-sol` | $2 | $10 | $0.1 | 0.5 (50% off) | [Official](https://developers.openai.com/api/docs/pricing) |
| OpenAI | `gpt-6-luna` | $0.1 | $0.5 | $0.01 | 0.5 (50% off) | [Official](https://developers.openai.com/api/docs/pricing) |
| Anthropic | `claude-opus-5-5` | $4 | $20 | $0.2 | 0.5 (50% off) | [Official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic | `claude-sonnet-5-5` | $2 | $10 | $0.1 | 0.5 (50% off) | [Official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic | `claude-haiku-5-5` | $0.1 | $0.5 | $0.01 | 0.5 (50% off) | [Official](https://platform.claude.com/docs/en/about-claude/pricing) |
| Google | `gemini-4-carbon` | $4 | $20 | $0.2 | 0.5 (50% off) | [Official](https://aistudio.google.com/docs/pricing) |
| Google | `gemini-4-hydrogen` | $1.5 | $7.5 | $0.075 | 0.5 (50% off) | [Official](https://aistudio.google.com/docs/pricing) |
| Google | `gemini-3.5-flash-lite` | $0.3 | $2.5 | $0.03 | 0.5 (50% off) | [Official](https://aistudio.google.com/docs/pricing) |
| Mistral | `mistral-large-4-0` | $0.7 | $2.1 | $0.07 | 0.5 (50% off) | [Official](https://docs.mistral.ai/inference/pricing) |
| Mistral | `mistral-5-flash` (preview) | $0.21 | $0.6 | $0.025 | 0.5 (50% off) | [Official](https://docs.mistral.ai/inference/pricing) |
| Mistral | `mistral-5-nano` (preview) | $0.105 | $0.3 | $0.0125 | 0.5 (50% off) | [Official](https://docs.mistral.ai/inference/pricing) |
| DeepSeek | `deepseek-v4-pro` | $1.32 | $3.96 | $0.044 | [UNCONFIRMED] — disabled | [Official](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek | `deepseek-flash` | $0.3 | $1.2 | $0.006 | [UNCONFIRMED] — disabled | [Official](https://api-docs.deepseek.com/quick_start/pricing/) |
| Groq | `openai/gpt-oss-120b` | $0.33 | $0.71 | $0.17 | 0.5 (50% off) | [Official](https://console.groq.com/docs/models) |
| Groq | `openai/gpt-oss-20b` | $0.17 | $0.36 | $0.09 | 0.5 (50% off) | [Official](https://console.groq.com/docs/models) |
| Groq | `qwen/qwen3.8-27b` (preview) | $0.8 | $4 | [UNCONFIRMED] | [UNCONFIRMED] — disabled | [Official](https://console.groq.com/docs/models) |

## Prompt cache writes, long context and conditions

- **OpenAI / `gpt-6.3-astra`**: cached read $0.4; 30-minute write $10, 12-hour write $20; **above 272,000 input tokens/request, entire request uses** input $16, output $60, cache read $0.8, 30m write $20, 12h write $40; [source](https://developers.openai.com/api/docs/pricing).
- **OpenAI / `gpt-6.2-sol`**: cached read $0.1; 30-minute write $2.5, 12-hour write $5; **above 272,000 input tokens/request, entire request uses** input $4, output $15, cache read $0.2, 30m write $5, 12h write $10; [source](https://developers.openai.com/api/docs/pricing).
- **OpenAI / `gpt-6-luna`**: cached read $0.01; 30-minute write $0.125, 12-hour write $0.25; **above 272,000 input tokens/request, entire request uses** input $0.2, output $0.75, cache read $0.02, 30m write $0.25, 12h write $0.5; [source](https://developers.openai.com/api/docs/pricing).
- **Anthropic / `claude-opus-5-5`**: cached read $0.2; 5-minute write $5, 1-hour write $8; [source](https://platform.claude.com/docs/en/about-claude/pricing).
- **Anthropic / `claude-sonnet-5-5`**: cached read $0.1; 5-minute write $2.5, 1-hour write $4; [source](https://platform.claude.com/docs/en/about-claude/pricing).
- **Anthropic / `claude-haiku-5-5`**: cached read $0.01; 5-minute write $0.125, 1-hour write $0.2; **above 100,000 input tokens/request, entire request uses** input $0.5, output $2.5, cache read $0.05, 5m write $0.625, 1h write $1; [source](https://platform.claude.com/docs/en/about-claude/pricing).
- **Google / `gemini-4-carbon`**: cached read $0.2; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://aistudio.google.com/docs/pricing).
- **Google / `gemini-4-hydrogen`**: cached read $0.075; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://aistudio.google.com/docs/pricing).
- **Google / `gemini-3.5-flash-lite`**: cached read $0.03; explicit cache storage $1 per 1M tokens **per hour**, not free; write fee [UNCONFIRMED]; [source](https://aistudio.google.com/docs/pricing).
- **Mistral / `mistral-large-4-0`**: cached read $0.07; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://docs.mistral.ai/inference/pricing).
- **Mistral / `mistral-5-flash`**: cached read $0.025; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://docs.mistral.ai/inference/pricing).
- **Mistral / `mistral-5-nano`**: cached read $0.0125; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://docs.mistral.ai/inference/pricing).
- **DeepSeek / `deepseek-v4-pro`**: cached read $0.044; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); off-peak input $0.66, output $1.98, cache read $0.022; [source](https://api-docs.deepseek.com/quick_start/pricing/).
- **DeepSeek / `deepseek-flash`**: cached read $0.006; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); off-peak input $0.15, output $0.6, cache read $0.003; [source](https://api-docs.deepseek.com/quick_start/pricing/).
- **Groq / `openai/gpt-oss-120b`**: cached read $0.17; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://console.groq.com/docs/models).
- **Groq / `openai/gpt-oss-20b`**: cached read $0.09; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://console.groq.com/docs/models).
- **Groq / `qwen/qwen3.8-27b`**: cached read [UNCONFIRMED]; separate cache-write charge [UNCONFIRMED] (do not interpret as $0); [source](https://console.groq.com/docs/models).

## Provider-specific modeling notes

- **OpenAI:** Only **Standard** pricing is in the catalog. Batch is 50% lower in the published table, including cached input and write pricing; separate Fast, Ultrafast, regional, background and private-inference premiums/discounts are outside this workload schema. Context cutoff: **272,000 input tokens** (including cached). Cache writes may cost more than ordinary input; do not apply automatic positive savings without cache-write counts and TTL. [Pricing](https://developers.openai.com/api/docs/pricing); [fallback](https://openai.com/api/pricing/).
- **Anthropic:** 50% Batch API for eligible input/output. Cache writes are 1.25×/2× input for 5-minute/1-hour as itemized; without hit/write counts caching savings are **disabled**. **Haiku 5.5** changes prices above 100,000 prompt tokens per request, inclusive of cached tokens; Opus and Sonnet 5.5 standard rates apply across 1M context. Some fast/regional inference modes cost more. [Pricing](https://platform.claude.com/docs/en/about-claude/pricing); [fallback](https://www.anthropic.com/pricing#api).
- **Google:** Gemini 4 Carbon/Hydrogen currently have **implicit** caching; no separate 2026-12-18 cache-write price modeled. **Starting January 12, 2027**, Gemini 4 cache writes are announced at **1.25×** service-tier input prices; that future rule is not included now. Gemini 3.5 Flash-Lite explicit cache storage costs $1 per 1M token-hours, so its cache savings remain disabled pending per-hour utilization. Batch API is 50% cheaper; tool and thinking tokens can affect actual bills. [Pricing](https://aistudio.google.com/docs/pricing); [fallback](https://ai.google.dev/gemini-api/docs/pricing).
- **Mistral:** 50% Batch API; catalog prices and cache-read rates are in provider's current inference table. **No verified separate cache-write fee** [UNCONFIRMED]. Mistral 5 Flash/Nano are **preview**; validate production eligibility. EU regional inference may carry a premium. [Pricing](https://docs.mistral.ai/inference/pricing); [batch](https://docs.mistral.ai/inference/batch-processing); [fallback](https://mistral.ai/pricing).
- **DeepSeek: only TWO distinct priced API IDs** (`deepseek-flash`, `deepseek-v4-pro`). **There is no verified third distinct provider model.** Legacy `deepseek-v4-flash` names alias `deepseek-flash` and must not count as a third. Prices modeled conservatively at **peak**. Off-peak prices are half; peak is Mon–Fri **01:00–04:00 and 06:00–10:00 UTC**, excluding Chinese public holidays. A timed discount is **not** a Batch API; batch price [UNCONFIRMED] and therefore disabled. [Pricing](https://api-docs.deepseek.com/quick_start/pricing/).
- **Groq:** GPT-OSS 120B/20B are **production**; Qwen 3.8 27B is a **preview**, not a third production-tier family member. Two GPT-OSS models have a 50% Batch API discount, which **does not stack** with cached-input discounts. Qwen Batch support and cached-read pricing are [UNCONFIRMED], so both are disabled in code. Older Llama 3.1 8B/3.3 70B now show enterprise-only **Contact Sales**, so their public developer prices are [UNCONFIRMED] and they have been removed from selectable priced models. [Models](https://console.groq.com/docs/models), [batch](https://console.groq.com/docs/batch), [deprecations](https://console.groq.com/docs/deprecations), [fallback](https://groq.com/pricing).

## Calculation limitations / integrity safeguards

1. `cacheablePrefixShare` is not a measured cache *hit* ratio, nor a write count or storage duration. For OpenAI, Anthropic, and Gemini 3.5 Flash-Lite, speculative caching savings are **disabled** until the form and engine can account for write costs and hit rates. For DeepSeek, the engine computes an **optimistic repeated-prefix cache-hit scenario**, not guaranteed savings. For Google, Mistral and Groq, the engine also disables speculative caching savings because cache-write/storage rules or eligibility could not be fully determined from a single prefix-share input.
2. Groq's non-stacking rule is enforced on the batchable share. Batch discount eligibility is model-specific. 24-hour deadline eligibility, rate limits, preview access, real completion tokens, context size and service-specific premiums may differ from form assumptions.
3. DeepSeek **peak** is used in deterministic estimates even though off-peak prices are listed. Provider-specific bill and rate-card verification are required before purchase. The 20% **Meterline committed-capacity discount is an assignment assumption**, not a provider-published discount.
4. Tier 1/2/3 scores in `MODEL_TIERS.md` are **provisional routing judgments** [UNCONFIRMED], not experimental pass rates; verify representative six-task evals before claiming quality guarantees.
