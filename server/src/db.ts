import { neon } from "@neondatabase/serverless";
import { separateLegacyReport, type CostReport, type ReportRecord, type Workload } from "@meterline/shared";
import { config } from "./config.js";

/**
 * Reports persistence. Uses Neon serverless Postgres when DATABASE_URL is set;
 * falls back to an in-memory store for local dev / tests so the app still runs.
 */

interface ReportRow {
  id: string;
  email: string | null;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  workload_json: Workload;
  results_json: CostReport;
  created_at: string;
}

const memory = new Map<string, ReportRecord>();

function rowToRecord(r: ReportRow): ReportRecord {
  return {
    id: r.id,
    email: r.email,
    company: r.company,
    role: r.role,
    spendBand: r.spend_band,
    workload: r.workload_json,
    results: separateLegacyReport(r.results_json),
    createdAt: r.created_at,
  };
}

export function getSql() {
  if (!config.databaseUrl) return null;
  return neon(config.databaseUrl);
}

export async function saveReport(
  report: Omit<ReportRecord, "id" | "createdAt">,
  preferences: { priceAlerts?: boolean; requestCall?: boolean } = {},
): Promise<ReportRecord> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const sql = getSql();

  if (!sql) {
    if (preferences.priceAlerts || preferences.requestCall) {
      throw new Error("Report preferences require persistent storage");
    }
    const record: ReportRecord = { ...report, id, createdAt };
    memory.set(id, record);
    return record;
  }

  if (preferences.priceAlerts || preferences.requestCall) {
    const token = preferences.priceAlerts ? crypto.randomUUID() : null;
    const initialSavings = token ? Math.round(report.results.totals.savingsMonthly * 100) : null;
    await sql`
      INSERT INTO reports (id, email, company, role, spend_band, workload_json, results_json, created_at,
                           price_alert_token, last_alert_savings_cents, call_requested)
      VALUES (${id}, ${report.email}, ${report.company}, ${report.role}, ${report.spendBand},
              ${JSON.stringify(report.workload)}::jsonb, ${JSON.stringify(report.results)}::jsonb, ${createdAt},
              ${token}, ${initialSavings}, ${preferences.requestCall ?? false})
    `;
    return { ...report, id, createdAt };
  }
  await sql`
    INSERT INTO reports (id, email, company, role, spend_band, workload_json, results_json, created_at)
    VALUES (${id}, ${report.email}, ${report.company}, ${report.role}, ${report.spendBand},
            ${JSON.stringify(report.workload)}::jsonb, ${JSON.stringify(report.results)}::jsonb, ${createdAt})
  `;
  return { ...report, id, createdAt };
}

export async function getReport(id: string): Promise<ReportRecord | null> {
  const sql = getSql();
  if (!sql) return memory.get(id) ?? null;

  const rows = (await sql`
    SELECT * FROM reports WHERE id = ${id} LIMIT 1
  `) as ReportRow[];
  return rows[0] ? rowToRecord(rows[0]) : null;
}

