"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { PaperJSON } from "@/types/paper";
import type { WebflowGeneratedContent } from "@/types/webflow";
import type { EvidenceSpan } from "@/types/paper";
import type { UnderstandFiguresResponse, VisualPreset } from "@/types/figures";
import { DEFAULT_VISUAL_PRESETS, VISUAL_PRESET_IDS } from "@/config/visual-presets";
import { CitationChip } from "@/components/CitationChip";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { SourcePanel } from "@/components/SourcePanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { exportStoryAsMarkdown } from "@/lib/export-markdown";

const SECTION_IDS = [
  "hero",
  "findings",
  "impact",
  "methods",
  "figures",
  "results",
  "conclusion",
] as const;

function isValidPresetId(value: string | null): value is (typeof VISUAL_PRESET_IDS)[number] {
  return value != null && (VISUAL_PRESET_IDS as readonly string[]).includes(value);
}

export default function StoryPage({ params }: { params: Promise<{ id: string }> | { id: string } }) {
  const searchParams = useSearchParams();
  const [id, setId] = useState<string | null>(null);
  const [paper, setPaper] = useState<PaperJSON | null>(null);
  const [content, setContent] = useState<WebflowGeneratedContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceSpans, setSourceSpans] = useState<EvidenceSpan[]>([]);
  const [activeSection, setActiveSection] = useState<string>("hero");
  const [figureUnderstanding, setFigureUnderstanding] = useState<UnderstandFiguresResponse | null>(null);
  const [understandingLoading, setUnderstandingLoading] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>("default");
  const [presets, setPresets] = useState<VisualPreset[]>([]);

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
  const paperMetaUrl = `/api/papers/${id}`;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      fetch(paperUrl).then((r) => (r.ok ? r.json() : null)),
      fetch(generateUrl).then((r) => (r.ok ? r.json() : null)),
      fetch(paperMetaUrl).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([p, c, meta]) => {
        if (cancelled) return;
        if (!p) {
          setError("Paper not found or not yet parsed.");
          return;
        }
        if (!c) {
          setError("Could not generate content.");
          return;
        }
        setPaper(p as PaperJSON);
        setContent(c as WebflowGeneratedContent);
        const metaPreset = (meta as { visual_preset_id?: string })?.visual_preset_id;
        const urlPreset = searchParams.get("preset");
        const effectivePreset = isValidPresetId(urlPreset)
          ? urlPreset
          : (isValidPresetId(metaPreset) ? metaPreset : "default");
        setSelectedPreset(effectivePreset);
        if (id && isValidPresetId(urlPreset)) {
          fetch(`/api/papers/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ visual_preset_id: urlPreset }),
          }).catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load. Try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, paperUrl, generateUrl, paperMetaUrl, searchParams]);

  const showSource = useCallback((spans: EvidenceSpan[]) => {
    setSourceSpans(spans);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveSection(e.target.id);
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
    );
    SECTION_IDS.forEach((sid) => {
      const el = document.getElementById(sid);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [loading]);

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-neutral-50 to-white dark:from-neutral-950 dark:to-neutral-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <p className="text-neutral-500 dark:text-neutral-400 font-medium">Building your story…</p>
        </div>
      </main>
    );
  }
  if (error || !paper || !content) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 bg-neutral-50 dark:bg-neutral-950">
        <p className="text-red-600 dark:text-red-400">{error ?? "Missing data."}</p>
        <Link href="/" className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline">
          Back to home
        </Link>
      </main>
    );
  }

  const meta = paper.metadata;
  const sectionCount = SECTION_IDS.length;
  const currentSectionIndex = SECTION_IDS.indexOf(activeSection as (typeof SECTION_IDS)[number]) + 1;

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-neutral-50/50 dark:from-neutral-950 dark:to-neutral-900 text-neutral-900 dark:text-white relative overflow-x-hidden">
      {/* Sticky nav */}
      <nav className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0">
            Scientific Webflow
          </Link>
          <div className="flex items-center gap-1 overflow-x-auto">
            {SECTION_IDS.map((sid) => (
              <a
                key={sid}
                href={`#${sid}`}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeSection === sid
                    ? "bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm"
                    : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {sid === "hero" ? "Cover" : sid.charAt(0).toUpperCase() + sid.slice(1)}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <Link href={`/paper/${id}/summary`} className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors">Summary</Link>
            <Link href={`/paper/${id}/presentation`} className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors">Slides</Link>
            <Link href="/workspace" className="text-xs font-medium text-neutral-500 hover:underline">Workspace</Link>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-12 pb-28">
        {/* 1. Hero - Webflow-style: journal badge, title, avatars, key-finding pills */}
        <section id="hero" className="scroll-mt-24 py-8">
          <div className="relative rounded-3xl bg-gradient-to-br from-indigo-500/10 via-white to-violet-500/10 dark:from-indigo-500/20 dark:via-neutral-900 dark:to-violet-500/20 border border-neutral-200/80 dark:border-neutral-700/80 p-8 md:p-14 shadow-xl shadow-indigo-500/5 dark:shadow-indigo-500/10 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.15),transparent)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.2),transparent)]" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_80%,rgba(139,92,246,0.08),transparent)]" />
            <div className="relative">
              {(meta.venue || meta.year) && (
                <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-4">
                  • {meta.venue || "—"} • {typeof meta.year === "number" ? meta.year : "—"}
                </p>
              )}
              <h1 className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-neutral-900 dark:text-white mb-6 leading-tight">
                {meta.title?.trim() || "Untitled"}
              </h1>
              {((meta.authors ?? []).filter(Boolean) as string[]).length > 0 ? (
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <div className="flex -space-x-2">
                    {((meta.authors ?? []).filter(Boolean) as string[]).slice(0, 4).map((author, i) => {
                      const initials = String(author).split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
                      const colors = ["bg-indigo-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500"];
                      return (
                        <div
                          key={i}
                          className={`w-10 h-10 rounded-full ${colors[i % colors.length]} text-white text-sm font-semibold flex items-center justify-center border-2 border-white dark:border-neutral-900 ring-2 ring-white dark:ring-neutral-900`}
                          title={author}
                        >
                          {initials}
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-neutral-700 dark:text-neutral-300">
                    {((meta.authors ?? []).filter(Boolean) as string[]).join(" & ")}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
                  {meta.venue || "—"} · {meta.year ?? "—"}
                </p>
              )}
              {content.key_findings.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {content.key_findings.slice(0, 4).map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/80 dark:border-neutral-600 bg-white/80 dark:bg-neutral-800/80 px-4 py-2 text-sm font-medium text-neutral-800 dark:text-neutral-200 shadow-sm"
                    >
                      <span className="text-indigo-500 dark:text-indigo-400">
                        {i === 0 ? "◆" : i === 1 ? "◇" : i === 2 ? "●" : "○"}
                      </span>
                      {f.statement.slice(0, 40)}{f.statement.length > 40 ? "…" : ""}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xl md:text-2xl text-neutral-700 dark:text-neutral-300 mb-6 leading-relaxed max-w-3xl">
                {content.hero.paper_purpose}
              </p>
              <div className="flex flex-wrap gap-2">
                {content.hero.evidence_spans.map((span, i) => (
                  <CitationChip key={i} span={span} onClick={() => showSource([span])} />
                ))}
              </div>
              {meta.doi && (
                <p className="mt-6 text-sm text-neutral-500 dark:text-neutral-400">
                  DOI {meta.doi}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 2. Main Findings */}
        <section id="findings" className="scroll-mt-24 py-12">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-8 flex items-center gap-3">
            <span className="w-1 h-8 rounded-full bg-indigo-500" />
            Main findings
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {content.key_findings.map((f, i) => (
              <div
                key={i}
                className="rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/80 dark:bg-neutral-900/50 backdrop-blur-sm p-5 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800 transition-all"
              >
                <p className="text-neutral-800 dark:text-neutral-200 mb-3">{f.statement}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <ConfidenceBadge confidence={f.confidence} />
                  {f.evidence_spans.map((span, j) => (
                    <CitationChip key={j} span={span} onClick={() => showSource([span])} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Impact */}
        <section id="impact" className="scroll-mt-24 py-12">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-8 flex items-center gap-3">
            <span className="w-1 h-8 rounded-full bg-violet-500" />
            Impact & significance
          </h2>
          <div className="space-y-5 rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/80 dark:bg-neutral-900/50 backdrop-blur-sm p-6 md:p-8 shadow-sm">
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-1">What problem it addresses</h3>
              <p className="text-neutral-800 dark:text-neutral-200">{content.impact.problem_addressed.slice(0, 500)}{content.impact.problem_addressed.length > 500 ? "…" : ""}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-1">What&apos;s new</h3>
              <p className="text-neutral-800 dark:text-neutral-200">{content.impact.whats_new.slice(0, 500)}{content.impact.whats_new.length > 500 ? "…" : ""}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-1">Who benefits</h3>
              <p className="text-neutral-800 dark:text-neutral-200">{content.impact.who_benefits}</p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {content.impact.evidence_spans.map((span, i) => (
                <CitationChip key={i} span={span} onClick={() => showSource([span])} />
              ))}
            </div>
          </div>
        </section>

        {/* 4. Methods pipeline */}
        <section id="methods" className="scroll-mt-24 py-12">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-8 flex items-center gap-3">
            <span className="w-1 h-8 rounded-full bg-amber-500" />
            Methods & tools pipeline
          </h2>
          <div className="flex flex-wrap gap-4">
            {content.methods_pipeline.map((node, i) => (
              <div
                key={node.id}
                className="rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/80 dark:bg-neutral-900/50 backdrop-blur-sm p-5 min-w-[200px] max-w-[320px] shadow-sm hover:shadow-md hover:border-amber-200 dark:hover:border-amber-800 transition-all"
              >
                <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">{node.label}</p>
                {node.tools.length > 0 && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">Tools: {node.tools.join(", ")}</p>
                )}
                <div className="flex flex-wrap gap-1">
                  {node.evidence_spans.slice(0, 1).map((span, j) => (
                    <CitationChip key={j} span={span} onClick={() => showSource(node.evidence_spans)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Figures */}
        <section id="figures" className="scroll-mt-24 py-12">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white flex items-center gap-3">
              <span className="w-1 h-8 rounded-full bg-emerald-500" />
              Figures
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!id) return;
                  setUnderstandingLoading(true);
                  try {
                    const res = await fetch(`/api/papers/${id}/understand-figures`);
                    if (res.ok) {
                      const data = (await res.json()) as UnderstandFiguresResponse;
                      setFigureUnderstanding(data);
                      setPresets(data.presets);
                      if (data.presets.length && !data.presets.some((p) => p.id === selectedPreset)) {
                        setSelectedPreset(data.presets[0].id);
                      }
                    }
                  } finally {
                    setUnderstandingLoading(false);
                  }
                }}
                disabled={understandingLoading}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
              >
                {understandingLoading ? "Understanding…" : "Understand figures"}
              </button>
              <span className="text-neutral-400 dark:text-neutral-500">|</span>
              <button
                type="button"
                onClick={async () => {
                  if (!id) return;
                  try {
                    const res = await fetch(`/api/papers/${id}/reparse`, { method: "POST" });
                    if (res.ok) window.location.href = `/paper/${id}/process`;
                    else {
                      const d = await res.json().catch(() => ({}));
                      alert(d.error || "Re-parse failed");
                    }
                  } catch {
                    alert("Network error");
                  }
                }}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Re-parse to get figure images
              </button>
            </div>
          </div>
          {(presets.length > 0 || figureUnderstanding?.presets?.length || true) && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-sm text-neutral-600 dark:text-neutral-400">Visual style:</span>
              <select
                value={selectedPreset}
                onChange={async (e) => {
                  const v = e.target.value;
                  setSelectedPreset(v);
                  if (id) {
                    try {
                      await fetch(`/api/papers/${id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ visual_preset_id: v || null }),
                      });
                    } catch {
                      // ignore
                    }
                  }
                }}
                className="rounded-lg border border-neutral-200 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-sm px-3 py-1.5"
              >
                {(presets.length ? presets : figureUnderstanding?.presets?.length ? figureUnderstanding!.presets : DEFAULT_VISUAL_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              {((presets.length ? presets : figureUnderstanding?.presets?.length ? figureUnderstanding!.presets : DEFAULT_VISUAL_PRESETS).find((p) => p.id === selectedPreset)?.description) && (
                <span className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md">
                  {(presets.length ? presets : figureUnderstanding?.presets?.length ? figureUnderstanding!.presets : DEFAULT_VISUAL_PRESETS).find((p) => p.id === selectedPreset)?.description}
                </span>
              )}
            </div>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            {content.figure_explanations.map((fig) => {
              const understood = figureUnderstanding?.figures?.find((u) => u.fig_id === fig.fig_id);
              return (
                <div
                  key={fig.fig_id}
                  className="rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/80 dark:bg-neutral-900/50 overflow-hidden shadow-sm hover:shadow-md transition-all"
                >
                  <div className="bg-neutral-100 dark:bg-neutral-800 p-4 min-h-[120px] flex items-center justify-center text-neutral-500 dark:text-neutral-400 text-sm overflow-hidden">
                    {id ? (
                      <img
                        src={`/api/papers/${id}/figures/${fig.fig_id}/image`}
                        alt={fig.fig_id}
                        className="max-w-full max-h-64 object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                          const fallback = (e.target as HTMLImageElement).nextElementSibling;
                          if (fallback) (fallback as HTMLElement).style.display = "block";
                        }}
                      />
                    ) : null}
                    <span className="text-center" style={{ display: id ? "none" : "block" }}>
                      {fig.fig_id} — image from paper (see caption)
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold mb-2">{fig.fig_id}: What it shows</h3>
                    {understood?.summary && (
                      <p className="text-sm text-emerald-800 dark:text-emerald-200 mb-2">{understood.summary}</p>
                    )}
                    {understood?.topic_or_section && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                        Topic: {understood.topic_or_section}
                      </p>
                    )}
                    <p className="text-sm text-neutral-700 dark:text-neutral-300 mb-2">{fig.what_shows.slice(0, 200)}…</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
                      Can conclude: {fig.what_you_can_conclude.slice(0, 120)}…
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mb-2">
                      Cannot conclude: {fig.what_you_cannot_conclude}
                    </p>
                    {understood?.suggested_presentation && (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 mb-2 italic">
                        Present: {understood.suggested_presentation}
                      </p>
                    )}
                    {fig.stats_parsed && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {fig.stats_parsed.n && `n: ${fig.stats_parsed.n}`}
                        {fig.stats_parsed.p_values?.length ? ` · ${fig.stats_parsed.p_values.join(", ")}` : ""}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {fig.evidence_spans.slice(0, 2).map((span, j) => (
                        <CitationChip key={j} span={span} onClick={() => showSource(fig.evidence_spans)} />
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Results & Discussion */}
        <section id="results" className="scroll-mt-24 py-12">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-8 flex items-center gap-3">
            <span className="w-1 h-8 rounded-full bg-rose-500" />
            Results & discussion
          </h2>
          <div className="space-y-4">
            {content.results_discussion.map((block, i) => (
              <div key={i} className="rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/80 dark:bg-neutral-900/50 p-5 shadow-sm">
                <p className="text-neutral-800 dark:text-neutral-200 mb-2">{block.paragraph}</p>
                {block.figure_refs.length > 0 && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">Refs: {block.figure_refs.join(", ")}</p>
                )}
                <div className="flex flex-wrap gap-1">
                  {block.evidence_spans.map((span, j) => (
                    <CitationChip key={j} span={span} onClick={() => showSource(block.evidence_spans)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Conclusion */}
        <section id="conclusion" className="scroll-mt-24 py-12">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-neutral-900 dark:text-white mb-8 flex items-center gap-3">
            <span className="w-1 h-8 rounded-full bg-sky-500" />
            Conclusion & future directions
          </h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-2">Conclusions</h3>
              <ul className="list-disc list-inside space-y-1 text-neutral-800 dark:text-neutral-200">
                {content.conclusion.bullets.map((b, i) => (
                  <li key={i}>
                    {b.text}
                    <span className="inline-flex ml-1">
                      {b.evidence_spans.map((span, j) => (
                        <CitationChip key={j} span={span} onClick={() => showSource([span])} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {content.conclusion.limitations.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-neutral-500 dark:text-neutral-400 mb-2">Limitations</h3>
                <ul className="list-disc list-inside space-y-1 text-neutral-700 dark:text-neutral-300 text-sm">
                  {content.conclusion.limitations.map((l, i) => (
                    <li key={i}>{l.text}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Export */}
        <section className="scroll-mt-24 py-12 border-t border-neutral-200 dark:border-neutral-800">
          <h2 className="font-heading text-xl font-bold text-neutral-900 dark:text-white mb-4">Export</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                const md = exportStoryAsMarkdown(paper, content);
                const blob = new Blob([md], { type: "text/markdown" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `scientific-webflow-${(meta?.title ?? id ?? "export").slice(0, 40).replace(/[^a-z0-9-_]/gi, "-")}.md`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-xl border border-neutral-300 dark:border-neutral-600 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Download Markdown
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-neutral-300 dark:border-neutral-600 px-5 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Export PDF (print)
            </button>
            <Link
              href={`/paper/${id}/presentation`}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white px-5 py-2.5 text-sm font-medium hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors"
            >
              Open presentation
            </Link>
          </div>
        </section>
      </div>

      {/* Bottom section nav - Webflow-style: Navigate | 4/8 arrows */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-neutral-200/80 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md py-3">
        <div className="max-w-4xl mx-auto px-4 flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => {
              const idx = SECTION_IDS.indexOf(activeSection as (typeof SECTION_IDS)[number]);
              const prev = SECTION_IDS[Math.max(0, idx - 1)];
              document.getElementById(prev)?.scrollIntoView({ behavior: "smooth" });
            }}
            disabled={activeSection === "hero"}
            className="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            aria-label="Previous section"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
            Navigate · {currentSectionIndex}/{sectionCount}
          </span>
          <button
            type="button"
            onClick={() => {
              const idx = SECTION_IDS.indexOf(activeSection as (typeof SECTION_IDS)[number]);
              const next = SECTION_IDS[Math.min(SECTION_IDS.length - 1, idx + 1)];
              document.getElementById(next)?.scrollIntoView({ behavior: "smooth" });
            }}
            disabled={activeSection === SECTION_IDS[SECTION_IDS.length - 1]}
            className="p-2 rounded-lg text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            aria-label="Next section"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      {/* Source panel overlay */}
      {sourceSpans.length > 0 && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/20 dark:bg-black/40"
            onClick={() => setSourceSpans([])}
            aria-hidden
          />
          <SourcePanel paper={paper} spans={sourceSpans} onClose={() => setSourceSpans([])} />
        </div>
      )}
    </main>
  );
}
