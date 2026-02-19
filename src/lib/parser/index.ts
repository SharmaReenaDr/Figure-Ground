import type { PaperJSON, PaperFigure, Section, FigureMentionSpan, MethodStep, EvidenceSpan } from "@/types/paper";

const SECTION_HEADINGS = [
  "abstract",
  "introduction",
  "methods",
  "materials and methods",
  "results",
  "discussion",
  "conclusion",
  "references",
  "supplementary",
  "acknowledgment",
  "acknowledgments",
];

function detectSections(text: string): { heading: string; start: number; end: number }[] {
  const lines = text.split(/\r?\n/);
  const sections: { heading: string; start: number; end: number }[] = [];
  let currentStart = 0;
  const fullText = lines.join("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    const isHeading =
      SECTION_HEADINGS.some((h) => lower === h || lower.startsWith(h + " ") || lower === h + "s") ||
      (/^(introduction|methods|results|discussion)$/i.test(lower) && trimmed.length < 50);
    if (isHeading && trimmed.length < 100) {
      const pos = fullText.indexOf(line, currentStart);
      if (pos >= 0) {
        sections.push({ heading: trimmed, start: pos, end: pos + line.length });
        currentStart = pos + line.length;
      }
    }
  }
  if (sections.length === 0) {
    sections.push({ heading: "Full text", start: 0, end: fullText.length });
  }
  return sections;
}

/** Normalize PDF text: line endings, collapse Figure\\n1 into Figure 1 for regex. */
function normalizeTextForFigures(text: string): string {
  let t = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  // Collapse "Figure\n1" or "Fig.\n1" so we can match across line breaks
  t = t.replace(/\b(Figure|Fig\.?|FIG\.?)\s*\n\s*(\d+[A-Za-z]?)\b/gi, "$1 $2");
  return t;
}

/** Match "Figure 1", "Fig. 1", "FIG. 1", "Fig 1" etc. Case-insensitive. */
const FIGURE_NUM_REGEX = /\b(?:Figure|Fig\.?|FIG\.?)\s*(\d+[A-Za-z]?)\b/g;

function extractFiguresFromText(text: string): { figId: string; caption: string; index: number }[] {
  const normalized = normalizeTextForFigures(text);
  const figures: { figId: string; caption: string; index: number }[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(FIGURE_NUM_REGEX.source, "gi");

  while ((m = re.exec(normalized)) !== null) {
    const num = m[1];
    const id = `fig${num}`;
    if (figures.some((f) => f.figId === id)) continue;

    // Caption: from end of this match to the next "Figure N" or "Fig. N" or end of string
    const start = m.index + m[0].length;
    const rest = normalized.slice(start);
    const nextFig = rest.match(/\b(?:Figure|Fig\.?|FIG\.?)\s*\d+[A-Za-z]?\b/i);
    const captionEnd = nextFig ? nextFig.index! : rest.length;
    let caption = rest.slice(0, captionEnd).trim();

    // Trim to first 2–3 lines if very long; take first sentence or 400 chars
    caption = caption.replace(/\s+/g, " ").slice(0, 1200);
    if (caption.length < 2) caption = `Figure ${num} (see paper for caption).`;

    figures.push({
      figId: id,
      caption: caption.startsWith("Figure ") || /^Fig\.?\s/i.test(caption) ? caption : `Figure ${num}: ${caption}`,
      index: figures.length,
    });
  }

  // Fallback: if no figures found, scan line-by-line for "Figure N" or "Fig. N" (PDFs sometimes use weird spacing/encoding)
  if (figures.length === 0) {
    const lineByLine = /(?:Figure|Fig\.?|FIG\.?)\s*(\d+[A-Za-z]?)/gi;
    let lineMatch: RegExpExecArray | null;
    while ((lineMatch = lineByLine.exec(normalized)) !== null) {
      const num = lineMatch[1];
      const id = `fig${num}`;
      if (figures.some((f) => f.figId === id)) continue;
      const start = lineMatch.index + lineMatch[0].length;
      const rest = normalized.slice(start);
      const nextFig = rest.match(/(?:Figure|Fig\.?|FIG\.?)\s*\d+[A-Za-z]?/i);
      const captionEnd = nextFig ? rest.indexOf(nextFig[0]) : rest.length;
      let caption = rest.slice(0, Math.max(0, captionEnd)).trim().replace(/\s+/g, " ").slice(0, 800);
      if (caption.length < 2) caption = `Figure ${num} (see paper for caption).`;
      figures.push({
        figId: id,
        caption: `Figure ${num}: ${caption}`,
        index: figures.length,
      });
    }
  }

  // Last resort: if text mentions "figure" but we still have zero, add a single placeholder
  if (figures.length === 0 && /figure|fig\.?\s*\d/i.test(normalized)) {
    figures.push({
      figId: "fig1",
      caption: "Figure 1: (Caption could not be extracted from this PDF. The paper may use images or unusual formatting.)",
      index: 0,
    });
  }
  // If PDF gave almost no text (e.g. scanned/image PDF), add one placeholder so the UI shows something
  if (figures.length === 0 && normalized.length < 200) {
    figures.push({
      figId: "fig1",
      caption: "Figure 1: (Very little text was extracted. This PDF may be image-based or use non-standard text.)",
      index: 0,
    });
  }

  figures.sort((a, b) => {
    const aNum = a.figId.replace(/^fig/i, "");
    const bNum = b.figId.replace(/^fig/i, "");
    const aN = parseInt(aNum, 10) || 0;
    const bN = parseInt(bNum, 10) || 0;
    if (aN !== bN) return aN - bN;
    return (aNum || "").localeCompare(bNum || "");
  });
  figures.forEach((f, i) => {
    f.index = i;
  });
  return figures;
}

function findFigureMentions(text: string, figId: string): FigureMentionSpan[] {
  const spans: FigureMentionSpan[] = [];
  const idNum = figId.replace(/^fig/i, "");
  const patterns = [
    new RegExp(`(Figure\\s+${idNum}\\b)`, "gi"),
    new RegExp(`(Fig\\.?\\s*${idNum}\\b)`, "gi"),
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      spans.push({
        source_type: "paragraph",
        section_id: "sec0",
        chunk_id: "c0",
        start_char: m.index,
        end_char: m.index + m[1].length,
      });
    }
  }
  return spans;
}

