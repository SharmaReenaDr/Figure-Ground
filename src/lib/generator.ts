import type {
  PaperJSON,
  Section,
  EvidenceSpan,
  MethodStep,
} from "@/types/paper";
import type {
  WebflowGeneratedContent,
  HeroContent,
  KeyFinding,
  ImpactContent,
  MethodsPipelineNode,
  FigureExplanationDetail,
  ResultsDiscussionBlock,
  ConclusionContent,
} from "@/types/webflow";

/** Get full text of a section for searching */
function getSectionText(section: Section): string {
  return section.text_chunks.map((c) => c.text).join("\n");
}

/** Create an evidence span for a chunk and character range */
function span(
  sectionId: string,
  chunkId: string,
  start: number,
  end: number,
  sourceType: "paragraph" | "caption" | "table" = "paragraph"
): EvidenceSpan {
  return {
    source_type: sourceType,
    section_id: sectionId,
    chunk_id: chunkId,
    start_char: start,
    end_char: end,
  };
}

/** Find first chunk in section */
function firstChunk(section: Section) {
  const chunk = section.text_chunks[0];
  return chunk ? { chunk_id: chunk.chunk_id, text: chunk.text } : null;
}

/** Extract a short purpose statement from intro/abstract (first 1–2 sentences) with span */
function buildHero(paper: PaperJSON): HeroContent {
  const intro =
    paper.sections.find(
      (s) =>
        /^abstract$/i.test(s.heading) ||
        /^introduction$/i.test(s.heading)
    ) ?? paper.sections[0];
  const fc = firstChunk(intro);
  if (!fc) {
    return {
      paper_purpose: "Purpose could not be extracted from the paper.",
      evidence_spans: [],
    };
  }
  const text = fc.text;
  const firstSentenceEnd = text.match(/[.!?]\s+/);
  const end = firstSentenceEnd ? firstSentenceEnd.index! + firstSentenceEnd[0].length : Math.min(300, text.length);
  const purpose = text.slice(0, end).trim();
  return {
    paper_purpose: purpose,
    evidence_spans: [span(intro.id, fc.chunk_id, 0, end)],
  };
}

/** Extract key findings from results/discussion as claims with citations */
function buildKeyFindings(paper: PaperJSON): KeyFinding[] {
  const results = paper.sections.find((s) => /^results$/i.test(s.heading));
  const discussion = paper.sections.find((s) => /^discussion$/i.test(s.heading));
  const sources: { section: Section; text: string }[] = [];
  if (results) sources.push({ section: results, text: getSectionText(results) });
  if (discussion) sources.push({ section: discussion, text: getSectionText(discussion) });
  if (sources.length === 0) {
    const first = paper.sections[0];
    if (first) sources.push({ section: first, text: getSectionText(first) });
  }

  const findings: KeyFinding[] = [];
  const sentenceRegex = /[^.!?]+[.!?]+/g;
  let count = 0;
  const maxFindings = 8;

  for (const { section, text } of sources) {
    const chunk = section.text_chunks[0];
    if (!chunk) continue;
    let m: RegExpExecArray | null;
    const re = new RegExp(sentenceRegex.source, "g");
    while ((m = re.exec(text)) !== null && count < maxFindings) {
      const sent = m[0].trim();
      if (sent.length < 40 || sent.length > 400) continue;
      const start = m.index;
      const end = m.index + m[0].length;
      findings.push({
        statement: sent,
        evidence_spans: [span(section.id, chunk.chunk_id, start, end)],
        confidence: "Medium",
      });
      count++;
    }
  }

  if (findings.length === 0 && paper.claims.length > 0) {
    return paper.claims.slice(0, 8).map((c) => ({
      statement: c.claim_text,
      evidence_spans: c.evidence_spans,
      confidence: c.confidence,
    }));
  }
  return findings.slice(0, 8);
}

/** Build impact from introduction and discussion */
function buildImpact(paper: PaperJSON): ImpactContent {
  const intro = paper.sections.find((s) => /^introduction$/i.test(s.heading));
  const disc = paper.sections.find((s) => /^discussion$/i.test(s.heading));
  const fcIntro = intro ? firstChunk(intro) : null;
  const fcDisc = disc ? firstChunk(disc) : null;

  const problem = fcIntro
    ? fcIntro.text.slice(0, 400).trim()
    : "Not extracted.";
  const whatsNew = fcDisc
    ? fcDisc.text.slice(0, 350).trim()
    : fcIntro
      ? fcIntro.text.slice(0, 350).trim()
      : "Not extracted.";
  const whoBenefits = "Researchers and practitioners in the field (see Introduction/Discussion).";

  const evidence: EvidenceSpan[] = [];
  if (fcIntro) evidence.push(span(intro!.id, fcIntro.chunk_id, 0, Math.min(400, fcIntro.text.length)));
  if (fcDisc) evidence.push(span(disc!.id, fcDisc.chunk_id, 0, Math.min(350, fcDisc.text.length)));

  return {
    problem_addressed: problem,
    whats_new: whatsNew,
    who_benefits: whoBenefits,
    evidence_spans: evidence,
  };
}

