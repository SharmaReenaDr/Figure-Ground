/**
 * Figure extraction: render PDF pages and crop to actual figure regions (not full-page
 * screenshots). Uses LLM vision when available (Ollama local/free or OpenAI); otherwise
 * tight content-band crop. Single pipeline, no duplicate logic.
 */
import { putObject } from "@/lib/storage";
import { getLLMProvider } from "@/lib/llm";

const MAX_PAGES = 20;
const SCALE = 2;

/** Tight center crop when no vision: 20% margin each side → 60%×60% center. Reduces "screenshot" look. */
const CROP_MARGIN_PCT = 20;

export type FigureCaptionMap = Map<string, string>;

type BBox = { x: number; y: number; width: number; height: number };

/**
 * Crop to a tight center band (no vision). Returns PNG buffer.
 */
async function cropToContentBand(pageBuffer: Buffer): Promise<Buffer> {
  try {
    const sharp = (await import("sharp")).default;
    const meta = await sharp(pageBuffer).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w < 10 || h < 10) return pageBuffer;
    const left = Math.round((CROP_MARGIN_PCT / 100) * w);
    const top = Math.round((CROP_MARGIN_PCT / 100) * h);
    const width = Math.max(1, w - 2 * left);
    const height = Math.max(1, h - 2 * top);
    return sharp(pageBuffer)
      .extract({ left, top, width, height })
      .png()
      .toBuffer();
  } catch {
    return pageBuffer;
  }
}

/**
 * Vision agent: detect figure bounding box(es) on a page. Uses LLM provider (Ollama or OpenAI).
 * Returns one or more bboxes (e.g. one main figure, or multiple panels fig1a, fig1b).
 */
async function detectFigureRegionsWithVision(
  pageBuffer: Buffer,
  captionHint?: string
): Promise<BBox[]> {
  const provider = getLLMProvider();
  if (!provider?.supportsVision) return [];

  try {
    const base64 = pageBuffer.toString("base64");
    const prompt = `This image is one page from a research paper. Identify every distinct figure, chart, graph, diagram, or photograph (including subpanels like 1a, 1b). Exclude headers, footers, page numbers, body text, and captions.
Return ONLY a JSON array of bounding boxes. Each box: {"x": number, "y": number, "width": number, "height": number} in pixels from top-left. Order: left-to-right then top-to-bottom. If there is exactly one main figure, return one object.${captionHint ? ` Caption context: ${captionHint.slice(0, 200)}` : ""}
Example: [{"x":50,"y":100,"width":400,"height":300}] or [{"x":50,"y":100,"width":350,"height":250},{"x":420,"y":100,"width":350,"height":250}]
Return only the JSON array, no other text.`;

    const { text } = await provider.chat({
      messages: [{ role: "user", content: prompt, images: [base64] }],
      maxTokens: 400,
    });
    const arrayMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    const singleMatch = text.match(/\{\s*"x"[\s\S]*\}/);
    let boxes: BBox[] = [];
    if (arrayMatch) {
      try {
        boxes = JSON.parse(arrayMatch[0]) as BBox[];
      } catch {
        // ignore
      }
    }
    if (boxes.length === 0 && singleMatch) {
      try {
        const one = JSON.parse(singleMatch[0]) as BBox;
        if (typeof one.x === "number" && typeof one.width === "number") boxes = [one];
      } catch {
        // ignore
      }
    }
    const sharp = (await import("sharp")).default;
    const meta = await sharp(pageBuffer).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w < 10 || h < 10) return [];
    return boxes
      .map((b) => ({
        x: Math.max(0, Math.round(Number(b.x) || 0)),
        y: Math.max(0, Math.round(Number(b.y) || 0)),
        width: Math.max(20, Math.round(Number(b.width) || 0)),
        height: Math.max(20, Math.round(Number(b.height) || 0)),
      }))
      .filter((b) => b.x + b.width <= w && b.y + b.height <= h);
  } catch {
    return [];
  }
}

function clampBbox(b: BBox, w: number, h: number): BBox {
  let { x, y, width, height } = b;
  if (x + width > w) width = w - x;
  if (y + height > h) height = h - y;
  return { x, y, width: Math.max(1, width), height: Math.max(1, height) };
}

/**
 * Extract and save figure images. Uses multi-agent style: render page → vision detects
 * regions (or fallback to one tight crop) → crop and save. Figures are assigned in order
 * across pages (page1 boxes → fig1, fig1a…; page2 boxes → next ids…). No duplicate logic.
 */
export async function extractAndSaveFigureImages(
  pdfBuffer: Buffer,
  paperId: string,
  figureIds: string[],
  onProgress?: (message: string) => void,
  figureCaptions?: FigureCaptionMap
): Promise<Map<string, string>> {
  const saved = new Map<string, string>();
  if (figureIds.length === 0) return saved;
  const useVision = Boolean(getLLMProvider()?.supportsVision);

  try {
    const { pdf } = await import("pdf-to-img");
    const document = await pdf(pdfBuffer, { scale: SCALE });
    const totalPages = Math.min(document.length, MAX_PAGES);
    let figureIndex = 0;

    for (let pageNum = 1; pageNum <= totalPages && figureIndex < figureIds.length; pageNum++) {
      onProgress?.(`Rendering page ${pageNum}/${totalPages}…`);
      const pageImage = await document.getPage(pageNum);
      const pageBuf = Buffer.isBuffer(pageImage) ? pageImage : Buffer.from(pageImage);
      if (pageBuf.length === 0) continue;

      let boxes: BBox[] = [];
      if (useVision) {
        const captionHint = figureIds[figureIndex] ? figureCaptions?.get(figureIds[figureIndex]) : undefined;
        onProgress?.(`Detecting figure regions on page ${pageNum}…`);
        boxes = await detectFigureRegionsWithVision(pageBuf, captionHint);
      }
      if (boxes.length === 0) {
        boxes = [{ x: 0, y: 0, width: 0, height: 0 }];
      }

      const sharp = (await import("sharp")).default;
      const meta = await sharp(pageBuf).metadata();
      const w = meta.width ?? 0;
      const h = meta.height ?? 0;

      for (const box of boxes) {
        if (figureIndex >= figureIds.length) break;
        const figId = figureIds[figureIndex];
        let cropBuf: Buffer;
        if (box.width >= 20 && box.height >= 20 && useVision) {
          const clamped = clampBbox(box, w, h);
          cropBuf = await sharp(pageBuf)
            .extract({
              left: clamped.x,
              top: clamped.y,
              width: clamped.width,
              height: clamped.height,
            })
            .png()
            .toBuffer();
        } else {
          cropBuf = await cropToContentBand(pageBuf);
        }
        const key = `papers/${paperId}/figures/${figId}.png`;
        await putObject(key, cropBuf);
        saved.set(figId, key);
        figureIndex++;
      }
    }
  } catch (e) {
    console.warn("[pdf-figures] extract failed:", (e as Error).message);
  }
  return saved;
}
