import pptxgen from "pptxgenjs";
import type { PaperJSON, PaperFigure } from "@/types/paper";

/**
 * Target style: scientific-webflow-horizontal-1080p (motion-design Webflow visuals).
 * Content is kept as-is from the paper; no rewriting. Output is 16:9 for sharing/talks.
 */
export interface PptxExportOptions {
  /** If provided, figure slides will include the actual image when available. */
  getFigureImage?: (paperId: string, fig: PaperFigure) => Promise<Buffer | null>;
  paperId?: string;
  /** Visual preset: affects figure slide layout (minimal = big image small caption, key_result = emphasis, etc.) */
  visualPresetId?: string | null;
}

function safeStr(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}
function safeAuthors(meta: PaperJSON["metadata"]): string {
  const a = meta.authors;
  if (!Array.isArray(a)) return "Authors not specified";
  return a.map((x) => (x != null ? String(x).trim() : "")).filter(Boolean).join(", ") || "Authors not specified";
}
function safeTitle(meta: PaperJSON["metadata"]): string {
  return safeStr(meta.title) || "Untitled";
}

export async function generatePptx(
  paper: PaperJSON,
  options: PptxExportOptions = {}
): Promise<Buffer> {
  const { getFigureImage, paperId, visualPresetId } = options;
  const preset = visualPresetId && String(visualPresetId).trim() || "default";
  const isMinimal = preset === "minimal";
  const isKeyResult = preset === "key_result";
  const isMethods = preset === "methods";
  const meta = paper.metadata;
  const title = safeTitle(meta);
  const authorsStr = safeAuthors(meta);
  const year = typeof meta.year === "number" && !Number.isNaN(meta.year) ? meta.year : new Date().getFullYear();
  const pres = new pptxgen();

  pres.layout = "LAYOUT_16x9";
  pres.title = title;
  pres.author = authorsStr;
  pres.subject = "FigureGround — citation-grounded summary";

  const citation = meta.doi
    ? `DOI: ${safeStr(meta.doi)}`
    : `${authorsStr} (${year}). ${title}.`;

  const slide1 = pres.addSlide();
  slide1.addText(title, { x: 0.5, y: 1, w: 9, h: 1.2, fontSize: 24, bold: true });
  slide1.addText(authorsStr, { x: 0.5, y: 2.2, w: 9, h: 0.5, fontSize: 14 });
  slide1.addText(citation, { x: 0.5, y: 2.8, w: 9, h: 0.6, fontSize: 10, color: "666666" });

  const introSection = paper.sections.find(
    (s) => /introduction|abstract/i.test(s.heading)
  );
  const introText = introSection?.text_chunks[0]?.text ?? "Not specified in paper.";
  const slide2 = pres.addSlide();
  slide2.addText("Research question & motivation", { x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true });
  slide2.addText(introText.slice(0, 1200), { x: 0.5, y: 0.9, w: 9, h: 2.2, fontSize: 12 });
  slide2.addText("(Content from paper)", { x: 0.5, y: 3.1, w: 9, fontSize: 9, color: "888888" });

  const slide3 = pres.addSlide();
  slide3.addText("Methods pipeline", { x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true });
  if (paper.methods.length > 0) {
    paper.methods.forEach((m, i) => {
      slide3.addText(`${i + 1}. ${m.step}`, {
        x: 0.5,
        y: 0.9 + i * 0.4,
        w: 9,
        h: 0.4,
        fontSize: 11,
      });
    });
  } else {
    slide3.addText("Not specified in paper.", { x: 0.5, y: 0.9, w: 9, h: 0.5, fontSize: 12 });
  }

  for (const fig of paper.figures.slice(0, 15)) {
    const slide = pres.addSlide();
    let imageAdded = false;
    if (paperId && getFigureImage) {
      try {
        const imgBuf = await getFigureImage(paperId, fig);
        if (imgBuf && imgBuf.length > 0) {
          const ext = (fig.image_path || "").toLowerCase().slice(-4);
          const mime = ext === ".png" ? "png" : ext === ".jpg" || ext === ".jpeg" ? "jpeg" : "png";
          const b64 = imgBuf.toString("base64");
          const imgW = isMinimal ? 8 : isKeyResult ? 6 : 5;
          const imgH = isMinimal ? 4.2 : isKeyResult ? 3.5 : 3.2;
          const imgX = isMinimal ? 0.5 : 0.5;
          const imgY = isMinimal ? 0.4 : 0.5;
          slide.addImage({
            data: `image/${mime};base64,${b64}`,
            x: imgX,
            y: imgY,
            w: imgW,
            h: imgH,
          });
          imageAdded = true;
        }
      } catch {
        // ignore
      }
    }
    const titleFontSize = isKeyResult ? 18 : 16;
    slide.addText(fig.fig_id, { x: 0.5, y: 0.2, w: 9, h: 0.4, fontSize: titleFontSize, bold: true });
    const captionY = imageAdded ? (isMinimal ? 4.8 : isKeyResult ? 4.2 : 3.8) : 0.6;
    const captionH = isMinimal ? 0.5 : 1.4;
    const captionFont = isMinimal ? 9 : 11;
    slide.addText(isMinimal ? fig.caption.slice(0, 200) + (fig.caption.length > 200 ? "…" : "") : fig.caption, {
      x: 0.5,
      y: captionY,
      w: 9,
      h: captionH,
      fontSize: captionFont,
    });
    slide.addText(`Source: ${title} — ${fig.fig_id}`, {
      x: 0.5,
      y: 5.3,
      w: 9,
      fontSize: 9,
      color: "666666",
    });
  }

  const conclusionsSection = paper.sections.find(
    (s) => /discussion|conclusion/i.test(s.heading)
  );
  const conclusionsText = conclusionsSection?.text_chunks[0]?.text ?? "Not specified in paper.";
  const slideC = pres.addSlide();
  slideC.addText("Conclusions", { x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true });
  slideC.addText(conclusionsText.slice(0, 1500), { x: 0.5, y: 0.9, w: 9, h: 2.5, fontSize: 12 });

  const slideL = pres.addSlide();
  slideL.addText("Limitations & future directions", { x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true });
  if (paper.limitations.length > 0) {
    paper.limitations.forEach((l, i) => {
      slideL.addText(`• ${l.text}`, {
        x: 0.5,
        y: 0.9 + i * 0.35,
        w: 9,
        h: 0.35,
        fontSize: 11,
      });
    });
  } else {
    slideL.addText("From discussion when available.", { x: 0.5, y: 0.9, w: 9, h: 0.5, fontSize: 12 });
  }

  const slideR = pres.addSlide();
  slideR.addText("References", { x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true });
  const refText = meta.doi
    ? `This paper: DOI ${safeStr(meta.doi)}`
    : `${authorsStr}. ${title}.`;
  slideR.addText(refText, { x: 0.5, y: 0.9, w: 9, h: 0.6, fontSize: 11 });
  if (paper.references.length > 0) {
    paper.references.slice(0, 12).forEach((r, i) => {
      slideR.addText(`${i + 1}. ${r.raw}`, {
        x: 0.5,
        y: 1.6 + i * 0.35,
        w: 9,
        h: 0.35,
        fontSize: 10,
      });
    });
  }

  const out = await pres.write({ outputType: "nodebuffer" });
  return Buffer.from(out as ArrayBuffer);
}
