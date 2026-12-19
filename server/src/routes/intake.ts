import { Router } from "express";
import { ipLimit } from "../abuse.js";
import { IntakeRequestSchema, type IntakeResult } from "@meterline/shared";
import { z } from "zod";
import { OpenRouterIntakeClient, runSpotCheck } from "../openrouter.js";

export const intakeRouter = Router();
// Explicit local test mode. Hosted intake keeps OpenRouter's zero-price routing.
const localGroq = process.env.NODE_ENV !== "production" && process.env.RENDER !== "true" &&
  process.env.AI_INTAKE_PROVIDER === "groq";
const client = localGroq
  ? new OpenRouterIntakeClient(process.env.GROQ_API_KEY ?? "", true)
  : new OpenRouterIntakeClient();

// Limit use of the shared free inference quota.
const intakeLimiter = ipLimit("intake", 10, "AI intake limit reached. Try next hour or enter your workload manually.");

intakeRouter.post("/", intakeLimiter, async (req, res) => {
  const parsed = IntakeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const result: IntakeResult = await client.parse(parsed.data.text);
  res.json(result);
});

const spotCheckLimiter = ipLimit("comparison", 2, "You have used your two comparisons for this hour. Try again next hour.");

const spotCheckSchema = z.object({ prompt: z.string().trim().min(1).max(1500), current: z.string().max(150), recommended: z.string().max(150) });

intakeRouter.post("/spot-check", spotCheckLimiter, async (req, res) => {
  const parsed = spotCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a prompt of 1–1,500 characters." });
    return;
  }
  try {
    res.json(await runSpotCheck(parsed.data.prompt, parsed.data.current, parsed.data.recommended));
  } catch {
    res.status(503).json({ error: "Live comparison is unavailable. Your cost estimates are still available." });
  }
});
