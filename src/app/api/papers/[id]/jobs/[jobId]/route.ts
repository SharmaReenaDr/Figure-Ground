import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; jobId: string }> }
) {
  const { id: paperId, jobId } = await params;
  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.id, jobId), eq(jobs.paperId, paperId)));
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: job.id,
    paper_id: job.paperId,
    type: job.type,
    status: job.status,
    payload_json: job.payloadJson,
    result_json: job.resultJson,
    failure_reason: job.failureReason,
    created_at: job.createdAt,
    updated_at: job.updatedAt,
  });
}
