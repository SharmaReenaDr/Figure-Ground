import { describe, it, expect } from "vitest";
import { buildFigurePack, generateExplanation } from "./explanation";
import type { PaperJSON, PaperFigure } from "@/types/paper";

const minimalPaper: PaperJSON = {
  version: "1.0",
  paper_id: "test-id",
  metadata: { title: "Test", authors: [], venue: "", year: 2024, doi: null },
  sections: [
    { id: "sec0", heading: "Introduction", text_chunks: [{ chunk_id: "c0", text: "Figure 1 shows the result." }] },
  ],
  references: [],
  figures: [
    {
      fig_id: "fig1",
      caption: "Figure 1: Main result.",
      image_path: "",
      mention_spans: [{ source_type: "paragraph", section_id: "sec0", chunk_id: "c0", start_char: 0, end_char: 14 }],
    },
  ],
  tables: [],
  claims: [],
  methods: [],
  limitations: [],
};

describe("buildFigurePack", () => {
  it("builds pack with linked paragraphs from mention_spans", () => {
    const fig = minimalPaper.figures[0] as PaperFigure;
    const pack = buildFigurePack(minimalPaper, fig);
    expect(pack.figId).toBe("fig1");
    expect(pack.caption).toBe("Figure 1: Main result.");
    expect(pack.linkedParagraphs.length).toBeGreaterThan(0);
    expect(pack.paperId).toBe("test-id");
  });

  it("uses first section chunk when no mention_spans match", () => {
    const figNoSpans: PaperFigure = {
      fig_id: "fig2",
      caption: "Figure 2",
      image_path: "",
      mention_spans: [],
    };
    const pack = buildFigurePack(minimalPaper, figNoSpans);
    expect(pack.linkedParagraphs.length).toBeGreaterThan(0);
  });
});

describe("generateExplanation", () => {
  it("returns structured explanation with evidence_spans in scientist mode", () => {
    const fig = minimalPaper.figures[0] as PaperFigure;
    const pack = buildFigurePack(minimalPaper, fig);
    const out = generateExplanation(pack, "scientist");
    expect(out.what_it_contains).toBeDefined();
    expect(out.confidence).toBe("Low");
    expect(out.evidence_spans.length).toBeGreaterThan(0);
  });

  it("returns non-scientist explanation when mode is nonscientist", () => {
    const fig = minimalPaper.figures[0] as PaperFigure;
    const pack = buildFigurePack(minimalPaper, fig);
    const out = generateExplanation(pack, "nonscientist");
    expect(out.what_it_contains).toContain("simple");
  });
});
