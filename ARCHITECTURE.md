# Architecture

```mermaid
flowchart TD
  V[Visitor] --> UI[React / Vite on Vercel]
  UI --> Manual[Manual form or local CSV import]
  UI --> API[Express API on Render]
  API --> Limits[Schema validation and quota counters]
  Limits --> OR[Groq then OpenRouter then Llama]
  OR --> Review[Validated editable fields and inferred values]
  OR -->|Failure or quota| Manual
  Manual --> Review
  Review --> Calc[Deterministic shared TypeScript engine]
  API --> Calc
  Calc --> Result[Self-serve report and separate commitment scenario]
  Result --> Lead[Optional lead form]
  Lead --> API
  API --> DB[(Neon PostgreSQL)]
  API --> Mail[Transactional report email]
  DB --> Public[Public projection and dynamic OG image]
  Public --> V
```

## Workload to report

Manual and CSV inputs do not require AI; CSV parsing runs locally. `POST /api/intake` accepts 10–4,000 characters and sends the description and catalog to Groq GPT-OSS 20B, falling back to `openrouter/free` and then the pinned Llama 3.1 8B endpoint. Validate JSON against the shared schema, reject unknown catalog IDs, mark inferred values, then let the user review and edit. On invalid output, missing configuration or timeout, return manual fallback. Comparison is optional, free-only, and separate from calculation. It cannot guarantee that all catalog models have free endpoints; unavailable models are shown without substitute answers.

`POST /api/calculate` validates the workload and computes list-price baseline then model selection, caching, batch and routing. The separate committed-capacity scenario takes 20% off the stored list-price baseline; see COST_ENGINE_AUDIT.md. The result is independent of LLM availability. `POST /api/reports` recomputes on the server, persists the snapshot and optional lead details, and attempts transactional email. Public routes expose only report ID, workload, results and creation time; social preview images are generated server-side. Historical combined-discount snapshots are separated when read without repricing. Local memory is for development only.

## Stack and decisions

React/Vite provides the responsive wizard; Express isolates credentials and I/O; shared TypeScript gives consistent schemas and deterministic math; Neon provides persistent reports and atomic quota state. Gmail HTTPS is an option on Render, Gmail SMTP locally, or Resend with a verified sender. Vercel serves the static frontend. Google Tag Manager is embedded in the frontend; configure GA4 through its container without sending workload text, email, company or private lead fields as analytics events.

## Boundaries and limits

10 intake, 2 comparison and 5 lead requests per IP per UTC hour; max 100 outbound LLM attempts/day across intake and comparison. Intake has a 36-second overall deadline and 2,000-token output cap. Comparisons use exact eligible free endpoints with their own timeout and 512-token cap. OpenRouter Free and comparisons enforce zero-price routing. The pinned [Llama 3.1 8B](https://openrouter.ai/meta-llama/llama-3.1-8b-instruct) fallback caps input at $0.10 and output at $0.20 per million tokens with no per-request fee. At its 131,072-token context and 2,000-token output cap, 100 Llama attempts cost under $1.36 at these ceilings. See the Groq spend calculation in SECURITY.md. See SECURITY.md and PROMPTS.md.

## At 10,000 reports per day

Keep calculations synchronous, queue report delivery durably with idempotency and backoff, retain indexed report snapshots, cache public projections and OG images, and monitor queue delay, API latency, error rates and quota exhaustion. Share rate-limit state across instances and load-test burst capacity. Budget paid inference atomically before dispatch if ever enabled; fail closed. A proposed weekly pricing monitor is in FUTURE_LOG.md, not a running job.
