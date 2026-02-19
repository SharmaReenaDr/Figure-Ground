import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { putObject } from "@/lib/storage";
import { enqueueParse, getTraceId } from "@/lib/orchestrator";
import { getPdfFromDoi, normalizeDoi } from "@/lib/doi-fetch";
import { v4 as uuidv4 } from "uuid";

const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50MB

/**
 * POST /api/papers/from-doi
 * Body: { doi: string }
 * Fetches open-access PDF for the DOI, creates paper record, enqueues parse.
 * Returns 402 with code PAYWALLED when no OA copy is available (user should upload PDF).
 */
export async function POST(request: NextRequest) {
  const traceId = getTraceId();
  try {
    const body = await request.json().catch(() => ({}));
    const rawDoi = (body.doi ?? "").trim();
    const doi = normalizeDoi(rawDoi);
    if (!doi) {
      return NextResponse.json(
        { error: "DOI is required", trace_id: traceId },
        { status: 400 }
      );
    }

    const result = await getPdfFromDoi(doi);

    if (!result) {
      return NextResponse.json(
        {
          error: "No open-access copy found for this DOI. Please upload the PDF.",
          code: "PAYWALLED",
          trace_id: traceId,
        },
        { status: 402 }
      );
    }

    if (result.pdfBuffer.length > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF is too large (max 50MB)", trace_id: traceId },
        { status: 400 }
      );
    }

    const paperId = uuidv4();
    const pdfKey = `papers/${paperId}/document.pdf`;
    await putObject(pdfKey, result.pdfBuffer);

    const [paper] = await db
      .insert(papers)
      .values({
        id: paperId,
        title: result.title ?? null,
        doi,
        metadataJson: result.title ? { title: result.title, authors: result.authors, year: result.year } : null,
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
    console.error("[POST /api/papers/from-doi]", e);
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
      { error: err?.message ?? "Failed to fetch paper from DOI", trace_id: traceId },
      { status: 500, headers: { "X-Trace-Id": traceId } }
    );
  }
}
