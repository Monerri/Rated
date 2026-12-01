// Before each deploy's build: fetch the blog posts and guides published on /admin from
// the live site, and their images, so they're built into static pages.
//   SITE_URL=https://vettednorth.com node scripts/fetch-blog-posts.mjs
// Writes content/blog-db.json, content/guides-db.json and public/blog-images/. Fails the build if the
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
const imageDir = path.join(root, "public", "blog-images");
const images = new Map();
let total = 0;

// The blog and the guides, written on /admin.
for (const kind of ["blog", "guides"]) {
  const out = path.join(root, "content", `${kind}-db.json`);
  const res = await fetch(`${site}/api/${kind}/published`, { headers: { accept: "application/json" } });
  if (res.status === 404) {
    console.warn(`No ${kind} endpoint on the live site yet: building without ${kind} from /admin.`);
    fs.writeFileSync(out, JSON.stringify({ posts: [], replaces: [] }));
    continue;
  }
  if (!res.ok) {
    console.error(`Couldn't fetch ${kind}: ${res.status}. Stopping, so the deploy doesn't drop published posts.`);
    process.exit(1);
  }
  const { posts, replaces = [] } = await res.json();
  fs.writeFileSync(out, JSON.stringify({ posts, replaces }, null, 2));
  total += posts.length;
  // Every image a post uses: its main image and any in the text.
  for (const p of posts) {
    if (p.image) images.set(p.image.id, p.image.ext);
    for (const m of String(p.body).matchAll(/\/blog-images\/([a-z0-9]+)\.(jpg|png|webp)/gi)) images.set(m[1], m[2]);
  }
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
console.log(`From /admin: ${total} post(s) and guide(s), ${images.size} image(s).`);
