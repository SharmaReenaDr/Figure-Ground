import type { EvidenceSpan } from "./paper";

/** One key finding card in Main Findings section */
export interface KeyFinding {
  statement: string;
  evidence_spans: EvidenceSpan[];
  confidence: "High" | "Medium" | "Low";
}

/** Impact / Significance section */
export interface ImpactContent {
  problem_addressed: string;
  whats_new: string;
  who_benefits: string;
  evidence_spans: EvidenceSpan[];
}

/** Methods pipeline node for the flow diagram */
export interface MethodsPipelineNode {
  id: string;
  label: string;
  kind: "sample" | "method" | "instrument" | "analysis" | "statistics";
  tools: string[];
  parameters: Record<string, string>;
  evidence_spans: EvidenceSpan[];
  order: number;
}

/** Figure detail for Figure-Native Exploration */
export interface FigureExplanationDetail {
  fig_id: string;
  what_shows: string;
  how_made: string;
  what_you_can_conclude: string;
  what_you_cannot_conclude: string;
  stats_parsed?: { p_values?: string[]; n?: string; error_bars?: string; test_names?: string[] };
  evidence_spans: EvidenceSpan[];
  discussion_location?: { section_id: string; chunk_id: string; start_char: number; end_char: number };
}

/** Results & Discussion narrative block */
export interface ResultsDiscussionBlock {
  paragraph: string;
  evidence_spans: EvidenceSpan[];
  figure_refs: string[];
}

/** Conclusion & Future Directions */
export interface ConclusionContent {
  bullets: { text: string; evidence_spans: EvidenceSpan[] }[];
  future_directions: { text: string; evidence_spans: EvidenceSpan[] }[];
  limitations: { text: string; evidence_spans: EvidenceSpan[] }[];
}

/** Hero / Cover section */
export interface HeroContent {
  paper_purpose: string;
  evidence_spans: EvidenceSpan[];
}

/** Full generated content for Webflow Story + Presentation */
export interface WebflowGeneratedContent {
  hero: HeroContent;
  key_findings: KeyFinding[];
  impact: ImpactContent;
  methods_pipeline: MethodsPipelineNode[];
  figure_explanations: FigureExplanationDetail[];
  results_discussion: ResultsDiscussionBlock[];
  conclusion: ConclusionContent;
  quick_summary_bullets: { text: string; evidence_spans: EvidenceSpan[] }[];
}
