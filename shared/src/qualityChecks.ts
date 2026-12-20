import type { TaskType } from "./types.js";

export const TASK_QUALITY_CHECKS: Record<TaskType, string> = {
  chat: "Run representative support chats and compare answer accuracy and when each setup escalates to a person.",
  classification_extraction: "Run both setups on the same labeled examples, such as invoices, and compare field accuracy and invalid outputs.",
  summarisation: "Summarize the same documents and compare factual errors, missing key points, and unsupported claims.",
  code_generation: "Run both setups on the same coding tasks and compare tests passed and regressions found in review.",
  rag_qa: "Ask the same answerable and unanswerable questions and check answer accuracy, citations, and appropriate refusals.",
  agentic: "Replay the same multi-step tasks in a test environment and compare completion rates, tool errors, and unintended actions.",
};