/** Build methods pipeline nodes from MethodStep[] and detect tools */
const TOOL_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(?:q?PCR|RT-?qPCR|real-?time PCR)\b/i, label: "qPCR" },
  { pattern: /\bmicroscopy\b/i, label: "Microscopy" },
  { pattern: /\b(?:confocal|fluorescence)\b/i, label: "Confocal/Fluorescence" },
  { pattern: /\b(?:RNA-?seq|RNA seq|sequencing)\b/i, label: "RNA-seq" },
  { pattern: /\bChIP-?seq\b/i, label: "ChIP-seq" },
  { pattern: /\bCRISPR\b/i, label: "CRISPR" },
  { pattern: /\bELISA\b/i, label: "ELISA" },
  { pattern: /\b(?:IVIS|Lumina|imaging)\b/i, label: "Imaging" },
  { pattern: /\b(?:ImageJ|Zen)\b/i, label: "ImageJ/Zen" },
  { pattern: /\b(?:Illumina|HiSeq|sequencer)\b/i, label: "Sequencer" },
  { pattern: /\b(?:ICP-?OES|ICP-?MS)\b/i, label: "ICP-OES/MS" },
  { pattern: /\b(?:immunoblot|Western)\b/i, label: "Immunoblot" },
  { pattern: /\b(?:t-?test|student|ANOVA|statistical)\b/i, label: "Statistics" },
];

function buildMethodsPipeline(paper: PaperJSON): MethodsPipelineNode[] {
  const nodes: MethodsPipelineNode[] = [];
  paper.methods.forEach((step, i) => {
    const tools: string[] = [];
    for (const { pattern, label } of TOOL_PATTERNS) {
      if (pattern.test(step.step) && !tools.includes(label)) tools.push(label);
    }
    nodes.push({
      id: `node-${i}`,
      label: step.step.slice(0, 120) + (step.step.length > 120 ? "…" : ""),
      kind: "method",
      tools: tools.length ? tools : [],
      parameters: (step.parameters as Record<string, string>) ?? {},
      evidence_spans: step.evidence_spans,
      order: i,
    });
  });
  return nodes;
}

/** Build figure explanation from caption + nearby text */
function buildFigureExplanations(paper: PaperJSON): FigureExplanationDetail[] {
  return paper.figures.map((fig) => {
    const captionSpan: EvidenceSpan = {
      source_type: "caption",
      section_id: "caption",
      chunk_id: fig.fig_id,
      start_char: 0,
      end_char: fig.caption.length,
    };
    const linked = fig.mention_spans.length > 0
      ? fig.mention_spans
      : [];
    const discussionLocation =
      linked.length > 0
        ? {
            section_id: linked[0].section_id,
            chunk_id: linked[0].chunk_id,
            start_char: linked[0].start_char,
            end_char: linked[0].end_char,
          }
        : undefined;

    const pValues: string[] = [];
    const pMatch = fig.caption.match(/\b[Pp]\s*[<>=]\s*[\d.]+\b/g);
    if (pMatch) pValues.push(...pMatch);
    const nMatch = fig.caption.match(/\bn\s*=\s*\d+/i);
    const stats = pValues.length || nMatch
      ? {
          p_values: pValues.length ? pValues : undefined,
          n: nMatch ? nMatch[0] : undefined,
          error_bars: /\b(?:SD|SEM|±)\b/.test(fig.caption) ? "Present in caption" : undefined,
          test_names: fig.caption.match(/\b(t-?test|ANOVA|student)\b/gi) ?? undefined,
        }
      : undefined;

    return {
      fig_id: fig.fig_id,
      what_shows: fig.caption.slice(0, 500),
      how_made: "See Methods and figure caption (not specified here to avoid invention).",
      what_you_can_conclude: `Caption states: ${fig.caption.slice(0, 300)}${fig.caption.length > 300 ? "…" : ""}`,
      what_you_cannot_conclude: "Do not infer beyond what the authors state; generalisability and causality require the full paper.",
      stats_parsed: stats,
      evidence_spans: [captionSpan, ...linked],
      discussion_location: discussionLocation,
    };
  });
}

