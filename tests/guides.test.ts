import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { importOriginals, nextOrder, originalToPost, publishedFeed, validatePost, type Original } from "@/lib/blog";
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

const fixture: Original = { slug: "heat-pump-basics", title: "Heat pump basics", description: "How they work.", date: "2026-10-08", updated: null, service: "heat-pumps", order: 6, body };
const fixtures = { blog: [{ ...fixture, slug: "why-we-started" }], guides: [fixture, { ...fixture, slug: "choosing-new-windows", order: 1 }] };

test("the original Markdown guides and posts have all been copied to /admin and removed", () => {
  assert.deepEqual(originals, { blog: [], guides: [] });
});

test("copying is safe to run twice", async () => {
  assert.deepEqual(await importOriginals(fixtures, "owner", now), { blog: 1, guides: 2 });
  assert.deepEqual(await importOriginals(fixtures, "owner", now), { blog: 0, guides: 0 });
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

test("an unpublished guide leaves the site", async () => {
  await importOriginals(fixtures, "owner", now);
  const draft = { ...(await recordStore.getBlogPost("heat-pump-basics", "guides"))!, status: "draft" as const };
  await recordStore.saveBlogPost(draft, "guides");
  const feed = await publishedFeed("guides", now);
  assert.ok(feed.replaces.includes("heat-pump-basics"));
  fs.writeFileSync(guidesFile, JSON.stringify(feed));
  assert.deepEqual(getArticles("guides", now).map((g) => g.slug), ["choosing-new-windows"]);
});

test("guides written on /admin follow their order", () => {
  const a = (validatePost(input({ title: "First guide" }), opts({ nextOrder: 0.5 })) as { post: BlogPost }).post;
  const first = { ...a, order: 0 };
  fs.writeFileSync(guidesFile, JSON.stringify({ posts: [first], replaces: [] }));
  assert.equal(getArticles("guides", now)[0].slug, "first-guide");
});

test("byline and last reviewed date are saved and reach the page data", () => {
  const r = validatePost(input({ byline: true, reviewedOn: "2026-12-03" }), opts());
  assert.ok(r.ok && r.post.byline === true && r.post.reviewedOn === "2026-12-03");
  const plain = validatePost(input({ reviewedOn: "3rd December" }), opts());
  assert.ok(plain.ok && plain.post.byline === false && plain.post.reviewedOn === null, "off unless ticked; bad dates ignored");
  fs.writeFileSync(guidesFile, JSON.stringify({ posts: [(r as { post: BlogPost }).post], replaces: [] }));
  const g = getArticles("guides", now)[0];
  assert.equal(g.byline, true);
  assert.equal(g.reviewed, "2026-12-03");
});
