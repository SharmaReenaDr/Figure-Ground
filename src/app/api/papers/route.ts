import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { putObject } from "@/lib/storage";
import { enqueueParse, getTraceId } from "@/lib/orchestrator";
import { v4 as uuidv4 } from "uuid";
import { desc } from "drizzle-orm";

const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50MB
const ALLOWED_MIME = "application/pdf";

/** GET /api/papers — list all papers (id, title, status, doi, created_at) for Library picker. */
export async function GET() {
  try {
    const list = await db
      .select({
        id: papers.id,
        title: papers.title,
        status: papers.status,
        doi: papers.doi,
        createdAt: papers.createdAt,
      })
      .from(papers)
      .orderBy(desc(papers.createdAt));
    return NextResponse.json(
      list.map((p) => ({
        id: p.id,
        title: p.title ?? "Untitled",
        status: p.status,
        doi: p.doi,
        created_at: p.createdAt,
      }))
    );
  } catch (e) {
    const err = e as Error & { code?: string };
    const isDb =
      err?.code === "ECONNREFUSED" ||
      err?.message?.includes("connect") ||
      err?.message?.includes("Connection");
    return NextResponse.json(
      { error: isDb ? "Database unavailable." : "Failed to list papers." },
      { status: isDb ? 503 : 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const traceId = getTraceId();
  try {
    const formData = await request.formData();
    const doi = (formData.get("doi") as string) || null;
    const file = formData.get("file") as File | null;

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "PDF file is required", trace_id: traceId },
        { status: 400 }
      );
    }
    if (file.type !== ALLOWED_MIME) {
      return NextResponse.json(
        { error: "Only PDF files are allowed", trace_id: traceId },
        { status: 400 }
      );
    }
    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF must be under 50MB", trace_id: traceId },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const paperId = uuidv4();
    const pdfKey = `papers/${paperId}/document.pdf`;
    await putObject(pdfKey, buffer);

    const [paper] = await db
      .insert(papers)
      .values({
        id: paperId,
        title: null,
        doi: doi || null,
        metadataJson: null,
        pdfObjectKey: pdfKey,
        paperJsonObjectKey: null,
        status: "uploaded",
        failureReason: null,
        traceId,
      })
      .returning({ id: papers.id });

    if (!paper) {
      return NextResponse.json(
        { error: "Failed to create paper", trace_id: traceId },
        { status: 500 }
      );
    }

    const jobId = await enqueueParse(paperId, pdfKey, traceId);

    return NextResponse.json(
      { paper_id: paper.id, job_id: jobId, trace_id: traceId },
      { status: 201, headers: { "X-Trace-Id": traceId } }
    );
  } catch (e) {
    const err = e as Error & { code?: string };
    console.error("[POST /api/papers]", e);
    const isDbDown =
      err?.code === "ECONNREFUSED" ||
      err?.code === "ENOTFOUND" ||
      err?.message?.includes("connect") ||
      err?.message?.includes("Connection");
    if (isDbDown) {
      return NextResponse.json(
        {
          error: "Database unavailable. Start Postgres (e.g. docker compose up -d) and try again.",
          code: "DB_UNAVAILABLE",
          trace_id: traceId,
        },
        { status: 503, headers: { "X-Trace-Id": traceId } }
      );
    }
    return NextResponse.json(
      { error: "Internal server error", trace_id: traceId },
      { status: 500, headers: { "X-Trace-Id": traceId } }
    );
  }
}
