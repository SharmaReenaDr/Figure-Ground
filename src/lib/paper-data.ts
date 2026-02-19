import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import type { PaperJSON } from "@/types/paper";

/**
 * Load PaperJSON from DB + storage by paper id.
 * Returns null if paper not found or paper JSON not yet stored.
 */
export async function getPaperJsonById(paperId: string): Promise<PaperJSON | null> {
  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper?.paperJsonObjectKey) return null;
  try {
    const buf = await getObject(paper.paperJsonObjectKey);
    return JSON.parse(buf.toString("utf-8")) as PaperJSON;
  } catch {
    return null;
  }
}
