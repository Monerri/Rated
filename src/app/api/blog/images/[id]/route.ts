import { recordStore } from "@/lib/records";

/** An uploaded blog image, for the editor's preview and the build. Published posts use the static copy in /blog-images. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9]{16,40}$/.test(id)) return new Response("Not found", { status: 404 });
  const img = await recordStore.getBlogImage(id);
  if (!img) return new Response("Not found", { status: 404 });
  const bytes = Uint8Array.from(atob(img.base64), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { "content-type": img.contentType, "cache-control": "public, max-age=31536000, immutable" } });
}
