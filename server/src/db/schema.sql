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
