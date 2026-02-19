"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import type { PaperJSON, PaperFigure } from "@/types/paper";

interface PaperListItem {
  id: string;
  title: string;
  status: string;
  doi: string | null;
  created_at: string;
}

function FigureCard({
  paperId,
  figure,
}: {
  paperId: string;
  figure: PaperFigure;
}) {
  const [imgError, setImgError] = useState(false);
  const imageUrl = `/api/papers/${paperId}/figures/${figure.fig_id}/image`;

  return (
    <Link
      href={`/paper/${paperId}/story`}
      className="group rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all flex flex-col"
    >
      <div className="bg-neutral-100 dark:bg-neutral-800 aspect-[4/3] flex items-center justify-center min-h-[160px] overflow-hidden">
        {!imgError ? (
          <img
            src={imageUrl}
            alt={figure.caption?.slice(0, 80) ?? figure.fig_id}
            className="w-full h-full object-contain"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="text-neutral-400 dark:text-neutral-500 text-sm p-4 text-center">
            No image available
          </div>
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">
          {figure.fig_id}
        </span>
        <p className="text-sm text-neutral-700 dark:text-neutral-300 line-clamp-3">
          {figure.caption || "No caption"}
        </p>
        <span className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
          View in story →
        </span>
      </div>
    </Link>
  );
}

export default function DiagramsPage() {
  const [papers, setPapers] = useState<PaperListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paperJson, setPaperJson] = useState<PaperJSON | null>(null);
  const [loadingPapers, setLoadingPapers] = useState(true);
  const [loadingJson, setLoadingJson] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    fetch("/api/papers")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: PaperListItem[]) => setPapers(list))
      .catch(() => setError("Failed to load papers."))
      .finally(() => setLoadingPapers(false));
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setPaperJson(null);
      return;
    }
    setLoadingJson(true);
    setError(null);
    fetch(`/api/papers/${selectedId}/paper-json`)
      .then((r) => {
        if (!r.ok) throw new Error("Paper not found or not yet parsed.");
        return r.json();
      })
      .then((data: PaperJSON) => setPaperJson(data))
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load paper.");
        setPaperJson(null);
      })
      .finally(() => setLoadingJson(false));
  }, [selectedId]);

  const figures = paperJson?.figures ?? [];
  const hasFigures = figures.length > 0;

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
          Diagrams & figures from your papers
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          Pick a paper to see its figures. Click a figure to open the paper story.
        </p>

        <div className="mb-8">
          <label htmlFor="paper-picker" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
            Pick a paper
          </label>
          <select
            id="paper-picker"
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(e.target.value || null)}
            className="w-full max-w-md rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-neutral-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={loadingPapers}
          >
            <option value="">— Select a paper —</option>
            {papers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} {p.status !== "parsed" ? `(${p.status})` : ""}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p className="mb-4 text-amber-700 dark:text-amber-400 text-sm" role="alert">
            {error}
          </p>
        )}

        {loadingJson && (
          <div className="flex items-center gap-3 text-neutral-500 dark:text-neutral-400">
            <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
            Loading paper…
          </div>
        )}

        {!loadingJson && selectedId && paperJson && !hasFigures && (
          <p className="text-neutral-600 dark:text-neutral-400">
            No figures found for this paper.
          </p>
        )}

        {!loadingJson && selectedId && hasFigures && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {figures.map((fig) => (
              <FigureCard key={fig.fig_id} paperId={selectedId} figure={fig} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
