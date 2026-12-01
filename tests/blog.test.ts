import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { isLive, livePosts, postState, slugify, validatePost } from "@/lib/blog";
import { renderPostMarkdown } from "@/lib/markdown";
import { getArticles } from "@/lib/content";
import { recordStore } from "@/lib/records";
import type { BlogPost } from "@/lib/types";
import { resetMemory } from "./helpers";

beforeEach(resetMemory);

const now = new Date("2026-12-01T10:00:00Z");
const body = "Condensation forms when warm, moist air meets a cold surface. Here's what to do about it.";
const input = (extra: Record<string, unknown> = {}) => ({ title: "Condensation on your windows!", summary: "What it means.", body, status: "published", date: "2026-12-01", ...extra });
const opts = (extra: Partial<Parameters<typeof validatePost>[1]> = {}) => ({ existing: null, takenSlugs: [], role: "owner" as const, now, ...extra });

test("web addresses come from the title", () => {
  assert.equal(slugify("Condensation on your windows!"), "condensation-on-your-windows");
  assert.equal(slugify("Doors & windows: café guide"), "doors-and-windows-cafe-guide");
});

test("a post needs a title and summary, and some writing before it's published", () => {
  const r = validatePost({ status: "published" }, opts());
  assert.ok(!r.ok && r.errors.title && r.errors.summary && r.errors.body);
  assert.ok(validatePost(input({ body: "", status: "draft" }), opts()).ok, "a draft can be empty");
});

test("the web address can't clash, and is fixed once published", () => {
  const clash = validatePost(input(), opts({ takenSlugs: ["condensation-on-your-windows"] }));
  assert.ok(!clash.ok && clash.errors.slug);
  const first = validatePost(input(), opts());
  assert.ok(first.ok);
  const existing = first.ok ? first.post : (null as never);
  assert.ok(existing.firstPublishedAt);
  const renamed = validatePost(input({ slug: "something-else", title: "A new title" }), opts({ existing, takenSlugs: [existing.slug] }));
  assert.ok(renamed.ok && renamed.post.slug === "condensation-on-your-windows");
  // A draft's address can still change.
  const draft = validatePost(input({ status: "draft" }), opts());
  const changed = validatePost(input({ status: "draft", slug: "new-address" }), opts({ existing: draft.ok ? draft.post : null }));
  assert.ok(changed.ok && changed.post.slug === "new-address");
});

test("every image needs a description", () => {
  const main = validatePost(input({ image: { id: "a".repeat(32), ext: "jpg", width: 800, height: 600, alt: "" } }), opts());
  assert.ok(!main.ok && main.errors.imageAlt);
  const inline = validatePost(input({ body: `${body}\n\n![](/blog-images/${"b".repeat(32)}.jpg)` }), opts());
  assert.ok(!inline.ok && inline.errors.body);
  const ok = validatePost(input({ image: { id: "a".repeat(32), ext: "jpg", width: 800, height: 600, alt: "Wet window" } }), opts());
  assert.ok(ok.ok && ok.post.image?.alt === "Wet window");
});

test("scheduled posts go live on their date, drafts never", () => {
  const p = (status: BlogPost["status"], date: string) => ({ ...(validatePost(input({ status, date }), opts()) as { post: BlogPost }).post });
  assert.equal(postState(p("published", "2026-12-05"), now), "scheduled");
  assert.equal(isLive(p("published", "2026-12-05"), now), false);
  assert.equal(isLive(p("published", "2026-12-05"), new Date("2026-12-05T00:05:00Z")), true);
  assert.equal(postState(p("draft", "2026-12-01"), now), "draft");
  assert.equal(isLive(p("draft", "2026-11-01"), now), false);
});

test("the build only gets live posts", async () => {
  const save = async (extra: Record<string, unknown>) => {
    const r = validatePost(input(extra), opts());
    if (r.ok) await recordStore.saveBlogPost(r.post);
  };
  await save({ title: "Live one" });
  await save({ title: "Scheduled one", date: "2099-01-01" });
  await save({ title: "Draft one", status: "draft" });
  assert.deepEqual((await livePosts("blog", now)).map((p) => p.slug), ["live-one"]);
});

test("formatting is safe: no raw HTML, unsafe links or outside images", () => {
  const html = renderPostMarkdown(
    `## Heading\n\n**Bold** and <script>alert(1)</script>\n\n[bad](javascript:alert(1)) [good](https://www.gov.uk) [site](/guides/x)\n\n![ok](/blog-images/${"c".repeat(32)}.jpg) ![no](https://evil.example/x.png)`,
  );
  assert.ok(html.includes("<h2>Heading</h2>") && html.includes("<strong>Bold</strong>"));
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(html.includes('href="https://www.gov.uk"') && html.includes('href="/guides/x"'));
  assert.ok(html.includes(`src="/blog-images/${"c".repeat(32)}.jpg"`));
  assert.ok(!html.includes("evil.example"));
});

const dbFile = path.join(process.cwd(), "content", "blog-db.json");
after(() => fs.rmSync(dbFile, { force: true }));

test("posts from /admin join the blog, with or without an image", () => {
  const withImage = (validatePost(input({ title: "With image", image: { id: "d".repeat(32), ext: "jpg", width: 1600, height: 900, alt: "A wet window" } }), opts()) as { post: BlogPost }).post;
  const noImage = (validatePost(input({ title: "No image" }), opts()) as { post: BlogPost }).post;
  fs.writeFileSync(dbFile, JSON.stringify({ posts: [withImage, noImage] }));
  const blog = getArticles("blog", now);
  const a = blog.find((p) => p.slug === "with-image")!;
  const b = blog.find((p) => p.slug === "no-image")!;
  assert.equal(a.image?.src, `/blog-images/${"d".repeat(32)}.jpg`);
  assert.equal(a.image?.alt, "A wet window");
  assert.equal(b.image, null);
  assert.ok(blog.some((p) => p.slug === "condensation-on-windows"), "the Markdown posts are still there");
});
