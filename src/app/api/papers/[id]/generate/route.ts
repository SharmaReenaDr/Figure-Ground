import { NextRequest, NextResponse } from "next/server";
import { getPaperJsonById } from "@/lib/paper-data";
import { generateWebflowContent } from "@/lib/generator";
import type { WebflowGeneratedContent } from "@/types/webflow";

/**
 * GET /api/papers/[id]/generate
 * Returns Webflow-generated content (key findings, impact, methods pipeline, figure explanations, etc.)
 * with strict citations. Requires paper to be parsed (paper-json available).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const paper = await getPaperJsonById(id);
    if (!paper) {
      return NextResponse.json(
        { error: "Paper not found or not yet parsed." },
        { status: 404 }
      );
    }
    const content: WebflowGeneratedContent = generateWebflowContent(paper);
    return NextResponse.json(content);
  } catch (err) {
    console.error("[GET generate]", err);
    return NextResponse.json(
      { error: "Failed to generate content." },
      { status: 500 }
    );
  }
}
