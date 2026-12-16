import { Resend } from "resend";
import { config } from "./config.js";

const resend = config.resendApiKey ? new Resend(config.resendApiKey) : null;

export async function sendReportEmail(
  to: string,
  reportUrl: string,
  savingsMonthly: number,
): Promise<{ sent: boolean; reason?: string }> {
  if (!resend) {
    return { sent: false, reason: "Email is not configured (RESEND_API_KEY missing)." };
  }
  try {
    await resend.emails.send({
      from: config.emailFrom,
      to,
      subject: `Your LLM cost report: ~$${Math.round(savingsMonthly).toLocaleString()}/mo in savings`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:560px">
          <h2 style="color:#0f172a">Your Meterline cost report is ready</h2>
          <p>We found roughly <strong>$${Math.round(savingsMonthly).toLocaleString()}/month</strong> in reachable savings on your LLM workload.</p>
          <p><a href="${reportUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">View your report</a></p>
          <p style="color:#64748b;font-size:13px">This link is public but contains no personal data — share it freely.</p>
        </div>`,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Email send failed",
    };
  }
}
