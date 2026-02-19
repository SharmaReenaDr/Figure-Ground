"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import type { PaperJSON, PaperFigure } from "@/types/paper";
import { DEFAULT_VISUAL_PRESETS } from "@/config/visual-presets";
import { FigureList } from "./FigureList";
import { ExplainPanel } from "./ExplainPanel";

interface PaperWorkspaceProps {
  paperId: string;
  paperJson: PaperJSON | null;
  paperStatus: string;
  loadError?: string | null;
  onNewPaper: () => void;
  onRefetch?: () => void;
}

export function PaperWorkspace({ paperId, paperJson, paperStatus, loadError, onNewPaper, onRefetch }: PaperWorkspaceProps) {
  const [selectedFig, setSelectedFig] = useState<PaperFigure | null>(null);
  const [reparseLoading, setReparseLoading] = useState(false);
  const [reparseError, setReparseError] = useState<string | null>(null);
  const [explanationMode, setExplanationMode] = useState<"scientist" | "nonscientist">("scientist");
  const [explanation, setExplanation] = useState<Record<string, unknown> | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [visualPresetId, setVisualPresetId] = useState<string>("default");

  useEffect(() => {
    if (!paperId) return;
    fetch(`/api/papers/${paperId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((meta) => {
        const preset = (meta as { visual_preset_id?: string })?.visual_preset_id;
        if (preset) setVisualPresetId(preset);
      })
      .catch(() => {});
  }, [paperId]);

  const handleSelectFigure = useCallback(
    async (fig: PaperFigure) => {
      setSelectedFig(fig);
      setExplanation(null);
      setExplainError(null);
      setExplainLoading(true);
      try {
        const res = await fetch(`/api/papers/${paperId}/explain-figure`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fig_id: fig.fig_id, mode: explanationMode }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setExplainError(data.error || "Could not load explanation.");
          setExplanation({
            what_it_contains: data.error || "Error loading explanation.",
            experimental_context: "—",
            key_trend: "—",
            author_conclusion: "—",
            supported_vs_not: "—",
            pitfalls: "—",
            confidence: "Low",
            evidence_spans: [],
          });
          return;
        }
        if (data.cached && data.explanation_json) {
          setExplanation(data.explanation_json as Record<string, unknown>);
        } else if (data.job_id) {
          const poll = async () => {
            const r = await fetch(`/api/papers/${paperId}/figures/${fig.fig_id}/explanation`);
            if (r.status === 200) {
              const d = await r.json();
              if (d.explanation_json) setExplanation(d.explanation_json as Record<string, unknown>);
              return;
            }
            setTimeout(poll, 1500);
          };
          await poll();
        } else if (data.explanation_json) {
          setExplanation(data.explanation_json as Record<string, unknown>);
        } else {
          setExplanation(getMockExplanation(fig));
        }
      } catch {
        setExplainError("Network error.");
        setExplanation({
          what_it_contains: "Network error. Try again.",
          experimental_context: "—",
          key_trend: "—",
          author_conclusion: "—",
          supported_vs_not: "—",
          pitfalls: "—",
          confidence: "Low",
          evidence_spans: [],
        });
      } finally {
        setExplainLoading(false);
      }
    },
    [paperId, explanationMode]
  );

  const isParsing = paperStatus === "parsing" || paperStatus === "uploaded";
  const hasNoData = !paperJson && isParsing;

  return (
    <div className="flex flex-col gap-6">
      {paperStatus === "failed" && (
        <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2 text-sm text-red-800 dark:text-red-200">
          Parsing failed. You can still try exporting a placeholder or start a new paper.
        </div>
      )}
      {isParsing && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 px-4 py-2 text-sm text-amber-800 dark:text-amber-200">
          Parsing paper… Figures and methods will appear here when ready.
        </div>
      )}
      {paperStatus === "parsed" && (
        <div className="rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 sm:p-5">
          <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400 mb-3">Choose how to view your paper</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/paper/${paperId}/story`}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white px-4 py-2.5 text-sm font-medium hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              Webflow Story
            </Link>
            <Link
              href={`/paper/${paperId}/presentation`}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 dark:bg-violet-500 text-white px-4 py-2.5 text-sm font-medium hover:bg-violet-700 dark:hover:bg-violet-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
              Presentation
            </Link>
            <Link
              href={`/paper/${paperId}/summary`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 dark:bg-amber-500 text-white px-4 py-2.5 text-sm font-medium hover:bg-amber-700 dark:hover:bg-amber-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>
              Quick Summary
            </Link>
            <Link
              href={`/paper/${paperId}/chat`}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 text-white px-4 py-2.5 text-sm font-medium hover:bg-emerald-700 dark:hover:bg-emerald-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              Chat with PDF
            </Link>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            {paperJson?.metadata?.title ?? "Paper"}
          </h2>
          <p className="text-sm text-neutral-500">
            Status: {paperStatus} · All outputs on this screen
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {paperStatus === "parsed" && (
            <>
              <span className="text-sm text-neutral-500 dark:text-neutral-400">Visual style:</span>
              <select
                value={visualPresetId}
                onChange={async (e) => {
                  const v = e.target.value;
                  setVisualPresetId(v);
                  try {
                    await fetch(`/api/papers/${paperId}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ visual_preset_id: v || null }),
                    });
                  } catch {
                    // ignore
                  }
                }}
                className="text-sm rounded border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-2 py-1"
              >
                {DEFAULT_VISUAL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </>
          )}
          {onRefetch && paperStatus === "parsed" && (
            <button
              type="button"
              disabled={reparseLoading}
              onClick={async () => {
                setReparseError(null);
                setReparseLoading(true);
                try {
                  const res = await fetch(`/api/papers/${paperId}/reparse`, { method: "POST" });
                  const data = await res.json().catch(() => ({}));
                  if (!res.ok) {
                    setReparseError(data.error || "Re-parse failed");
                    return;
                  }
                  onRefetch();
                } catch {
                  setReparseError("Network error");
                } finally {
                  setReparseLoading(false);
                }
              }}
              className="text-sm px-3 py-1.5 rounded border border-neutral-300 dark:border-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-50"
            >
              {reparseLoading ? "Re-parsing…" : "Re-parse to extract figures"}
            </button>
          )}
          {reparseError && <span className="text-sm text-red-600 dark:text-red-400">{reparseError}</span>}
          <Link
            href={`/paper/${paperId}/story`}
            className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline"
          >
            View as Webflow story
          </Link>
          <button
            type="button"
            onClick={onNewPaper}
            className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline"
          >
            New paper
          </button>
        </div>
      </div>

      {hasNoData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded border border-neutral-200 dark:border-neutral-800 p-6 h-64 bg-neutral-100/50 dark:bg-neutral-800/30 animate-pulse" />
          <div className="lg:col-span-2 rounded border border-neutral-200 dark:border-neutral-800 p-6 h-64 bg-neutral-100/50 dark:bg-neutral-800/30 animate-pulse" />
        </div>
      )}

      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 ${hasNoData ? "hidden" : ""}`}>
        <div className="lg:col-span-1">
          <FigureList
            figures={paperJson?.figures ?? []}
            selectedFig={selectedFig}
            onSelect={handleSelectFigure}
            paperId={paperId}
          />
        </div>
        <div className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-medium">Explanation mode:</span>
            <button
              type="button"
              onClick={() => setExplanationMode("scientist")}
              className={`text-sm px-2 py-1 rounded ${explanationMode === "scientist" ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900" : "bg-neutral-100 dark:bg-neutral-800"}`}
            >
              Scientist
            </button>
            <button
              type="button"
              onClick={() => setExplanationMode("nonscientist")}
              className={`text-sm px-2 py-1 rounded ${explanationMode === "nonscientist" ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900" : "bg-neutral-100 dark:bg-neutral-800"}`}
            >
              Non-scientist
            </button>
          </div>
          <ExplainPanel
            figure={selectedFig}
            explanation={explanation}
            loading={explainLoading}
            error={explainError}
          />
        </div>
      </div>

      {paperJson && paperJson.methods.length > 0 && (
        <div className="rounded border border-neutral-200 dark:border-neutral-800 p-4">
          <h3 className="text-sm font-semibold mb-2">Methods pipeline</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm text-neutral-700 dark:text-neutral-300">
            {paperJson.methods.slice(0, 8).map((m, i) => (
              <li key={i}>{m.step.slice(0, 120)}{m.step.length > 120 ? "…" : ""}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
        <h3 className="text-sm font-semibold mb-2">Export</h3>
        <ExportPptxButton paperId={paperId} />
      </div>
    </div>
  );
}

function getMockExplanation(fig: PaperFigure): Record<string, unknown> {
  return {
    what_it_contains: `This figure (${fig.fig_id}) shows: ${fig.caption.slice(0, 80)}…`,
    experimental_context: "Not specified in paper (placeholder).",
    key_trend: "Not specified in paper (placeholder).",
    author_conclusion: "Not specified in paper (placeholder).",
    supported_vs_not: "Placeholder: run full pipeline for grounded explanation.",
    pitfalls: "Placeholder.",
    confidence: "Low",
    evidence_spans: [],
  };
}

function ExportPptxButton({ paperId }: { paperId: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const postRes = await fetch(`/api/papers/${paperId}/export/pptx`, { method: "POST" });
      const postData = await postRes.json().catch(() => ({}));
      if (!postRes.ok) {
        setError(postData.error || "Export request failed");
        return;
      }
      const downloadRes = await fetch(`/api/papers/${paperId}/export/pptx/download`);
      if (!downloadRes.ok) {
        const errData = await downloadRes.json().catch(() => ({}));
        setError(errData.error || "Download failed. Try again in a moment.");
        return;
      }
      const blob = await downloadRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `figureground-${paperId.slice(0, 8)}.pptx`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess(true);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExport}
        disabled={loading}
        className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {loading ? "Preparing…" : "Export PPTX"}
      </button>
      {success && <span className="text-sm text-green-600 dark:text-green-400">Download started.</span>}
      {error && <span className="text-sm text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}
