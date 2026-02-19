"use client";

import type { EvidenceSpan } from "@/types/paper";

interface CitationChipProps {
  span: EvidenceSpan;
  label?: string;
  onClick?: () => void;
  className?: string;
}

export function CitationChip({ span, label, onClick, className = "" }: CitationChipProps) {
  const refLabel = span.section_id ? `${span.section_id}` : "Source";
  const displayLabel = label ?? refLabel;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 dark:border-indigo-700/80 bg-indigo-50/80 dark:bg-indigo-900/30 px-3 py-1 text-xs font-medium text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-800/50 transition-colors ${className}`}
      title="View source in paper"
    >
      <span aria-hidden className="opacity-70">↗</span>
      {displayLabel}
    </button>
  );
}
