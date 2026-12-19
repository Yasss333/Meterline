import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { getSql } from "./db.js";
import { config } from "./config.js";

const local = new Map<string, number>();
export async function reserve(scope: string, subject: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = scope + ":" + createHash("sha256").update(subject).digest("hex");
  const sql = getSql();
  if (!sql) {
    if (config.nodeEnv === "production" || process.env.RENDER === "true") throw new Error("Persistent abuse store unavailable");
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const id = key + ":" + bucket;
    const count = local.get(id) ?? 0;
    if (count >= limit) return false;
    local.set(id, count + 1);
    return true;
  }
  const rows = await sql`
    INSERT INTO abuse_counters (counter_key, bucket, count)
    VALUES (${key}, floor(extract(epoch from now()) / ${windowSeconds})::bigint, 1)
    ON CONFLICT (counter_key, bucket) DO UPDATE SET count = abuse_counters.count + 1
    WHERE abuse_counters.count < ${limit}
    RETURNING count
  `;
  return rows.length > 0;
}

export function ipLimit(scope: string, limit: number, message: string): RequestHandler {
  return async (req, res, next) => {
    try {
      if (!await reserve(scope, req.ip ?? "unknown", limit, 3600)) {
        res.set("Retry-After", String(3600 - Math.floor(Date.now() / 1000) % 3600));
        res.status(429).json({ error: message }); return;
      }
      next();
    } catch {
      res.status(503).json({ error: "Usage protection is temporarily unavailable. Please try later." });
    }
  };
}
export const reserveLlm = () => reserve("llm", "global", 100, 86400);
