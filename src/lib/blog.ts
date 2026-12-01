import { bindings } from "@/lib/cloudflare";
import { getService } from "@/config/services";
import { recordStore } from "@/lib/records";
import { limits, slugify } from "@/lib/blog-shared";

export { limits, slugify };
import type { AdminRole, BlogPost } from "@/lib/types";

/**
 * Blog posts written on /admin. They're stored in D1, and published posts
 * are built into the site as static pages: publishing starts a new deploy
 * (GitHub Actions), whose build fetches /api/blog/published. The daily
 * deploy at 00:05 publishes scheduled posts on their date.
 */

const today = (now: Date) => now.toISOString().slice(0, 10);

/** Live on the site (or will be after the next deploy): published, and its date has come. */
export function isLive(p: BlogPost, now = new Date()): boolean {
  return p.status === "published" && p.date <= today(now);
}

export function postState(p: BlogPost, now = new Date()): "draft" | "scheduled" | "published" {
  return p.status === "draft" ? "draft" : p.date > today(now) ? "scheduled" : "published";
}

export type PostInput = {
  title?: unknown;
  slug?: unknown;
  summary?: unknown;
  body?: unknown;
  image?: unknown;
  service?: unknown;
  seoTitle?: unknown;
  seoDescription?: unknown;
  status?: unknown;
  date?: unknown;
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\r\n/g, "\n").slice(0, max) : "");
const line = (v: unknown, max: number) => text(v, max).replace(/\s+/g, " ");

/**
 * Checks a post from the editor. `existing` is the saved post when editing.
 * `takenSlugs` are web addresses already used by other posts (including the
 * Markdown ones). Returns the post to save, or errors keyed by field.
 */
export function validatePost(
  input: PostInput,
  opts: { existing: BlogPost | null; takenSlugs: string[]; role: AdminRole; now?: Date },
): { ok: true; post: BlogPost } | { ok: false; errors: Record<string, string> } {
  const now = opts.now ?? new Date();
  const errors: Record<string, string> = {};
  const title = line(input.title, limits.title);
  const summary = line(input.summary, limits.summary);
  const body = text(input.body, limits.body);
  const status = input.status === "published" ? "published" : "draft";
  const date = typeof input.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : today(now);
  // The web address is fixed once a post has been published.
  const slug = opts.existing?.firstPublishedAt ? opts.existing.slug : slugify(line(input.slug, limits.slug) || title);
  const serviceSlug = typeof input.service === "string" && getService(input.service) ? input.service : null;
  const seoTitle = line(input.seoTitle, limits.seoTitle) || null;
  const seoDescription = line(input.seoDescription, limits.seoDescription) || null;

  let image: BlogPost["image"] = null;
  if (input.image && typeof input.image === "object") {
    const i = input.image as Record<string, unknown>;
    const alt = line(i.alt, limits.alt);
    if (typeof i.id === "string" && /^[a-z0-9]{16,40}$/.test(i.id) && ["jpg", "png", "webp"].includes(String(i.ext))) {
      if (!alt) errors.imageAlt = "Describe the image in a few words, for people who can't see it.";
      image = { id: i.id, ext: i.ext as "jpg" | "png" | "webp", width: Number(i.width) || 0, height: Number(i.height) || 0, alt };
    }
  }

  if (!title) errors.title = "Give the post a title.";
  if (!slug) errors.slug = "Enter a web address, using letters, numbers and hyphens.";
  else if (opts.takenSlugs.includes(slug) && slug !== opts.existing?.slug) errors.slug = "Another post already uses this web address. Please change it.";
  if (!summary) errors.summary = "Write a sentence or two summing up the post.";
  if (status === "published" && body.length < 50) errors.body = "Write the post before publishing it.";
  // Every image in the post needs a description too.
  if (/!\[\s*\]\(/.test(body)) errors.body = "Every image in the post needs a description. Add it between the square brackets.";

  if (Object.keys(errors).length) return { ok: false, errors };
  const stamp = now.toISOString();
  return {
    ok: true,
    post: {
      slug,
      title,
      summary,
      body,
      image,
      service: serviceSlug,
      seoTitle,
      seoDescription,
      status,
      date,
      firstPublishedAt: opts.existing?.firstPublishedAt ?? (status === "published" ? stamp : null),
      createdAt: opts.existing?.createdAt ?? stamp,
      createdBy: opts.existing?.createdBy ?? opts.role,
      updatedAt: stamp,
      updatedBy: opts.role,
    },
  };
}

/** Images: what the browser may upload, after resizing. */
export const imageTypes: Record<string, "jpg" | "png" | "webp"> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const maxImageBytes = 1_500_000;

/**
 * Starts a deploy so a change goes live in a few minutes. Needs the
 * GITHUB_DEPLOY_TOKEN secret (a fine-grained token with Actions read and
 * write on the repository). Without it, changes go live with the daily
 * deploy at 00:05 UK time.
 */
export async function triggerDeploy(): Promise<"started" | "not_configured" | "failed"> {
  const env = bindings() as Record<string, unknown>;
  const token = Object.entries(env).find(([k]) => k.toUpperCase() === "GITHUB_DEPLOY_TOKEN")?.[1];
  const repo = (env.GITHUB_REPOSITORY as string | undefined) ?? "Monerri/Rated";
  if (typeof token !== "string" || !token.trim()) return "not_configured";
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/deploy.yml/dispatches`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token.trim()}`,
        accept: "application/vnd.github+json",
        "user-agent": "site-admin",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ref: "main" }),
    });
    return res.status === 204 ? "started" : "failed";
  } catch {
    return "failed";
  }
}

/** Live posts, for the build (GET /api/blog/published). */
export async function livePosts(now = new Date()): Promise<BlogPost[]> {
  return (await recordStore.listBlogPosts()).filter((p) => isLive(p, now));
}
