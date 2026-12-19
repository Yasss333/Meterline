# Calibrate

Calibrate estimates LLM API costs and shows engineering teams where model selection, caching, batching, and routing could reduce their bills. Teams can compare scenarios before changing production traffic and optionally save a shareable report.

## Quick start

Requires Node.js 20 or newer. Run from the repository root.

```sh
npm install
npm run build -w shared
npm run dev:server
```

In another terminal, run `npm run dev:client` and open http://localhost:5173. Start from `.env.example`. Manual input works without an OpenRouter key. For durable reports set `DATABASE_URL` and run `npm run db:migrate`. Configure `OPENROUTER_API_KEY` for text intake and see [EMAIL_SETUP.md](EMAIL_SETUP.md) for report delivery.

## Deploy

Build the Vercel frontend with `npm run build -w client` and publish `client/dist` from the repository root. Set `VITE_API_URL` to the backend URL and configure an SPA rewrite for browser routes. On Render, build with `npm install && npm run build -w shared && npm run build -w server` and start with `npm run start -w server`. Set `CLIENT_ORIGIN` and `PUBLIC_BASE_URL` to the frontend origin and `SERVER_PUBLIC_URL` to the public backend URL. Configure the database and Gmail API environment on Render.

## Screenshots, demo video, and deployed URL

Pending verified deployment and capture. Add three screenshots covering intake, editable workload, and results, followed by the demo video and live URL.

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
<script src="https://YOUR-FRONTEND/calibarate-widget.js" defer></script>
```

## Optional features

The CSV importer processes a single month of model totals locally and asks users to review imported assumptions. Live spot-checks are a separately labeled sample comparison between two supported free OpenRouter models.

Apply the database migration before accepting price-alert subscriptions or call requests. The existing price-alert dry run compares saved workloads with the deployed catalog. Do not enable `--send` until legacy savings baselines are migrated and notification behavior verified. See [FUTURE_LOG.md](FUTURE_LOG.md) for the planned weekly source-monitoring architecture. Call requests are recorded in `reports.call_requested` for follow-up. The launch post is a draft in `LAUNCH_POST.md`.


## Calculation and analytics

Headline savings are independent of Meterline. The assumed 20% committed-capacity discount applies to the remaining optimized spend and is shown separately. See [COST_ENGINE_AUDIT.md](COST_ENGINE_AUDIT.md).

Google Tag Manager container `GTM-NJ6Q6Z4H` is already installed. Configure the GA4 Google tag with your `G-...` measurement ID inside GTM, publish the container, and verify page views in GA4 Realtime/DebugView. Do not add a duplicate direct GA4 tag. Avoid sending lead details, workload descriptions or report identifiers to analytics; configure URL redaction where needed. No measurement ID or GA4 delivery confirmation is stored here.

## Environment variables

| Variable | Location and purpose |
| --- | --- |
| `PORT`, `NODE_ENV` | Server runtime |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Neon storage and migration |
| `OPENROUTER_API_KEY` | Server-only free intake/comparison |
| `EMAIL_TRANSPORT`, `RESEND_API_KEY`, `EMAIL_FROM` | Email provider and verified sender |
| `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD` | Optional local SMTP |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | Optional Gmail HTTPS API |
| `CLIENT_ORIGIN`, `PUBLIC_BASE_URL`, `SERVER_PUBLIC_URL` | CORS and public links |
| `VITE_API_URL` | Public frontend API base URL (not a secret) |

Groq and Velona AI fallback are not yet wired into this version. Do not add their keys to the frontend or commit them. Rotate any key shared outside your secret manager.
