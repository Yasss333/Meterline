import { expect, test, vi } from "vitest";
import { once } from "node:events";
import { neon } from "@neondatabase/serverless";

const live = process.env.TEST_NEON === "1";
test("save a report and fetch its public version without lead details", async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  if (!live) vi.stubEnv("DATABASE_URL", "");
  const { config } = await import("../src/config.js");
  const sql = live ? neon(config.databaseUrl) : null;
  const { createApp } = await import("../src/app.js");
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Missing port");
  const url = `http://127.0.0.1:${address.port}/api/reports`;
  const email = `test-${crypto.randomUUID()}@example.invalid`;
  const workload = {
    lines: [{
      id: "sample", provider: "OpenAI", model: "openai/gpt-6.2-sol",
      requestsPerMonth: 1000, avgInputTokens: 500, avgOutputTokens: 100,
      taskType: "chat", qualityRequirement: "good_enough",
      cacheablePrefixShare: 0, batchableShare: 0,
    }],
  };
  try {
    const saved = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, company: "Private", workload, results: {} }),
    });
    expect(saved.status).toBe(201);
    const { id } = await saved.json();
    if (sql) {
      const rows = await sql`SELECT id FROM reports WHERE email = ${email}`;
      expect(rows).toEqual([{ id }]);
    }
    const response = await fetch(`${url}/${id}`);
    expect(response.status).toBe(200);
    const report = await response.json();
    expect(report).toMatchObject({ id, workload });
    expect(report.results.savingsBasis).toBe("self_serve");
    const totals = report.results.totals;
    const { committedCapacity, ...independent } = report.results.leverTotals;
    expect(Object.values(independent).reduce((sum: number, value) => sum + Number(value), 0)).toBeCloseTo(totals.savingsMonthly, 6);
    expect(committedCapacity).toBeCloseTo(totals.optimizedMonthly * 0.2, 6);
    const origin = `http://127.0.0.1:${address.port}`;
    const page = await fetch(`${origin}/report/${id}`);
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain("og:image");
    expect(html).toContain("Optional Meterline scenario");
    expect(html).toContain("a product by Meterline");
    expect(html).not.toContain(email);
    const og = await fetch(`${origin}/api/og/${id}`);
    expect(og.status).toBe(200);
    expect(og.headers.get("content-type")).toContain("image/png");
    expect(report).not.toHaveProperty("email");
    expect(report).not.toHaveProperty("company");
  } finally {
    server.close();
    vi.unstubAllEnvs();
    if (sql) await sql`DELETE FROM reports WHERE email = ${email}`;
  }
}, 30000);

