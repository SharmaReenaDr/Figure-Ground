/**
 * Single source of truth for app navigation and features (reference: SciSpace).
 * Used by AppShell sidebar and home shortcut row. Add routes here as we build features.
 */

export type FeatureStatus = "live" | "soon";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  status: FeatureStatus;
}

/** Sidebar: full feature list from reference + FigureGround-specific. Order matches reference where applicable. */
export const SIDEBAR_FEATURES: NavItem[] = [
  { id: "home", label: "Home", href: "/", status: "live" },
  { id: "library", label: "Library", href: "/workspace", status: "live" },
  { id: "agent-gallery", label: "Agent Gallery", href: "/agent-gallery", status: "live" },
  { id: "ai-writer", label: "AI Writer", href: "/draft", status: "live" },
  { id: "chat-pdf", label: "Chat with PDF", href: "/workspace", status: "live" },
  { id: "literature-review", label: "Literature Review", href: "/literature-review", status: "live" },
  { id: "find-topics", label: "Find Topics", href: "/find-topics", status: "live" },
  { id: "diagrams", label: "Diagrams", href: "/diagrams", status: "live" },
  { id: "story", label: "Story", href: "/workspace", status: "live" },
  { id: "paraphraser", label: "Paraphraser", href: "/paraphraser", status: "live" },
  { id: "citation-generator", label: "Citation Generator", href: "/citation-generator", status: "live" },
  { id: "presentation", label: "Presentation", href: "/presentation", status: "live" },
  { id: "extract-data", label: "Extract Data", href: "/extract-data", status: "live" },
  { id: "ai-detector", label: "AI Detector", href: "/ai-detector", status: "live" },
];

/** Home page shortcut row (reference: Search Papers, Literature Review, Draft, Diagrams, Presentation). */
export const HOME_SHORTCUTS: NavItem[] = [
  { id: "search-papers", label: "Search Papers", href: "/search", status: "live" },
  { id: "literature-review", label: "Literature Review", href: "/literature-review", status: "live" },
  { id: "draft", label: "Draft", href: "/draft", status: "live" },
  { id: "diagrams", label: "Diagrams", href: "/diagrams", status: "live" },
  { id: "presentation", label: "Presentation", href: "/presentation", status: "live" },
];
