import { NextRequest, NextResponse } from "next/server";
import { or, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";

/** Escape % and _ for safe use in LIKE/ILIKE pattern (user input as literal). */
function escapeLike(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/**
 * GET /api/search/papers?q=...
 * Search papers by title and doi (case-insensitive). Returns { id, title, doi, status }[].
 * If q is empty or DB unavailable, returns [].
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) {
    return NextResponse.json([]);
  }

  try {
    const pattern = `%${escapeLike(q)}%`;
    const rows = await db
      .select({
        id: papers.id,
        title: papers.title,
        doi: papers.doi,
        status: papers.status,
      })
      .from(papers)
      .where(or(ilike(papers.title, pattern), ilike(papers.doi, pattern)));

    return NextResponse.json(
      rows.map((p) => ({
        id: p.id,
        title: p.title ?? "",
        doi: p.doi ?? "",
        status: p.status,
      }))
    );
  } catch (e) {
    console.error("[GET /api/search/papers]", e);
    return NextResponse.json([]);
  }
}
