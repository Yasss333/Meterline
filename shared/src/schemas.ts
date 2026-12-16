import { z } from "zod";
import { QUALITY_REQUIREMENTS, SPEND_BANDS, TASK_TYPES } from "./types.js";

const share = z.number().min(0).max(1);

/** A workload line as submitted by a user or returned by the intake LLM (no id yet). */
export const WorkloadLineInputSchema = z.object({
  provider: z.string().min(1).max(60),
  model: z.string().min(1).max(120),
  requestsPerMonth: z.number().int().min(0).max(500_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(500_000),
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

/** Shape the intake LLM is asked to return. The server assigns line ids. */
export const IntakeOutputSchema = z.object({
  lines: z.array(WorkloadLineInputSchema).min(1).max(5),
  summary: z.string().max(1000).default(""),
  inferred: z
    .array(
      z.object({
        field: z.string().max(80),
        value: z.union([z.string().max(200), z.number()]),
        reason: z.string().max(300).optional(),
      }),
    )
    .max(30)
    .default([]),
});

export const CalculateRequestSchema = z.object({
  workload: WorkloadSchema,
});

export const IntakeRequestSchema = z.object({
  text: z.string().min(10).max(4000),
});

export const ReportCreateSchema = z.object({
  email: z.string().email().max(254),
  company: z.string().max(120).optional().or(z.literal("")),
  role: z.string().max(120).optional().or(z.literal("")),
  spendBand: z.enum(SPEND_BANDS).optional(),
  workload: WorkloadSchema,
  results: z.object({}).passthrough(),
});
