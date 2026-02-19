"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";

const FORMATS = [
  { value: "apa", label: "APA" },
  { value: "mla", label: "MLA" },
  { value: "chicago", label: "Chicago" },
] as const;

export default function CitationGeneratorPage() {
  const [doi, setDoi] = useState("");
  const [format, setFormat] = useState<"apa" | "mla" | "chicago">("apa");
  const [citation, setCitation] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCitation(null);
    const trimmed = doi.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ doi: trimmed, format });
      const res = await fetch(`/api/tools/citation?${params}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not generate citation.");
        setLoading(false);
        return;
      }
      setCitation(data.citation ?? "");
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  const copyCitation = async () => {
    if (!citation) return;
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">Citation Generator</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          Enter a DOI to get a formatted citation in APA, MLA, or Chicago.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="citation-doi" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              DOI
            </label>
            <input
              id="citation-doi"
              type="text"
              value={doi}
              onChange={(e) => setDoi(e.target.value)}
              placeholder="e.g. 10.1128/mbio.01735-25"
              className="w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-3 text-neutral-900 dark:text-white placeholder-neutral-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label htmlFor="citation-format" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Format
            </label>
            <select
              id="citation-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as "apa" | "mla" | "chicago")}
              className="w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-3 text-neutral-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              {FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={loading || !doi.trim()}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Generating…" : "Generate"}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200" role="alert">
            {error}
          </div>
        )}

        {citation !== null && citation !== "" && (
          <div className="mt-6 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Citation ({format.toUpperCase()})</span>
              <button
                type="button"
                onClick={copyCitation}
                className="rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-1.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 p-3 text-sm text-neutral-900 dark:text-white">
              {citation}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
