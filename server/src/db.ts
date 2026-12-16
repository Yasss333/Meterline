import { neon } from "@neondatabase/serverless";
import type { CostReport, ReportRecord, Workload } from "@meterline/shared";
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
    results: r.results_json,
    createdAt: r.created_at,
  };
}

function getSql() {
  if (!config.databaseUrl) return null;
  return neon(config.databaseUrl);
}

export async function saveReport(
  report: Omit<ReportRecord, "id" | "createdAt">,
): Promise<ReportRecord> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const sql = getSql();

  if (!sql) {
    const record: ReportRecord = { ...report, id, createdAt };
    memory.set(id, record);
    return record;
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
