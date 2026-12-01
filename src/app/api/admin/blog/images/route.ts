import { adminRole } from "@/lib/admin";
import { imageTypes, maxImageBytes } from "@/lib/blog";
import { recordStore } from "@/lib/records";
import { jsonError, readJson } from "@/lib/request";

/**
 * Uploads an image for a blog post. The editor resizes it first and sends
 * { contentType, base64, width, height }. Returns where it can be seen now
 * (for the preview) and where it will be published.
 */
export async function POST(request: Request) {
  if (!adminRole(request)) return jsonError("Not found.", 404);
  const body = (await readJson(request)) as Record<string, unknown> | null;
  const contentType = String(body?.contentType ?? "");
  const ext = imageTypes[contentType];
  const base64 = typeof body?.base64 === "string" ? body.base64.replace(/^data:[^,]*,/, "") : "";
  if (!ext) return jsonError("Please upload a JPEG, PNG or WebP image.");
  if (!base64 || !/^[A-Za-z0-9+/=]+$/.test(base64)) return jsonError("That image couldn't be read. Please try another.");
  if (Math.floor((base64.length * 3) / 4) > maxImageBytes) return jsonError("That image is too large even after resizing. Please try a smaller one.");
  const width = Math.round(Number(body?.width) || 0);
  const height = Math.round(Number(body?.height) || 0);
  const id = crypto.randomUUID().replace(/-/g, "");
  await recordStore.saveBlogImage({ id, ext, width, height, contentType, base64, createdAt: new Date().toISOString() });
  return Response.json({ id, ext, width, height, previewUrl: `/api/blog/images/${id}`, publicPath: `/blog-images/${id}.${ext}` }, { status: 201 });
}
