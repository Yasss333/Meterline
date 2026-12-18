import { MODELS } from "./models.js";
import { WorkloadSchema } from "./schemas.js";
import type { Workload } from "./types.js";

function rowsFromCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && (char === "," || char === "\n" || char === "\r")) {
      row.push(cell.trim());
      cell = "";
      if (char !== ",") {
        if (char === "\r" && text[index + 1] === "\n") index++;
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else {
      cell += char;
    }
  }
  if (quoted) throw new Error("The CSV has an unclosed quoted field.");
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function importUsageCsv(csv: string): Workload {
  const [headers, ...rows] = rowsFromCsv(csv.replace(/^\uFEFF/, ""));
  if (!headers || !rows.length) throw new Error("The CSV has no usage rows.");
  const keys = headers.map((key) => key.toLowerCase().replace(/[ -]+/g, "_"));
  const index = (aliases: string[]) => keys.findIndex((key) => aliases.includes(key));
  const modelColumn = index(["model", "model_id"]);
  const requestColumn = index(["requests", "request_count", "num_model_requests", "total_requests"]);
  const inputColumns = ["input_tokens", "output_tokens"].map((key) => index([key, `total_${key}`]));
  if ([modelColumn, requestColumn, ...inputColumns].some((column) => column < 0)) {
    throw new Error("The CSV needs model, request count, input tokens, and output tokens columns.");
  }

  const aggregates = new Map<string, { requests: number; input: number; output: number }>();
  for (const [offset, row] of rows.entries()) {
    const name = row[modelColumn];
    const model = MODELS.find((entry) => entry.id === name || entry.apiModelId === name);
    if (!model) throw new Error(`Row ${offset + 2} has a model outside the calculator catalog.`);
    const values = [requestColumn, ...inputColumns].map((column) => {
      const value = row[column];
      return value && /^\d+$/.test(value) ? Number(value) : NaN;
    });
    if (values.some((value) => !Number.isSafeInteger(value))) {
      throw new Error(`Row ${offset + 2} has a missing or invalid usage count.`);
    }
    const [requests = 0, input = 0, output = 0] = values;
    const total = aggregates.get(model.id) ?? { requests: 0, input: 0, output: 0 };
    aggregates.set(model.id, { requests: total.requests + requests, input: total.input + input, output: total.output + output });
  }

  const lines = [...aggregates].filter(([, totals]) => totals.requests > 0).map(([id, totals], index) => {
    const model = MODELS.find((entry) => entry.id === id)!;
    return {
      id: `import-${index + 1}`, model: id, provider: model.provider, requestsPerMonth: totals.requests,
      avgInputTokens: Math.max(1, Math.round(totals.input / totals.requests)),
      avgOutputTokens: Math.max(1, Math.round(totals.output / totals.requests)),
      taskType: "chat" as const, qualityRequirement: "good_enough" as const,
      cacheablePrefixShare: 0, batchableShare: 0,
    };
  });
  const result = WorkloadSchema.safeParse({ lines });
  if (!result.success) throw new Error("Import one month of usage across 1–10 supported models within the calculator limits.");
  return result.data;
}
