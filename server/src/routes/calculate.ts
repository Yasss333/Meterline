import { Router } from "express";
import rateLimit from "express-rate-limit";
import { CalculateRequestSchema, computeReport } from "@meterline/shared";

export const calculateRouter = Router();

const calculateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests — please try again later." },
});

calculateRouter.post("/", calculateLimiter, (req, res) => {
  const parsed = CalculateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid workload payload" });
    return;
  }
  res.json(computeReport(parsed.data.workload));
});
