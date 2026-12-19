import { Router } from "express";
import { ipLimit, reserve } from "../abuse.js";
import {
  ReportCreateSchema,
  METERLINE_CALL_SAVINGS_THRESHOLD,
  computeReport,
  type ReportRecord,
} from "@meterline/shared";
import { saveReport } from "../db.js";
import { sendReportEmail } from "../email.js";
import { config } from "../config.js";

export const reportsRouter = Router();

const reportLimiter = ipLimit("lead", 5, "Report save limit reached. Please try again next hour.");

reportsRouter.post("/", reportLimiter, async (req, res) => {
  const parsed = ReportCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid report payload" });
    return;
  }

  if (parsed.data.website) { res.status(400).json({ error: "Invalid form submission." }); return; }
  try {
    if (!await reserve("recipient", parsed.data.email.trim().toLowerCase(), 3, 86400)) {
      res.status(429).json({ error: "This email has reached its daily report limit. Please try tomorrow." }); return;
    }
  } catch {
    res.status(503).json({ error: "Report protection is temporarily unavailable. Try later." }); return;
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
      requestCall: results.totals.savingsMonthly > METERLINE_CALL_SAVINGS_THRESHOLD && parsed.data.requestCall,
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
