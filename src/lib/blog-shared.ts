/** Blog limits and web addresses, shared by the /admin editor (browser) and the server. */

export const limits = { title: 120, summary: 220, seoTitle: 70, seoDescription: 170, body: 40000, alt: 160, slug: 80 };

/** A web address from a title: "Condensation on your windows!" becomes "condensation-on-your-windows". */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, limits.slug)
    .replace(/-+$/g, "");
}
