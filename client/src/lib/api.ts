import { notify } from "../components/Toasts";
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
    const message = data.error ?? `Request failed (${res.status})`;
    if (res.status === 429 || res.status === 503) notify(res.status === 429 ? "Usage limit reached" : "Temporarily unavailable", message);
    throw new Error(message);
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
  website?: string;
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
  return post<{ model: string; answer: string | null; limitReached?: boolean }[]>("/api/intake/spot-check", {
    prompt, current, recommended,
  }).then(answers => { if (answers.some(a => a.limitReached)) notify("Daily AI limit reached", "Try again tomorrow. Your savings report is still available."); return answers; });
}