/** Build results & discussion narrative from section text */
function buildResultsDiscussion(paper: PaperJSON): ResultsDiscussionBlock[] {
  const blocks: ResultsDiscussionBlock[] = [];
  const results = paper.sections.find((s) => /^results$/i.test(s.heading));
  const discussion = paper.sections.find((s) => /^discussion$/i.test(s.heading));
  for (const section of [results, discussion].filter(Boolean)) {
    if (!section) continue;
    const text = getSectionText(section);
    const chunk = section.text_chunks[0];
    if (!chunk) continue;
    const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 60);
    let offset = 0;
    for (const para of paragraphs.slice(0, 6)) {
      const start = text.indexOf(para, offset);
      if (start === -1) break;
      const end = start + para.length;
      offset = end;
      const figureRefs = para.match(/\b(?:Figure|Fig\.?)\s*\d+[A-Za-z]?/gi) ?? [];
      blocks.push({
        paragraph: para.trim().slice(0, 800),
        evidence_spans: [span(section.id, chunk.chunk_id, start, end)],
        figure_refs: Array.from(new Set(figureRefs)),
      });
    }
  }
  return blocks.slice(0, 10);
}

/** Build conclusion from discussion/conclusion section */
function buildConclusion(paper: PaperJSON): ConclusionContent {
  const disc = paper.sections.find((s) => /^discussion$/i.test(s.heading));
  const concl = paper.sections.find((s) => /^conclusion/i.test(s.heading));
  const section = concl ?? disc ?? paper.sections[paper.sections.length - 1];
  const fc = section ? firstChunk(section) : null;
  const text = fc ? fc.text : "";
  const bullets = text
    .split(/(?<=[.])\s+/)
    .filter((s) => s.trim().length > 30)
    .slice(0, 6)
    .map((s) => ({
      text: s.trim().slice(0, 300),
      evidence_spans: fc
        ? [span(section!.id, fc.chunk_id, text.indexOf(s), text.indexOf(s) + s.length)]
        : [],
    }));

  const limitations = (paper.limitations ?? []).map((lim) => ({
    text: lim.text,
    evidence_spans: lim.evidence_spans,
  }));

  return {
    bullets,
    future_directions: bullets.slice(-2).map((b) => ({ text: b.text, evidence_spans: b.evidence_spans })),
    limitations: limitations.length > 0 ? limitations : bullets.slice(-1).map((b) => ({ text: b.text, evidence_spans: b.evidence_spans })),
  };
}

/** Quick summary: 8–12 bullets with citations */
function buildQuickSummary(paper: PaperJSON): WebflowGeneratedContent["quick_summary_bullets"] {
  const intro = paper.sections.find((s) => /^abstract$/i.test(s.heading) || /^introduction$/i.test(s.heading));
  const results = paper.sections.find((s) => /^results$/i.test(s.heading));
  const bullets: { text: string; evidence_spans: EvidenceSpan[] }[] = [];
  const addFrom = (sec: Section | undefined, maxLen: number) => {
    if (!sec) return;
    const chunk = sec.text_chunks[0];
    if (!chunk) return;
    const sentences = chunk.text.match(/[^.!?]+[.!?]+/g) ?? [];
    for (const s of sentences.slice(0, 4)) {
      const t = s.trim();
      if (t.length < 25 || t.length > 200) continue;
      const start = chunk.text.indexOf(t);
      bullets.push({
        text: t.slice(0, maxLen),
        evidence_spans: [span(sec.id, chunk.chunk_id, start, start + t.length)],
      });
    }
  };
  addFrom(intro, 120);
  addFrom(results, 120);
  if (paper.claims.length > 0) {
    for (const c of paper.claims.slice(0, 6)) {
      bullets.push({ text: c.claim_text.slice(0, 120), evidence_spans: c.evidence_spans });
    }
  }
  return bullets.slice(0, 12);
}

/** Orchestrator: produce full WebflowGeneratedContent from PaperJSON. All outputs cite paper spans. */
export function generateWebflowContent(paper: PaperJSON): WebflowGeneratedContent {
  return {
    hero: buildHero(paper),
    key_findings: buildKeyFindings(paper),
    impact: buildImpact(paper),
    methods_pipeline: buildMethodsPipeline(paper),
    figure_explanations: buildFigureExplanations(paper),
    results_discussion: buildResultsDiscussion(paper),
    conclusion: buildConclusion(paper),
    quick_summary_bullets: buildQuickSummary(paper),
  };
}
