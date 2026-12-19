# Tests

Run `npm install`, then `npm run build -w shared` and `npm test` from the root. Run `npm run lint` and `npm run typecheck` for the other CI checks.

## shared/test/engine.test.ts

- computes plain list-price cost correctly.
- applies cache discount only to the prefix share.
- applies batch multiplier to the batchable share.
- ignores caching for providers without cache pricing.
- recommends a cheaper qualifying model and reports positive savings.
- reconciles the four self-serve levers and independent totals across every catalog model, task, quality choice and 0/50/100% shares; commitment remains separate.
- respects the frontier quality bar — never recommends below tier 3.
- returns top 3 options all from the qualifying pool first.
- committed capacity is exactly 20% of list-price spend and is kept separate from self-serve savings.
- zero-token workloads have no artificial costs; historical reports are adjusted without repricing and conversion is idempotent.
- aggregates multiple lines without cross-line interference.
- flags already-efficient workloads honestly.

## shared/test/schemas.test.ts

- accepts a well-formed intake result.
- rejects output with an invalid task type.
- rejects shares outside 0..1 and absurd volumes.
- rejects empty line arrays and missing inference metadata.
- rejects unsupported model/provider pairs, invalid inferred paths and mismatched values.
- validates the HTTP result, including manual fallback.
- accepts boundary values.

## server/test/reports.test.ts

- save a report and fetch its public version without lead details.

The report route test checks that public retrieval excludes lead details. Live database and Gmail delivery still require deployment verification.

## Additions

- `shared/test/usageCsv.test.ts` verifies quoted exports, request-weighted token averages, and rejection of retired model IDs.
- `server/test/openrouter.test.ts` verifies dynamic free-router requests with zero-price limits, schema-validated outputs with inference annotations, and fallback on quota exhaustion, invalid JSON, disabled AI, and provider timeouts.
- `server/test/email.test.ts` verifies provider acceptance, rejection, and network failure without sending real email.

Run these with `npm test` after building the shared package. Live inference, CSV export variants, alert scheduling and delivery, and the deployed widget still require end-to-end verification.

