# Calibrate model quality tiers — research review 2026-12-18

**Caution:** Task tiers (1=economy, 2=general-purpose, 3=frontier) are **provisional engineering judgments [UNCONFIRMED]**, not measured pass/fail rates. Live benchmarks alone do not validate every task combination. The routing engine currently consumes these provisional integers. Scores are not invented or implied by these tier numbers.

**Benchmarks consulted:** [Artificial Analysis models leaderboard](https://artificialanalysis.ai/leaderboards/models) (cross-domain Intelligence Index; not task-by-task accuracy), [Arena leaderboard](https://arena.ai/leaderboard) (human preference, coding and agent comparisons where listed), [LiveBench 2.0](https://livebench.ai/) (JavaScript-powered page; exact matching model rows and scores **[UNCONFIRMED]** from accessible text). Provider documentation can establish intended tasks but **cannot** substitute for a representative six-task head-to-head evaluation.

| Catalog ID | Chat | Classification/extraction | Summarisation | Code generation | RAG / Q&A | Agentic | Evidence and caveat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `openai/gpt-6.3-astra` | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `openai/gpt-6.2-sol` | 3 | 2 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `openai/gpt-6-luna` | 1 | 1 | 1 | 1 | 1 | 1 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `anthropic/claude-opus-5-5` | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `anthropic/claude-sonnet-5-5` | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `anthropic/claude-haiku-5-5` | 2 | 1 | 2 | 1 | 2 | 1 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `google/gemini-4-carbon` | 3 | 3 | 3 | 3 | 3 | 3 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Gemini models](https://aistudio.google.com/docs/models); task-level validation **[UNCONFIRMED]** |
| `google/gemini-4-hydrogen` | 3 | 2 | 3 | 3 | 3 | 2 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Gemini models](https://aistudio.google.com/docs/models); task-level validation **[UNCONFIRMED]** |
| `google/gemini-3.5-flash-lite` | 1 | 1 | 1 | 1 | 1 | 1 | [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models), [Gemini models](https://aistudio.google.com/docs/models); task-level validation **[UNCONFIRMED]** |
| `mistral/mistral-large-4-0` | 2 | 2 | 2 | 2 | 2 | 2 | [Mistral model docs](https://docs.mistral.ai/models), [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models); task-level validation **[UNCONFIRMED]** |
| `mistral/mistral-5-flash` | 2 | 2 | 2 | 2 | 2 | 2 | [Mistral model docs](https://docs.mistral.ai/models), [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models); task-level validation **[UNCONFIRMED]**; preview model |
| `mistral/mistral-5-nano` | 1 | 1 | 1 | 1 | 1 | 1 | [Mistral model docs](https://docs.mistral.ai/models), [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models); task-level validation **[UNCONFIRMED]**; preview model |
| `deepseek/deepseek-v4-pro` | 3 | 2 | 3 | 3 | 3 | 3 | [DeepSeek model docs](https://api-docs.deepseek.com/quick_start/pricing/), [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models); task-level validation **[UNCONFIRMED]** |
| `deepseek/deepseek-flash` | 2 | 2 | 2 | 2 | 2 | 2 | [DeepSeek model docs](https://api-docs.deepseek.com/quick_start/pricing/), [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models); task-level validation **[UNCONFIRMED]** |
| `groq/openai/gpt-oss-120b` | 2 | 2 | 2 | 2 | 2 | 2 | [Groq model docs](https://console.groq.com/docs/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `groq/openai/gpt-oss-20b` | 1 | 1 | 1 | 1 | 1 | 1 | [Groq model docs](https://console.groq.com/docs/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]** |
| `groq/qwen/qwen3.8-27b` | 2 | 2 | 2 | 3 | 2 | 2 | [Groq model docs](https://console.groq.com/docs/models), [Arena](https://arena.ai/leaderboard); task-level validation **[UNCONFIRMED]**; preview model |

## Six task-type evidence / judgment notes

| Task | What evidence can inform the tier | What remains to validate |
| --- | --- | --- |
| Chat | Arena text-chat human preferences + Artificial Analysis general intelligence; provider capability guides. | [UNCONFIRMED] customer-specific satisfaction, instruction adherence, regional languages, latency. |
| Classification/extraction | Provider structured-output/JSON support, plus independent instruction-following or data-analysis benchmarks as proxies. | [UNCONFIRMED] precision/recall, schema validity on labeled domain examples; a cheap model may perform adequately, but this is a hypothesis. |
| Summarisation | Artificial Analysis general scores, Arena writing/text preference and provider context-length docs as proxies. | [UNCONFIRMED] faithfulness, omission rates and context stress testing on representative documents. |
| Code generation | Arena coding leaderboard, LiveBench coding track (model rows not reliably extracted), provider model cards. | [UNCONFIRMED] exact SWE-bench/LiveBench scores for each of these 17 serving IDs; run reproducible unit-test-gated task evals. |
| RAG / Q&A | General reasoning scores, context windows, provider factuality benchmarks. | [UNCONFIRMED] citation faithfulness, retrieval sensitivity and long-context recall under realistic workloads. |
| Agentic/multi-step | Arena agent rankings and vendor tool-use/model guides; Artificial Analysis non-task-specific reasoning index. | [UNCONFIRMED] tool-call completion rate, retries, autonomy safety and cost/step for exact serving IDs. |

**Judgment rules:** High-tier models are designated frontier candidates where public broad or coding/agent evidence supports *considering* them for complex workloads. Economy options are high-volume candidate models, **not** guaranteed quality matches. Different provider serving conditions, preview availability and hardware can alter rankings. Groq's Qwen 3.8 27B has provider-published coding claims; its coding tier 3 is explicitly a **provider-claim-based provisional judgment**, not independently measured [UNCONFIRMED]. Groq's two GPT-OSS models are not literal flagship/mid/small siblings; Qwen preview is an alternate mid-sized serving choice. DeepSeek offers only **two distinct priced models**; no imaginary smallest third model.

**Routing assumptions only (not measured shares):** classification/extraction easy 40%, summarisation 30%, RAG 20%, chat 10%, code generation 0%, agentic 0%. These require a labeled workload, quality gates and a route-to-baseline fallback before production routing. The 3/2/1 classification is not automatically an outcome or accuracy guarantee.
