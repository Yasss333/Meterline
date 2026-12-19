# Future roadmap

## Weekly provider price monitoring (planned; not implemented)

Prices can change at any time. A weekly review is a practical initial freshness target, not a guarantee. Use a scheduled Render Cron Job (weekly Monday UTC), not an in-process timer on a sleeping/restarting web service.

```mermaid
flowchart LR
  Cron[Weekly scheduled job] --> Fetch[Fetch official provider price sources]
  Fetch --> Parse[Normalize model IDs and USD per million tokens]
  Parse --> Validate[Validate schema and detect changes]
  Validate --> Review[Human review of source evidence]
  Review --> PR[Versioned catalog and source-doc PR]
  PR --> CI[Regression tests and CI]
  CI --> Deploy[Deploy approved catalog]
  Deploy --> Alerts[Dry-run opted-in workload recalculation]
```

Store source URL, fetched timestamp, model ID, unit, price band, cache read/write and batch rules with a content hash. Prefer public structured official endpoints, then documented HTML parsers. Fail closed on missing data, changed markup, currency ambiguity or unsupported units; do not overwrite known prices with zero. Keep the last validated catalog and flag stale data. Review diffs against official pricing evidence, including new/retired models, then commit catalog and PRICING_SOURCES.md together. Run cost and schema regression tests before deployment. Log job failures and alert the maintainer rather than silently changing rates.

The existing price-alert script compares saved opted-in workloads against the deployed catalog; it does not fetch provider prices. Before enabling sending, migrate legacy combined-savings baselines to self-serve, add a meaningful change threshold and cooldown, ensure unsubscribe and idempotency, and verify delivery in dry-run mode. Keep original reports immutable as pricing snapshots. No cron job, automatic scraping or automatic sends are enabled by this document.
