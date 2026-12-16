import { Router } from "express";
import rateLimit from "express-rate-limit";
import { IntakeRequestSchema, type IntakeResult } from "@meterline/shared";
import { GroqIntakeClient } from "../groq.js";

export const intakeRouter = Router();
const client = new GroqIntakeClient();

// 10 intake calls/hour/IP — each call can cost real LLM money.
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
