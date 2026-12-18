# Tests

Run `npm install`, then `npm run build -w shared` and `npm test` from the root. Run `npm run lint` and `npm run typecheck` for the other CI checks.

## shared/test/engine.test.ts

- computes plain list-price cost correctly.
- applies cache discount only to the prefix share.
- applies batch multiplier to the batchable share.
- ignores caching for providers without cache pricing.
- recommends a cheaper qualifying model and reports positive savings.
- never double-counts levers: lever savings sum <= total savings.
- respects the frontier quality bar — never recommends below tier 3.
- returns top 3 options all from the qualifying pool first.
- committed capacity is exactly 20% of pre-commit spend.
- aggregates multiple lines without cross-line interference.
- flags already-efficient workloads honestly.

## shared/test/schemas.test.ts

- accepts a well-formed intake result.
- rejects output with an invalid task type.
- rejects shares outside 0..1 and absurd volumes.
- rejects empty line arrays and applies defaults.
- accepts boundary values.

## server/test/reports.test.ts

- save a report and fetch its public version without lead details.

The report route test checks that public retrieval excludes lead details. Live database and Gmail delivery still require deployment verification.

### Client theme

- `client/test/theme.test.mjs`: tests first-visit system preference, remembered theme overriding the OS, unavailable storage, and text/control color contrast in both palettes. Run `node --test client/test/theme.test.mjs` (also in CI). These are token-level checks, not a full rendered accessibility audit.
