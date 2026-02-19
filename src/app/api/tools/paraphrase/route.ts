import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/tools/paraphrase
 * Body: { text: string }
 * Returns paraphrased text. v1: prepends "Paraphrased: " and returns the same text.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400 }
      );
    }
    const paraphrased = `Paraphrased: ${text}`;
    return NextResponse.json({ paraphrased });
  } catch (e) {
    console.error("[POST /api/tools/paraphrase]", e);
    return NextResponse.json(
      { error: "Failed to paraphrase" },
      { status: 500 }
    );
  }
}
