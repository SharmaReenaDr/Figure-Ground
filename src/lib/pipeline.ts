/**
 * Single agentic pipeline: PDF or DOI → parsed paper + figure images → visual story.
 * One entry point only; no duplicate pages or duplicate parse/figure logic.
 * Used by: GET /api/papers/[id]/paper-json (and reparse triggers the same flow).
 */
import { getObject, putObject } from "@/lib/storage";
import { parsePdfBuffer, buildPaperJsonFromParseResult } from "@/lib/parser";
import { extractAndSaveFigureImages } from "@/lib/pdf-figures";
import type { PaperJSON } from "@/types/paper";
import type { ParseProgressStep } from "@/lib/parser";

export type { ParseProgressStep };

export interface PipelineInput {
  paperId: string;
  pdfBuffer: Buffer;
  doi?: string | null;
  title?: string;
  onProgress?: (step: ParseProgressStep) => void | Promise<void>;
}

export interface PipelineResult {
  paperJson: PaperJSON;
  paperJsonStorageKey: string;
}

/**
 * Run the full pipeline: parse PDF (text + sections + figures list) → extract figure
 * images (vision or tight crop) → build and save paper JSON. Single flow for upload
 * or DOI; no separate "figure-only" or duplicate parse paths.
 */
export async function runPaperToVisualStoryPipeline(
  input: PipelineInput
): Promise<PipelineResult> {
  const { paperId, pdfBuffer, doi, title, onProgress } = input;

  onProgress?.("extracting_text");
  const parseResult = await parsePdfBuffer(pdfBuffer, paperId, {
    doi,
    title,
    onProgress,
  });

  onProgress?.("extracting_figures");
  const paperJson = buildPaperJsonFromParseResult(parseResult, paperId);
  const figureIds = paperJson.figures.map((f) => f.fig_id);
  const figureCaptions = new Map(paperJson.figures.map((f) => [f.fig_id, f.caption]));

  const imagePaths = await extractAndSaveFigureImages(
    pdfBuffer,
    paperId,
    figureIds,
    (msg) => onProgress?.("extracting_figures"),
    figureCaptions
  );
  for (const fig of paperJson.figures) {
    const path = imagePaths.get(fig.fig_id);
    if (path) fig.image_path = path;
  }

  const key = `papers/${paperId}/paper.json`;
  await putObject(key, Buffer.from(JSON.stringify(paperJson), "utf-8"));

  return { paperJson, paperJsonStorageKey: key };
}
