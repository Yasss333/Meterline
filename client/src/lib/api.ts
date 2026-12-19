import { IntakeResultSchema } from "@meterline/shared";
import type {
  CostReport,
  IntakeResult,
  Workload,
} from "@meterline/shared";

const API = import.meta.env.VITE_API_URL ?? "";

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function parseIntake(text: string, signal?: AbortSignal): Promise<IntakeResult> {
  const deadline = AbortSignal.timeout(40_000);
  const result = await post<unknown>("/api/intake", { text }, signal ? AbortSignal.any([signal, deadline]) : deadline);
  const parsed = IntakeResultSchema.safeParse(result);
  if (!parsed.success) throw new Error("AI returned invalid workload data.");
  return parsed.data;
}

export function calculate(workload: Workload): Promise<CostReport> {
  return post("/api/calculate", { workload });
}

export interface SaveReportPayload {
  priceAlerts?: boolean;
  requestCall?: boolean;
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  workload: Workload;
  results: CostReport;
}

export interface SaveReportResponse {
  id: string;
  reportUrl: string;
  publicUrl: string;
  emailSent: boolean;
  emailNote?: string;
}

export function saveReport(payload: SaveReportPayload): Promise<SaveReportResponse> {
  return post("/api/reports", payload);
}

export interface PublicReport {
  id: string;
  createdAt: string;
  workload: Workload;
  results: CostReport;
}

export async function fetchPublicReport(id: string): Promise<PublicReport> {
  const res = await fetch(`${API}/api/reports/${id}`);
  if (!res.ok) throw new Error("Report not found");
  return res.json() as Promise<PublicReport>;
}

export function spotCheck(prompt: string, current: string, recommended: string) {
  return post<{ model: string; answer: string | null }[]>("/api/intake/spot-check", {
    prompt, current, recommended,
  });
}
