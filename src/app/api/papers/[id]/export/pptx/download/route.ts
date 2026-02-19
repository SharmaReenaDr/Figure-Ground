import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers, exports as exportsTable, jobs } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { getObject, putObject } from "@/lib/storage";
import { generatePptx } from "@/lib/pptx-export";
import type { PaperJSON } from "@/types/paper";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: paperId } = await params;
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  let [exp] = await db
    .select()
    .from(exportsTable)
    .where(eq(exportsTable.paperId, paperId))
    .orderBy(desc(exportsTable.createdAt));
  if (!exp) {
    const [exportJob] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.paperId, paperId),
          eq(jobs.type, "export_pptx"),
          eq(jobs.status, "pending")
        )
    );
    if (exportJob && paper.paperJsonObjectKey) {
      try {
        const jsonBuf = await getObject(paper.paperJsonObjectKey);
        const paperJson = JSON.parse(jsonBuf.toString("utf-8")) as PaperJSON;
        const pptxBuf = await generatePptx(paperJson, {
          paperId,
          visualPresetId: paper.visualPresetId ?? undefined,
          getFigureImage: async (pid, fig) => {
            try {
              const key = fig.image_path?.trim();
              if (key && !key.startsWith("http")) return await getObject(key);
              return await getObject(`papers/${pid}/figures/${fig.fig_id}.png`);
            } catch {
              return null;
            }
          },
        });
        const key = `papers/${paperId}/export.pptx`;
        await putObject(key, pptxBuf);
        await db.insert(exportsTable).values({ paperId, pptxObjectKey: key });
        await db
          .update(jobs)
          .set({ status: "completed", resultJson: { pptx_object_key: key }, updatedAt: new Date() })
          .where(eq(jobs.id, exportJob.id));
        [exp] = await db
          .select()
          .from(exportsTable)
          .where(eq(exportsTable.paperId, paperId))
          .orderBy(desc(exportsTable.createdAt));
      } catch (err) {
        console.error("[export pptx]", err);
        await db
          .update(jobs)
          .set({ status: "failed", failureReason: String(err), updatedAt: new Date() })
          .where(eq(jobs.id, exportJob.id));
        return NextResponse.json({ error: "Export failed" }, { status: 500 });
      }
    }
  }
  if (!exp) {
    return NextResponse.json(
      { error: "No PPTX export found; request POST /export/pptx first" },
      { status: 404 }
    );
  }
  try {
    const buf = await getObject(exp.pptxObjectKey);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="figureground-${paperId.slice(0, 8)}.pptx"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Export file not found" }, { status: 404 });
  }
}
