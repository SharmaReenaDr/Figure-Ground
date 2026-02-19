export interface EvidenceSpan {
  source_type: "paragraph" | "caption" | "table";
  section_id: string;
  chunk_id: string;
  start_char: number;
  end_char: number;
}

export interface PaperMetadata {
  title: string;
  authors: string[];
  venue: string;
  year: number;
  doi: string | null;
}

export interface TextChunk {
  chunk_id: string;
  text: string;
}

export interface Section {
  id: string;
  heading: string;
  text_chunks: TextChunk[];
}

export interface FigureMentionSpan {
  source_type: "paragraph";
  section_id: string;
  chunk_id: string;
  start_char: number;
  end_char: number;
}

export interface PaperFigure {
  fig_id: string;
  caption: string;
  image_path: string;
  mention_spans: FigureMentionSpan[];
  optional_panels?: unknown[];
  optional_chart_type?: string;
}

export interface PaperTable {
  table_id: string;
  caption: string;
  extracted_text_or_csv: string;
}

export interface Claim {
  claim_text: string;
  evidence_spans: EvidenceSpan[];
  confidence: "High" | "Medium" | "Low";
}

export interface MethodStep {
  step: string;
  tools: string[];
  parameters: Record<string, unknown>;
  evidence_spans: EvidenceSpan[];
}

export interface Limitation {
  text: string;
  evidence_spans: EvidenceSpan[];
}

export interface PaperJSON {
  version: string;
  paper_id: string;
  metadata: PaperMetadata;
  sections: Section[];
  references: { ref_id: string; raw: string; optional_structured?: Record<string, unknown> }[];
  figures: PaperFigure[];
  tables: PaperTable[];
  claims: Claim[];
  methods: MethodStep[];
  limitations: Limitation[];
}
