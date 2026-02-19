import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, jobs } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { getObject, putObject } from "@/lib/storage";
import { runPaperToVisualStoryPipeline } from "@/lib/pipeline";
import type { PaperJSON } from "@/types/paper";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, id));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  try {
    if (paper.paperJsonObjectKey) {
      const buf = await getObject(paper.paperJsonObjectKey);
      const data = JSON.parse(buf.toString("utf-8")) as PaperJSON;
      return NextResponse.json(data);
    }
    if (paper.status === "parsing" || paper.status === "uploaded") {
      await processStubParseJob(id);
      const [updated] = await db.select().from(papers).where(eq(papers.id, id));
      if (updated?.paperJsonObjectKey) {
        const buf = await getObject(updated.paperJsonObjectKey!);
        const data = JSON.parse(buf.toString("utf-8")) as PaperJSON;
        return NextResponse.json(data);
      }
    }
    return getPlaceholderPaperJson(id);
  } catch (err) {
    console.error("[GET paper-json]", err);
    return NextResponse.json(
      { error: "Failed to load paper data. Try again." },
      { status: 500 }
    );
  }
}

async function processStubParseJob(paperId: string): Promise<void> {
  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.paperId, paperId), eq(jobs.type, "parse"), eq(jobs.status, "pending")));
  if (!job) return;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper?.pdfObjectKey) {
    const placeholder = buildPlaceholderPaperJson(paperId);
    const key = `papers/${paperId}/paper.json`;
    await putObject(key, Buffer.from(JSON.stringify(placeholder), "utf-8"));
    await db
      .update(papers)
      .set({
        paperJsonObjectKey: key,
        status: "parsed",
        title: placeholder.metadata.title,
        updatedAt: new Date(),
      })
      .where(eq(papers.id, paperId));
    await db
      .update(jobs)
      .set({ status: "completed", resultJson: { paper_json_object_key: key }, updatedAt: new Date() })
      .where(eq(jobs.id, job.id));
    return;
  }
  try {
    const pdfBuf = await getObject(paper.pdfObjectKey);
    const onProgress = async (step: string) => {
      await db
        .update(papers)
        .set({ parseSubStep: step, updatedAt: new Date() })
        .where(eq(papers.id, paperId));
    };
    const { paperJson, paperJsonStorageKey: key } = await runPaperToVisualStoryPipeline({
      paperId,
      pdfBuffer: pdfBuf,
      doi: paper.doi,
      onProgress,
    });
    await db
      .update(papers)
      .set({ parseSubStep: null, updatedAt: new Date() })
      .where(eq(papers.id, paperId));
    await db
      .update(papers)
      .set({
        paperJsonObjectKey: key,
        status: "parsed",
        title: paperJson.metadata.title,
        metadataJson: paperJson.metadata,
        updatedAt: new Date(),
      })
      .where(eq(papers.id, paperId));
    await db
      .update(jobs)
      .set({ status: "completed", resultJson: { paper_json_object_key: key }, updatedAt: new Date() })
      .where(eq(jobs.id, job.id));
  } catch (err) {
    console.error("[processStubParseJob]", err);
    await db
      .update(papers)
      .set({ status: "failed", failureReason: String(err), parseSubStep: null, updatedAt: new Date() })
      .where(eq(papers.id, paperId));
    await db
      .update(jobs)
      .set({ status: "failed", failureReason: String(err), updatedAt: new Date() })
      .where(eq(jobs.id, job.id));
  }
}

function buildPlaceholderPaperJson(paperId: string): PaperJSON {
  return {
    version: "1.0",
    paper_id: paperId,
    metadata: {
      title: "Sample Paper (placeholder)",
      authors: ["Author One", "Author Two"],
      venue: "Sample Journal",
      year: 2024,
      doi: null,
    },
    sections: [
      {
        id: "sec1",
        heading: "Introduction",
        text_chunks: [
          { chunk_id: "c1", text: "This is placeholder content for the paper workspace." },
        ],
      },
    ],
    references: [],
    figures: [
      {
        fig_id: "fig1",
        caption: "Figure 1: Example chart showing results.",
        image_path: "",
        mention_spans: [],
      },
      {
        fig_id: "fig2",
        caption: "Figure 2: Second example figure.",
        image_path: "",
        mention_spans: [],
      },
    ],
    tables: [],
    claims: [],
    methods: [],
    limitations: [],
  };
}

function getPlaceholderPaperJson(paperId: string): NextResponse<PaperJSON> {
  return NextResponse.json(buildPlaceholderPaperJson(paperId));
}
