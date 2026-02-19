import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, jobs, videoExports } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }

  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.paperId, paperId), eq(jobs.type, "export_mp4")))
    .orderBy(desc(jobs.createdAt));
  const [video] = await db
    .select()
    .from(videoExports)
    .where(eq(videoExports.paperId, paperId))
    .orderBy(desc(videoExports.createdAt));

  if (video) {
    return NextResponse.json({
      status: "ready",
      video_ready: true,
      download_path: `/api/papers/${paperId}/export/mp4/download`,
    });
  }
  if (job) {
    return NextResponse.json({
      status: job.status === "completed" ? "ready" : job.status === "failed" ? "failed" : "processing",
      job_id: job.id,
      video_ready: false,
      error: job.failureReason || undefined,
    });
  }
  return NextResponse.json({
    status: "idle",
    video_ready: false,
    message: "POST /api/papers/:id/export/mp4 to start export",
  });
}
