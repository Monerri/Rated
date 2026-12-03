import { test } from "node:test";
import assert from "node:assert/strict";
import { services } from "@/config/services";
import { servicePages, sharedFaqs } from "@/content/servicePages";
import { servicePageJsonLd } from "@/lib/schema";

test("every service has page content", () => {
  for (const s of services) {
    const c = servicePages[s.slug];
    assert.ok(c, `${s.slug} has no service page content`);
    assert.ok(c.lead.endsWith("."), `${s.slug}: lead is a sentence`);
    assert.ok(c.checks.length >= 3 && c.faqs.length >= 2, `${s.slug}: enough to check and ask`);
    assert.match(c.reviewed, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.deepEqual(Object.keys(servicePages).sort(), services.map((s) => s.slug).sort(), "no content for services that don't exist");
});

test("house style: no em dashes, no costs, no superlatives", () => {
  const all = JSON.stringify(servicePages) + JSON.stringify(sharedFaqs("Roofing"));
  assert.ok(!all.includes("—"), "no em dashes");
  assert.ok(!/£\s?\d/.test(all), "no prices until the owner supplies real figures");
  assert.ok(!/\b(the best|cheapest|guaranteed lowest)\b/i.test(all));
});

test("service structured data credits the business, never a person", () => {
  const ld = servicePageJsonLd({ slug: "roofing", name: "Roof Replacement", description: "Re-roofing.", faqs: sharedFaqs("Roof Replacement") });
  const text = JSON.stringify(ld);
  assert.ok(!/"Person"|reviewedBy|founder/.test(text));
  assert.ok(text.includes('"FAQPage"') && text.includes('"Service"') && text.includes('"BreadcrumbList"'));
});
