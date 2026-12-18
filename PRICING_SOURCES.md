# Pricing sources

> **Pricing review in progress, checked 2026-12-18.** The existing catalog below is [UNCONFIRMED] for the requested current 18-model set. Do not treat its values or the calculator's matching constants as verified. Part 1 is not locked and the quality-tier review is pending.

## DeepSeek — current official page

checked 2026-12-18

- deepseek-flash: input $0.30 / output $1.20 per 1M tokens at peak. Off-peak input $0.15 / output $0.60. https://api-docs.deepseek.com/quick_start/pricing/
- Prompt caching for deepseek-flash: write [UNCONFIRMED] / read $0.006 peak or $0.003 off-peak per 1M tokens. https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18
- deepseek-v4-pro: input $1.32 / output $3.96 per 1M tokens at peak. Off-peak input $0.66 / output $1.98. https://api-docs.deepseek.com/quick_start/pricing/
- Prompt caching for deepseek-v4-pro: write [UNCONFIRMED] / read $0.044 peak or $0.022 off-peak per 1M tokens. https://api-docs.deepseek.com/quick_start/pricing/ checked 2026-12-18
- Batch pricing: [UNCONFIRMED]. The page describes peak and off-peak pricing, which does not establish a 24-hour batch discount.
- Third distinct model: [UNCONFIRMED]. The official pricing table lists two API model IDs. The `deepseek-v4-flash` legacy name maps to `deepseek-flash`, so it does not establish a third model.


These are the current code values in USD per million tokens. The provider links are the references for validation. Current rates, model availability, and cache-write prices still require independent verification before submission. The engine does not model cache-write charges separately.

## OpenAI

- openai/gpt-4.1 — input $2.0 / output $8.0 per 1M tokens. Cache read $0.5 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://openai.com/api/pricing/). Verification date pending.
- openai/gpt-4.1-mini — input $0.4 / output $1.6 per 1M tokens. Cache read $0.1 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://openai.com/api/pricing/). Verification date pending.
- openai/gpt-4.1-nano — input $0.1 / output $0.4 per 1M tokens. Cache read $0.025 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://openai.com/api/pricing/). Verification date pending.

## Anthropic

- anthropic/claude-sonnet-4.5 — input $3.0 / output $15.0 per 1M tokens. Cache read $0.3 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing). Verification date pending.
- anthropic/claude-haiku-4.5 — input $1.0 / output $5.0 per 1M tokens. Cache read $0.1 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://platform.claude.com/docs/en/about-claude/pricing). Verification date pending.

## Google

- google/gemini-2.5-pro — input $1.25 / output $10.0 per 1M tokens. Cache read $0.31 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://ai.google.dev/gemini-api/docs/pricing). Verification date pending.
- google/gemini-2.5-flash — input $0.3 / output $2.5 per 1M tokens. Cache read $0.075 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://ai.google.dev/gemini-api/docs/pricing). Verification date pending.
- google/gemini-2.5-flash-lite — input $0.1 / output $0.4 per 1M tokens. Cache read $0.025 per 1M tokens. Batch multiplier 0.5. [Official pricing](https://ai.google.dev/gemini-api/docs/pricing). Verification date pending.

## Mistral

- mistral/mistral-large-3 — input $2.0 / output $6.0 per 1M tokens. Cache read not modeled. Batch multiplier 1. [Official pricing](https://mistral.ai/pricing). Verification date pending.
- mistral/mistral-medium-3.1 — input $0.4 / output $2.0 per 1M tokens. Cache read not modeled. Batch multiplier 1. [Official pricing](https://mistral.ai/pricing). Verification date pending.
- mistral/mistral-small-4 — input $0.15 / output $0.6 per 1M tokens. Cache read not modeled. Batch multiplier 1. [Official pricing](https://mistral.ai/pricing). Verification date pending.

## DeepSeek

- deepseek/deepseek-chat — input $0.27 / output $1.1 per 1M tokens. Cache read $0.07 per 1M tokens. Batch multiplier 1. [Official pricing](https://api-docs.deepseek.com/quick_start/pricing). Verification date pending.
- deepseek/deepseek-reasoner — input $0.55 / output $2.19 per 1M tokens. Cache read $0.14 per 1M tokens. Batch multiplier 1. [Official pricing](https://api-docs.deepseek.com/quick_start/pricing). Verification date pending.

## Groq

- groq/llama-3.3-70b-versatile — input $0.59 / output $0.79 per 1M tokens. Cache read not modeled. Batch multiplier 1. [Official pricing](https://groq.com/pricing). Verification date pending.
- groq/llama-3.1-8b-instant — input $0.05 / output $0.08 per 1M tokens. Cache read not modeled. Batch multiplier 1. [Official pricing](https://groq.com/pricing). Verification date pending.
