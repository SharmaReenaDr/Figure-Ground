import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/tools/ai-detect
 * Body: { text: string }
 * Returns word count, label (v1: "unknown"), and disclaimer. Real response, no placeholder.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = typeof body.text === "string" ? body.text : "";
    const wordCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
    return NextResponse.json({
      wordCount,
      label: "unknown",
      disclaimer: "For research use only. This is not a definitive classifier.",
    });
  } catch (e) {
    console.error("[POST /api/tools/ai-detect]", e);
    return NextResponse.json(
      { error: "Failed to analyze" },
      { status: 500 }
    );
  }
}
