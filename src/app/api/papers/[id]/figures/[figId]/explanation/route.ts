import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, figureExplanations, jobs } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; figId: string }> }
) {
  const { id: paperId, figId } = await params;
  const mode = "scientist"; // could come from query ?mode=
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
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
      explanation_json: cached.explanationJson,
      cached: true,
    });
  }
  return NextResponse.json(
    { explanation_json: null, cached: false, message: "Request POST /explain-figure first or poll job" },
    { status: 202 }
  );
}
