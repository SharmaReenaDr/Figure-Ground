import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let paper;
  try {
    [paper] = await db.select().from(papers).where(eq(papers.id, id));
  } catch (e) {
    const err = e as Error & { code?: string };
    const isDb = err?.code === "ECONNREFUSED" || err?.message?.includes("connect");
    return NextResponse.json(
      { error: isDb ? "Database unavailable. Start Postgres and retry." : "Internal server error" },
      { status: isDb ? 503 : 500 }
    );
  }
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  const traceId = paper.traceId ?? undefined;
  return NextResponse.json(
    {
      id: paper.id,
      title: paper.title,
      doi: paper.doi,
      metadata_json: paper.metadataJson,
      pdf_object_key: paper.pdfObjectKey,
      paper_json_object_key: paper.paperJsonObjectKey,
      status: paper.status,
      failure_reason: paper.failureReason,
      created_at: paper.createdAt,
      updated_at: paper.updatedAt,
      parse_sub_step: paper.parseSubStep ?? undefined,
      visual_preset_id: (paper as { visualPresetId?: string | null }).visualPresetId ?? undefined,
    },
    { headers: traceId ? { "X-Trace-Id": traceId } : undefined }
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, id));
  if (!paper) return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  let body: { visual_preset_id?: string | null } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.visual_preset_id !== undefined) {
    const val = body.visual_preset_id == null || body.visual_preset_id === "" ? null : String(body.visual_preset_id).slice(0, 64);
    await db
      .update(papers)
      .set({
        visualPresetId: val,
        updatedAt: new Date(),
      })
      .where(eq(papers.id, id));
  }
  const [updated] = await db.select().from(papers).where(eq(papers.id, id));
  return NextResponse.json({
    id: updated!.id,
    visual_preset_id: (updated as { visualPresetId?: string | null }).visualPresetId ?? undefined,
  });
}
