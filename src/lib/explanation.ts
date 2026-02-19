import type { PaperFigure, PaperJSON, EvidenceSpan } from "@/types/paper";

export interface FigurePack {
  figId: string;
  caption: string;
  linkedParagraphs: string[];
  imagePath: string;
  paperId: string;
}

export interface StructuredExplanation {
  what_it_contains: string;
  experimental_context: string;
  key_trend: string;
  author_conclusion: string;
  supported_vs_not: string;
  pitfalls: string;
  confidence: "High" | "Medium" | "Low";
  evidence_spans: EvidenceSpan[];
}

export function buildFigurePack(
  paper: PaperJSON,
  fig: PaperFigure
): FigurePack {
  const linkedParagraphs: string[] = [];
  for (const span of fig.mention_spans) {
    const sec = paper.sections.find((s) => s.id === span.section_id);
    if (!sec) continue;
    for (const chunk of sec.text_chunks) {
      if (chunk.chunk_id === span.chunk_id) {
        const excerpt = chunk.text.slice(
          Math.max(0, span.start_char - 50),
          span.end_char + 150
        );
        if (excerpt.trim()) linkedParagraphs.push(excerpt.trim());
        break;
      }
    }
  }
  if (linkedParagraphs.length === 0 && paper.sections.length > 0) {
    const firstChunk = paper.sections[0].text_chunks[0];
    if (firstChunk) linkedParagraphs.push(firstChunk.text.slice(0, 500));
  }
  return {
    figId: fig.fig_id,
    caption: fig.caption,
    linkedParagraphs,
    imagePath: fig.image_path,
    paperId: paper.paper_id,
  };
}

export function generateExplanation(
  pack: FigurePack,
  mode: "scientist" | "nonscientist"
): StructuredExplanation {
  const evidence: EvidenceSpan[] = [
    {
      source_type: "caption",
      section_id: "caption",
      chunk_id: pack.figId,
      start_char: 0,
      end_char: pack.caption.length,
    },
  ];
  const contextFromText =
    pack.linkedParagraphs.length > 0
      ? pack.linkedParagraphs[0].slice(0, 300)
      : "";
  if (mode === "scientist") {
    return {
      what_it_contains: `This figure (${pack.figId}) presents: ${pack.caption.slice(0, 200)}${pack.caption.length > 200 ? "…" : ""}`,
      experimental_context: contextFromText
        ? `Relevant text from the paper: ${contextFromText}…`
        : "Not specified in paper.",
      key_trend: "Not specified in paper.",
      author_conclusion: "Not specified in paper.",
      supported_vs_not: "Placeholder: run full pipeline for grounded supported vs not supported.",
      pitfalls: "Common pitfalls: correlation vs causation; missing controls; unclear n. Not specified in paper for this figure.",
      confidence: "Low",
      evidence_spans: evidence,
    };
  }
  return {
    what_it_contains: `In simple terms, this figure shows: ${pack.caption.slice(0, 150)}${pack.caption.length > 150 ? "…" : ""}`,
    experimental_context: contextFromText
      ? `The paper says (simplified): ${contextFromText.slice(0, 200)}…`
      : "Not specified in paper.",
    key_trend: "Not specified in paper.",
    author_conclusion: "Not specified in paper.",
    supported_vs_not: "We need more analysis to say what is clearly supported.",
    pitfalls: "Always consider: was this a single study? Are there other explanations?",
    confidence: "Low",
    evidence_spans: evidence,
  };
}
