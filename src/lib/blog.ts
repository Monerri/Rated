import { bindings } from "@/lib/cloudflare";
import { getService } from "@/config/services";
import { recordStore } from "@/lib/records";
import { limits, slugify } from "@/lib/blog-shared";

export { limits, slugify };
import type { AdminRole, BlogPost, PostKind } from "@/lib/types";

/**
 * Blog posts and guides written on /admin (the same code serves both). They're stored in D1, and published posts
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
  order?: unknown;
  byline?: unknown;
  reviewedOn?: unknown;
};

/** Words for messages, by section. */
export const nouns: Record<PostKind, string> = { blog: "post", guides: "guide" };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\r\n/g, "\n").slice(0, max) : "");
const line = (v: unknown, max: number) => text(v, max).replace(/\s+/g, " ");

/**
 * Checks a post from the editor. `existing` is the saved post when editing.
 * `takenSlugs` are web addresses already used by other posts (including the
 * Markdown ones). Returns the post to save, or errors keyed by field.
 */
export function validatePost(
  input: PostInput,
  opts: { existing: BlogPost | null; takenSlugs: string[]; role: AdminRole; now?: Date; kind?: PostKind; nextOrder?: number },
): { ok: true; post: BlogPost } | { ok: false; errors: Record<string, string> } {
  const now = opts.now ?? new Date();
  const kind = opts.kind ?? "blog";
  const noun = nouns[kind];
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
  const reviewedOn = typeof input.reviewedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.reviewedOn) ? input.reviewedOn : null;

  let image: BlogPost["image"] = null;
  if (input.image && typeof input.image === "object") {
    const i = input.image as Record<string, unknown>;
    const alt = line(i.alt, limits.alt);
    if (typeof i.id === "string" && /^[a-z0-9]{16,40}$/.test(i.id) && ["jpg", "png", "webp"].includes(String(i.ext))) {
      if (!alt) errors.imageAlt = "Describe the image in a few words, for people who can't see it.";
      image = { id: i.id, ext: i.ext as "jpg" | "png" | "webp", width: Number(i.width) || 0, height: Number(i.height) || 0, alt };
    }
  }

  if (!title) errors.title = `Give the ${noun} a title.`;
  if (!slug) errors.slug = "Enter a web address, using letters, numbers and hyphens.";
  else if (opts.takenSlugs.includes(slug) && slug !== opts.existing?.slug) errors.slug = `Another ${noun} already uses this web address. Please change it.`;
  if (!summary) errors.summary = `Write a sentence or two summing up the ${noun}.`;
  if (status === "published" && body.length < 50) errors.body = `Write the ${noun} before publishing it.`;
  // Every image in the post needs a description too.
  if (/!\[\s*\]\(/.test(body)) errors.body = `Every image in the ${noun} needs a description. Add it between the square brackets.`;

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
      byline: input.byline === true,
      reviewedOn,
      firstPublishedAt: opts.existing?.firstPublishedAt ?? (status === "published" ? stamp : null),
      createdAt: opts.existing?.createdAt ?? stamp,
      createdBy: opts.existing?.createdBy ?? opts.role,
      updatedAt: stamp,
      updatedBy: opts.role,
      ...(kind === "guides"
        ? { order: typeof input.order === "number" && Number.isInteger(input.order) && input.order > 0 ? input.order : (opts.existing?.order ?? opts.nextOrder ?? 100) }
        : {}),
      ...(opts.existing?.importedAt ? { importedAt: opts.existing.importedAt } : {}),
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

/**
 * What the build needs (GET /api/blog/published and /api/guides/published):
 * the live posts, and the web addresses of original Markdown files that have
 * been copied to /admin, so the file versions stay hidden even while the
 * copy is a draft. Those addresses were already public.
 */
export async function publishedFeed(kind: PostKind, now = new Date()): Promise<{ posts: BlogPost[]; replaces: string[] }> {
  const all = await recordStore.listBlogPosts(kind);
  return { posts: all.filter((p) => isLive(p, now)), replaces: all.filter((p) => p.importedAt).map((p) => p.slug) };
}

/** Live posts in a section. */
export async function livePosts(kind: PostKind = "blog", now = new Date()): Promise<BlogPost[]> {
  return (await publishedFeed(kind, now)).posts;
}

/** An original Markdown blog post or guide, as bundled at build time (next.config.ts). */
export interface Original {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated: string | null;
  service: string | null;
  order: number | null;
  body: string;
}

/** An original Markdown file as a post on /admin: published, with its dates kept. */
export function originalToPost(o: Original, kind: PostKind, role: AdminRole, now = new Date()): BlogPost {
  const stamp = now.toISOString();
  return {
    slug: o.slug,
    title: o.title,
    summary: o.description,
    body: o.body.trim(),
    image: null,
    service: o.service && getService(o.service) ? o.service : null,
    seoTitle: null,
    seoDescription: null,
    status: "published",
    date: o.date,
    firstPublishedAt: `${o.date}T00:00:00.000Z`,
    createdAt: stamp,
    createdBy: role,
    // Keeps "Updated" on the page as it was.
    updatedAt: `${o.updated ?? o.date}T00:00:00.000Z`,
    updatedBy: role,
    ...(kind === "guides" ? { order: o.order ?? 100 } : {}),
    importedAt: stamp,
  };
}

/**
 * Copies the original Markdown files into /admin, so they can be edited
 * there. Skips any already copied (or whose web address is taken), so it's
 * safe to run twice.
 */
export async function importOriginals(originals: Record<PostKind, Original[]>, role: AdminRole, now = new Date()): Promise<Record<PostKind, number>> {
  const counts: Record<PostKind, number> = { blog: 0, guides: 0 };
  for (const kind of ["blog", "guides"] as const) {
    const existing = new Set((await recordStore.listBlogPosts(kind)).map((p) => p.slug));
    for (const o of originals[kind]) {
      if (existing.has(o.slug)) continue;
      await recordStore.saveBlogPost(originalToPost(o, kind, role, now), kind);
      counts[kind]++;
    }
  }
  return counts;
}

/** The next guide position: after every guide, copied or not. */
export function nextOrder(posts: BlogPost[], originals: Original[]): number {
  return Math.max(0, ...posts.map((p) => p.order ?? 0), ...originals.map((o) => o.order ?? 0)) + 1;
}
