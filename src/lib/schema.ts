import { site } from "@/config/site";
import { primaryRegion } from "@/config/regions";

/**
 * Site-wide structured data (schema.org JSON-LD), so search and AI engines
 * can confirm who we are. Deliberately no people and no address: all checks
 * are attributed to the business, and the owner's name and the registered
 * office only appear on the Company information page, where the law needs them.
 */

export const organizationId = `${site.url}/#organization`;
export const websiteId = `${site.url}/#website`;

/** How other structured data refers to us, for example as an article's publisher. */
export const organizationRef = { "@type": "Organization", "@id": organizationId, name: site.name, url: site.url };

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: site.name,
        url: site.url,
        logo: `${site.url}/apple-icon.png`,
        description: `A free service that introduces homeowners in ${primaryRegion.name} to checked local home improvement specialists. Specialists pay a fee for introductions.`,
        email: site.contactEmail,
        identifier: { "@type": "PropertyValue", propertyID: "Companies House company number", value: site.legal.companyNumber },
        areaServed: { "@type": "AdministrativeArea", name: primaryRegion.name },
        sameAs: [`https://find-and-update.company-information.service.gov.uk/company/${site.legal.companyNumber}`, ...site.profiles],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: site.url,
        name: site.name,
        inLanguage: "en-GB",
        publisher: { "@id": organizationId },
      },
    ],
  };
}

/** For a <script type="application/ld+json">: escapes "<" so text can never close the tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** A service page: the introduction service for this kind of work, its questions, and where it sits in the site. */
export function servicePageJsonLd(opts: { slug: string; name: string; description: string; faqs: { q: string; a: string }[] }) {
  const url = `${site.url}/find-a-specialist/${opts.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: `Introductions to ${opts.name.toLowerCase()} specialists`,
        serviceType: opts.name,
        description: opts.description,
        url,
        provider: { "@id": organizationId },
        areaServed: { "@type": "AdministrativeArea", name: primaryRegion.name },
        offers: { "@type": "Offer", price: "0", priceCurrency: "GBP", description: "Free for homeowners. Specialists pay a fee for introductions." },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: opts.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Find a specialist", item: `${site.url}/find-a-specialist` },
          { "@type": "ListItem", position: 3, name: opts.name, item: url },
        ],
      },
    ],
  };
}
