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

Apply the database migration before accepting price-alert subscriptions or call requests. Price alerts compare saved workloads with the deployed pricing catalog. Run `node server/dist/priceAlerts.js` from the repository root for a dry run. A scheduled job can run the same command with `--send` after the database migration and Resend are configured. Schedule only one job instance. Call requests are recorded in `reports.call_requested` for follow-up. The launch post is a draft in `LAUNCH_POST.md`.
