"use client";

import type { PaperFigure } from "@/types/paper";

interface FigureListProps {
  figures: PaperFigure[];
  selectedFig: PaperFigure | null;
  onSelect: (fig: PaperFigure) => void;
  paperId?: string;
}

export function FigureList({ figures, selectedFig, onSelect, paperId }: FigureListProps) {
  if (figures.length === 0) {
    return (
      <div className="rounded border border-neutral-200 dark:border-neutral-800 p-4 text-sm text-neutral-500 space-y-2">
        <p>No figures in this paper yet.</p>
        {paperId && (
          <a
            href={`/api/papers/${paperId}/parse-debug`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline block"
          >
            See what was extracted from the PDF →
          </a>
        )}
      </div>
    );
  }
  return (
    <div className="rounded border border-neutral-200 dark:border-neutral-800 overflow-hidden">
      <div className="bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-sm font-medium">
        Figures
      </div>
      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {figures.map((fig) => (
          <li key={fig.fig_id}>
            <button
              type="button"
              onClick={() => onSelect(fig)}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800/50 block ${selectedFig?.fig_id === fig.fig_id ? "bg-neutral-100 dark:bg-neutral-800" : ""}`}
            >
              <span className="font-medium">{fig.fig_id}</span>
              <p className="text-neutral-600 dark:text-neutral-400 truncate mt-0.5">
                {fig.caption}
              </p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
