"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function FindTopicsPage() {
  const [doi, setDoi] = useState("");
  const [text, setText] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTopics([]);
    const doiTrim = doi.trim();
    const textTrim = text.trim();
    if (!doiTrim && !textTrim) {
      setError("Enter a DOI or paste some text.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tools/find-topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(doiTrim ? { doi: doiTrim } : {}),
          ...(textTrim ? { text: textTrim } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.topics)) {
        setTopics(data.topics);
        if (data.error) setError(data.error);
      } else {
        setError(data.error || "Failed to extract topics.");
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
          Find Topics
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          Enter a DOI or paste text (e.g. abstract) to extract key topics and keywords.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="doi" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              DOI
            </label>
            <input
              id="doi"
              type="text"
              value={doi}
              onChange={(e) => setDoi(e.target.value)}
              placeholder="e.g. 10.1038/nature12373"
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label htmlFor="text" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Or paste text
            </label>
            <textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste abstract or any text to extract topics…"
              rows={5}
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-neutral-900 dark:text-white placeholder-neutral-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-indigo-600 dark:bg-indigo-500 text-white px-5 py-2.5 text-sm font-medium hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-50"
          >
            {loading ? "Extracting…" : "Find topics"}
          </button>
        </form>

        {error && (
          <p className="mt-4 text-amber-700 dark:text-amber-400 text-sm" role="alert">
            {error}
          </p>
        )}

        {topics.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-3">
              Topics
            </h2>
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-800 dark:text-indigo-200 px-3 py-1 text-sm"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
