import { describe, it, expect } from "vitest";

// Test figure extraction logic (same regex/normalize as in index.ts)
function normalizeTextForFigures(text: string): string {
  let t = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  t = t.replace(/\b(Figure|Fig\.?|FIG\.?)\s*\n\s*(\d+[A-Za-z]?)\b/gi, "$1 $2");
  return t;
}
const FIGURE_NUM_REGEX = /\b(?:Figure|Fig\.?|FIG\.?)\s*(\d+[A-Za-z]?)\b/g;
function extractFiguresFromText(text: string): { figId: string; caption: string }[] {
  const normalized = normalizeTextForFigures(text);
  const figures: { figId: string; caption: string }[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(FIGURE_NUM_REGEX.source, "gi");
  while ((m = re.exec(normalized)) !== null) {
    const num = m[1];
    const id = `fig${num}`;
    if (figures.some((f) => f.figId === id)) continue;
    const start = m.index + m[0].length;
    const rest = normalized.slice(start);
    const nextFig = rest.match(/\b(?:Figure|Fig\.?|FIG\.?)\s*\d+[A-Za-z]?\b/i);
    const captionEnd = nextFig ? nextFig.index! : rest.length;
    let caption = rest.slice(0, captionEnd).trim().replace(/\s+/g, " ").slice(0, 1200);
    if (caption.length < 2) caption = `Figure ${num} (see paper for caption).`;
    figures.push({ figId: id, caption: `Figure ${num}: ${caption}` });
  }
  return figures;
}

describe("Figure extraction", () => {
  it("finds Figure 1 and Figure 2 with captions on next line", () => {
    const text = `
Some intro text.

Figure 1
The dual benefit of a dominant mutation in Arabidopsis.

Figure 2
Expression levels under stress.
`;
    const figs = extractFiguresFromText(text);
    expect(figs.length).toBe(2);
    expect(figs[0].figId).toBe("fig1");
    expect(figs[0].caption).toContain("dual benefit");
    expect(figs[1].figId).toBe("fig2");
    expect(figs[1].caption).toContain("Expression levels");
  });

  it("finds Fig. 1 and FIG. 2", () => {
    const text = "Fig. 1: Overview. FIG. 2: Details.";
    const figs = extractFiguresFromText(text);
    expect(figs.length).toBe(2);
    expect(figs[0].figId).toBe("fig1");
    expect(figs[1].figId).toBe("fig2");
  });

  it("handles Figure and number split across lines (PDF artifact)", () => {
    const text = "Results\nFigure\n1\nCaption here.";
    const figs = extractFiguresFromText(text);
    expect(figs.length).toBeGreaterThanOrEqual(1);
    expect(figs[0].figId).toBe("fig1");
  });
});
