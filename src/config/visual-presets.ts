import type { VisualPreset } from "@/types/figures";

/** Canonical list of visual preset IDs used across the app. */
export const VISUAL_PRESET_IDS = [
  "default",
  "key_result",
  "methods",
  "minimal",
  "full_context",
] as const;

export type VisualPresetId = (typeof VISUAL_PRESET_IDS)[number];

/** Default visual presets: id, label, description. Single source of truth for Story, API, and Workspace. */
export const DEFAULT_VISUAL_PRESETS: VisualPreset[] = [
  { id: "default", label: "Default", description: "Show figures as extracted from the paper." },
  { id: "key_result", label: "Emphasize key result", description: "Highlight the main finding; simplify for slides." },
  { id: "methods", label: "Methods-focused", description: "Focus on workflow and methods panels." },
  { id: "minimal", label: "Minimal", description: "Figure only, minimal caption; good for presentations." },
  { id: "full_context", label: "Full context", description: "Figure with full caption and discussion link." },
];
