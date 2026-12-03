import { ordinalDate } from "@/lib/format";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { fillPlaceholders, site } from "@/config/site";
import { renderPostMarkdown, wordCount } from "@/lib/markdown";
import type { BlogPost } from "@/lib/types";

/**
 * Guides and blog posts are written on /admin and added from
 * content/blog-db.json and content/guides-db.json, which the deploy fetches
 * before building (scripts/fetch-blog-posts.mjs). The original Markdown files
 * in /content are used until they've been copied to /admin. Posts dated in
 * the future stay hidden until that date. Server only, read at build time.
 */

export type Collection = "guides" | "blog" | "legal";

export interface Article {
  collection: Collection;
  slug: string;
  title: string;
  description: string;
  /** ISO date the article is (or will be) published. */
  date: string;
  /** ISO date of the last meaningful update, if any. */
  updated: string | null;
  /** Related service slug, used for cross-links. */
  service: string | null;
  tags: string[];
  author: string;
  readingMinutes: number;
  /** Display order for guides (lower first). */
  order: number;
  html: string;
  /** Main image, if any (blog posts written on /admin). */
  image: { src: string; alt: string; width: number; height: number } | null;
  /** Show the owner's byline (posts written on /admin only). */
  byline: boolean;
  /** ISO date the content was last checked, if set. */
  reviewed: string | null;
  /** Search engine overrides, if any. */
  seoTitle: string | null;
  seoDescription: string | null;
}

const ROOT = path.join(process.cwd(), "content");

function toIsoDate(v: unknown): string | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function readArticle(collection: Collection, file: string): Article {
  const raw = fs.readFileSync(path.join(ROOT, collection, file), "utf8");
  const { data, content: body } = matter(raw);
  const content = fillPlaceholders(body);
  const slug = file.replace(/\.md$/, "");
  const date = toIsoDate(data.date);
  if (!data.title || !data.description || !date) {
    throw new Error(`content/${collection}/${file}: title, description and date are required`);
  }
  const words = content.split(/\s+/).filter(Boolean).length;
  return {
    collection,
    slug,
    title: fillPlaceholders(String(data.title)),
    description: fillPlaceholders(String(data.description)),
    date,
    updated: toIsoDate(data.updated),
    service: data.service ? String(data.service) : null,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    author: data.author ? String(data.author) : `The ${site.name} team`,
    readingMinutes: Math.max(1, Math.round(words / 220)),
    order: typeof data.order === "number" ? data.order : 100,
    html: marked.parse(content, { async: false }),
    image: null,
    byline: false,
    reviewed: null,
    seoTitle: null,
    seoDescription: null,
  };
}

/** Posts written on /admin, as fetched before the build, and the original files they replace. */
function adminPosts(collection: "blog" | "guides"): { articles: Article[]; replaces: string[] } {
  const file = path.join(ROOT, `${collection}-db.json`);
  if (!fs.existsSync(file)) return { articles: [], replaces: [] };
  const { posts, replaces } = JSON.parse(fs.readFileSync(file, "utf8")) as { posts: BlogPost[]; replaces?: string[] };
  const articles = posts.map((p) => ({
    collection,
    slug: p.slug,
    title: p.title,
    description: p.summary,
    date: p.date,
    updated: p.firstPublishedAt && p.updatedAt.slice(0, 10) > p.date ? p.updatedAt.slice(0, 10) : null,
    service: p.service,
    tags: [],
    author: `The ${site.name} team`,
    readingMinutes: Math.max(1, Math.round(wordCount(p.body) / 220)),
    order: p.order ?? 100,
    html: renderPostMarkdown(p.body),
    image: p.image ? { src: `/blog-images/${p.image.id}.${p.image.ext}`, alt: p.image.alt, width: p.image.width, height: p.image.height } : null,
    byline: p.byline === true,
    reviewed: p.reviewedOn ?? null,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
  }));
  return { articles, replaces: replaces ?? [] };
}

function isPublished(a: Article, now: Date): boolean {
  return new Date(`${a.date}T00:00:00Z`) <= now;
}

/** Published articles in a collection. Guides by `order`, blog posts newest first. */
export function getArticles(collection: Collection, now = new Date()): Article[] {
  const dir = path.join(ROOT, collection);
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => readArticle(collection, f));
  // Once a file has been copied to /admin, the copy replaces it (even while it's a draft).
  const fromAdmin = collection === "legal" ? { articles: [], replaces: [] } : adminPosts(collection);
  const hidden = new Set([...fromAdmin.replaces, ...fromAdmin.articles.map((a) => a.slug)]);
  const all = [...files.filter((f) => !hidden.has(f.slug)), ...fromAdmin.articles].filter((a) => isPublished(a, now));
  return collection === "guides"
    ? all.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
    : all.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getArticle(collection: Collection, slug: string, now = new Date()): Article | null {
  return getArticles(collection, now).find((a) => a.slug === slug) ?? null;
}

export function formatDate(iso: string): string {
  return ordinalDate(`${iso}T12:00:00Z`, true);
}

/** A single document from content/legal (privacy, terms). Not date-filtered. */
export function getLegalDocument(slug: string): Article | null {
  const file = path.join(ROOT, "legal", `${slug}.md`);
  return fs.existsSync(file) ? readArticle("legal", `${slug}.md`) : null;
}
