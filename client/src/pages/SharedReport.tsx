import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchPublicReport, type PublicReport } from "../lib/api";
import { Results } from "../components/Results";

/** Read-only shared report view. Email/company are stripped server-side. */
export default function SharedReport() {
  const { id } = useParams<{ id: string }>();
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
        <p className="mt-2 text-slate-400">{error}</p>
        <Link to="/" className="mt-6 inline-block text-brand-400 underline">Run a new analysis →</Link>
      </div>
    );
  }
  if (!report) {
    return <div className="py-24 text-center text-slate-400">Loading report…</div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">← Meterline</Link>
        <span className="text-xs text-slate-500">Shared report · no personal data</span>
      </div>
      <Results report={report.results} workload={report.workload} />
    </div>
  );
}
