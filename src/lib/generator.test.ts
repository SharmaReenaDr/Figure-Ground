import { describe, it, expect } from "vitest";
import { generateWebflowContent } from "./generator";
import type { PaperJSON } from "@/types/paper";

const minimalPaper: PaperJSON = {
  version: "1.0",
  paper_id: "test",
  metadata: {
    title: "Test paper",
    authors: ["A", "B"],
    venue: "Journal",
    year: 2024,
    doi: null,
  },
  sections: [
    {
      id: "sec0",
      heading: "Introduction",
      text_chunks: [{ chunk_id: "c0", text: "We aimed to solve X. This study shows that Y works." }],
    },
    {
      id: "sec1",
      heading: "Results",
      text_chunks: [{ chunk_id: "c1", text: "We found that treatment increased yield. Figure 1 shows the effect. Another sentence here." }],
    },
    {
      id: "sec2",
      heading: "Discussion",
      text_chunks: [{ chunk_id: "c2", text: "Our results indicate that Y is effective. Future work will extend to Z." }],
    },
    {
      id: "sec3",
      heading: "Methods",
      text_chunks: [{ chunk_id: "c3", text: "We used qPCR and microscopy. Statistical tests were performed with student t-test." }],
    },
  ],
  references: [],
  figures: [
    {
      fig_id: "fig1",
      caption: "Figure 1: Main result. n=3, P<0.05.",
      image_path: "",
      mention_spans: [{ source_type: "paragraph", section_id: "sec1", chunk_id: "c1", start_char: 0, end_char: 20 }],
    },
  ],
  tables: [],
  claims: [],
  methods: [
    {
      step: "We used qPCR and microscopy.",
      tools: [],
      parameters: {},
      evidence_spans: [{ source_type: "paragraph", section_id: "sec3", chunk_id: "c3", start_char: 0, end_char: 30 }],
    },
  ],
  limitations: [],
};

describe("generateWebflowContent", () => {
  it("returns all required keys", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(out).toHaveProperty("hero");
    expect(out).toHaveProperty("key_findings");
    expect(out).toHaveProperty("impact");
    expect(out).toHaveProperty("methods_pipeline");
    expect(out).toHaveProperty("figure_explanations");
    expect(out).toHaveProperty("results_discussion");
    expect(out).toHaveProperty("conclusion");
    expect(out).toHaveProperty("quick_summary_bullets");
  });

  it("hero has paper_purpose and evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(out.hero.paper_purpose).toBeTruthy();
    expect(Array.isArray(out.hero.evidence_spans)).toBe(true);
    expect(out.hero.evidence_spans.length).toBeGreaterThanOrEqual(0);
  });

  it("key findings have statement, evidence_spans, and confidence", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(Array.isArray(out.key_findings)).toBe(true);
    for (const f of out.key_findings) {
      expect(f).toHaveProperty("statement");
      expect(Array.isArray(f.evidence_spans)).toBe(true);
      expect(["High", "Medium", "Low"]).toContain(f.confidence);
    }
  });

  it("impact has evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(out.impact).toHaveProperty("problem_addressed");
    expect(out.impact).toHaveProperty("whats_new");
    expect(out.impact).toHaveProperty("who_benefits");
    expect(Array.isArray(out.impact.evidence_spans)).toBe(true);
  });

  it("methods_pipeline nodes have evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(Array.isArray(out.methods_pipeline)).toBe(true);
    for (const node of out.methods_pipeline) {
      expect(Array.isArray(node.evidence_spans)).toBe(true);
      expect(node.evidence_spans.length).toBeGreaterThan(0);
    }
  });

  it("figure_explanations have evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(out.figure_explanations.length).toBe(1);
    const fig = out.figure_explanations[0];
    expect(fig.fig_id).toBe("fig1");
    expect(Array.isArray(fig.evidence_spans)).toBe(true);
    expect(fig.evidence_spans.length).toBeGreaterThan(0);
  });

  it("conclusion bullets have evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(Array.isArray(out.conclusion.bullets)).toBe(true);
    for (const b of out.conclusion.bullets) {
      expect(b).toHaveProperty("text");
      expect(Array.isArray(b.evidence_spans)).toBe(true);
    }
  });

  it("quick_summary_bullets have text and evidence_spans", () => {
    const out = generateWebflowContent(minimalPaper);
    expect(Array.isArray(out.quick_summary_bullets)).toBe(true);
    for (const b of out.quick_summary_bullets) {
      expect(b).toHaveProperty("text");
      expect(Array.isArray(b.evidence_spans)).toBe(true);
    }
  });
});
