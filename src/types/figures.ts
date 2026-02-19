/** Agentic understanding: per-figure summary and topic from paper content */
export interface FigureUnderstanding {
  fig_id: string;
  summary: string;
  topic_or_section: string;
  suggested_presentation: string;
}

/** Visual customization preset for figures/presentation */
export interface VisualPreset {
  id: string;
  label: string;
  description: string;
}

/** Response from understand-figures API */
export interface UnderstandFiguresResponse {
  figures: FigureUnderstanding[];
  presets: VisualPreset[];
}
