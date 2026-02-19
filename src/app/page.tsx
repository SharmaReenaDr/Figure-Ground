"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { HOME_SHORTCUTS } from "@/config/navigation";
import { NavIcons } from "@/components/NavIcons";

export default function HomePage() {
  const [taskInput, setTaskInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paywalled, setPaywalled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPaywalled(false);
    const trimmed = taskInput.trim();
    if (!trimmed) return;

    // DOI-like: digits, dots, slashes
    const looksLikeDoi = /^10\.\d{4,}\//.test(trimmed) || /^\d+\.\d+\/.+/.test(trimmed);
    if (looksLikeDoi) {
      setGenerating(true);
      try {
        const res = await fetch("/api/papers/from-doi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ doi: trimmed }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 201 && data.paper_id) {
          window.location.href = `/paper/${data.paper_id}/process`;
          return;
        }
        if (res.status === 402 || data.code === "PAYWALLED") {
          setPaywalled(true);
          setError(data.error ?? "No open-access copy found. Please upload the PDF.");
          setGenerating(false);
          return;
        }
        if (res.status === 503 || data.code === "DB_UNAVAILABLE") {
          setError("Database unavailable. Start Postgres (docker compose up -d) or upload a PDF from Library.");
          setGenerating(false);
          return;
        }
        setError(data.error ?? "Failed to fetch paper. Try again or upload the PDF.");
      } catch {
        setError("Network error. Is the dev server running?");
      }
      setGenerating(false);
      return;
    }

    // Otherwise go to workspace with query (e.g. title search later)
    window.location.href = `/workspace?q=${encodeURIComponent(trimmed)}`;
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-6 py-10 md:py-14">
        <div className="text-center mb-8">
          <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white mb-2">
            Stuck on a Report, Literature Review or Research Question?
          </h1>
          <p className="text-sm md:text-base text-neutral-600 dark:text-neutral-400">
            Handle everyday research tasks with reliable, citation-backed results.
          </p>
        </div>

        {/* Single big input + controls - SciSpace style */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 shadow-sm">
            <input
              ref={inputRef}
              type="text"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              placeholder="Give me any task to work on..."
              className="w-full rounded-xl border-0 bg-transparent px-2 py-3 text-neutral-900 dark:text-white placeholder-neutral-500 text-base focus:ring-0 focus:outline-none"
            />
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <button type="button" className="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded border border-neutral-300 dark:border-neutral-600 text-neutral-500">+</span>
                Add
              </button>
              <button type="button" className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 text-sm">
                Auto <ChevronDown className="h-4 w-4" />
              </button>
              <Link href="/workspace" className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 text-sm">
                Connect Apps
              </Link>
              <button
                type="submit"
                disabled={generating || !taskInput.trim()}
                className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                title="Submit"
              >
                <ArrowUpIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
          {error && (
            <div className={`mt-3 rounded-lg border px-4 py-3 text-sm ${paywalled ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200" : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200"}`} role="alert">
              {error}
              {paywalled && <Link href="/workspace" className="mt-2 inline-block font-medium underline">Upload PDF instead →</Link>}
            </div>
          )}
        </form>

        <div className="flex flex-wrap gap-2 mb-10">
          {HOME_SHORTCUTS.map((item) => {
            const Icon = NavIcons[item.id] ?? NavIcons["search-papers"];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => item.href && (window.location.href = item.href)}
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800/80 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Three feature cards - Visual story, Slide deck, Evidence-first */}
        <section className="grid md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 shadow-sm hover:shadow-md transition-shadow">
            <h2 className="font-semibold text-neutral-900 dark:text-white mb-1.5">Visual story</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              A beautiful narrative: cover, findings, impact, methods, figures, and conclusion — with citation chips you can click to see the source.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 shadow-sm hover:shadow-md transition-shadow">
            <h2 className="font-semibold text-neutral-900 dark:text-white mb-1.5">Slide deck</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Presentation view with keyboard navigation. Download as PPTX for talks and meetings.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 shadow-sm hover:shadow-md transition-shadow">
            <h2 className="font-semibold text-neutral-900 dark:text-white mb-1.5">Evidence-first</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Every claim links to the paper. No hallucinations — we only use what's in the text.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function ChevronDown({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>;
}
function ArrowUpIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>;
}
