/**
 * Resolve DOI to open-access PDF and return the PDF buffer.
 * Uses Unpaywall API (requires email param for rate limits).
 * Only returns PDF when OA; otherwise throws or returns null.
 */

export interface DoiFetchResult {
  pdfBuffer: Buffer;
  title?: string;
  authors?: string[];
  year?: number;
}

/** Normalize DOI: strip URL (https://doi.org/...), "doi:" prefix, whitespace, and trailing punctuation */
export function normalizeDoi(doi: string): string {
  let s = doi.trim();
  const doiOrgMatch = s.match(/^https?:\/\/doi\.org\/(.+)$/i);
  if (doiOrgMatch) s = doiOrgMatch[1];
  s = s.replace(/^doi:\s*/i, "").trim().replace(/[-.,;:\s]+$/, "");
  return s;
}

/**
 * Fetch open-access PDF URL from Unpaywall, then download the PDF.
 * Returns buffer and optional metadata. Throws on network/parse errors.
 * Returns null when no OA copy is available (paywalled).
 */
export async function getPdfFromDoi(
  doi: string,
  options?: { email?: string }
): Promise<DoiFetchResult | null> {
  const normalized = normalizeDoi(doi);
  if (!normalized) throw new Error("DOI is required");

  const email = options?.email ?? process.env.UNPAYWALL_EMAIL ?? "scientific-webflow@example.com";
  // Unpaywall expects DOI in path with literal slash (e.g. /v2/10.1038/nature12373), not encoded
  const url = `https://api.unpaywall.org/v2/${normalized}?email=${encodeURIComponent(email)}`;

  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    if (res.status === 404) return null;
    if (res.status === 422) {
      throw new Error("DOI could not be resolved. Use short form (e.g. 10.1016/j.stress.2025.100854) or upload the PDF.");
    }
    throw new Error(`Unpaywall error: ${res.status}`);
  }

  const data = (await res.json()) as {
    best_oa_location?: { url_for_pdf?: string; url?: string };
    title?: string;
    authors?: { family?: string }[];
    year?: number;
  };

  const oa = data.best_oa_location;
  const pdfUrl = oa?.url_for_pdf ?? (oa?.url?.toLowerCase().endsWith(".pdf") ? oa.url : undefined);
  if (!pdfUrl) return null;

  const pdfRes = await fetch(pdfUrl, { headers: { Accept: "application/pdf" } });
  if (!pdfRes.ok) throw new Error(`PDF fetch failed: ${pdfRes.status}`);

  const arrayBuffer = await pdfRes.arrayBuffer();
  const pdfBuffer = Buffer.from(arrayBuffer);

  const authors = data.authors?.map((a) => a.family ?? "").filter(Boolean);

  return {
    pdfBuffer,
    title: data.title,
    authors: authors?.length ? authors : undefined,
    year: data.year,
  };
}
