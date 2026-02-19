import { NextRequest, NextResponse } from "next/server";
import { getPaperJsonById } from "@/lib/paper-data";

function getFullText(paper: { sections: { text_chunks: { text: string }[] }[] }): string {
  return paper.sections
    .flatMap((s) => s.text_chunks?.map((c) => c.text) ?? [])
    .join("\n\n");
}

/**
 * POST /api/papers/[id]/chat
 * Body: { message: string }
 * Returns: { reply: string } — template reply using paper title + first 500 chars of content (no external LLM).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  let body: { message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body.", reply: "" },
      { status: 400 }
    );
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json(
      { error: "message is required.", reply: "" },
      { status: 400 }
    );
  }

  const paper = await getPaperJsonById(id);
  if (!paper) {
    return NextResponse.json(
      { error: "Paper not found or not yet parsed.", reply: "" },
      { status: 404 }
    );
  }

  const title = paper.metadata?.title ?? "this paper";
  const fullText = getFullText(paper);
  const context = fullText.slice(0, 2000);
  const snippet = fullText.slice(0, 500);

  const reply =
    `Based on the paper "${title}", here's a response. You asked: "${message.slice(0, 200)}". ` +
    `The relevant part of the paper is: ${snippet}${fullText.length > 500 ? "…" : ""}`;

  return NextResponse.json({ reply });
}
