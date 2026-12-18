import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// npm runs server scripts inside server/. Neon writes to the workspace root.
dotenv.config({
  path: ["../../.env.local", "../../.env", "../.env.local", "../.env"].map(
    (path) => fileURLToPath(new URL(path, import.meta.url)),
  ),
});

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? "",
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  emailTransport: process.env.EMAIL_TRANSPORT ?? "resend",
  gmailAddress: process.env.GMAIL_ADDRESS ?? "",
  gmailAppPassword: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") ?? "",
  gmailClientId: process.env.GMAIL_CLIENT_ID ?? "",
  gmailClientSecret: process.env.GMAIL_CLIENT_SECRET ?? "",
  gmailRefreshToken: process.env.GMAIL_REFRESH_TOKEN ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "Meterline <reports@meterline.app>",
  /** Public URL of the deployed React app (Vercel). Used for CTAs. */
  publicBaseUrl: (process.env.PUBLIC_BASE_URL ?? "http://localhost:5173").replace(
    /\/$/,
    "",
  ),
  /** Public URL of this API server (Render). Used for /report/:id and /api/og/:id links. */
  serverPublicUrl: (
    process.env.SERVER_PUBLIC_URL ?? "http://localhost:4000"
  ).replace(/\/$/, ""),
  llmDailySpendCapUsd: Number(process.env.LLM_DAILY_SPEND_CAP_USD ?? 5),
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  nodeEnv: process.env.NODE_ENV ?? "development",
};
