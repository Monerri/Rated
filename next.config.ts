import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import matter from "gray-matter";
import { services } from "./src/config/services";
import { fillPlaceholders } from "./src/config/site";

// The original Markdown blog posts and guides, so /admin can stop a new post
// reusing a web address and can copy them in to be edited there. Written
// whenever Next.js starts (build, dev, typegen), with placeholders filled.
function originals(collection: "blog" | "guides") {
  const dir = path.join(process.cwd(), "content", collection);
  if (!fs.existsSync(dir)) return [];
  const isoDate = (v: unknown) => (v ? new Date(v instanceof Date ? v : String(v)).toISOString().slice(0, 10) : null);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .sort()
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return {
        slug: f.replace(/\.md$/, ""),
        title: fillPlaceholders(String(data.title ?? "")),
        description: fillPlaceholders(String(data.description ?? "")),
        date: isoDate(data.date),
        updated: isoDate(data.updated),
        service: data.service ? String(data.service) : null,
        order: typeof data.order === "number" ? data.order : null,
        body: fillPlaceholders(content),
      };
    });
}
fs.mkdirSync(path.join(process.cwd(), "src", "generated"), { recursive: true });
fs.writeFileSync(
  path.join(process.cwd(), "src", "generated", "content-originals.json"),
  `${JSON.stringify({ blog: originals("blog"), guides: originals("guides") }, null, 2)}\n`,
);

const nextConfig: NextConfig = {
  // Pages are pre-built, so the questionnaire and register-interest addresses
  // are redirected here rather than at request time.
  async redirects() {
    return [
      ...services.flatMap((s) =>
        s.status === "live"
          ? [{ source: `/register-interest/${s.slug}`, destination: `/find-a-specialist/${s.slug}`, permanent: false }]
          : [{ source: `/find-a-specialist/${s.slug}`, destination: `/register-interest/${s.slug}`, permanent: false }],
      ),
      // We don't publish a list of specialists. Homeowners only learn who they are once introduced.
      { source: "/specialists", destination: "/how-it-works#who-we-introduce", permanent: true },
      { source: "/specialists/:slug", destination: "/how-it-works#who-we-introduce", permanent: true },
    ];
  },
};

export default nextConfig;
