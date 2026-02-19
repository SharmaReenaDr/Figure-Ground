import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, figureExplanations } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import { buildFigurePack, generateExplanation } from "@/lib/explanation";
import type { PaperJSON } from "@/types/paper";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  let body: { fig_id: string; mode?: "scientist" | "nonscientist" };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const figId = body.fig_id;
  const mode = body.mode ?? "scientist";
  if (!figId || typeof figId !== "string") {
    return NextResponse.json({ error: "fig_id is required" }, { status: 400 });
  }
  const [cached] = await db
    .select()
    .from(figureExplanations)
    .where(
      and(
        eq(figureExplanations.paperId, paperId),
        eq(figureExplanations.figId, figId),
        eq(figureExplanations.mode, mode)
      )
    );
  if (cached) {
    return NextResponse.json({
      job_id: null,
      cached: true,
      explanation_json: cached.explanationJson,
    });
  }
  let paperJson: PaperJSON;
  if (paper.paperJsonObjectKey) {
    const buf = await getObject(paper.paperJsonObjectKey);
    paperJson = JSON.parse(buf.toString("utf-8")) as PaperJSON;
  } else {
    return NextResponse.json(
      { error: "Paper not parsed yet; request paper-json first" },
      { status: 400 }
    );
  }
  const fig = paperJson.figures.find((f) => f.fig_id === figId);
  if (!fig) {
    return NextResponse.json({ error: "Figure not found" }, { status: 404 });
  }
  const pack = buildFigurePack(paperJson, fig);
  const explanation = generateExplanation(pack, mode);
  await db.insert(figureExplanations).values({
    paperId,
    figId,
    mode,
    explanationJson: explanation as unknown as Record<string, unknown>,
  });
  return NextResponse.json({
    job_id: null,
    cached: false,
    explanation_json: explanation,
  });
}
