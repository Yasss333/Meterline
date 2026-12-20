# Calibarate

Calibarate estimates LLM API costs and shows engineering teams where model selection, caching, batching, and routing could reduce their bills. Teams can compare scenarios before changing production traffic and optionally save a shareable report.

[Live calculator](https://meterline-plum.vercel.app/calculator) · [Sample public report](https://meterline-api.onrender.com/report/0e847259-190b-42e2-ac53-88055fd98a16) · [API health](https://meterline-api.onrender.com/api/health)

## Screenshots and demo

[Watch the 23-second mobile walkthrough](docs/calibarate-walkthrough.mp4). It scrolls through captures of the deployed landing page, workload editor, and public results. Select any screenshot for the full page.

| Landing page | Workload calculator | Public report |
| --- | --- | --- |
| [<img src="docs/screenshots/landing-preview.jpg" alt="Calibarate landing page and savings preview" width="240">](docs/screenshots/landing-mobile.webp) | [<img src="docs/screenshots/calculator-preview.jpg" alt="Calculator with plain-English intake and editable workloads" width="240">](docs/screenshots/calculator-mobile.webp) | [<img src="docs/screenshots/report-preview.jpg" alt="Shared Calibarate report with spend and savings estimates" width="240">](docs/screenshots/report-mobile.webp) |

## Lighthouse mobile audit

Measured on the live site on December 19, 2026 with Lighthouse 13.9.1, default simulated mobile settings, and one navigation run per URL in each round. The assignment targets Performance ≥85, Accessibility ≥90, and Best Practices ≥90.

| Page | Performance before → after | Accessibility | Best Practices | SEO | Reports |
| --- | ---: | ---: | ---: | ---: | --- |
| Landing page | 75 → 89 | 95 | 100 | 100 | [Before](docs/lighthouse/landing.html) · [After](docs/lighthouse/landing-optimized.html) |
| Workload calculator | 78 → 91 | 98 | 100 | 100 | [Before](docs/lighthouse/calculator.html) · [After](docs/lighthouse/calculator-optimized.html) |
| Public sample report | 99 → 97 | 100 | 96 | 100 | [Before](docs/lighthouse/report.html) · [After](docs/lighthouse/report-optimized.html) |

#### Landing page

[![Mobile Lighthouse landing page scorecard: Performance 89, Accessibility 95, Best Practices 100, SEO 100](docs/lighthouse/landing-optimized.png)](docs/lighthouse/landing-optimized.html)

#### Workload calculator

[![Mobile Lighthouse calculator scorecard: Performance 91, Accessibility 98, Best Practices 100, SEO 100](docs/lighthouse/calculator-optimized.png)](docs/lighthouse/calculator-optimized.html)

#### Public report

[![Mobile Lighthouse public report scorecard: Performance 97, Accessibility 100, Best Practices 96, SEO 100](docs/lighthouse/report-optimized.png)](docs/lighthouse/report-optimized.html)

The frontend loads each route on demand and defers results code until calculation. The results breakdown uses lightweight bars with visible amounts, and analytics starts on first interaction. Landing-page Total Blocking Time fell from 1,170 ms to 390 ms and calculator blocking fell from 1,030 ms to 360 ms. These are lab measurements and can vary between runs.

## Quick start

Requires Node.js 20 or newer. From the repository root, copy `.env.example` to `.env` and leave integrations blank until you have real credentials. Clear the example `DATABASE_URL` for an in-memory local session, or supply a Neon connection string and run `npm run db:migrate` for persistent reports.

```sh
npm ci
npm run build -w shared
npm run dev:server
```

Run `npm run dev:client` in a second terminal and open [the local app](http://localhost:5173). Manual calculation works without a provider key. Set `GROQ_API_KEY` for primary AI intake and `OPENROUTER_API_KEY` for fallback. Run `npm test`, `npm run typecheck`, and `npm run lint` from the root.

## Deploy

- **Vercel frontend.** Install from the repository root, run `npm run build -w shared && npm run build -w client`, and publish `client/dist`. Set `VITE_API_URL` to the public API base URL. The checked-in Vercel configuration handles calculator and report routes.
- **Render backend.** Set build command `npm ci --include=dev && npm run build -w shared && npm run build -w server`, start command `npm run start -w server`, and health path `/api/health`. Provide the Neon database URL, the frontend origin in `CLIENT_ORIGIN` and `PUBLIC_BASE_URL`, and the public backend origin in `SERVER_PUBLIC_URL`.
- **Report delivery.** Set `EMAIL_TRANSPORT=resend`, `RESEND_API_KEY`, and `EMAIL_FROM` to a verified sender in the server environment. [Email setup](EMAIL_SETUP.md)

## Decisions

1. Use React and Vite for the interactive calculator and a separate Express API so provider credentials stay on the server.
2. Use a shared deterministic engine so identical inputs yield reproducible estimates.
3. Use an LLM for intake with manual entry available so parsing failures do not block the calculator.
4. Show results before asking for email so the lead form does not gate the calculation.
5. Recompute saved reports server-side and use a public projection to keep lead details out of shared reports.

See [ARCHITECTURE.md](ARCHITECTURE.md), [TESTS.md](TESTS.md), and [BUILD_LOG.md](BUILD_LOG.md).

## Embed the calculator

Load the widget script from the deployed frontend. It inserts a calculator iframe and a link for opening it in a new tab.

```html
<script src="https://meterline-plum.vercel.app/calibarate-widget.js" defer></script>
```

## Optional features

The CSV importer processes a single month of model totals locally and asks users to review imported assumptions. See the [AWS and GCP CSV export guide](CLOUD_USAGE_IMPORT.md) and [synthetic sample](client/public/samples/cloud-usage.csv). You can enter your billed spend separately for a private comparison with the list-price estimate. Live model comparisons are marked upcoming while provider access is arranged. Estimated cost and quality comparisons are available in every report.

Apply the database migration before accepting price-alert subscriptions or call requests. The existing price-alert dry run compares saved workloads with the deployed catalog. Do not enable `--send` until legacy savings baselines are migrated and notification behavior verified. See [FUTURE_LOG.md](FUTURE_LOG.md) for the planned weekly source-monitoring architecture. Call requests are recorded in `reports.call_requested` for follow-up. The launch post is a draft in `LAUNCH_POST.md`.


## Calculation and analytics

Headline savings are independent of Meterline. The assumed 20% committed-capacity discount applies to the list-price cost of the current workload. The reported offer estimate is 80% of that baseline and is shown as a standalone scenario. See [COST_ENGINE_AUDIT.md](COST_ENGINE_AUDIT.md).

Google Tag Manager container `GTM-NJ6Q6Z4H` loads on the first pointer, keyboard, or scroll interaction. Visits with no interaction are excluded. Configure the GA4 Google tag with your `G-...` measurement ID inside GTM, publish the container, and verify page views in GA4 Realtime/DebugView. Do not add a duplicate direct GA4 tag. Avoid sending lead details, workload descriptions or report identifiers to analytics; configure URL redaction where needed. No measurement ID or GA4 delivery confirmation is stored here.

## Environment variables

| Variable | Location and purpose |
| --- | --- |
| `PORT`, `NODE_ENV` | Server runtime |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon storage and migration |
| `OPENROUTER_API_KEY` | Server-only free intake/comparison |
| `GROQ_API_KEY` | Server-only primary intake |
| `EMAIL_TRANSPORT`, `RESEND_API_KEY`, `EMAIL_FROM` | Email provider and verified sender |
| `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD` | Optional local SMTP |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | Optional Gmail HTTPS API |
| `CLIENT_ORIGIN`, `PUBLIC_BASE_URL`, `SERVER_PUBLIC_URL` | CORS and public links |
| `VITE_API_URL` | Public frontend API base URL (not a secret) |

Production intake tries Groq GPT-OSS 20B, OpenRouter Free, then Llama 3.1 8B on OpenRouter. The general OpenRouter fallback requires zero-price routes. The pinned Llama fallback has a separate price ceiling. Keep provider keys in the backend environment.
