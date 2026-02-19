"use client";

import type { PaperJSON } from "@/types/paper";
import type { EvidenceSpan } from "@/types/paper";
import { getSourceTextForSpan, getSectionHeading } from "@/lib/source-text";

interface SourcePanelProps {
  paper: PaperJSON | null;
  spans: EvidenceSpan[];
  onClose: () => void;
  className?: string;
}

export function SourcePanel({ paper, spans, onClose, className = "" }: SourcePanelProps) {
  if (!paper || spans.length === 0) return null;
  return (
    <div
      className={`absolute right-0 top-0 z-50 h-full w-full max-w-md border-l border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl overflow-auto ${className}`}
      role="dialog"
      aria-label="Source panel"
    >
      <div className="sticky top-0 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-700 bg-white/95 dark:bg-neutral-900/95 backdrop-blur px-4 py-3">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Source — supporting text</h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white"
          aria-label="Close"
        >
          ×
        </button>
      </div>
      <div className="p-4 space-y-4">
        {spans.map((span, i) => {
          const heading = getSectionHeading(paper, span.section_id);
          const text = getSourceTextForSpan(paper, span);
          return (
            <div key={i} className="rounded-lg border border-neutral-200 dark:border-neutral-700 p-3">
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">{heading}</p>
              <p className="text-sm text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap">{text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
