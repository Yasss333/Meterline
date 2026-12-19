import { getModel } from "./models.js";
import { z } from "zod";
import { QUALITY_REQUIREMENTS, SPEND_BANDS, TASK_TYPES } from "./types.js";

const share = z.number().min(0).max(1);

/** A workload line as submitted by a user or returned by the intake LLM (no id yet). */
export const WorkloadLineInputSchema = z.object({
  provider: z.string().min(1).max(60),
  model: z.string().min(1).max(120),
  requestsPerMonth: z.number().int().min(0).max(500_000_000),
  avgInputTokens: z.number().int().min(0).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(500_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  cacheablePrefixShare: share,
  batchableShare: share,
});

export const WorkloadLineSchema = WorkloadLineInputSchema.extend({
  id: z.string().min(1).max(60),
});

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

const InferredFieldSchema = z.object({
  field: z.string().max(80),
  value: z.union([z.string().max(200), z.number()]),
  reason: z.string().max(300).optional(),
}).strict();

const InferredFieldsSchema = z.array(InferredFieldSchema).max(45);

function validateInference(
  lines: z.infer<typeof WorkloadLineInputSchema>[],
  inferred: z.infer<typeof InferredFieldsSchema>,
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>();
  inferred.forEach(({ field, value }, index) => {
    const match = /^lines\.(0|[1-9]\d*)\.([A-Za-z]+)$/.exec(field);
    const line = match ? lines[Number(match[1])] : undefined;
    const key = match?.[2] as keyof z.infer<typeof WorkloadLineInputSchema> | undefined;
    if (!line || !key || !Object.hasOwn(WorkloadLineInputSchema.shape, key) || line[key] !== value || seen.has(field)) {
      ctx.addIssue({ code: "custom", path: ["inferred", index], message: "Inferred fields must uniquely identify the extracted value." });
    }
    seen.add(field);
  });
}

/** Shape the intake LLM is asked to return. The server assigns line ids. */
export const IntakeOutputSchema = z.object({
  lines: z.array(WorkloadLineInputSchema.strict()).min(1).max(5),
  summary: z.string().max(1000),
  inferred: InferredFieldsSchema,
}).strict().superRefine(({ lines, inferred }, ctx) => {
  lines.forEach((line, index) => {
    if (getModel(line.model)?.provider !== line.provider) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "model"], message: "Choose a supported model for this provider." });
    }
  });
  validateInference(lines, inferred, ctx);
});

export const CatalogWorkloadSchema = WorkloadSchema.superRefine(({ lines }, ctx) => {
  lines.forEach((line, index) => {
    if (getModel(line.model)?.provider !== line.provider) {
      ctx.addIssue({ code: "custom", path: ["lines", index, "model"], message: "Choose a supported model for this provider." });
    }
  });
});

/** Validate the HTTP response too; an invalid response must never populate the form. */
export const IntakeResultSchema = z.object({
  workload: CatalogWorkloadSchema.nullable(),
  inferred: InferredFieldsSchema,
  summary: z.string().max(1000),
  usedLlm: z.boolean(),
  fallbackReason: z.string().max(500).optional(),
}).superRefine(({ workload, inferred, usedLlm }, ctx) => {
  if (usedLlm !== Boolean(workload) || (!workload && inferred.length > 0)) {
    ctx.addIssue({ code: "custom", message: "Inconsistent intake response." });
  }
  if (workload) {
    if (workload.lines.length > 5) ctx.addIssue({ code: "custom", path: ["workload", "lines"], message: "Too many extracted lines." });
    validateInference(workload.lines, inferred, ctx);
  }
});

export const CalculateRequestSchema = z.object({
  workload: CatalogWorkloadSchema,
});

export const IntakeRequestSchema = z.object({
  text: z.string().min(10).max(4000),
});

export const ReportCreateSchema = z.object({
  website: z.string().max(200).optional(),
  email: z.string().email().max(254),
  priceAlerts: z.boolean().optional(),
  requestCall: z.boolean().optional(),
  company: z.string().max(120).optional().or(z.literal("")),
  role: z.string().max(120).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional(),
  workload: CatalogWorkloadSchema,
  results: z.object({}).passthrough(),
});
