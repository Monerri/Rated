import { adminRole } from "@/lib/admin";
import { isLive, postState, triggerDeploy, validatePost, type PostInput } from "@/lib/blog";
import fileSlugs from "@/generated/blog-file-slugs.json";
import { recordStore } from "@/lib/records";
import { jsonError, readJson } from "@/lib/request";

type Context = { params: Promise<{ slug: string }> };

/** Saves changes. A deploy starts whenever a post is, or was, published, so the site matches. */
export async function PUT(request: Request, { params }: Context) {
  const role = adminRole(request);
  if (!role) return jsonError("Not found.", 404);
  const existing = await recordStore.getBlogPost((await params).slug);
  if (!existing) return jsonError("Post not found.", 404);
  const body = ((await readJson(request)) ?? {}) as PostInput;
  const taken = [...(await recordStore.listBlogPosts()).map((p) => p.slug), ...fileSlugs];
  const result = validatePost(body, { existing, takenSlugs: taken, role });
  if (!result.ok) return Response.json({ error: "Please check the highlighted fields.", fields: result.errors }, { status: 400 });
  if (result.post.slug !== existing.slug) await recordStore.deleteBlogPost(existing.slug);
  await recordStore.saveBlogPost(result.post);
  const affectsSite = existing.status === "published" || result.post.status === "published";
  const deploy = affectsSite ? await triggerDeploy() : null;
  return Response.json({ post: { ...result.post, state: postState(result.post) }, deploy, wasLive: isLive(existing) });
}

/** Deletes a post. If it was published, a deploy removes it from the site. */
export async function DELETE(request: Request, { params }: Context) {
  if (!adminRole(request)) return jsonError("Not found.", 404);
  const existing = await recordStore.getBlogPost((await params).slug);
  if (!existing) return jsonError("Post not found.", 404);
  await recordStore.deleteBlogPost(existing.slug);
  const deploy = existing.status === "published" ? await triggerDeploy() : null;
  return Response.json({ deleted: true, deploy });
}
