import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getArticles, getLegalDocument } from "@/lib/content";
import { regions } from "@/config/regions";
import { getCatalogue } from "@/lib/catalogue";
import { servicePages as serviceContent } from "@/content/servicePages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const u = (path: string) => `${site.url}${path}`;
  const staticPages = [
    "/",
    "/find-a-specialist",
    "/how-it-works",
    "/how-we-check",
    "/areas",
    "/about",
    "/guides",
    "/blog",
    "/for-suppliers",
    "/contact",
    "/company-information",
  ].map((p) => ({ url: u(p) }));

  // Legal pages carry real "updated" dates. Other pages get none rather than a guess,
  // which search engines would learn to ignore.
  const legalPages = ["privacy", "terms", "supplier-terms"].map((slug) => {
    const doc = getLegalDocument(slug);
    return { url: u(`/${slug}`), ...(doc ? { lastModified: doc.updated ?? doc.date } : {}) };
  });

  const catalogue = await getCatalogue();
  const servicePages = catalogue.map((s) =>
    s.status === "live"
      ? { url: u(`/find-a-specialist/${s.slug}`), ...(serviceContent[s.slug] ? { lastModified: serviceContent[s.slug].reviewed } : {}) }
      : { url: u(`/register-interest/${s.slug}`) },
  );

  return [
    ...staticPages,
    ...legalPages,
    ...servicePages,
    ...regions.map((r) => ({ url: u(`/areas/${r.slug}`) })),
    ...getArticles("guides").map((a) => ({ url: u(`/guides/${a.slug}`), lastModified: a.updated ?? a.date })),
    ...getArticles("blog").map((a) => ({ url: u(`/blog/${a.slug}`), lastModified: a.updated ?? a.date })),
  ];
}
