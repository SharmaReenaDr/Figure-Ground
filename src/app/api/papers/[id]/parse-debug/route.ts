import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import { parsePdfBuffer } from "@/lib/parser";

/**
 * GET /api/papers/:id/parse-debug
 * Runs the parser on the stored PDF and returns extracted text length, a preview, and figures.
 * Use this to see why figures might not be showing (e.g. empty text, different format).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, id));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  if (!paper.pdfObjectKey) {
    return NextResponse.json({ error: "No PDF stored for this paper." }, { status: 400 });
  }
  try {
    const pdfBuf = await getObject(paper.pdfObjectKey);
    const result = await parsePdfBuffer(pdfBuf, id, { doi: paper.doi ?? undefined });
    const textPreview = result.fullText.slice(0, 3500);
    return NextResponse.json({
      textLength: result.fullText.length,
      textPreview: textPreview + (result.fullText.length > 3500 ? "\n...[truncated]" : ""),
      figureCount: result.figures.length,
      figures: result.figures.map((f) => ({ fig_id: f.fig_id, caption: f.caption.slice(0, 200) })),
    });
  } catch (err) {
    console.error("[parse-debug]", err);
    return NextResponse.json(
      { error: String(err), message: (err as Error).message },
      { status: 500 }
    );
  }
}
