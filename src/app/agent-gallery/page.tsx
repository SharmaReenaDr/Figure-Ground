"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";

const AGENT_TOOLS: { label: string; description: string; href: string }[] = [
  { label: "Search Papers", description: "Find papers by topic or query.", href: "/search" },
  { label: "Literature Review", description: "Paste a DOI or pick from library, then view summary.", href: "/literature-review" },
  { label: "Draft (AI Writer)", description: "Generate a short draft from a paper (title + abstract or excerpt).", href: "/draft" },
  { label: "Diagrams", description: "Create and edit diagrams.", href: "/diagrams" },
  { label: "Presentation", description: "Build slide decks from papers.", href: "/presentation" },
  { label: "Paraphraser", description: "Rephrase text while preserving meaning.", href: "/paraphraser" },
  { label: "Citation Generator", description: "Generate citations in various styles.", href: "/citation-generator" },
  { label: "Extract Data", description: "Extract structured data from documents.", href: "/extract-data" },
  { label: "Find Topics", description: "Discover related topics and themes.", href: "/find-topics" },
  { label: "Chat with PDF", description: "Pick a paper in the library, then open chat.", href: "/workspace" },
  { label: "AI Detector", description: "Check text for AI-generated content.", href: "/ai-detector" },
];

export default function AgentGalleryPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">Agent Gallery</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-8">
          All tools in one place. Use the links below to open each feature.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          {AGENT_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="block rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-5 shadow-sm hover:shadow-md hover:border-neutral-300 dark:hover:border-neutral-600 transition-all text-left"
            >
              <h2 className="font-semibold text-neutral-900 dark:text-white mb-1">{tool.label}</h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">{tool.description}</p>
              <span className="mt-2 inline-block text-sm font-medium text-indigo-600 dark:text-indigo-400">
                Open →
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-6 text-xs text-neutral-500 dark:text-neutral-500">
          Chat with PDF: go to Library (<Link href="/workspace" className="text-indigo-600 dark:text-indigo-400 underline">Workspace</Link>), pick a paper, then open chat.
        </p>
      </div>
    </AppShell>
  );
}
