# Tests

Install dependencies with `npm ci`. Run `npm run build -w shared` and then `npm test`. Run `npm run typecheck`, `npm run lint`, and `npm run build` for the remaining local checks. GitHub CI runs these checks on pushes to `main`.

| Test file | Cases | What it covers |
| --- | ---: | --- |
| `shared/test/engine.test.ts` | 21 | List-price math, cache eligibility and zero unverified savings, cache-hit pricing, batch eligibility, Groq batch/cache exclusion, long-context pricing, no time-of-day discount as batch, catalog IDs, cheaper qualifying models, savings reconciliation without double-counting, zero usage, routing explanation, frontier quality, ranked options, separate 20% list-price commitment, multiple lines, low-savings wording, and historical reports. |
| `shared/test/schemas.test.ts` | 7 | Valid intake, invalid task types, bounds, empty workloads, missing inference metadata, unsupported model/provider combinations, invalid inference paths or values, HTTP fallback shape, and boundary values. |
| `shared/test/usageCsv.test.ts` | 6 | Request-weighted aggregation, unsupported models, zero token averages, malformed quoting and row length, 100,000-row import, and size/aggregate limits. |
| `server/test/openrouter.test.ts` | 6 | Valid bounded free-router extraction, quota exhaustion, invalid completions, disabled AI, timeout without partial data, and the ordered Groq → OpenRouter Free → Llama fallback. Provider responses are simulated. |
| `server/test/reports.test.ts` | 1 | Save and retrieve a report, reconcile commitment and independent savings, verify money formatting, candidate quality checks and routing disclosures, keep lead fields private, check the high-savings call link, and serve an Open Graph image. The default run uses in-memory storage. |
| `server/test/email.test.ts` | 3 | Mock email acceptance with canonical report link, provider rejection, and network failure. |

The suite contains **44 automated tests**. It exceeds the brief's minimum of eight tests, including five engine tests and two LLM validation tests. Engine reconciliation verifies that the four self-serve levers sum to headline savings and that the list-price commitment stays separate.

## Manual checks and evidence

- **Final live smoke test:** The deployed intake extracted a synthetic Claude workload with 200,000 monthly requests, 2,000 input tokens, and 400 output tokens per request. The live calculator returned $3,200.00 list-price spend, $844.80 optimized spend, and a separate $640.00 Meterline discount. The download endpoint served the sample CSV, and the existing public report showed a quality check and sharing notice.
- **Production intake:** Synthetic single- and two-model descriptions parsed via Groq on Render and calculated successfully. See [the intake failure and rerun](PROMPTS.md#unsuccessful-iteration-and-deployed-rerun).
- **CSV import:** Uploaded the cloud sample and checked the two aggregated rows, weighted token counts, private billed amount, and exact list-price estimate. See [Day 6](BUILD_LOG.md#day-6--2026-12-20).
- **Model comparison:** The app shows estimated cost, catalog quality tiers, and task-specific checks. Live provider output comparisons are marked upcoming. The brief treats live spot-checks as a bonus. The intake regression and engine tests do not establish equivalent model quality or customer conversion lift.
- **Deployment:** The automated report and email tests verify response behavior. A final inbox receipt and real cloud-account exports still require live verification.
