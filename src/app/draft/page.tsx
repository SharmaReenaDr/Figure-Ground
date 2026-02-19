"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import Link from "next/link";

type PaperItem = { id: string; title: string; status: string; doi: string | null; created_at: string };

export default function DraftPage() {
  const [mode, setMode] = useState<"doi" | "library">("doi");
  const [doiInput, setDoiInput] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [papers, setPapers] = useState<PaperItem[]>([]);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [fetchingDoi, setFetchingDoi] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
        setError("Could not load library.");
        setPapers([]);
      })
      .finally(() => setLoadingPapers(false));
  }, [mode]);

  const loadDraft = (paperId: string) => {
    setSelectedId(paperId);
    setDraft(null);
    setError(null);
    setLoadingDraft(true);
    fetch(`/api/papers/${paperId}/draft`, { method: "POST" })
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load draft");
        return r.json();
      })
      .then((data) => setDraft(data.draft ?? ""))
      .catch(() => setError("Could not generate draft for this paper."))
      .finally(() => setLoadingDraft(false));
  };

  const handleDoiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = doiInput.trim().replace(/^doi:\s*/i, "");
    if (!trimmed) return;
    setError(null);
    setFetchingDoi(true);
    try {
      const res = await fetch("/api/papers/from-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201 && data.paper_id) {
        loadDraft(data.paper_id);
        setFetchingDoi(false);
        return;
      }
      if (res.status === 402 || data.code === "PAYWALLED") {
        setError(data.error ?? "No open-access copy. Upload the PDF from Library.");
        setFetchingDoi(false);
        return;
      }
      setError(data.error ?? "Failed to fetch paper.");
    } catch {
      setError("Network error.");
    }
    setFetchingDoi(false);
  };

  const handleCopy = () => {
    if (!draft) return;
    navigator.clipboard.writeText(draft).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-6">Draft (AI Writer)</h1>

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
          <form onSubmit={handleDoiSubmit} className="space-y-4 mb-8">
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
              disabled={fetchingDoi || !doiInput.trim()}
              className="rounded-lg bg-indigo-600 text-white px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {fetchingDoi ? "Fetching…" : "Fetch and generate draft"}
            </button>
          </form>
        )}

        {mode === "library" && (
          <div className="mb-8">
            {loadingPapers && <p className="text-sm text-neutral-500">Loading library…</p>}
            {!loadingPapers && papers.length === 0 && (
              <p className="text-sm text-neutral-500">No papers in library. Add one in <Link href="/workspace" className="text-indigo-600 dark:text-indigo-400 underline">Workspace</Link> or paste a DOI.</p>
            )}
            {!loadingPapers && papers.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Select a paper</label>
                <ul className="space-y-2">
                  {papers.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => loadDraft(p.id)}
                        className={`w-full text-left rounded-lg border px-4 py-3 text-sm transition-colors ${selectedId === p.id ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 text-neutral-900 dark:text-white" : "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 text-neutral-900 dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800"}`}
                      >
                        {p.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200 mb-4" role="alert">
            {error}
          </div>
        )}

        {loadingDraft && <p className="text-sm text-neutral-500">Generating draft…</p>}
        {!loadingDraft && draft !== null && (
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Draft</span>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 px-3 py-1.5 text-sm font-medium hover:bg-neutral-300 dark:hover:bg-neutral-600"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-sm text-neutral-800 dark:text-neutral-200 font-sans">{draft}</pre>
          </div>
        )}
      </div>
    </AppShell>
  );
}
