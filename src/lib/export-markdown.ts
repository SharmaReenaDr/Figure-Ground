import type { PaperJSON } from "@/types/paper";
import type { WebflowGeneratedContent } from "@/types/webflow";

export function exportStoryAsMarkdown(
  paper: PaperJSON,
  content: WebflowGeneratedContent
): string {
  const meta = paper.metadata;
  const lines: string[] = [
    `# ${meta.title}`,
    "",
    `${meta.authors?.join(", ")} · ${meta.venue} · ${meta.year}`,
    meta.doi ? `DOI: ${meta.doi}` : "",
    "",
    "## Purpose",
    "",
    content.hero.paper_purpose,
    "",
    "## Main findings",
    "",
    ...content.key_findings.map((f) => `- ${f.statement} _(${f.confidence} confidence)_`),
    "",
    "## Impact",
    "",
    `**Problem:** ${content.impact.problem_addressed.slice(0, 500)}`,
    "",
    `**What's new:** ${content.impact.whats_new.slice(0, 500)}`,
    "",
    "## Methods pipeline",
    "",
    ...content.methods_pipeline.map((n) => `- ${n.label}${n.tools.length ? ` (${n.tools.join(", ")})` : ""}`),
    "",
    "## Figures",
    "",
    ...content.figure_explanations.map(
      (fig) =>
        `### ${fig.fig_id}\n${fig.what_shows.slice(0, 300)}\n**Can conclude:** ${fig.what_you_can_conclude.slice(0, 200)}\n**Cannot conclude:** ${fig.what_you_cannot_conclude}`
    ),
    "",
    "## Conclusion",
    "",
    ...content.conclusion.bullets.map((b) => `- ${b.text}`),
    "",
  ];
  return lines.join("\n");
}
