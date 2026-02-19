import { NextRequest, NextResponse } from "next/server";
import { getPaperJsonById } from "@/lib/paper-data";
import { getObject } from "@/lib/storage";

/**
 * GET /api/papers/[id]/figures/[figId]/image
 * Serves figure image from storage when figure.image_path is a storage key.
 * Returns 404 when no image is stored (e.g. parser only extracts captions).
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; figId: string }> }
) {
  const { id, figId } = await params;
  const paper = await getPaperJsonById(id);
  if (!paper) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }
  const fig = paper.figures.find((f) => f.fig_id === figId);
  if (!fig) {
    return NextResponse.json({ error: "Figure not found" }, { status: 404 });
  }
  const imagePath = (fig.image_path || "").trim();
  // Full URL: redirect client to it
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return NextResponse.redirect(imagePath);
  }
  // Storage key (e.g. papers/xxx/figures/fig1.png)
  if (imagePath.length > 0) {
    try {
      const buf = await getObject(imagePath);
      const ext = imagePath.toLowerCase().slice(-4);
      const contentType =
        ext === ".png" ? "image/png" : ext === ".jpg" || imagePath.toLowerCase().endsWith(".jpeg") ? "image/jpeg" : "image/png";
      return new NextResponse(new Uint8Array(buf), {
        headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=3600" },
      });
    } catch {
      // key invalid or file missing
    }
  }
  // Convention: papers/{id}/figures/{figId}.png
  const conventionKey = `papers/${id}/figures/${figId}.png`;
  try {
    const buf = await getObject(conventionKey);
    return new NextResponse(new Uint8Array(buf), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Figure image not available" }, { status: 404 });
  }
}
