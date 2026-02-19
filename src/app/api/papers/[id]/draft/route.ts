import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import type { PaperJSON } from "@/types/paper";

const DRAFT_MAX_CONTENT_CHARS = 500;

function buildDraftFromPaperJson(data: PaperJSON): string {
  let contentPart = "";
  const sections = data.sections ?? [];
  // Prefer Abstract section if present
  const abstractSection = sections.find((s) => /^abstract$/i.test(s.heading?.trim() ?? ""));
  const firstSection = abstractSection ?? sections[0];
  if (firstSection?.text_chunks?.length) {
    const sectionText = firstSection.text_chunks.map((c) => c.text).join(" ");
    contentPart = sectionText.slice(0, DRAFT_MAX_CONTENT_CHARS);
    if (sectionText.length > DRAFT_MAX_CONTENT_CHARS) contentPart += "…";
  } else if (sections.length > 0) {
    let full = "";
    for (const sec of sections) {
      for (const ch of sec.text_chunks ?? []) {
        full += ch.text + " ";
      }
    }
    contentPart = full.trim().slice(0, DRAFT_MAX_CONTENT_CHARS);
    if (full.length > DRAFT_MAX_CONTENT_CHARS) contentPart += "…";
  }
  return contentPart;
}

async function getDraftForPaperId(id: string): Promise<{ draft: string } | NextResponse> {
  const [paper] = await db.select().from(papers).where(eq(papers.id, id));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  const meta = paper.metadataJson as { title?: string } | null;
  const title = paper.title ?? meta?.title ?? "Untitled";
  let contentPart = "";
  try {
    if (paper.paperJsonObjectKey) {
      const buf = await getObject(paper.paperJsonObjectKey);
      const data = JSON.parse(buf.toString("utf-8")) as PaperJSON;
      contentPart = buildDraftFromPaperJson(data);
    }
  } catch (err) {
    console.error("[draft]", err);
  }
  const draft = contentPart ? `${title}\n\n${contentPart}` : title;
  return { draft };
}

/**
 * GET /api/papers/[id]/draft
 * Returns a short draft string: title + abstract (if present) or first 500 chars of content.
 * No LLM; concatenation only.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await getDraftForPaperId(id);
  if (result instanceof NextResponse) return result;
  return NextResponse.json(result);
}

/**
 * POST /api/papers/[id]/draft
 * Same as GET: returns { draft: string } for the given paper.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await getDraftForPaperId(id);
  if (result instanceof NextResponse) return result;
  return NextResponse.json(result);
}
