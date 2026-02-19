"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

type SearchResult = { id: string; title: string; doi: string; status: string };

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setError(null);
    setResults(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/search/papers?q=${encodeURIComponent(q)}`);
      if (!res.ok) {
        setError("Search failed. Try again.");
        setLoading(false);
        return;
      }
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch {
      setError("Network error. Is the dev server running?");
    }
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-6 py-10 md:py-14">
        <div className="text-center mb-8">
          <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
            Search Papers
          </h1>
          <p className="text-sm md:text-base text-neutral-600 dark:text-neutral-400">
            Search your library by title or DOI.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or DOI…"
              className="flex-1 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-4 py-3 text-neutral-900 dark:text-white placeholder-neutral-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div
            className="mb-6 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
            role="alert"
          >
            {error}
          </div>
        )}

        {results !== null && (
          <section>
            <h2 className="text-sm font-medium text-neutral-500 dark:text-neutral-400 mb-3">
              {results.length === 0 ? "No papers found" : "Results"}
            </h2>
            <ul className="space-y-2">
              {results.map((p) => (
                <li
                  key={p.id}
                  className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-neutral-900 dark:text-white truncate">
                      {p.title || "Untitled"}
                    </p>
                    {p.doi && (
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 truncate">
                        {p.doi}
                      </p>
                    )}
                    <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-0.5">
                      {p.status}
                    </p>
                  </div>
                  <Link
                    href={`/paper/${p.id}/process`}
                    className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </AppShell>
  );
}
