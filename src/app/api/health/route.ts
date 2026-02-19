import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({ status: "ok", db: "connected" });
  } catch (e) {
    console.error("[GET /api/health]", e);
    return NextResponse.json({ status: "degraded", db: "disconnected" });
  }
}
