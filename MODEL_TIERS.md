# Model tiers

Tier 1 is economy, tier 2 is general-purpose, and tier 3 is frontier. These values reflect current catalog judgments. A provider reference is a starting point for review. Task-level benchmark evidence still needs to be verified before treating a placement as validated.

| Model | Default tier | Task overrides | Provider reference |
| --- | ---: | --- | --- |
| openai/gpt-4.1 | 3 | classification extraction: 2, summarisation: 3 | [OpenAI](https://openai.com/api/pricing/) |
| openai/gpt-4.1-mini | 2 | chat: 2, rag qa: 2, summarisation: 2 | [OpenAI](https://openai.com/api/pricing/) |
| openai/gpt-4.1-nano | 1 | chat: 1, classification extraction: 1, summarisation: 1, rag qa: 1 | [OpenAI](https://openai.com/api/pricing/) |
| anthropic/claude-sonnet-4.5 | 3 | classification extraction: 2, summarisation: 2 | [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) |
| anthropic/claude-haiku-4.5 | 2 | chat: 2, classification extraction: 1, summarisation: 2, rag qa: 2 | [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) |
| google/gemini-2.5-pro | 3 | classification extraction: 2, summarisation: 2 | [Google](https://ai.google.dev/gemini-api/docs/pricing) |
| google/gemini-2.5-flash | 2 | chat: 2, classification extraction: 1, summarisation: 2, rag qa: 2 | [Google](https://ai.google.dev/gemini-api/docs/pricing) |
| google/gemini-2.5-flash-lite | 1 | chat: 1, classification extraction: 1, summarisation: 1, rag qa: 1 | [Google](https://ai.google.dev/gemini-api/docs/pricing) |
| mistral/mistral-large-3 | 3 | classification extraction: 2, summarisation: 2 | [Mistral](https://mistral.ai/pricing) |
| mistral/mistral-medium-3.1 | 2 | chat: 2, classification extraction: 1, summarisation: 2, rag qa: 2 | [Mistral](https://mistral.ai/pricing) |
| mistral/mistral-small-4 | 1 | chat: 1, classification extraction: 1, summarisation: 1, rag qa: 1 | [Mistral](https://mistral.ai/pricing) |
| deepseek/deepseek-chat | 2 | chat: 2, classification extraction: 1, summarisation: 2, rag qa: 2 | [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) |
| deepseek/deepseek-reasoner | 3 | agentic: 3, code generation: 3, chat: 2 | [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) |
| groq/llama-3.3-70b-versatile | 2 | chat: 2, classification extraction: 1, summarisation: 1, rag qa: 1 | [Groq](https://groq.com/pricing) |
| groq/llama-3.1-8b-instant | 1 | chat: 1, classification extraction: 1, summarisation: 1, rag qa: 1 | [Groq](https://groq.com/pricing) |

The task overrides reflect judgments about acceptable quality for narrow extraction, summarization, chat, retrieval, coding, and agent tasks. Before submission, verify each model on representative tasks and record the benchmark or provider evaluation used. Routing assumes 40% easy traffic for classification and extraction, 30% for summarization, 20% for retrieval QA, 10% for chat, and 0% for code and agent tasks. These are scenario assumptions that need validation against labeled traffic.
