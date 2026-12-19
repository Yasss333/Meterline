-- Meterline LLM Cost Optimizer — reports table
CREATE TABLE IF NOT EXISTS reports (
  id            UUID PRIMARY KEY,
  email         TEXT,
  company       TEXT,
  role          TEXT,
  spend_band    TEXT,
  workload_json JSONB NOT NULL,
  results_json  JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports (created_at DESC);

ALTER TABLE reports ADD COLUMN IF NOT EXISTS price_alert_token UUID;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS last_alert_savings_cents BIGINT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS call_requested BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS reports_price_alert_token_idx ON reports (price_alert_token) WHERE price_alert_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS abuse_counters (counter_key TEXT NOT NULL, bucket BIGINT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (counter_key, bucket));
