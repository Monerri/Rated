import Link from "next/link";
import { generalInfoDisclaimer, site } from "@/config/site";
import { primaryRegion } from "@/config/regions";
import { serviceSchemes } from "@/config/schemes";
import { sharedFaqs, type ServicePageContent } from "@/content/servicePages";
import { SchemeRequirements } from "@/components/checks/SchemesByService";
import { ArticleCard } from "@/components/content/ArticleCard";
import type { Article } from "@/lib/content";
import { ordinalDate } from "@/lib/format";

/**
 * The text below the questionnaire on a service page: what to check, how we
 * help, questions and related guides. Plain text, so search and AI engines
 * can read and quote it.
 */
export function ServiceDetails({
  slug,
  name,
  content,
  related,
}: {
  slug: string;
  name: string;
  content: ServicePageContent;
  related: Article[];
}) {
  const schemes = serviceSchemes[slug];
  const faqs = [...content.faqs, ...sharedFaqs(name)];
  return (
    <div className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-3xl gap-12 px-4 py-12 sm:px-6 md:py-16">
        <section aria-labelledby="check-heading" className="grid gap-4">
          <h2 id="check-heading" className="text-[28px] font-bold leading-tight">
            What to check before you hire a {name.toLowerCase()} specialist
          </h2>
          <ul className="grid list-disc gap-2 pl-5 text-[17px] leading-relaxed">
            {content.checks.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {schemes && (
            <div className="grid gap-3 rounded-[var(--radius-card)] border border-line bg-ground p-5">
              <h3 className="text-lg font-bold">Registrations for this work</h3>
              <SchemeRequirements info={schemes} />
            </div>
          )}
        </section>

        <section aria-labelledby="help-heading" className="grid gap-3">
          <h2 id="help-heading" className="text-[28px] font-bold leading-tight">
            How {site.name} helps
          </h2>
          <p className="text-[17px] leading-relaxed">
            Tell us about your project and choose whether to hear from one, two or three specialists. Every specialist we
            introduce is a registered business (or a sole trader whose identity and address we&apos;ve checked), holds any
            registration the law requires for the work, and has a Google rating above four stars from at least ten reviews.
            You see who they are before anyone contacts you. It&apos;s free for homeowners in {primaryRegion.name};
            specialists pay us a fee for introductions.
          </p>
          <p>
            <Link href="/how-we-check" className="text-blue">
              How we check specialists
            </Link>
          </p>
        </section>

        <section aria-labelledby="faq-heading" className="grid gap-5">
          <h2 id="faq-heading" className="text-[28px] font-bold leading-tight">
            Questions about {name.toLowerCase()}
          </h2>
          <dl className="grid gap-5">
            {faqs.map((f) => (
              <div key={f.q} className="grid gap-1">
                <dt className="text-lg font-bold">{f.q}</dt>
                <dd className="text-[17px] leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="grid gap-4">
            <h2 id="related-heading" className="text-[28px] font-bold leading-tight">
              Read more
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {related.map((a) => (
                <li key={`${a.collection}/${a.slug}`}>
                  <ArticleCard article={a} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-sm text-muted">{generalInfoDisclaimer}</p>
        <p className="font-mono text-[13px] text-muted">Last reviewed {ordinalDate(`${content.reviewed}T12:00:00Z`, true)}</p>
      </div>
    </div>
  );
}
