import type { PaperJSON, EvidenceSpan, Section } from "@/types/paper";

/**
 * Resolve evidence span to the actual text excerpt from the paper.
 * Used by Source Panel to show supporting text for any claim.
 */
export function getSourceTextForSpan(paper: PaperJSON, span: EvidenceSpan): string {
  if (span.source_type === "caption") {
    const fig = paper.figures.find((f) => f.fig_id === span.chunk_id);
    if (fig) {
      const start = span.start_char ?? 0;
      const end = span.end_char ?? fig.caption.length;
      return fig.caption.slice(start, end);
    }
    return "(Caption not found)";
  }
  const section = paper.sections.find((s) => s.id === span.section_id);
  if (!section) return "(Section not found)";
  for (const chunk of section.text_chunks) {
    if (chunk.chunk_id === span.chunk_id) {
      const start = Math.max(0, span.start_char);
      const end = Math.min(chunk.text.length, span.end_char);
      return chunk.text.slice(start, end);
    }
  }
  return "(Chunk not found)";
}

export function getSectionHeading(paper: PaperJSON, sectionId: string): string {
  const section = paper.sections.find((s) => s.id === sectionId);
  return section?.heading ?? sectionId;
}
