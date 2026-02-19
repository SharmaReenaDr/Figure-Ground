import { db } from "@/lib/db";
import { papers, jobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

export type JobType = "parse" | "explain_figure" | "export_pptx" | "export_mp4";

export interface EnqueueParseInput {
  paperId: string;
  pdfObjectKey: string;
}

export interface EnqueueExplainFigureInput {
  paperId: string;
  figId: string;
  mode?: "scientist" | "nonscientist";
}

export interface EnqueueExportPptxInput {
  paperId: string;
}

export function getTraceId(): string {
  return uuidv4().replace(/-/g, "").slice(0, 16);
}

export async function enqueueParse(paperId: string, pdfObjectKey: string, traceId: string): Promise<string> {
  const [job] = await db
    .insert(jobs)
    .values({
      paperId,
      type: "parse",
      status: "pending",
      payloadJson: { pdfObjectKey },
      failureReason: null,
    })
    .returning({ id: jobs.id });
  if (!job) throw new Error("Failed to create parse job");
  await db.update(papers).set({ status: "parsing", traceId, updatedAt: new Date() }).where(eq(papers.id, paperId));
  return job.id;
}

export async function enqueueExplainFigure(
  paperId: string,
  figId: string,
  mode: "scientist" | "nonscientist" = "scientist"
): Promise<string> {
  const [job] = await db
    .insert(jobs)
    .values({
      paperId,
      type: "explain_figure",
      status: "pending",
      payloadJson: { figId, mode },
      failureReason: null,
    })
    .returning({ id: jobs.id });
  if (!job) throw new Error("Failed to create explain_figure job");
  return job.id;
}

export async function enqueueExportPptx(paperId: string): Promise<string> {
  const [job] = await db
    .insert(jobs)
    .values({
      paperId,
      type: "export_pptx",
      status: "pending",
      payloadJson: {},
      failureReason: null,
    })
    .returning({ id: jobs.id });
  if (!job) throw new Error("Failed to create export_pptx job");
  return job.id;
}

export async function enqueueExportMp4(paperId: string): Promise<string> {
  const [job] = await db
    .insert(jobs)
    .values({
      paperId,
      type: "export_mp4",
      status: "pending",
      payloadJson: {},
      failureReason: null,
    })
    .returning({ id: jobs.id });
  if (!job) throw new Error("Failed to create export_mp4 job");
  return job.id;
}
