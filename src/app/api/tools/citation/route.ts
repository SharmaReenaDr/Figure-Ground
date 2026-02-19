import { NextRequest, NextResponse } from "next/server";

type CitationFormat = "apa" | "mla" | "chicago";

interface CrossRefAuthor {
  given?: string;
  family?: string;
}

interface CrossRefMessage {
  author?: CrossRefAuthor[];
  title?: string[];
  "container-title"?: string[];
  publisher?: string;
  issued?: { "date-parts"?: number[][] };
  published?: { "date-parts"?: number[][] };
  volume?: string;
  issue?: string;
  page?: string;
  DOI?: string;
  URL?: string;
}

function formatAuthorsAPA(authors: CrossRefAuthor[]): string {
  if (!authors?.length) return "";
  if (authors.length === 1) {
    const a = authors[0];
    return `${a.family ?? ""}, ${(a.given ?? "").charAt(0)}.`;
  }
  if (authors.length <= 20) {
    return authors
      .map((a) => `${a.family ?? ""}, ${(a.given ?? "").replace(/ .*$/, "").charAt(0)}.`)
      .join(", ");
  }
  const first = authors.slice(0, 19).map((a) => `${a.family ?? ""}, ${(a.given ?? "").replace(/ .*$/, "").charAt(0)}.`).join(", ");
  return `${first}, … ${authors[authors.length - 1]?.family ?? ""}`;
}

function formatAuthorsMLA(authors: CrossRefAuthor[]): string {
  if (!authors?.length) return "";
  if (authors.length === 1) {
    const a = authors[0];
    return `${a.family ?? ""}, ${a.given ?? ""}.`;
  }
  if (authors.length <= 2) {
    return authors.map((a) => `${a.family ?? ""}, ${a.given ?? ""}`).join(", and ");
  }
  return `${authors[0]?.family ?? ""}, ${authors[0]?.given ?? ""}, et al.`;
}

function getYear(msg: CrossRefMessage): string {
  const parts = msg.issued?.["date-parts"]?.[0] ?? msg.published?.["date-parts"]?.[0];
  return parts?.[0]?.toString() ?? "";
}

function formatAPA(msg: CrossRefMessage): string {
  const authors = formatAuthorsAPA(msg.author ?? []);
  const year = getYear(msg);
  const title = msg.title?.[0] ?? "Untitled";
  const journal = msg["container-title"]?.[0];
  const vol = msg.volume;
  const issue = msg.issue;
  const page = msg.page;
  const doi = msg.DOI;
  let out = "";
  if (authors) out += `${authors} `;
  if (year) out += `(${year}). `;
  out += `${title}. `;
  if (journal) {
    out += `${journal}`;
    if (vol) out += `, ${vol}`;
    if (issue) out += `(${issue})`;
    out += ". ";
  }
  if (page) out += `${page}. `;
  if (doi) out += `https://doi.org/${doi}`;
  return out.trim();
}

function formatMLA(msg: CrossRefMessage): string {
  const authors = formatAuthorsMLA(msg.author ?? []);
  const title = msg.title?.[0] ?? "Untitled";
  const journal = msg["container-title"]?.[0];
  const vol = msg.volume;
  const issue = msg.issue;
  const year = getYear(msg);
  const page = msg.page;
  const doi = msg.DOI;
  let out = "";
  if (authors) out += `${authors}. `;
  out += `"${title}." `;
  if (journal) {
    out += `${journal}`;
    if (vol || issue) out += ` ${vol || ""}.${issue || ""}`;
    if (year) out += ` (${year})`;
    if (page) out += `: ${page}`;
    out += ". ";
  }
  if (doi) out += `https://doi.org/${doi}`;
  return out.trim();
}

function formatChicago(msg: CrossRefMessage): string {
  const authors = (msg.author ?? []).map((a) => `${a.given ?? ""} ${a.family ?? ""}`.trim()).filter(Boolean);
  const authorStr = authors.length <= 10 ? authors.join(", ") : `${authors.slice(0, 10).join(", ")}, et al.`;
  const title = msg.title?.[0] ?? "Untitled";
  const journal = msg["container-title"]?.[0];
  const vol = msg.volume;
  const issue = msg.issue;
  const year = getYear(msg);
  const page = msg.page;
  const doi = msg.DOI;
  let out = `${authorStr}. "${title}."`;
  if (journal) {
    out += ` ${journal}`;
    if (vol) out += ` ${vol}`;
    if (issue) out += `, no. ${issue}`;
    if (year) out += ` (${year})`;
    if (page) out += `: ${page}`;
    out += ".";
  } else {
    if (year) out += ` ${year}.`;
  }
  if (doi) out += ` https://doi.org/${doi}`;
  return out.trim();
}

/**
 * GET /api/tools/citation?doi=...&format=apa|mla|chicago
 * Fetches metadata from CrossRef and returns formatted citation.
 */
export async function GET(request: NextRequest) {
  const doi = request.nextUrl.searchParams.get("doi")?.trim();
  const format = (request.nextUrl.searchParams.get("format") ?? "apa").toLowerCase() as CitationFormat;
  if (!doi) {
    return NextResponse.json({ error: "doi is required" }, { status: 400 });
  }
  const validFormats: CitationFormat[] = ["apa", "mla", "chicago"];
  if (!validFormats.includes(format)) {
    return NextResponse.json({ error: "format must be apa, mla, or chicago" }, { status: 400 });
  }

  const encodedDoi = encodeURIComponent(doi.replace(/^https?:\/\/doi\.org\//i, ""));
  const url = `https://api.crossref.org/works/${encodedDoi}`;

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 404) {
      return NextResponse.json({ error: "DOI not found" }, { status: 404 });
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `CrossRef returned ${res.status}` },
        { status: 422 }
      );
    }
    const data = (await res.json()) as { status?: string; message?: CrossRefMessage };
    const msg = data.message;
    if (!msg) {
      return NextResponse.json({ error: "Invalid response from DOI provider" }, { status: 422 });
    }

    let citation: string;
    if (format === "apa") citation = formatAPA(msg);
    else if (format === "mla") citation = formatMLA(msg);
    else citation = formatChicago(msg);

    return NextResponse.json({ citation, format });
  } catch (e) {
    const err = e as Error;
    if (err.name === "AbortError") {
      return NextResponse.json({ error: "Request timed out" }, { status: 504 });
    }
    console.error("[GET /api/tools/citation]", e);
    return NextResponse.json(
      { error: "Failed to fetch citation" },
      { status: 500 }
    );
  }
}
