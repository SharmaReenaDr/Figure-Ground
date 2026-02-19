"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { PaperJSON } from "@/types/paper";
import type { WebflowGeneratedContent } from "@/types/webflow";
import { CitationChip } from "@/components/CitationChip";
import { SourcePanel } from "@/components/SourcePanel";
import type { EvidenceSpan } from "@/types/paper";

export default function SummaryPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const [id, setId] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperJSON | null>(null);
  const [content, setContent] = useState<WebflowGeneratedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceSpans, setSourceSpans] = useState<EvidenceSpan[]>([]);

  useEffect(() => {
    const p = params as Promise<{ id: string }> | { id: string };
    if (p && typeof (p as Promise<unknown>).then === "function") {
      (p as Promise<{ id: string }>).then((res) => setId(res.id));
    } else if (p && typeof p === "object" && "id" in p) {
      setId((p as { id: string }).id);
    }
  }, [params]);

  const paperUrl = `/api/papers/${id}/paper-json`;
  const generateUrl = `/api/papers/${id}/generate`;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetch(paperUrl).then((r) => (r.ok ? r.json() : null)),
      fetch(generateUrl).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([p, c]) => {
        if (cancelled) return;
        setPaper((p ?? null) as PaperJSON | null);
        setContent((c ?? null) as WebflowGeneratedContent | null);
        if (!p || !c) setError("Failed to load.");
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, paperUrl, generateUrl]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <p className="text-neutral-500">Loading quick summary…</p>
      </main>
    );
  }
  if (error || !paper || !content) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-red-600 dark:text-red-400">{error ?? "Missing data."}</p>
        <Link href="/" className="text-sm hover:underline">Back to home</Link>
      </main>
    );
  }

  const meta = paper.metadata;
  const bullets = content.quick_summary_bullets;

  return (
    <main className="min-h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-white relative">
      <nav className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-3 flex items-center justify-between">
        <Link href="/" className="text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:underline">
          Scientific Webflow
        </Link>
        <div className="flex gap-3">
          <Link href={`/paper/${id}/story`} className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline">
            Full story
          </Link>
          <Link href={`/paper/${id}/presentation`} className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline">
            Presentation
          </Link>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-2">{meta.title}</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-8">
          {meta.authors?.join(", ")} · {meta.venue} · {meta.year} — Quick summary (8–12 bullets, all cited)
        </p>

        <ul className="space-y-4">
          {bullets.map((b, i) => (
            <li key={i} className="flex gap-3">
              <span className="text-neutral-400 dark:text-neutral-500 shrink-0">{i + 1}.</span>
              <div className="flex-1">
                <p className="text-neutral-800 dark:text-neutral-200">{b.text}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {b.evidence_spans.map((span, j) => (
                    <CitationChip
                      key={j}
                      span={span}
                      onClick={() => setSourceSpans([span])}
                    />
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 p-4 rounded-xl bg-neutral-100 dark:bg-neutral-800">
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-2">
            No figure deep dive here. Expand to the full story for figure-by-figure exploration.
          </p>
          <Link
            href={`/paper/${id}/story#figures`}
            className="inline-flex items-center text-sm font-medium text-neutral-900 dark:text-white hover:underline"
          >
            Expand → Figures & full story
          </Link>
        </div>
      </div>

      {sourceSpans.length > 0 && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/20 dark:bg-black/40"
            onClick={() => setSourceSpans([])}
            aria-hidden
          />
          <SourcePanel paper={paper} spans={sourceSpans} onClose={() => setSourceSpans([])} />
        </div>
      )}
    </main>
  );
}
