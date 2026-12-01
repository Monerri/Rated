import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticle, getArticles } from "@/lib/content";
import { ArticleView, pickRelated } from "@/components/content/ArticleView";

/** Only the pages generated at build time exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getArticles("guides").map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const g = getArticle("guides", (await params).slug);
  if (!g) return {};
  const title = g.seoTitle ?? g.title;
  const description = g.seoDescription ?? g.description;
  return {
    title,
    description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/guides/${g.slug}`,
      publishedTime: g.date,
      modifiedTime: g.updated ?? g.date,
      ...(g.image ? { images: [{ url: g.image.src, alt: g.image.alt, width: g.image.width || undefined, height: g.image.height || undefined }] } : {}),
    },
  };
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const g = getArticle("guides", (await params).slug);
  if (!g) notFound();
  return <ArticleView article={g} related={pickRelated(g, [...getArticles("guides"), ...getArticles("blog")])} />;
}
