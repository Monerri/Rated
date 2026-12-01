import Link from "next/link";
import type { Article } from "@/lib/content";
import { formatDate } from "@/lib/content";

export function ArticleCard({ article, showDate = false }: { article: Article; showDate?: boolean }) {
  return (
    <Link
      href={`/${article.collection}/${article.slug}`}
      className="grid h-full content-start gap-2 overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface p-5 text-ink no-underline transition-colors hover:border-blue motion-reduce:transition-none"
    >
      {/* Only posts with a main image show one; others are text only, with no empty space. */}
      {article.image && (
        // Plain <img>: the site is served from Cloudflare without Next's image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.image.src}
          alt=""
          width={article.image.width || undefined}
          height={article.image.height || undefined}
          loading="lazy"
          className="-mx-5 -mt-5 mb-2 aspect-[16/9] w-[calc(100%+2.5rem)] max-w-none object-cover"
        />
      )}
      <span className="font-mono text-xs text-muted">
        {showDate ? `${formatDate(article.date)} · ` : ""}
        {article.readingMinutes} min read
      </span>
      <h3 className="text-lg font-bold">{article.title}</h3>
      <p className="text-[15px] text-muted">{article.description}</p>
    </Link>
  );
}
