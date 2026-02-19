"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

type Step = "fetch" | "parsing" | "generating" | "done" | "failed";

const PARSE_SUB_STEP_LABELS: Record<string, string> = {
  extracting_text: "Extracting text from PDF…",
  detecting_sections: "Detecting sections…",
  extracting_figures: "Extracting figures & captions…",
  extracting_methods: "Extracting methods…",
};

export default function ProcessPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const [id, setId] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("fetch");
  const [status, setStatus] = useState<string>("");
  const [parseSubStep, setParseSubStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paperTitle, setPaperTitle] = useState<string | null>(null);
  const [pptxLoading, setPptxLoading] = useState(false);
  const parseTriggeredRef = useRef(false);

  useEffect(() => {
    const p = params as Promise<{ id: string }> | { id: string };
    if (p && typeof (p as Promise<unknown>).then === "function") {
      (p as Promise<{ id: string }>).then((res) => setId(res.id));
    } else if (p && typeof p === "object" && "id" in p) {
      setId((p as { id: string }).id);
    }
  }, [params]);

  // Trigger parse when we see parsing/uploaded so the job actually runs (paper-json runs processStubParseJob)
  useEffect(() => {
    if (!id || parseTriggeredRef.current) return;
    const triggerParse = async () => {
      const res = await fetch(`/api/papers/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.status === "parsing" || data.status === "uploaded") {
        parseTriggeredRef.current = true;
        fetch(`/api/papers/${id}/paper-json`).catch(() => {});
      }
    };
    triggerParse();
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/papers/${id}`);
        if (!res.ok) {
          setError("Paper not found.");
          setStep("failed");
          return;
        }
        const data = await res.json();
        const s = data.status ?? "";

        setStatus(s);
        setParseSubStep(data.parse_sub_step ?? null);

        if (s === "failed") {
          setError(data.failure_reason ?? "Processing failed.");
          setStep("failed");
          return;
        }

        if (s === "parsed") {
          setStep("done");
          setParseSubStep(null);
          const t = data.title ?? data.metadata_json?.title;
          if (t) setPaperTitle(typeof t === "string" ? t : null);
          return;
        }

        if (s === "uploaded" || s === "parsing") {
          setStep("parsing");
        } else {
          setStep("fetch");
        }
      } catch {
        setError("Network error.");
        setStep("failed");
      }
    };

    poll();
    const interval = setInterval(poll, 1500);
    return () => clearInterval(interval);
  }, [id]);

  const steps: { key: Step; label: string }[] = [
    { key: "fetch", label: "Resolving DOI & fetching paper" },
    { key: "parsing", label: "Parsing PDF (sections, figures, methods)" },
    { key: "generating", label: "Generating story & visuals" },
    { key: "done", label: "Ready" },
  ];

  const currentIndex = steps.findIndex((s) => s.key === step);
  const displayStep = step === "done" ? "generating" : step;
  const progressPercent = step === "done" ? 100 : (currentIndex + 0.5) * (100 / 3);

  if (!id) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
        <p className="text-neutral-500">Loading…</p>
      </main>
    );
  }

  if (step === "failed") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-neutral-50 dark:bg-neutral-950">
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Something went wrong</h1>
        <p className="text-red-600 dark:text-red-400 max-w-md text-center">{error}</p>
        <Link href="/" className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline">
          Back to home
        </Link>
        <Link href="/workspace" className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline">
          Upload PDF instead
        </Link>
      </main>
    );
  }

  if (step === "done" && id) {
    const handleDownloadPptx = async () => {
      setPptxLoading(true);
      try {
        const postRes = await fetch(`/api/papers/${id}/export/pptx`, { method: "POST" });
        if (!postRes.ok) {
          const err = await postRes.json().catch(() => ({}));
          throw new Error(err.error || "Export failed");
        }
        const downloadRes = await fetch(`/api/papers/${id}/export/pptx/download`);
        if (!downloadRes.ok) throw new Error("Download failed");
        const blob = await downloadRes.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `figureground-${id.slice(0, 8)}.pptx`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (e) {
        console.error(e);
        alert((e as Error).message || "Could not download PPTX");
      } finally {
        setPptxLoading(false);
      }
    };

    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-indigo-50/80 via-white to-violet-50/60 dark:from-neutral-900 dark:via-neutral-950 dark:to-neutral-900">
        <div className="w-full max-w-xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 mb-6">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-2">
            Your paper is ready
          </h1>
          {paperTitle && (
            <p className="text-neutral-600 dark:text-neutral-400 mb-8 line-clamp-2 px-2">
              {paperTitle}
            </p>
          )}
          <p className="text-neutral-500 dark:text-neutral-400 mb-8">
            Choose how you'd like to explore it — a visual story, a slide presentation, or a quick summary.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href={`/paper/${id}/story`}
              className="group flex flex-col items-center rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-6 shadow-sm hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-lg transition-all"
            >
              <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 mb-3 group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              </span>
              <span className="font-semibold text-neutral-900 dark:text-white">Webflow Story</span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Visual narrative with citations</span>
            </Link>
            <Link
              href={`/paper/${id}/presentation`}
              className="group flex flex-col items-center rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-6 shadow-sm hover:border-violet-400 dark:hover:border-violet-500 hover:shadow-lg transition-all"
            >
              <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-400 mb-3 group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
              </span>
              <span className="font-semibold text-neutral-900 dark:text-white">Presentation</span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Slide deck view</span>
            </Link>
            <Link
              href={`/paper/${id}/summary`}
              className="group flex flex-col items-center rounded-2xl border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-6 shadow-sm hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-lg transition-all sm:col-span-2"
            >
              <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 mb-3 group-hover:scale-105 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>
              </span>
              <span className="font-semibold text-neutral-900 dark:text-white">Quick Summary</span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">8–12 bullets with citations</span>
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={pptxLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50"
            >
              {pptxLoading ? (
                "Preparing…"
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  Download PPTX
                </>
              )}
            </button>
            <Link href="/" className="text-sm text-neutral-500 dark:text-neutral-400 hover:underline">
              Back to home
            </Link>
            <Link href="/workspace" className="text-sm text-neutral-500 dark:text-neutral-400 hover:underline">
              Workspace
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-indigo-50/80 via-white to-violet-50/60 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950">
      <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
        Building your Webflow story
      </h1>
      <p className="text-neutral-500 dark:text-neutral-400 mb-8 text-center max-w-md">
        We’re fetching the paper, parsing it, and generating the story and presentation.
      </p>

      <div className="w-full max-w-sm h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden mb-8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
          style={{ width: `${Math.min(100, progressPercent)}%` }}
        />
      </div>

      <div className="w-full max-w-sm space-y-4">
        {steps.slice(0, -1).map((s, i) => {
          const isActive = s.key === displayStep;
          const isPast = currentIndex > i || step === "done";
          return (
            <div
              key={s.key}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 transition-all duration-300 ${
                isActive
                  ? "border-indigo-400 dark:border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-md shadow-indigo-500/10 animate-[pulse_2s_ease-in-out_infinite]"
                  : isPast
                    ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30"
                    : "border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-500"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-all ${
                  isPast ? "bg-emerald-500 text-white" : isActive ? "bg-indigo-600 dark:bg-indigo-500 text-white" : "bg-neutral-200 dark:bg-neutral-700"
                }`}
              >
                {isPast ? "✓" : i + 1}
              </span>
              <div className="flex flex-1 min-w-0 flex-col gap-0.5">
                <span className="font-medium text-neutral-900 dark:text-white">{s.label}</span>
                {isActive && s.key === "parsing" && (parseSubStep || status) && (
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                    {parseSubStep ? (PARSE_SUB_STEP_LABELS[parseSubStep] ?? parseSubStep) : status}
                  </span>
                )}
                {isActive && s.key !== "parsing" && status && (
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{status}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-8 text-sm text-neutral-500 dark:text-neutral-400">
        This usually takes 10–30 seconds. Don’t close this page.
      </p>
    </main>
  );
}
