import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import type { PaperJSON } from "@/types/paper";

/** GET /api/demo/paper-json — Serves demo paper so app works without DB. */
export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "public", "demo", "paper.json");
    const buf = await readFile(filePath, "utf-8");
    const paper = JSON.parse(buf) as PaperJSON;
    return NextResponse.json(paper);
  } catch (e) {
    console.error("[demo paper-json]", e);
    return NextResponse.json(
      { error: "Demo paper not available." },
      { status: 500 }
    );
  }
}
