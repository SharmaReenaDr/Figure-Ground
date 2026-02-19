import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { generateWebflowContent } from "@/lib/generator";
import type { PaperJSON } from "@/types/paper";
import type { WebflowGeneratedContent } from "@/types/webflow";

/** GET /api/demo/generate — Generated Webflow content for demo paper (no DB). */
export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "public", "demo", "paper.json");
    const buf = await readFile(filePath, "utf-8");
    const paper = JSON.parse(buf) as PaperJSON;
    const content: WebflowGeneratedContent = generateWebflowContent(paper);
    return NextResponse.json(content);
  } catch (e) {
    console.error("[demo generate]", e);
    return NextResponse.json(
      { error: "Demo generate failed." },
      { status: 500 }
    );
  }
}