function extractMethods(sections: Section[]): MethodStep[] {
  const methodsSection = sections.find(
    (s) =>
      /^methods?$/i.test(s.heading) ||
      /^materials and methods$/i.test(s.heading)
  );
  if (!methodsSection || methodsSection.text_chunks.length === 0) return [];
  const text = methodsSection.text_chunks.map((c) => c.text).join("\n");
  const steps: MethodStep[] = [];
  const numbered = text.split(/(?=\d+[.)]\s)/).filter((s) => s.trim().length > 20);
  if (numbered.length > 1) {
    numbered.forEach((para, i) => {
      const stepText = para.trim().replace(/^\d+[.)]\s*/, "").slice(0, 500);
      if (stepText) {
        steps.push({
          step: stepText,
          tools: [],
          parameters: {},
          evidence_spans: [
            {
              source_type: "paragraph",
              section_id: methodsSection.id,
              chunk_id: methodsSection.text_chunks[0]?.chunk_id ?? "c0",
              start_char: 0,
              end_char: stepText.length,
            } as EvidenceSpan,
          ],
        });
      }
    });
  } else {
    const sentences = text.split(/(?<=[.])\s+/).filter((s) => s.trim().length > 30);
    sentences.slice(0, 10).forEach((sent) => {
      const t = sent.trim().slice(0, 500);
      if (t)
        steps.push({
          step: t,
          tools: [],
          parameters: {},
          evidence_spans: [
            {
              source_type: "paragraph",
              section_id: methodsSection.id,
              chunk_id: methodsSection.text_chunks[0]?.chunk_id ?? "c0",
              start_char: 0,
              end_char: t.length,
            } as EvidenceSpan,
          ],
        });
    });
  }
  return steps;
}

export interface ParseResult {
  paperId: string;
  metadata: PaperJSON["metadata"];
  sections: Section[];
  figures: PaperFigure[];
  fullText: string;
}

export type ParseProgressStep =
  | "extracting_text"
  | "detecting_sections"
  | "extracting_figures"
  | "extracting_methods";

export async function parsePdfBuffer(
  buffer: Buffer,
  paperId: string,
  options?: { title?: string; doi?: string | null; onProgress?: (step: ParseProgressStep) => void | Promise<void> }
): Promise<ParseResult> {
  const onProgress = options?.onProgress;
  const pdfParse = (await import("pdf-parse")).default;
  onProgress?.("extracting_text");
  const data = await pdfParse(buffer);
  const text = (data.text || "").replace(/\r\n/g, "\n");
  onProgress?.("detecting_sections");
  const sectionRanges = detectSections(text);
  const sections: Section[] = sectionRanges.map((sec, i) => {
    const nextStart = sectionRanges[i + 1]?.start ?? text.length;
    const chunkText = text.slice(sec.end, nextStart).trim();
    return {
      id: `sec${i}`,
      heading: sec.heading,
      text_chunks: [{ chunk_id: `sec${i}-c0`, text: chunkText }],
    };
  });
  if (sections.length === 0) {
    sections.push({
      id: "sec0",
      heading: "Content",
      text_chunks: [{ chunk_id: "sec0-c0", text }],
    });
  }
  onProgress?.("extracting_figures");
  const figureInfos = extractFiguresFromText(text);
  const figures: PaperFigure[] = figureInfos.map((f) => ({
    fig_id: f.figId,
    caption: f.caption,
    image_path: "",
    mention_spans: findFigureMentions(text, f.figId),
  }));
  onProgress?.("extracting_methods");
  const metadata: PaperJSON["metadata"] = {
    title: options?.title ?? data.info?.Title ?? "Untitled",
    authors: Array.isArray(data.info?.Author) ? data.info.Author : data.info?.Author ? [String(data.info.Author)] : [],
    venue: "",
    year: data.info?.CreationDate ? new Date(data.info.CreationDate).getFullYear() : new Date().getFullYear(),
    doi: options?.doi ?? null,
  };
  return {
    paperId,
    metadata,
    sections,
    figures,
    fullText: text,
  };
}

export function buildPaperJsonFromParseResult(
  result: ParseResult,
  paperId: string
): PaperJSON {
  const methods = extractMethods(result.sections);
  return {
    version: "1.0",
    paper_id: paperId,
    metadata: result.metadata,
    sections: result.sections,
    references: [],
    figures: result.figures,
    tables: [],
    claims: [],
    methods,
    limitations: [],
  };
}
