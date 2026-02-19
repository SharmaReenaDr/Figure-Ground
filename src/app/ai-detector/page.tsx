"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";

export default function AiDetectorPage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ wordCount: number; label?: string; disclaimer?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tools/ai-detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setLoading(false);
        return;
      }
      setResult({
        wordCount: data.wordCount ?? 0,
        label: data.label,
        disclaimer: data.disclaimer,
      });
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">AI Detector</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          Analyze text for research purposes. Results are indicative only.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="ai-detect-input" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Text
            </label>
            <textarea
              id="ai-detect-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or type text to analyze..."
              rows={6}
              className="w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-3 text-neutral-900 dark:text-white placeholder-neutral-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Analyzing…" : "Analyze"}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200" role="alert">
            {error}
          </div>
        )}

        {result !== null && (
          <div className="mt-6 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4 space-y-3">
            <p className="text-sm text-neutral-700 dark:text-neutral-300">
              <span className="font-medium">Word count:</span> {result.wordCount}
            </p>
            {result.label && (
              <p className="text-sm text-neutral-700 dark:text-neutral-300">
                <span className="font-medium">Label:</span> {result.label}
              </p>
            )}
            {result.disclaimer && (
              <p className="text-xs text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2 bg-amber-50 dark:bg-amber-950/30">
                {result.disclaimer}
              </p>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
