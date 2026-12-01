import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticle, getArticles } from "@/lib/content";
import { ArticleView, pickRelated } from "@/components/content/ArticleView";

/** Only the pages generated at build time exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getArticles("blog").map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const p = getArticle("blog", (await params).slug);
  if (!p) return {};
  const title = p.seoTitle ?? p.title;
  const description = p.seoDescription ?? p.description;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${p.slug}`,
      publishedTime: p.date,
      modifiedTime: p.updated ?? p.date,
      ...(p.image ? { images: [{ url: p.image.src, alt: p.image.alt, width: p.image.width || undefined, height: p.image.height || undefined }] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const p = getArticle("blog", (await params).slug);
  if (!p) notFound();
  return <ArticleView article={p} related={pickRelated(p, [...getArticles("blog"), ...getArticles("guides")])} />;
}
