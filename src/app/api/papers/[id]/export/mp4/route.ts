import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { enqueueExportMp4 } from "@/lib/orchestrator";
import { spawn } from "child_process";
import path from "path";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  if (paper.status !== "parsed") {
    return NextResponse.json(
      { error: "Paper must be parsed before exporting video" },
      { status: 400 }
    );
  }

  const jobId = await enqueueExportMp4(paperId);
  await db
    .update(jobs)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(jobs.id, jobId));
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  const completeUrl = `${baseUrl.replace(/\/$/, "")}/api/papers/${paperId}/export/mp4/complete`;
  const scriptPath = path.join(process.cwd(), "scripts", "export-paper-to-video.mjs");

  const child = spawn(
    process.execPath,
    [scriptPath, paperId, baseUrl],
    {
      env: {
        ...process.env,
        MP4_JOB_ID: jobId,
        MP4_COMPLETE_URL: completeUrl,
      },
      cwd: process.cwd(),
      detached: true,
      stdio: "ignore",
    }
  );
  child.unref();

  return NextResponse.json(
    { job_id: jobId, message: "Video export started. Poll /export/mp4/status for progress." },
    { status: 202 }
  );
}
