# Architecture

```mermaid
flowchart TD
  Visitor["Visitor"] --> React["React and Vite"]
  React --> Express["Express API"]
  Express --> OpenRouter["OpenRouter text intake"]
  Express --> Engine["Shared TypeScript cost engine"]
  Express --> Neon["Neon Postgres"]
  Express --> Mail["Report email provider"]
  Express --> Share["Public report and preview"]
```

## From workload to report

The visitor enters a workload manually or submits prose to `POST /api/intake`. Express validates it, calls OpenRouter for structured extraction, validates the returned JSON, and returns editable lines with inferred fields. The browser can fall back to manual entry. `POST /api/calculate` validates the workload and runs the TypeScript engine against the catalog. The engine applies model selection, caching, batching, routing, and the assumed committed discount in sequence.

After showing the report, the browser can send optional lead information to `POST /api/reports`. The API recomputes results, persists the report and lead details, and attempts delivery. Share routes render a public projection. Local development can use the in-memory store. Durable links depend on Postgres.

## Stack and limits

React and Vite support the interactive wizard. Express keeps secrets and integration logic server-side. The shared workspace holds schemas, tests, and reproducible cost math. Neon supplies managed persistence. OpenRouter handles text intake. Gmail API uses HTTPS on Render, and Nodemailer SMTP is available locally.

The intake endpoint validates 10–4,000 characters and limits requests to 10 per IP per hour. Intake uses a free model with a zero-price filter on prompt tokens, completion tokens, and request fees. It has a 36-second overall deadline and a 2,000-token output limit. Manual entry is available if no free endpoint is available or the provider rejects the request.

## At 10,000 reports per day

Keep calculation synchronous and move delivery to a durable queue with idempotency keys and backoff. Share rate-limit state across API instances. If paid intake is ever added, reserve its daily budget atomically before dispatch. Monitor queue delay, provider latency, cost per intake, and public report latency. Cache public projections by report ID and index the database for retrieval and retention. Load test burst capacity separately from the daily average.

## Abuse protection

See [SECURITY.md](SECURITY.md) for persistent quotas, zero-price policy, user fallback and deployment verification.
