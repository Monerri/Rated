import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { services } from "./src/config/services";

// The web addresses of the Markdown blog posts, so /admin can stop a new post
// reusing one. Written whenever Next.js starts (build, dev, typegen).
const blogDir = path.join(process.cwd(), "content", "blog");
const fileSlugs = fs.existsSync(blogDir)
  ? fs.readdirSync(blogDir).filter((f) => f.endsWith(".md") && !f.startsWith("_")).map((f) => f.replace(/\.md$/, ""))
  : [];
fs.mkdirSync(path.join(process.cwd(), "src", "generated"), { recursive: true });
fs.writeFileSync(path.join(process.cwd(), "src", "generated", "blog-file-slugs.json"), `${JSON.stringify(fileSlugs, null, 2)}\n`);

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
