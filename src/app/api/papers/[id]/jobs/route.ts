import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const type = request.nextUrl.searchParams.get("type");
  const list = await db.select().from(jobs).where(eq(jobs.paperId, paperId));
  const filtered = type ? list.filter((j) => j.type === type) : list;
  return NextResponse.json({ jobs: filtered });
}
