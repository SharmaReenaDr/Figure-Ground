import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import type { PaperJSON } from "@/types/paper";

const STOPWORDS = new Set(
  "a an and are as at be by for from has he in is it its of on that the to was were will with".split(" ")
);

const MAX_TOPICS = 15;
const MIN_TOPICS = 10;

function extractTopicsFromText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^\w\s'-]/g, " ")
    .replace(/\s+/g, " ");
  const words = normalized.split(" ").filter((w) => w.length > 1);
  const counts: Record<string, number> = {};
  for (const w of words) {
    const key = w.length > 2 && w.endsWith("s") ? w.slice(0, -1) : w;
    if (STOPWORDS.has(w) || STOPWORDS.has(key) || /^\d+$/.test(w)) continue;
    counts[key] = (counts[key] || 0) + 1;
  }
  const sorted = Object.entries(counts)
    .filter(([word]) => word.length >= 2)
    .sort((a, b) => b[1] - a[1]);
  const count = Math.min(MAX_TOPICS, Math.max(MIN_TOPICS, sorted.length));
  return sorted.slice(0, count).map(([word]) => word);
}

async function getPaperJsonByDoi(doi: string): Promise<PaperJSON | null> {
  const normalized = doi.replace(/^doi:\s*/i, "").trim();
  const [paper] = await db
    .select()
    .from(papers)
    .where(eq(papers.doi, normalized));
  if (!paper?.paperJsonObjectKey) return null;
  try {
    const buf = await getObject(paper.paperJsonObjectKey);
    return JSON.parse(buf.toString("utf-8")) as PaperJSON;
  } catch {
    return null;
  }
}

/** Fetch title and abstract from CrossRef by DOI. Abstract may be HTML/JATS; we strip tags. */
async function fetchCrossRef(doi: string): Promise<{ title?: string; abstract?: string }> {
  const normalized = encodeURIComponent(doi.replace(/^doi:\s*/i, "").trim());
  const res = await fetch(
    `https://api.crossref.org/works/${normalized}`,
    { headers: { Accept: "application/json" } }
  );
  if (!res.ok) return {};
  const data = (await res.json()) as {
    message?: {
      title?: string[];
      abstract?: string;
    };
  };
  const msg = data?.message;
  let abstract = msg?.abstract ?? undefined;
  if (typeof abstract === "string" && /<[^>]+>/.test(abstract)) {
    abstract = abstract.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }
  return {
    title: msg?.title?.[0],
    abstract,
  };
}

/**
 * POST /api/tools/find-topics
 * Body: { doi?: string, text?: string }
 * Returns: { topics: string[] } — top 10–15 keywords from abstract/title or pasted text.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const doi = typeof body.doi === "string" ? body.doi.trim() : undefined;
    const text = typeof body.text === "string" ? body.text.trim() : undefined;

    if (doi) {
      const paperJson = await getPaperJsonByDoi(doi);
      let source = "";
      if (paperJson) {
        source = [paperJson.metadata?.title ?? "", paperJson.sections?.map((s) => s.text_chunks?.map((c) => c.text).join(" ") ?? "").join(" ").slice(0, 3000)].filter(Boolean).join(" ");
      } else {
        const crossRef = await fetchCrossRef(doi);
        source = [crossRef.title ?? "", crossRef.abstract ?? ""].filter(Boolean).join(" ");
      }
      if (!source) {
        return NextResponse.json(
          { error: "Could not get title or abstract for this DOI.", topics: [] },
          { status: 200 }
        );
      }
      const topics = extractTopicsFromText(source);
      return NextResponse.json({ topics });
    }

    if (text) {
      const topics = extractTopicsFromText(text);
      return NextResponse.json({ topics });
    }

    return NextResponse.json(
      { error: "Provide either doi or text in the request body.", topics: [] },
      { status: 400 }
    );
  } catch (e) {
    console.error("[POST /api/tools/find-topics]", e);
    return NextResponse.json(
      { error: "Failed to extract topics.", topics: [] },
      { status: 500 }
    );
  }
}
