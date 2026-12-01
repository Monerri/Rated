import { adminRole } from "@/lib/admin";
import { postState, triggerDeploy, validatePost, type PostInput } from "@/lib/blog";
import fileSlugs from "@/generated/blog-file-slugs.json";
import { recordStore } from "@/lib/records";
import { jsonError, readJson } from "@/lib/request";

/** Every post written on /admin, newest first, with its state. Owner and assistant. */
export async function GET(request: Request) {
  if (!adminRole(request)) return jsonError("Not found.", 404);
  const posts = await recordStore.listBlogPosts();
  return Response.json({ posts: posts.map((p) => ({ ...p, state: postState(p) })) });
}

/** Creates a post. Publishing (or scheduling) starts a deploy so it goes live. */
export async function POST(request: Request) {
  const role = adminRole(request);
  if (!role) return jsonError("Not found.", 404);
  const body = ((await readJson(request)) ?? {}) as PostInput;
  const taken = [...(await recordStore.listBlogPosts()).map((p) => p.slug), ...fileSlugs];
  const result = validatePost(body, { existing: null, takenSlugs: taken, role });
  if (!result.ok) return Response.json({ error: "Please check the highlighted fields.", fields: result.errors }, { status: 400 });
  await recordStore.saveBlogPost(result.post);
  const deploy = result.post.status === "published" ? await triggerDeploy() : null;
  return Response.json({ post: { ...result.post, state: postState(result.post) }, deploy }, { status: 201 });
}
