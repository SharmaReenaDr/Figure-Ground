import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { enqueueParse, getTraceId } from "@/lib/orchestrator";

/**
 * POST /api/papers/:id/reparse
 * Re-runs PDF parsing for this paper (e.g. to pick up improved figure extraction).
 * Clears stored paper JSON, sets status to parsing, and enqueues a new parse job.
 * The next GET /api/papers/:id/paper-json will run the parser and return updated data.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, id));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  if (!paper.pdfObjectKey) {
    return NextResponse.json(
      { error: "No PDF stored for this paper. Re-upload the paper." },
      { status: 400 }
    );
  }
  const traceId = getTraceId();
  try {
    await db
      .update(papers)
      .set({
        paperJsonObjectKey: null,
        status: "parsing",
        failureReason: null,
        traceId,
        updatedAt: new Date(),
      })
      .where(eq(papers.id, id));
    const jobId = await enqueueParse(id, paper.pdfObjectKey, traceId);
    return NextResponse.json({ ok: true, job_id: jobId, trace_id: traceId });
  } catch (e) {
    console.error("[POST reparse]", e);
    return NextResponse.json(
      { error: "Failed to enqueue re-parse. Try again." },
      { status: 500 }
    );
  }
}
