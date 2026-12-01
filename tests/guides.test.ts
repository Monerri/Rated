import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";
import { importOriginals, nextOrder, originalToPost, publishedFeed, validatePost, type Original } from "@/lib/blog";
import { renderPostMarkdown } from "@/lib/markdown";
import { getArticles } from "@/lib/content";
import { originals } from "@/lib/postAdmin";
import { recordStore } from "@/lib/records";
import type { BlogPost } from "@/lib/types";
import { resetMemory } from "./helpers";

beforeEach(resetMemory);

const now = new Date("2026-12-01T10:00:00Z");
const body = "A heat pump moves heat from the outside air into your home. Here's what to check first.";
const input = (extra: Record<string, unknown> = {}) => ({ title: "Heat pumps explained", summary: "What to check.", body, status: "published", date: "2026-12-01", ...extra });
const opts = (extra: Partial<Parameters<typeof validatePost>[1]> = {}) => ({ existing: null, takenSlugs: [], role: "owner" as const, now, kind: "guides" as const, ...extra });
const guidesFile = path.join(process.cwd(), "content", "guides-db.json");
after(() => fs.rmSync(guidesFile, { force: true }));

test("every original blog post and guide is bundled for copying", () => {
  const files = (dir: string) => fs.readdirSync(path.join("content", dir)).filter((f) => f.endsWith(".md") && !f.startsWith("_")).length;
  assert.equal(originals.guides.length, files("guides"));
  assert.equal(originals.blog.length, files("blog"));
  for (const o of [...originals.blog, ...originals.guides]) {
    assert.ok(o.title && o.description && /^\d{4}-\d{2}-\d{2}$/.test(o.date), o.slug);
    assert.ok(!/\{\{\w+\}\}/.test(o.title + o.description + o.body), `${o.slug}: placeholders are filled`);
  }
});

test("copied originals look exactly the same on the site", () => {
  for (const o of [...originals.blog, ...originals.guides]) {
    assert.equal(renderPostMarkdown(o.body.trim()), marked.parse(o.body.trim(), { async: false }), o.slug);
  }
});

test("a copied original keeps its dates, order and service, and is published", () => {
  const o: Original = { slug: "heat-pump-basics", title: "Heat pump basics", description: "How they work.", date: "2026-10-08", updated: "2026-10-20", service: "heat-pumps", order: 6, body };
  const p = originalToPost(o, "guides", "owner", now);
  assert.equal(p.status, "published");
  assert.equal(p.date, "2026-10-08");
  assert.equal(p.updatedAt.slice(0, 10), "2026-10-20");
  assert.equal(p.order, 6);
  assert.equal(p.service, "heat-pumps");
  assert.ok(p.importedAt);
  assert.equal(originalToPost({ ...o, updated: null }, "blog", "owner", now).order, undefined, "blog posts have no order");
});

test("copying is safe to run twice", async () => {
  const first = await importOriginals(originals, "owner", now);
  assert.deepEqual(first, { blog: originals.blog.length, guides: originals.guides.length });
  assert.deepEqual(await importOriginals(originals, "owner", now), { blog: 0, guides: 0 });
});

test("new guides go to the end, and messages say guide", () => {
  const posts = [{ order: 3 }, { order: 12 }] as BlogPost[];
  assert.equal(nextOrder(posts, [{ order: 20 } as Original]), 21);
  const r = validatePost(input(), opts({ nextOrder: 21 }));
  assert.ok(r.ok && r.post.order === 21);
  const kept = validatePost(input(), opts({ existing: { ...(r as { post: BlogPost }).post, order: 4 }, nextOrder: 99 }));
  assert.ok(kept.ok && kept.post.order === 4, "editing keeps its place");
  const bad = validatePost({ status: "published" }, opts());
  assert.ok(!bad.ok && bad.errors.title === "Give the guide a title.");
  assert.equal((validatePost(input(), { ...opts(), kind: "blog" }) as { post: BlogPost }).post.order, undefined);
});

test("a copied guide replaces its file, even while it's a draft", async () => {
  await importOriginals(originals, "owner", now);
  const draft = { ...(await recordStore.getBlogPost("heat-pump-basics", "guides"))!, status: "draft" as const };
  await recordStore.saveBlogPost(draft, "guides");
  const feed = await publishedFeed("guides", now);
  assert.ok(feed.replaces.includes("heat-pump-basics"));
  assert.ok(!feed.posts.some((p) => p.slug === "heat-pump-basics"));
  fs.writeFileSync(guidesFile, JSON.stringify(feed));
  const guides = getArticles("guides", now);
  assert.ok(!guides.some((g) => g.slug === "heat-pump-basics"), "the unpublished copy hides the file version");
  assert.equal(guides.length, originals.guides.length - 1);
});

test("guides written on /admin follow their order", () => {
  const a = (validatePost(input({ title: "First guide" }), opts({ nextOrder: 0.5 })) as { post: BlogPost }).post;
  const first = { ...a, order: 0 };
  fs.writeFileSync(guidesFile, JSON.stringify({ posts: [first], replaces: [] }));
  assert.equal(getArticles("guides", now)[0].slug, "first-guide");
});
