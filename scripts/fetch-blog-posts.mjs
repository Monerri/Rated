// Before each deploy's build: fetch the blog posts published on /admin from
// the live site, and their images, so they're built into static pages.
//   SITE_URL=https://vettednorth.com node scripts/fetch-blog-posts.mjs
// Writes content/blog-db.json and public/blog-images/. Fails the build if the
// site can't be reached, so a deploy never drops posts by accident. A 404
// (the site doesn't have the endpoint yet, on the first deploy) means none.
import fs from "node:fs";
import path from "node:path";

const site = (process.env.SITE_URL || "").replace(/\/$/, "");
if (!site) {
  console.error("Set SITE_URL to fetch blog posts.");
  process.exit(1);
}

const root = process.cwd();
const out = path.join(root, "content", "blog-db.json");
const imageDir = path.join(root, "public", "blog-images");

const res = await fetch(`${site}/api/blog/published`, { headers: { accept: "application/json" } });
if (res.status === 404) {
  console.warn("No blog endpoint on the live site yet: building without posts from /admin.");
  fs.writeFileSync(out, JSON.stringify({ posts: [] }));
  process.exit(0);
}
if (!res.ok) {
  console.error(`Couldn't fetch blog posts: ${res.status}. Stopping, so the deploy doesn't drop published posts.`);
  process.exit(1);
}
const { posts } = await res.json();
fs.writeFileSync(out, JSON.stringify({ posts }, null, 2));

// Every image a post uses: its main image and any in the text.
const images = new Map();
for (const p of posts) {
  if (p.image) images.set(p.image.id, p.image.ext);
  for (const m of String(p.body).matchAll(/\/blog-images\/([a-z0-9]+)\.(jpg|png|webp)/gi)) images.set(m[1], m[2]);
}
fs.mkdirSync(imageDir, { recursive: true });
for (const [id, ext] of images) {
  const img = await fetch(`${site}/api/blog/images/${id}`);
  if (!img.ok) {
    console.error(`Couldn't fetch image ${id}: ${img.status}.`);
    process.exit(1);
  }
  fs.writeFileSync(path.join(imageDir, `${id}.${ext}`), Buffer.from(await img.arrayBuffer()));
}
console.log(`Blog: ${posts.length} post(s) and ${images.size} image(s) from /admin.`);
