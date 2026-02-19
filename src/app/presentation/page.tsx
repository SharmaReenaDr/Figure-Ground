"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

/** Extract DOI from raw input: "10.1234/abc", "doi: 10.1234/abc", or "https://doi.org/10.1234/abc" */
function extractDoi(input: string): string {
  const trimmed = input.replace(/^doi:\s*/i, "").trim();
  const doiOrgMatch = trimmed.match(/doi\.org\/([^\s?#]+)/i);
  if (doiOrgMatch) return doiOrgMatch[1].replace(/[-.,;:\s]+$/, "");
  return trimmed.replace(/[-.,;:\s]+$/, "");
}

export default function PresentationPage() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywalled, setPaywalled] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPaywalled(false);
    const doi = extractDoi(input);
    if (!doi) {
      setError("Enter a DOI or paper link.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/papers/from-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 201 && data.paper_id) {
        window.location.href = `/paper/${data.paper_id}/process`;
        return;
      }
      if (res.status === 402 || data.code === "PAYWALLED") {
        setPaywalled(true);
        setError(data.error ?? "No open-access copy found. Please upload the PDF.");
        setLoading(false);
        return;
      }
      if (res.status === 503 || data.code === "DB_UNAVAILABLE") {
        setError("Database unavailable. Start Postgres (docker compose up -d) or upload a PDF from Library.");
        setLoading(false);
        return;
      }
      setError(data.error ?? "Failed to fetch paper. Try again or upload the PDF.");
    } catch {
      setError("Network error. Is the dev server running?");
    }
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-6 py-10 md:py-14">
        <div className="text-center mb-8">
          <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
            Get a presentation from a paper
          </h1>
          <p className="text-sm md:text-base text-neutral-600 dark:text-neutral-400">
            Paste a DOI or paper link to fetch the paper and build a slide deck.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mb-6">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 shadow-sm">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste DOI or paper link"
              className="w-full rounded-xl border-0 bg-transparent px-2 py-3 text-neutral-900 dark:text-white placeholder-neutral-500 text-base focus:ring-0 focus:outline-none"
              disabled={loading}
            />
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button
                type="submit"
                disabled={loading || !extractDoi(input)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? "Fetching…" : "Get presentation"}
              </button>
            </div>
          </div>
          {error && (
            <div
              className={`mt-3 rounded-lg border px-4 py-3 text-sm ${
                paywalled
                  ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200"
                  : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200"
              }`}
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

        <p className="text-sm text-neutral-500 dark:text-neutral-400 text-center">
          <Link href="/workspace" className="text-indigo-600 dark:text-indigo-400 hover:underline">
            Or pick from Library
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
