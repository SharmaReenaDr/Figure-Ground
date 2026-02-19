import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, videoExports } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getObject } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }

  const [video] = await db
    .select()
    .from(videoExports)
    .where(eq(videoExports.paperId, paperId))
    .orderBy(desc(videoExports.createdAt));
  if (!video) {
    return NextResponse.json(
      { error: "No video export found. Request POST /export/mp4 first and wait for completion." },
      { status: 404 }
    );
  }

  try {
    const buf = await getObject(video.videoObjectKey);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "video/webm",
        "Content-Disposition": `attachment; filename="figureground-${paperId.slice(0, 8)}-story.webm"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Video file not found" }, { status: 404 });
  }
}
