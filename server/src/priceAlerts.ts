import { Resend } from "resend";
import { CatalogWorkloadSchema, computeReport } from "@meterline/shared";
import { config } from "./config.js";
import { getSql } from "./db.js";

async function main() {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is required for report alerts.");
  const send = process.argv.includes("--send");
  if (send && (!config.resendApiKey || !config.emailFrom)) throw new Error("Configure Resend before sending price alerts.");
  const resend = send ? new Resend(config.resendApiKey) : null;
  let cursor = "00000000-0000-0000-0000-000000000000";
  let changed = 0;
  let failed = 0;
  for (;;) {
    const rows = await sql`
      SELECT id, email, workload_json, price_alert_token, last_alert_savings_cents
      FROM reports WHERE price_alert_token IS NOT NULL AND id > ${cursor}
      ORDER BY id LIMIT 100
    `;
    if (rows.length === 0) break;
    for (const row of rows) {
      cursor = String(row.id);
      const workload = CatalogWorkloadSchema.safeParse(row.workload_json);
      if (!workload.success) continue;
      const report = computeReport(workload.data);
      const cents = Math.round(report.totals.savingsMonthly * 100);
      const previous = Number(row.last_alert_savings_cents);
      if (cents === previous) continue;
      changed++;
      if (!resend) continue;

      const reportUrl = `${config.serverPublicUrl}/report/${row.id}`;
      const unsubscribeUrl = `${config.serverPublicUrl}/alerts/unsubscribe/${row.price_alert_token}`;
      try {
        const { data, error } = await resend.emails.send({
          from: config.emailFrom, to: row.email, subject: "Your Calibarate savings estimate changed",
          text: `Your estimated monthly savings changed from $${(previous / 100).toFixed(2)} to $${(cents / 100).toFixed(2)} with the current catalog. Your original report is ${reportUrl}. Recalculate at ${config.publicBaseUrl}/calculator.\n\nUnsubscribe: ${unsubscribeUrl}`,
        }, { idempotencyKey: `price-alert-${row.id}-${previous}-${cents}` });
        if (error || !data?.id) {
          failed++;
          continue;
        }
        await sql`UPDATE reports SET last_alert_savings_cents = ${cents} WHERE id = ${row.id}
          AND price_alert_token = ${row.price_alert_token} AND last_alert_savings_cents = ${previous}`;
      } catch {
        failed++;
      }
    }
  }
  console.log(JSON.stringify({ changed, failed, dryRun: !send }));
  if (failed) process.exitCode = 1;
}

main().catch(() => {
  console.error("Unable to run price alerts.");
  process.exitCode = 1;
});
