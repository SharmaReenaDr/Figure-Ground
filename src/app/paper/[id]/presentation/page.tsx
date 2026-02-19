"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { PaperJSON } from "@/types/paper";
import type { WebflowGeneratedContent } from "@/types/webflow";
import { VISUAL_PRESET_IDS } from "@/config/visual-presets";

function isValidPresetId(value: string | null): value is (typeof VISUAL_PRESET_IDS)[number] {
  return value != null && (VISUAL_PRESET_IDS as readonly string[]).includes(value);
}

export default function PresentationPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const searchParams = useSearchParams();
  const [id, setId] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperJSON | null>(null);
  const [content, setContent] = useState<WebflowGeneratedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [pptxLoading, setPptxLoading] = useState(false);
  const [videoStatus, setVideoStatus] = useState<"idle" | "processing" | "ready" | "failed">("idle");
  const [videoError, setVideoError] = useState<string | null>(null);
  const [visualPresetId, setVisualPresetId] = useState<string>("default");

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
      fetch(`/api/papers/${id}`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([p, c, meta]) => {
        if (cancelled) return;
        setPaper((p ?? null) as PaperJSON | null);
        setContent((c ?? null) as WebflowGeneratedContent | null);
        const metaPreset = (meta as { visual_preset_id?: string })?.visual_preset_id;
        const urlPreset = searchParams.get("preset");
        const effectivePreset = isValidPresetId(urlPreset)
          ? urlPreset
          : (isValidPresetId(metaPreset) ? metaPreset : "default");
        setVisualPresetId(effectivePreset);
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
  }, [id, paperUrl, generateUrl, searchParams]);

  const goPrev = useCallback(() => setSlideIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(() => setSlideIndex((i) => i + 1), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/papers/${id}/export/mp4/status`)
      .then((r) => r.json())
      .then((s) => {
        if (s.video_ready) setVideoStatus("ready");
      })
      .catch(() => {});
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-900 text-white">
        <p>Loading presentation…</p>
      </main>
    );
  }
  if (error || !paper || !content) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-neutral-900 text-white">
        <p className="text-red-400">{error ?? "Missing data."}</p>
        <Link href="/" className="text-sm text-neutral-400 hover:underline">Back to home</Link>
      </main>
    );
  }

  const meta = paper.metadata;
  const authorsStr = (Array.isArray(meta.authors) ? meta.authors.filter(Boolean).join(", ") : "") || "Authors not specified";
  const venueStr = (meta.venue && String(meta.venue).trim()) || "";
  const yearStr = typeof meta.year === "number" && !Number.isNaN(meta.year) ? String(meta.year) : "";
  const titleStr = (meta.title && String(meta.title).trim()) || "Untitled";
  const slides: { title: string; body: React.ReactNode }[] = [
    {
      title: titleStr,
      body: (
        <>
          <p className="text-lg text-neutral-300">
            {authorsStr}
            {venueStr ? ` · ${venueStr}` : ""}
            {yearStr ? ` · ${yearStr}` : ""}
          </p>
          <p className="mt-4 text-neutral-400 max-w-xl">{content.hero.paper_purpose}</p>
        </>
      ),
    },
    {
      title: "Main findings",
      body: (
        <ul className="list-disc list-inside space-y-2 text-left text-neutral-300 max-w-2xl">
          {content.key_findings.slice(0, 5).map((f, i) => (
            <li key={i}>{f.statement}</li>
          ))}
        </ul>
      ),
    },
    {
      title: "Impact",
      body: (
        <div className="text-left text-neutral-300 max-w-2xl space-y-2">
          <p><strong className="text-white">Problem:</strong> {content.impact.problem_addressed.slice(0, 300)}…</p>
          <p><strong className="text-white">What&apos;s new:</strong> {content.impact.whats_new.slice(0, 300)}…</p>
        </div>
      ),
    },
    {
      title: "Methods pipeline",
      body: (
        <div className="text-left text-neutral-300 max-w-2xl flex flex-wrap gap-2">
          {content.methods_pipeline.slice(0, 6).map((n, i) => (
            <span key={i} className="rounded bg-neutral-700 px-3 py-1 text-sm">{n.label.slice(0, 60)}…</span>
          ))}
        </div>
      ),
    },
    ...content.figure_explanations.map((fig) => {
      const isMinimal = visualPresetId === "minimal";
      const isKeyResult = visualPresetId === "key_result";
      const imgClass = isMinimal
        ? "max-h-72 w-auto object-contain rounded-lg border border-neutral-700"
        : isKeyResult
          ? "max-h-56 w-auto object-contain rounded-lg border-2 border-amber-500/50"
          : "max-h-48 w-auto object-contain rounded-lg border border-neutral-700";
      return {
        title: fig.fig_id,
        body: (
          <div className={`text-left text-neutral-300 ${isMinimal ? "max-w-4xl" : "max-w-2xl"} space-y-3`}>
            {id && (
              <img
                src={`/api/papers/${id}/figures/${fig.fig_id}/image`}
                alt={fig.fig_id}
                className={imgClass}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            )}
            <p className={`mb-2 ${isMinimal ? "text-sm" : ""}`}>{fig.what_shows.slice(0, isMinimal ? 150 : 400)}</p>
            {!isMinimal && (
              <p className="text-sm text-amber-400">Can conclude: {fig.what_you_can_conclude.slice(0, 150)}…</p>
            )}
          </div>
        ),
      };
    }),
    {
      title: "Conclusion & future",
      body: (
        <ul className="list-disc list-inside space-y-1 text-left text-neutral-300 max-w-2xl">
          {content.conclusion.bullets.slice(0, 5).map((b, i) => (
            <li key={i}>{b.text}</li>
          ))}
        </ul>
      ),
    },
  ];

  const effectiveIndex = Math.min(Math.max(0, slideIndex), slides.length - 1);
  const current = slides[effectiveIndex];
  const canPrev = effectiveIndex > 0;
  const canNext = effectiveIndex < slides.length - 1;

  const handleDownloadPptx = async () => {
    if (!id) return;
    setPptxLoading(true);
    try {
      const postRes = await fetch(`/api/papers/${id}/export/pptx`, { method: "POST" });
      if (!postRes.ok) throw new Error("Export failed");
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
      alert((e as Error).message || "Could not download PPTX");
    } finally {
      setPptxLoading(false);
    }
  };

  const handleExportVideo = async () => {
    if (!id) return;
    setVideoError(null);
    setVideoStatus("processing");
    try {
      const res = await fetch(`/api/papers/${id}/export/mp4`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Export failed");
      }
      const poll = async () => {
        const s = await fetch(`/api/papers/${id}/export/mp4/status`).then((r) => r.json());
        if (s.status === "ready" && s.video_ready) {
          setVideoStatus("ready");
          return;
        }
        if (s.status === "failed" || s.error) {
          setVideoStatus("failed");
          setVideoError(s.error || "Export failed");
          return;
        }
        setTimeout(poll, 3000);
      };
      poll();
    } catch (e) {
      setVideoStatus("failed");
      setVideoError((e as Error).message);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-neutral-900 via-neutral-900 to-black text-white flex flex-col relative overflow-hidden">
      {/* Motion-style background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.15),transparent)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_50%,rgba(139,92,246,0.08),transparent)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_30%_at_20%_80%,rgba(59,130,246,0.06),transparent)] pointer-events-none" />
      <header className="relative flex items-center justify-between px-6 py-3 border-b border-neutral-700/80 bg-neutral-900/80 backdrop-blur-sm">
        <Link href={`/paper/${id}/story`} className="text-sm font-medium text-neutral-400 hover:text-white transition-colors">← Story</Link>
        <span className="text-sm font-medium tabular-nums text-neutral-400">
          {effectiveIndex + 1} / {slides.length}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={pptxLoading}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
          >
            {pptxLoading ? "Preparing…" : "Download PPTX"}
          </button>
          {videoStatus === "ready" ? (
            <a
              href={`/api/papers/${id}/export/mp4/download`}
              download={`figureground-${id?.slice(0, 8)}-story.webm`}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Download video (WebM)
            </a>
          ) : videoStatus === "processing" ? (
            <span className="text-xs text-neutral-500">Exporting video… (1–2 min)</span>
          ) : videoStatus === "failed" ? (
            <span className="text-xs text-red-400" title={videoError ?? ""}>Video failed</span>
          ) : (
            <button
              type="button"
              onClick={handleExportVideo}
              className="text-xs font-medium text-violet-400 hover:text-violet-300"
            >
              Export video (MP4/WebM)
            </button>
          )}
        </div>
      </header>
      <div className="relative flex-1 flex flex-col items-center justify-center p-8 md:p-16 min-h-0">
        <div className="w-full max-w-4xl mx-auto">
          <h1 className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold mb-8 text-center text-white leading-tight">
            {current?.title}
          </h1>
          <div className="text-center text-neutral-300 text-lg leading-relaxed">
            {current?.body}
          </div>
        </div>
      </div>
      <div className="border-t border-neutral-700/80 bg-neutral-900/50 backdrop-blur-sm">
        <div className="h-1 bg-neutral-800" style={{ width: "100%" }}>
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
            style={{ width: `${((effectiveIndex + 1) / slides.length) * 100}%` }}
          />
        </div>
        <div className="flex items-center justify-center gap-6 py-4 px-6">
          <button
            type="button"
            onClick={goPrev}
            disabled={!canPrev}
            className="flex items-center gap-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white px-5 py-2.5 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors border border-neutral-700"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            Previous
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!canNext}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <p className="text-center text-xs text-neutral-500 pb-2">Use arrow keys or Space to navigate</p>
      </div>
    </main>
  );
}
