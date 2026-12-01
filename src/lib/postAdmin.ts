import { adminRole } from "@/lib/admin";
import { importOriginals, isLive, nextOrder, postState, publishedFeed, triggerDeploy, validatePost, type Original, type PostInput } from "@/lib/blog";
import originalsJson from "@/generated/content-originals.json";
import { recordStore } from "@/lib/records";
import { jsonError, readJson } from "@/lib/request";
import type { PostKind } from "@/lib/types";

/**
 * The /admin API for blog posts and guides: the same handlers for both,
 * called from the route files under /api/admin/blog and /api/admin/guides.
 * Owner and assistant. Any change that affects the live site starts a deploy.
 */

export const originals = originalsJson as Record<PostKind, Original[]>;

const notCopied = async (kind: PostKind) => {
  const saved = new Set((await recordStore.listBlogPosts(kind)).map((p) => p.slug));
  return originals[kind].filter((o) => !saved.has(o.slug)).length;
};

/** Every post in a section, with its state, plus how many originals haven't been copied in yet. */
export async function listPosts(request: Request, kind: PostKind) {
  if (!adminRole(request)) return jsonError("Not found.", 404);
  const posts = await recordStore.listBlogPosts(kind);
  return Response.json({
    posts: posts.map((p) => ({ ...p, state: postState(p) })),
    originalsWaiting: { blog: await notCopied("blog"), guides: await notCopied("guides") },
  });
}

async function taken(kind: PostKind) {
  const posts = await recordStore.listBlogPosts(kind);
  return { posts, slugs: [...posts.map((p) => p.slug), ...originals[kind].map((o) => o.slug)] };
}

export async function createPost(request: Request, kind: PostKind) {
  const role = adminRole(request);
  if (!role) return jsonError("Not found.", 404);
  const body = ((await readJson(request)) ?? {}) as PostInput;
  const { posts, slugs } = await taken(kind);
  const result = validatePost(body, { existing: null, takenSlugs: slugs, role, kind, nextOrder: nextOrder(posts, originals[kind]) });
  if (!result.ok) return Response.json({ error: "Please check the highlighted fields.", fields: result.errors }, { status: 400 });
  await recordStore.saveBlogPost(result.post, kind);
  const deploy = result.post.status === "published" ? await triggerDeploy() : null;
  return Response.json({ post: { ...result.post, state: postState(result.post) }, deploy }, { status: 201 });
}

export async function updatePost(request: Request, kind: PostKind, slug: string) {
  const role = adminRole(request);
  if (!role) return jsonError("Not found.", 404);
  const existing = await recordStore.getBlogPost(slug, kind);
  if (!existing) return jsonError("Not found.", 404);
  const body = ((await readJson(request)) ?? {}) as PostInput;
  const { posts, slugs } = await taken(kind);
  const result = validatePost(body, { existing, takenSlugs: slugs, role, kind, nextOrder: nextOrder(posts, originals[kind]) });
  if (!result.ok) return Response.json({ error: "Please check the highlighted fields.", fields: result.errors }, { status: 400 });
  if (result.post.slug !== existing.slug) await recordStore.deleteBlogPost(existing.slug, kind);
  await recordStore.saveBlogPost(result.post, kind);
  const affectsSite = existing.status === "published" || result.post.status === "published";
  const deploy = affectsSite ? await triggerDeploy() : null;
  return Response.json({ post: { ...result.post, state: postState(result.post) }, deploy, wasLive: isLive(existing) });
}

export async function deletePost(request: Request, kind: PostKind, slug: string) {
  if (!adminRole(request)) return jsonError("Not found.", 404);
  const existing = await recordStore.getBlogPost(slug, kind);
  if (!existing) return jsonError("Not found.", 404);
  await recordStore.deleteBlogPost(existing.slug, kind);
  const deploy = existing.status === "published" ? await triggerDeploy() : null;
  return Response.json({ deleted: true, deploy });
}

/** Saves the order of the guides: { slugs } first to last. Guides not listed keep their place after them. */
export async function saveGuideOrder(request: Request) {
  const role = adminRole(request);
  if (!role) return jsonError("Not found.", 404);
  const body = (await readJson(request)) as { slugs?: unknown } | null;
  const slugs = Array.isArray(body?.slugs) ? body.slugs.filter((s): s is string => typeof s === "string") : [];
  if (!slugs.length) return jsonError("Nothing to reorder.");
  const guides = await recordStore.listBlogPosts("guides");
  const rest = guides.filter((g) => !slugs.includes(g.slug)).sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
  const ordered = [...slugs.map((s) => guides.find((g) => g.slug === s)).filter((g) => !!g), ...rest];
  let changedLive = false;
  for (const [i, g] of ordered.entries()) {
    if (g.order === i + 1) continue;
    await recordStore.saveBlogPost({ ...g, order: i + 1 }, "guides");
    if (g.status === "published") changedLive = true;
  }
  const deploy = changedLive ? await triggerDeploy() : null;
  return Response.json({ saved: true, deploy });
}

/** Copies the original Markdown blog posts and guides into /admin. Owner only. */
export async function copyOriginals(request: Request) {
  const role = adminRole(request);
  if (role !== "owner") return jsonError("Only the owner can do this.", 403);
  const copied = await importOriginals(originals, role);
  const deploy = copied.blog + copied.guides > 0 ? await triggerDeploy() : null;
  return Response.json({ copied, deploy });
}

/** Public feed for the build. */
export async function published(kind: PostKind) {
  return Response.json(await publishedFeed(kind), { headers: { "cache-control": "no-store" } });
}
