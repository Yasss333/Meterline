import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchPublicReport, type PublicReport } from "../lib/api";
import { METERLINE_CALL_SAVINGS_THRESHOLD } from "@meterline/shared";
import { Results } from "../components/Results";

/** Shared report with an opt-in call request. Saved contact details stay private. */
export default function SharedReport() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const [report, setReport] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchPublicReport(id)
      .then(setReport)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">Report not found</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link to="/calculator" className="mt-6 inline-block text-brand-400 underline">Run a new analysis →</Link>
      </div>
    );
  }
  if (!report) {
    return <div className="py-24 text-center text-muted">Loading report…</div>;
  }

  const startCallRequest = searchParams.get("talk") === "1" &&
    report.results.totals.savingsMonthly > METERLINE_CALL_SAVINGS_THRESHOLD;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link to="/" className="text-sm text-muted hover:text-ink">← Calibarate</Link>
        <span className="text-xs text-muted">Public report · anyone with the link can view it</span>
      </div>
      <Results report={report.results} workload={report.workload} readOnly={!startCallRequest} startCallRequest={startCallRequest} />
    </div>
  );
}
