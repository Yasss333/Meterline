import { Router } from "express";
import rateLimit from "express-rate-limit";
import { IntakeRequestSchema, type IntakeResult } from "@meterline/shared";
import { z } from "zod";
import { OpenRouterIntakeClient, runSpotCheck } from "../openrouter.js";

export const intakeRouter = Router();
const client = new OpenRouterIntakeClient();

// Limit use of the shared free inference quota.
const intakeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests — please try again later." },
});

intakeRouter.post("/", intakeLimiter, async (req, res) => {
  const parsed = IntakeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const result: IntakeResult = await client.parse(parsed.data.text);
  res.json(result);
});

const spotCheckLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 2,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Live comparison limit reached. Try again later." },
});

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
