import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { intakeRouter } from "./routes/intake.js";
import { calculateRouter } from "./routes/calculate.js";
import { reportsRouter } from "./routes/reports.js";
import { alertRouter } from "./routes/alerts.js";
import { shareRouter } from "./routes/share.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  if (process.env.RENDER === "true") app.set("trust proxy", 1);
  app.use(express.json({ limit: "256kb" }));
  app.use(
    cors({
      origin: [config.clientOrigin, /^https:\/\/[\w-]+\.vercel\.app$/],
      credentials: false,
    }),
  );

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api/intake", intakeRouter);
  app.use("/api/calculate", calculateRouter);
  app.use("/api/reports", reportsRouter);
  app.use(shareRouter);
  app.use(alertRouter);

  app.use((_req, res) => res.status(404).json({ error: "Not found" }));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
