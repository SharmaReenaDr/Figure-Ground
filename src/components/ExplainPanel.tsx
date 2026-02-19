"use client";

import { useState } from "react";
import type { PaperFigure } from "@/types/paper";

interface ExplainPanelProps {
  figure: PaperFigure | null;
  explanation: Record<string, unknown> | null;
  loading: boolean;
  error?: string | null;
}

export function ExplainPanel({ figure, explanation, loading, error }: ExplainPanelProps) {
  if (!figure) {
    return (
      <div className="rounded border border-neutral-200 dark:border-neutral-800 p-6 text-sm text-neutral-500">
        Click a figure to see its explanation here.
      </div>
    );
  }
  if (loading) {
    return (
      <div className="rounded border border-neutral-200 dark:border-neutral-800 p-6 text-sm text-neutral-500">
        Loading explanation…
      </div>
    );
  }
  if (!explanation) {
    return (
      <div className="rounded border border-neutral-200 dark:border-neutral-800 p-6 text-sm text-neutral-500">
        {error || "No explanation available yet."}
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded border border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20 p-6 text-sm">
        <p className="text-red-700 dark:text-red-300 font-medium mb-2">{error}</p>
        <dl className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          {explanation.what_it_contains != null ? (
            <div>
              <dt className="font-medium text-neutral-700 dark:text-neutral-300">Details</dt>
              <dd>{String(explanation.what_it_contains)}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    );
  }
  const [showVerification, setShowVerification] = useState(false);
  const spans = (explanation.evidence_spans as { source_type: string; section_id: string; chunk_id: string }[] | undefined) ?? [];

  return (
    <div className="rounded border border-neutral-200 dark:border-neutral-800 p-6">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold">{figure.fig_id}</h3>
        <button
          type="button"
          onClick={() => setShowVerification(!showVerification)}
          className="text-xs text-neutral-500 hover:underline"
        >
          {showVerification ? "Hide" : "Show"} verification (evidence spans)
        </button>
      </div>
      <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">{figure.caption}</p>
      {showVerification && spans.length > 0 ? (
        <div className="mb-4 p-2 bg-neutral-100 dark:bg-neutral-800 rounded text-xs">
          <strong>Evidence spans backing this explanation:</strong>
          <ul className="mt-1 list-disc list-inside">
            {spans.map((s, i) => (
              <li key={i}>{s.source_type} — {s.section_id} / {s.chunk_id}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">What it contains</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.what_it_contains ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Experimental context</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.experimental_context ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Key trend</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.key_trend ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Author conclusion</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.author_conclusion ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Supported vs not</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.supported_vs_not ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Pitfalls</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.pitfalls ?? "—")}</dd>
        </div>
        <div>
          <dt className="font-medium text-neutral-700 dark:text-neutral-300">Confidence</dt>
          <dd className="text-neutral-600 dark:text-neutral-400">{String(explanation.confidence ?? "—")}</dd>
        </div>
      </dl>
    </div>
  );
}
