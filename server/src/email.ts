import nodemailer from "nodemailer";
import { Resend } from "resend";
import { config } from "./config.js";

const resend = config.resendApiKey ? new Resend(config.resendApiKey) : null;

const smtp = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user: config.gmailAddress, pass: config.gmailAppPassword },
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 15_000,
});
const mime = nodemailer.createTransport({ streamTransport: true, buffer: true });

async function sendViaGmailApi(message: { from: string; to: string; subject: string; html: string }) {
  const token = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: config.gmailClientId,
      client_secret: config.gmailClientSecret,
      refresh_token: config.gmailRefreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!token.ok) throw new Error("Gmail OAuth refresh failed");

  const { access_token: accessToken } = (await token.json()) as { access_token?: string };
  if (!accessToken) throw new Error("Gmail OAuth response missing access token");

  const { message: rawMessage } = await mime.sendMail(message);
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: rawMessage.toString("base64url") }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Gmail API rejected the report email");

  const { id } = (await response.json()) as { id?: string };
  return Boolean(id);
}

export async function sendReportEmail(
  to: string,
  reportUrl: string,
  savingsMonthly: number,
): Promise<{ sent: boolean; reason?: string }> {
  const transport = config.emailTransport;
  const configured =
    (transport === "gmail-smtp" && config.gmailAddress && config.gmailAppPassword) ||
    (transport === "gmail-api" && config.gmailAddress && config.gmailClientId &&
      config.gmailClientSecret && config.gmailRefreshToken) ||
    (transport === "resend" && resend);
  if (!configured) return { sent: false, reason: "Report email is not configured." };

  try {
    const message = {
      from: transport === "resend" ? config.emailFrom : `Calibrate <${config.gmailAddress}>`,
      to,
      subject: `Your LLM cost report: ~$${Math.round(savingsMonthly).toLocaleString()}/mo in savings`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:560px">
          <h2 style="color:#0f172a">Your Meterline cost report is ready</h2>
          <p>We found roughly <strong>$${Math.round(savingsMonthly).toLocaleString()}/month</strong> in reachable savings on your LLM workload.</p>
          <p><a href="${reportUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">View your report</a></p>
          <p style="color:#64748b;font-size:13px">This link is public but contains no personal data — share it freely.</p>
        </div>`,
    };
    let accepted = false;
    if (transport === "gmail-smtp") {
      const result = await smtp.sendMail(message);
      accepted = result.accepted.length > 0;
    } else if (transport === "gmail-api") {
      accepted = await sendViaGmailApi(message);
    } else if (resend) {
      const { data, error } = await resend.emails.send(message);
      accepted = !error && Boolean(data?.id);
    }
    if (accepted) return { sent: true };
    console.error("Report email rejected by provider:", transport);
    return { sent: false, reason: "The email provider could not send your report." };
  } catch (err) {
    console.error("Report email request failed:", transport, err instanceof Error ? err.name : "unknown error");
    return { sent: false, reason: "The email provider could not send your report." };
  }
}
