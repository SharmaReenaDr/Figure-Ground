import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { papers } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getObject } from "@/lib/storage";
import type { PaperJSON } from "@/types/paper";
import type { FigureUnderstanding, VisualPreset, UnderstandFiguresResponse } from "@/types/figures";
import { DEFAULT_VISUAL_PRESETS } from "@/config/visual-presets";

function buildFallbackUnderstanding(paper: PaperJSON): FigureUnderstanding[] {
  return paper.figures.map((fig) => ({
    fig_id: fig.fig_id,
    summary: fig.caption.slice(0, 300) + (fig.caption.length > 300 ? "…" : ""),
    topic_or_section: "Figures",
    suggested_presentation: "Use caption as context when presenting.",
  }));
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id: paperId } = await context.params;
  if (!paperId) return NextResponse.json({ error: "Missing paper id" }, { status: 400 });

  const [paper] = await db.select().from(papers).where(eq(papers.id, paperId));
  if (!paper?.paperJsonObjectKey) {
    return NextResponse.json({ error: "Paper not found or not parsed" }, { status: 404 });
  }

  const buf = await getObject(paper.paperJsonObjectKey);
  const paperJson: PaperJSON = JSON.parse(buf.toString("utf-8"));

  const provider = (await import("@/lib/llm")).getLLMProvider();
  if (!provider) {
    return NextResponse.json<UnderstandFiguresResponse>({
      figures: buildFallbackUnderstanding(paperJson),
      presets: DEFAULT_VISUAL_PRESETS,
    });
  }

  try {
    const sectionHeadings = paperJson.sections.map((s) => s.heading).join("; ");
    const figureBlurbs = paperJson.figures
      .map((f) => `${f.fig_id}: ${f.caption.slice(0, 400)}`)
      .join("\n\n");

    const prompt = `You are analyzing a research paper to help users understand and customize how figures are presented.

Paper title: ${paperJson.metadata.title}
Section headings: ${sectionHeadings}

Figures and captions:
${figureBlurbs}

For each figure, provide:
1. A short summary (1-2 sentences) of what it shows and how it relates to the paper.
2. The topic or section it best belongs to (e.g. "Results", "Methods", "Phenotypes").
3. One line of suggested presentation (e.g. "Lead with the scatterplot; mention genotypes in caption").

Also suggest 2-4 visual customization presets that fit THIS paper (e.g. "Emphasize phenotype comparison", "Focus on statistical panels"). Each preset has: id (snake_case), label (short title), description (one sentence).

Respond with valid JSON only, no markdown:
{
  "figures": [
    { "fig_id": "fig1", "summary": "...", "topic_or_section": "...", "suggested_presentation": "..." }
  ],
  "presets": [
    { "id": "preset_id", "label": "Label", "description": "Description" }
  ]
}`;

    const { text } = await provider.chat({
      messages: [{ role: "user", content: prompt }],
      maxTokens: 1500,
    });
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json<UnderstandFiguresResponse>({
        figures: buildFallbackUnderstanding(paperJson),
        presets: DEFAULT_VISUAL_PRESETS,
      });
    }
    const parsed = JSON.parse(jsonMatch[0]) as {
      figures?: FigureUnderstanding[];
      presets?: VisualPreset[];
    };
    const figures: FigureUnderstanding[] = (parsed.figures ?? []).map((f) => ({
      fig_id: f.fig_id ?? "",
      summary: f.summary ?? "",
      topic_or_section: f.topic_or_section ?? "Figures",
      suggested_presentation: f.suggested_presentation ?? "",
    }));
    const presets = (parsed.presets?.length ? parsed.presets : DEFAULT_VISUAL_PRESETS).slice(0, 6);
    return NextResponse.json<UnderstandFiguresResponse>({ figures, presets });
  } catch (e) {
    console.warn("[understand-figures]", (e as Error).message);
    return NextResponse.json<UnderstandFiguresResponse>({
      figures: buildFallbackUnderstanding(paperJson),
      presets: DEFAULT_VISUAL_PRESETS,
    });
  }
}
