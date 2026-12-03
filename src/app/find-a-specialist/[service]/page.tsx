import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { primaryRegion } from "@/config/regions";
import { getFunnel } from "@/funnels";
import { getCatalogue, getCatalogueLists, getCatalogueService } from "@/lib/catalogue";
import { getArticles } from "@/lib/content";
import { jsonLdString, servicePageJsonLd } from "@/lib/schema";
import { servicePages, sharedFaqs } from "@/content/servicePages";
import { Funnel } from "@/components/funnel/Funnel";
import { ServiceDetails } from "@/components/services/ServiceDetails";

/** Only live services with a questionnaire get a page. Coming-soon ones redirect (see next.config.ts). */
export const dynamicParams = false;

export async function generateStaticParams() {
  const catalogue = await getCatalogue();
  return catalogue.filter((s) => s.status === "live" && getFunnel(s.slug)).map((s) => ({ service: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/find-a-specialist/[service]">): Promise<Metadata> {
  const slug = (await params).service;
  const service = await getCatalogueService(slug);
  const content = servicePages[slug];
  if (!service) return { title: "Find a specialist" };
  // Pages without written content stay out of search results until they have some.
  if (!content) return { title: `${service.name}: find a specialist`, robots: { index: false } };
  const title = `Find a ${service.name.toLowerCase()} specialist in ${primaryRegion.name}`;
  const description = `${content.lead} Choose whether to hear from one, two or three checked local specialists. Free for homeowners.`;
  return {
    title,
    description,
    alternates: { canonical: `/find-a-specialist/${slug}` },
    openGraph: { title, description, url: `/find-a-specialist/${slug}` },
  };
}

export default async function ServiceFunnelPage({ params }: PageProps<"/find-a-specialist/[service]">) {
  const slug = (await params).service;
  const service = await getCatalogueService(slug);
  if (!service || service.status !== "live") notFound();
  const { comingSoon } = await getCatalogueLists();
  const content = servicePages[slug];
  if (!content) return <Funnel service={service} comingSoon={comingSoon} />;

  const related = [...getArticles("guides"), ...getArticles("blog")].filter((a) => a.service === slug).slice(0, 4);
  const jsonLd = servicePageJsonLd({ slug, name: service.name, description: content.lead, faqs: [...content.faqs, ...sharedFaqs(service.name)] });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <div className="mx-auto grid w-full max-w-2xl gap-1 px-4 pt-6 sm:px-6 md:pt-10">
        <p className="text-lg font-semibold">
          Find a checked {service.name.toLowerCase()} specialist in {primaryRegion.name}.
        </p>
        <p className="text-[15px] text-muted">
          {content.lead} Choose whether to hear from one, two or three specialists. Free for homeowners.
        </p>
      </div>
      <Funnel service={service} comingSoon={comingSoon} />
      <ServiceDetails slug={slug} name={service.name} content={content} related={related} />
    </>
  );
}
