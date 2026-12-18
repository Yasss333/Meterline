import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  ReportCreateSchema,
  computeReport,
  type ReportRecord,
} from "@meterline/shared";
import { saveReport } from "../db.js";
import { sendReportEmail } from "../email.js";
import { config } from "../config.js";

export const reportsRouter = Router();

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many report saves — please try again later." },
});

reportsRouter.post("/", reportLimiter, async (req, res) => {
  const parsed = ReportCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid report payload" });
    return;
  }

  // Recompute server-side — never trust client-supplied results.
  const results = computeReport(parsed.data.workload);

  const record: Omit<ReportRecord, "id" | "createdAt"> = {
    email: parsed.data.email,
    company: parsed.data.company || null,
    role: (parsed.data as { role?: string }).role || null,
    spendBand: parsed.data.spendBand ?? null,
    workload: parsed.data.workload,
    results,
  };

  let saved: ReportRecord;
  try {
    saved = await saveReport(record, {
      priceAlerts: parsed.data.priceAlerts,
      requestCall: results.totals.savingsMonthly > 1000 && parsed.data.requestCall,
    });
  } catch (err) {
    console.error("Failed to save report:", err);
    res.status(500).json({ error: "Could not save report" });
    return;
  }

  const reportUrl = `${config.serverPublicUrl}/report/${saved.id}`;
  const emailResult = await sendReportEmail(
    saved.email!,
    reportUrl,
    results.totals.savingsMonthly,
  );

  res.status(201).json({
    id: saved.id,
    reportUrl,
    publicUrl: reportUrl,
    emailSent: emailResult.sent,
    emailNote: emailResult.sent ? undefined : emailResult.reason,
  });
});
