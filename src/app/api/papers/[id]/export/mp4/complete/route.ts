import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobs, videoExports } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { putObject } from "@/lib/storage";

/**
 * Called by the export script when video is ready. Receives multipart: jobId, file (video).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  let jobId: string | null = null;
  let buffer: Buffer | null = null;

  try {
    const formData = await request.formData();
    jobId = formData.get("jobId") as string | null;
    const file = formData.get("file") as File | null;
    if (!jobId || !file) {
      return NextResponse.json(
        { error: "Missing jobId or file" },
        { status: 400 }
      );
    }
    const arr = await file.arrayBuffer();
    buffer = Buffer.from(arr);
  } catch (e) {
    console.error("[export/mp4/complete] form parse", e);
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.id, jobId), eq(jobs.paperId, paperId), eq(jobs.type, "export_mp4")));
  if (!job || (job.status !== "pending" && job.status !== "active")) {
    return NextResponse.json({ error: "Job not found or already processed" }, { status: 400 });
  }

  try {
    const key = `papers/${paperId}/export/video.webm`;
    await putObject(key, buffer);
    await db.insert(videoExports).values({
      paperId,
      videoObjectKey: key,
    });
    await db
      .update(jobs)
      .set({
        status: "completed",
        resultJson: { video_object_key: key },
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, jobId));
    return NextResponse.json({ ok: true, key });
  } catch (e) {
    console.error("[export/mp4/complete]", e);
    await db
      .update(jobs)
      .set({
        status: "failed",
        failureReason: String(e),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, jobId));
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
