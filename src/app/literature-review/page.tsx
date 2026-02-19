"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import Link from "next/link";

type PaperItem = { id: string; title: string; status: string; doi: string | null; created_at: string };

export default function LiteratureReviewPage() {
  const [mode, setMode] = useState<"doi" | "library">("doi");
  const [doiInput, setDoiInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywalled, setPaywalled] = useState(false);
  const [papers, setPapers] = useState<PaperItem[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);

  useEffect(() => {
    if (mode !== "library") return;
    setLoadingPapers(true);
    setError(null);
    fetch("/api/papers")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load papers");
        return r.json();
      })
      .then((data) => setPapers(Array.isArray(data) ? data : []))
      .catch(() => {
        setError("Could not load library. Is the database running?");
        setPapers([]);
      })
      .finally(() => setLoadingPapers(false));
  }, [mode]);

  const handleDoiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = doiInput.trim().replace(/^doi:\s*/i, "");
    if (!trimmed) return;
    setError(null);
    setPaywalled(false);
    setSubmitting(true);
    try {
      const res = await fetch("/api/papers/from-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201 && data.paper_id) {
        window.location.href = `/paper/${data.paper_id}/summary`;
        return;
      }
      if (res.status === 402 || data.code === "PAYWALLED") {
        setPaywalled(true);
        setError(data.error ?? "No open-access copy found. Please upload the PDF.");
        setSubmitting(false);
        return;
      }
      if (res.status === 503 || data.code === "DB_UNAVAILABLE") {
        setError("Database unavailable. Start Postgres (docker compose up -d) or upload from Library.");
        setSubmitting(false);
        return;
      }
      setError(data.error ?? "Failed to fetch paper. Try again or upload the PDF.");
    } catch {
      setError("Network error. Is the dev server running?");
    }
    setSubmitting(false);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-6">Literature Review</h1>

        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setMode("doi")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "doi" ? "bg-indigo-600 text-white" : "bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"}`}
          >
            Paste DOI
          </button>
          <button
            type="button"
            onClick={() => setMode("library")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "library" ? "bg-indigo-600 text-white" : "bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"}`}
          >
            Pick from Library
          </button>
        </div>

        {mode === "doi" && (
          <form onSubmit={handleDoiSubmit} className="space-y-4">
            <div>
              <label htmlFor="doi" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                DOI
              </label>
              <input
                id="doi"
                type="text"
                value={doiInput}
                onChange={(e) => setDoiInput(e.target.value)}
                placeholder="10.1234/example"
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-3 py-2 text-neutral-900 dark:text-white placeholder-neutral-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !doiInput.trim()}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? "Fetching…" : "Fetch and open summary"}
            </button>
            {error && (
              <div
                className={`rounded-lg border px-4 py-3 text-sm ${paywalled ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200" : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200"}`}
                role="alert"
              >
                {error}
                {paywalled && (
                  <Link href="/workspace" className="mt-2 inline-block font-medium underline">
                    Upload PDF instead →
                  </Link>
                )}
              </div>
            )}
          </form>
        )}

        {mode === "library" && (
          <div className="space-y-3">
            {loadingPapers && <p className="text-sm text-neutral-500">Loading library…</p>}
            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200" role="alert">
                {error}
              </div>
            )}
            {!loadingPapers && !error && papers.length === 0 && (
              <p className="text-sm text-neutral-500">No papers in your library. Add one via <Link href="/workspace" className="text-indigo-600 dark:text-indigo-400 underline">Workspace</Link> or paste a DOI above.</p>
            )}
            {!loadingPapers && papers.length > 0 && (
              <ul className="space-y-2">
                {papers.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/paper/${p.id}/summary`}
                      className="block rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 px-4 py-3 text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                    >
                      <span className="font-medium">{p.title}</span>
                      <span className="ml-2 text-xs text-neutral-500">({p.status})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
